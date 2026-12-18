import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type {
  CreateRoomPayload,
  GameActionPayload,
  JoinRoomPayload,
  MiniGameId,
  RoomSnapshot,
} from '../../shared/types';
import { updateServerOffset } from '../utils/serverTime';

const TOKEN_STORAGE_KEY = 'pop_party_token';
const ROOM_STORAGE_KEY = 'pop_party_room';

function getOrCreateClientToken(): string {
  try {
    const existing = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (existing) return existing;
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `tok_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(TOKEN_STORAGE_KEY, created);
    return created;
  } catch {
    return `tok_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function getSavedRoomCode(): string | null {
  try {
    return sessionStorage.getItem(ROOM_STORAGE_KEY);
  } catch {
    return null;
  }
}

function saveRoomCode(code: string | null) {
  try {
    if (code) sessionStorage.setItem(ROOM_STORAGE_KEY, code);
    else sessionStorage.removeItem(ROOM_STORAGE_KEY);
  } catch {
    // sessionStorage 접근 불가 환경 무시
  }
}

export function usePartySocket() {
  const socketRef = useRef<Socket | null>(null);
  const tokenRef = useRef<string>(getOrCreateClientToken());
  const inRoomRef = useRef(false);
  const [connected, setConnected] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const serverUrl =
      (import.meta.env.VITE_SERVER_URL as string | undefined) || undefined;
    const socket = io(serverUrl, {
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      // 재연결 또는 새로고침 직후 저장된 방 코드가 있으면 자동 복귀 시도
      const savedCode = getSavedRoomCode();
      if (savedCode) {
        setReconnecting(true);
        socket.emit('rejoin_room', {
          code: savedCode,
          token: tokenRef.current,
        });
      }
    });

    socket.on('disconnect', () => {
      setConnected(false);
      if (inRoomRef.current) {
        setReconnecting(true);
      }
    });

    socket.on(
      'joined_room',
      (data: { playerId: string; room: RoomSnapshot }) => {
        updateServerOffset(data.room.serverNow);
        saveRoomCode(data.room.code);
        inRoomRef.current = true;
        setReconnecting(false);
        setError(null);
        setPlayerId(data.playerId);
        setRoom(data.room);
      }
    );

    socket.on('rejoin_failed', () => {
      saveRoomCode(null);
      inRoomRef.current = false;
      setReconnecting(false);
      setRoom(null);
      setPlayerId(null);
      const msg = '방 연결이 만료되어 홈으로 돌아왔어요.';
      setError(msg);
      setTimeout(() => {
        setError((prev) => (prev === msg ? null : prev));
      }, 3500);
    });

    socket.on('room_update', (snapshot: RoomSnapshot) => {
      updateServerOffset(snapshot.serverNow);
      setRoom(snapshot);
    });

    socket.on('party_error', (msg: string) => {
      setError(msg);
      setTimeout(() => {
        setError((prev) => (prev === msg ? null : prev));
      }, 3500);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const createRoom = useCallback((payload: CreateRoomPayload) => {
    socketRef.current?.emit('create_room', {
      ...payload,
      token: tokenRef.current,
    });
  }, []);

  const joinRoom = useCallback((payload: JoinRoomPayload) => {
    socketRef.current?.emit('join_room', {
      ...payload,
      token: tokenRef.current,
    });
  }, []);

  const addBot = useCallback(() => {
    socketRef.current?.emit('add_bot');
  }, []);

  const removeBot = useCallback((botId: string) => {
    socketRef.current?.emit('remove_bot', botId);
  }, []);

  const changeAvatar = useCallback((avatarId: string) => {
    socketRef.current?.emit('change_avatar', avatarId);
  }, []);

  const updateSelectedGames = useCallback((games: MiniGameId[]) => {
    socketRef.current?.emit('update_settings', games);
  }, []);

  const updateRoundCount = useCallback((count: number) => {
    socketRef.current?.emit('update_round_count', count);
  }, []);

  const startGame = useCallback(() => {
    socketRef.current?.emit('start_game');
  }, []);

  const sendReady = useCallback(() => {
    socketRef.current?.emit('player_ready');
  }, []);

  const sendAction = useCallback((action: GameActionPayload) => {
    socketRef.current?.emit('game_action', action);
  }, []);

  const nextRound = useCallback(() => {
    socketRef.current?.emit('next_round');
  }, []);

  const playAgain = useCallback(() => {
    socketRef.current?.emit('play_again');
  }, []);

  const leaveRoom = useCallback(() => {
    saveRoomCode(null);
    inRoomRef.current = false;
    setReconnecting(false);
    socketRef.current?.emit('leave_room');
    setRoom(null);
    setPlayerId(null);
  }, []);

  return {
    connected,
    reconnecting,
    playerId,
    room,
    error,
    clearError: () => setError(null),
    createRoom,
    joinRoom,
    addBot,
    removeBot,
    changeAvatar,
    updateSelectedGames,
    updateRoundCount,
    startGame,
    sendReady,
    sendAction,
    nextRound,
    playAgain,
    leaveRoom,
  };
}
