import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type {
  CreateRoomPayload,
  GameActionPayload,
  JoinRoomPayload,
  MiniGameId,
  RoomSnapshot,
} from '../../shared/types';

export function usePartySocket() {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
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

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    socket.on(
      'joined_room',
      (data: { playerId: string; room: RoomSnapshot }) => {
        setError(null);
        setPlayerId(data.playerId);
        setRoom(data.room);
      }
    );

    socket.on('room_update', (snapshot: RoomSnapshot) => {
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
    socketRef.current?.emit('create_room', payload);
  }, []);

  const joinRoom = useCallback((payload: JoinRoomPayload) => {
    socketRef.current?.emit('join_room', payload);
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
    socketRef.current?.emit('leave_room');
    setRoom(null);
    setPlayerId(null);
  }, []);

  return {
    connected,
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
