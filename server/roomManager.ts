import type { Server, Socket } from 'socket.io';
import {
  AVATAR_CHOICES,
  CHARACTER_CHOICES,
  COLOR_CHOICES,
  MINI_GAME_ORDER,
} from '../shared/games';
import type {
  CreateRoomPayload,
  GameActionPayload,
  GamePhase,
  JoinRoomPayload,
  MiniGameId,
  Player,
  RejoinRoomPayload,
  RoomSnapshot,
  RoundResultItem,
} from '../shared/types';
import { balloonChickenEngine } from './games/balloonChicken';
import { basketballShootEngine } from './games/basketballShoot';
import { bombPassEngine } from './games/bombPass';
import { celebQuizEngine } from './games/celebQuiz';
import { chosungRelayEngine } from './games/chosungRelay';
import { colorHunterEngine } from './games/colorHunter';
import { colorPickerEngine } from './games/colorPicker';
import { emojiCipherEngine } from './games/emojiCipher';
import { fakeSignalEngine } from './games/fakeSignal';
import { flagCapitalEngine } from './games/flagCapital';
import { gyroBalanceEngine } from './games/gyroBalance';
import { koreanCipherEngine } from './games/koreanCipher';
import { mathCompareEngine } from './games/mathCompare';
import { miniLiarEngine } from './games/miniLiar';
import { quickDrawEngine } from './games/quickDraw';
import { reverseTypingEngine } from './games/reverseTyping';
import { sentenceSpeedEngine } from './games/sentenceSpeed';
import { sodaShakeEngine } from './games/sodaShake';
import { stopwatchEngine } from './games/stopwatch';
import { stroopSpeedEngine } from './games/stroopSpeed';
import { targetQuizEngine } from './games/targetQuiz';
import { telepathyEngine } from './games/telepathy';
import { triviaQuizEngine } from './games/triviaQuiz';
import { uniqueNumberEngine } from './games/uniqueNumber';
import type { MiniGameEngine, ServerRoomContext } from './games/types';

const ENGINES: Record<MiniGameId, MiniGameEngine> = {
  telepathy: telepathyEngine,
  stopwatch: stopwatchEngine,
  soda_shake: sodaShakeEngine,
  fake_signal: fakeSignalEngine,
  balloon_chicken: balloonChickenEngine,
  trivia_quiz: triviaQuizEngine,
  bomb_pass: bombPassEngine,
  quick_draw: quickDrawEngine,
  gyro_balance: gyroBalanceEngine,
  color_hunter: colorHunterEngine,
  unique_number: uniqueNumberEngine,
  stroop_speed: stroopSpeedEngine,
  target_quiz: targetQuizEngine,
  mini_liar: miniLiarEngine,
  chosung_relay: chosungRelayEngine,
  math_compare: mathCompareEngine,
  emoji_cipher: emojiCipherEngine,
  korean_cipher: koreanCipherEngine,
  celeb_quiz: celebQuizEngine,
  basketball_shoot: basketballShootEngine,
  reverse_typing: reverseTypingEngine,
  sentence_speed: sentenceSpeedEngine,
  flag_capital: flagCapitalEngine,
  color_picker: colorPickerEngine,
};

const BOT_NAMES = ['모찌봇', '포포봇', '삐약봇', '젤리봇', '쿠키봇', '두부봇'];
const SUB_ROUNDS_PER_GAME = 3;
// 연결이 끊긴 플레이어를 즉시 삭제하지 않고 재접속을 기다리는 유예 시간 (60초)
const DISCONNECT_GRACE_MS = 60_000;
// 방장이 끊겼을 때 다른 접속자에게 방장을 위임하기까지의 대기 시간 (10초)
const HOST_TRANSFER_MS = 10_000;

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

interface RoomState extends ServerRoomContext {
  phase: GamePhase;
  hostId: string;
  roundCount: number;
  selectedGames: MiniGameId[];
  currentGameIndex: number;
  currentGameId: MiniGameId | null;
  roundResults: RoundResultItem[];
  readyIds: Set<string>;
  disconnectTimers: Map<string, ReturnType<typeof setTimeout>>;
  hostTransferTimer: ReturnType<typeof setTimeout> | null;
  tokenToPlayerId: Map<string, string>;
  playerIdToToken: Map<string, string>;
}

export class RoomManager {
  private io: Server;
  private rooms = new Map<string, RoomState>();
  private socketToRoom = new Map<string, { code: string; playerId: string }>();

  constructor(io: Server) {
    this.io = io;
  }

  private generateCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let attempt = 0; attempt < 50; attempt++) {
      let code = '';
      for (let i = 0; i < 4; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    return Math.random().toString(36).substring(2, 6).toUpperCase();
  }

  private pickAvailableCharacter(room: RoomState, preferredId?: string) {
    const used = new Set(room.players.map((p) => p.avatar));
    if (preferredId) {
      const exact = CHARACTER_CHOICES.find((c) => c.id === preferredId);
      if (exact && !used.has(exact.id)) return exact;
    }
    return CHARACTER_CHOICES.find((c) => !used.has(c.id)) ?? CHARACTER_CHOICES[0];
  }

  private clearTimers(room: RoomState) {
    for (const t of room.timers) clearTimeout(t);
    for (const iv of room.intervals) clearInterval(iv);
    room.timers.clear();
    room.intervals.clear();
    if (room.currentGameId) {
      ENGINES[room.currentGameId].cleanup(room);
    }
  }

  private toSnapshot(room: RoomState): RoomSnapshot {
    return {
      code: room.code,
      phase: room.phase,
      players: room.players,
      hostId: room.hostId,
      roundCount: room.roundCount,
      selectedGames: room.selectedGames,
      currentGameIndex: room.currentGameIndex,
      totalGames: room.selectedGames.length,
      subRound: room.subRound,
      subRoundsPerGame: SUB_ROUNDS_PER_GAME,
      currentRound: room.currentGameIndex * SUB_ROUNDS_PER_GAME + room.subRound,
      totalRounds: room.selectedGames.length * SUB_ROUNDS_PER_GAME,
      currentGameId: room.currentGameId,
      gameState: room.gameState,
      roundResults: room.roundResults,
      readyIds: Array.from(room.readyIds),
      phaseEndsAt: room.phaseEndsAt,
      serverNow: Date.now(),
    };
  }

  private broadcast(room: RoomState) {
    this.io.to(room.code).emit('room_update', this.toSnapshot(room));
  }

  createRoom(socket: Socket, payload: CreateRoomPayload) {
    this.leaveCurrentRoom(socket);

    const safePayload: Record<string, unknown> = isRecord(payload) ? payload : {};
    const rawName = typeof safePayload.name === 'string' ? safePayload.name : '';
    const rawAvatar =
      typeof safePayload.avatar === 'string' ? safePayload.avatar : '';
    const rawColor =
      typeof safePayload.color === 'string' ? safePayload.color : '';
    const rawToken =
      typeof safePayload.token === 'string' ? safePayload.token.trim() : '';

    const code = this.generateCode();
    const playerId = socket.id;
    const host: Player = {
      id: playerId,
      name: (rawName || '파티호스트').trim().slice(0, 12) || '파티호스트',
      avatar: rawAvatar || AVATAR_CHOICES[0],
      color: rawColor || COLOR_CHOICES[0],
      score: 0,
      isHost: true,
      isBot: false,
      connected: true,
    };

    const room: RoomState = {
      code,
      phase: 'lobby',
      players: [host],
      hostId: playerId,
      roundCount: 5,
      selectedGames: [...MINI_GAME_ORDER].slice(0, 5),
      currentGameIndex: 0,
      subRound: 0,
      currentGameId: null,
      gameState: null,
      roundResults: [],
      readyIds: new Set(),
      phaseEndsAt: null,
      usedQuestionIds: new Set(),
      timers: new Set(),
      intervals: new Set(),
      disconnectTimers: new Map(),
      hostTransferTimer: null,
      tokenToPlayerId: new Map(),
      playerIdToToken: new Map(),
    };

    if (rawToken) {
      room.tokenToPlayerId.set(rawToken, playerId);
      room.playerIdToToken.set(playerId, rawToken);
    }

    this.rooms.set(code, room);
    this.socketToRoom.set(socket.id, { code, playerId });
    socket.join(code);
    socket.emit('joined_room', { playerId, room: this.toSnapshot(room) });
  }

  joinRoom(socket: Socket, payload: JoinRoomPayload) {
    if (!isRecord(payload) || typeof payload.code !== 'string') {
      socket.emit('party_error', '방 코드를 찾을 수 없어요! 다시 확인해 주세요.');
      return;
    }

    const code = payload.code.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      socket.emit('party_error', '방 코드를 찾을 수 없어요! 다시 확인해 주세요.');
      return;
    }
    if (room.phase !== 'lobby') {
      socket.emit('party_error', '이미 게임이 진행 중인 방이에요!');
      return;
    }
    if (room.players.length >= 8) {
      socket.emit('party_error', '방이 가득 찼어요! (최대 8명)');
      return;
    }

    this.leaveCurrentRoom(socket);

    const rawName = typeof payload.name === 'string' ? payload.name : '';
    const rawAvatar = typeof payload.avatar === 'string' ? payload.avatar : '';
    const rawToken =
      typeof payload.token === 'string' ? payload.token.trim() : '';

    const playerId = socket.id;
    const pickedChar = this.pickAvailableCharacter(room, rawAvatar);
    const player: Player = {
      id: playerId,
      name:
        (rawName || `플레이어${room.players.length + 1}`).trim().slice(0, 12) ||
        `플레이어${room.players.length + 1}`,
      avatar: pickedChar.id,
      color: pickedChar.color,
      score: 0,
      isHost: false,
      isBot: false,
      connected: true,
    };

    room.players.push(player);
    if (rawToken) {
      room.tokenToPlayerId.set(rawToken, playerId);
      room.playerIdToToken.set(playerId, rawToken);
    }
    this.socketToRoom.set(socket.id, { code, playerId });
    socket.join(code);
    socket.emit('joined_room', { playerId, room: this.toSnapshot(room) });
    this.broadcast(room);
  }

  rejoinRoom(socket: Socket, payload: RejoinRoomPayload) {
    if (
      !isRecord(payload) ||
      typeof payload.code !== 'string' ||
      typeof payload.token !== 'string'
    ) {
      socket.emit('rejoin_failed');
      return;
    }

    const code = payload.code.trim().toUpperCase();
    const token = payload.token.trim();
    const room = this.rooms.get(code);
    if (!room || !token) {
      socket.emit('rejoin_failed');
      return;
    }

    const playerId = room.tokenToPlayerId.get(token);
    const player = playerId
      ? room.players.find((p) => p.id === playerId && !p.isBot)
      : undefined;
    if (!playerId || !player) {
      socket.emit('rejoin_failed');
      return;
    }

    // 대기 중인 연결 끊김 삭제 타이머 취소
    const pendingTimer = room.disconnectTimers.get(playerId);
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      room.disconnectTimers.delete(playerId);
    }

    // 방장이 제때 돌아왔으면 예약된 방장 위임 타이머 취소
    if (room.hostId === playerId && room.hostTransferTimer) {
      clearTimeout(room.hostTransferTimer);
      room.hostTransferTimer = null;
    }

    // 같은 플레이어를 가리키던 이전 소켓 매핑 정리
    for (const [sid, info] of this.socketToRoom.entries()) {
      if (info.code === code && info.playerId === playerId && sid !== socket.id) {
        this.socketToRoom.delete(sid);
      }
    }

    player.connected = true;
    this.socketToRoom.set(socket.id, { code, playerId });
    socket.join(code);
    socket.emit('joined_room', { playerId, room: this.toSnapshot(room) });
    this.broadcast(room);
  }

  addBot(socket: Socket) {
    const room = this.getHostRoom(socket);
    if (!room || room.phase !== 'lobby' || room.players.length >= 8) return;

    // 방에서 사용 중이지 않은 첫 번째 봇 이름 선택
    const usedNames = new Set(room.players.map((p) => p.name));
    let botName = BOT_NAMES.find((name) => !usedNames.has(name));
    if (!botName) {
      let suffix = 2;
      while (usedNames.has(`파티봇${suffix}`)) suffix += 1;
      botName = `파티봇${suffix}`;
    }

    const botId = `bot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const pickedChar = this.pickAvailableCharacter(room);
    const bot: Player = {
      id: botId,
      name: botName,
      avatar: pickedChar.id,
      color: pickedChar.color,
      score: 0,
      isHost: false,
      isBot: true,
      connected: true,
    };
    room.players.push(bot);
    this.broadcast(room);
  }

  changeAvatar(socket: Socket, avatarId: string) {
    if (typeof avatarId !== 'string') return;
    const info = this.socketToRoom.get(socket.id);
    if (!info) return;
    const room = this.rooms.get(info.code);
    if (!room || room.phase !== 'lobby') return;

    const choice = CHARACTER_CHOICES.find((c) => c.id === avatarId);
    if (!choice) return;
    const takenByOther = room.players.some(
      (p) => p.id !== info.playerId && p.avatar === choice.id
    );
    if (takenByOther) return;

    const player = room.players.find((p) => p.id === info.playerId);
    if (!player) return;
    player.avatar = choice.id;
    player.color = choice.color;
    this.broadcast(room);
  }

  removeBot(socket: Socket, botId: string) {
    if (typeof botId !== 'string') return;
    const room = this.getHostRoom(socket);
    if (!room || room.phase !== 'lobby') return;
    room.players = room.players.filter((p) => !(p.id === botId && p.isBot));
    this.broadcast(room);
  }

  updateSelectedGames(socket: Socket, games: MiniGameId[]) {
    if (!Array.isArray(games)) return;
    const room = this.getHostRoom(socket);
    if (!room || room.phase !== 'lobby') return;
    const valid = games.filter(
      (g): g is MiniGameId => typeof g === 'string' && MINI_GAME_ORDER.includes(g)
    );
    if (valid.length === 0) return;
    room.selectedGames = valid;
    room.roundCount = valid.length;
    this.broadcast(room);
  }

  updateRoundCount(socket: Socket, count: number) {
    if (typeof count !== 'number' || !Number.isFinite(count)) return;
    const room = this.getHostRoom(socket);
    if (!room || room.phase !== 'lobby') return;
    const clamped = Math.max(
      1,
      Math.min(MINI_GAME_ORDER.length, Math.round(count))
    );
    room.roundCount = clamped;
    this.broadcast(room);
  }

  startGame(socket: Socket) {
    const room = this.getHostRoom(socket);
    if (!room || room.phase !== 'lobby') return;
    if (room.players.length < 2) {
      socket.emit('party_error', '최소 2명 이상이어야 시작할 수 있어요! (+ 봇 추가 가능)');
      return;
    }

    // Fisher-Yates shuffle all 10 games and pick `room.roundCount`
    const pool = [...MINI_GAME_ORDER];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    room.selectedGames = pool.slice(0, room.roundCount);

    for (const p of room.players) p.score = 0;
    room.currentGameIndex = 0;
    room.subRound = 0;
    room.roundResults = [];
    this.beginGameIntro(room);
  }

  private beginGameIntro(room: RoomState) {
    this.clearTimers(room);
    const gameId = room.selectedGames[room.currentGameIndex];
    if (!gameId) {
      room.phase = 'final_podium';
      room.currentGameId = null;
      room.gameState = null;
      room.phaseEndsAt = null;
      this.broadcast(room);
      return;
    }

    room.currentGameId = gameId;
    room.gameState = null;
    room.roundResults = [];
    room.readyIds.clear();
    room.phase = 'round_intro';
    room.phaseEndsAt = null;
    this.broadcast(room);

    for (const player of room.players) {
      if (!player.isBot) continue;
      const botDelay = 600 + Math.floor(Math.random() * 1000);
      const bt = setTimeout(() => {
        this.markPlayerReady(room, player.id);
      }, botDelay);
      room.timers.add(bt);
    }
  }

  private startSubRound(room: RoomState) {
    this.clearTimers(room);
    if (!room.currentGameId) return;
    room.gameState = null;
    room.roundResults = [];
    room.phase = 'playing';
    const engine = ENGINES[room.currentGameId];
    engine.start(
      room,
      () => this.broadcast(room),
      (results) => this.finishRound(room, results)
    );
  }

  playerReady(socket: Socket) {
    const info = this.socketToRoom.get(socket.id);
    if (!info) return;
    const room = this.rooms.get(info.code);
    if (!room) return;
    this.markPlayerReady(room, info.playerId);
  }

  private markPlayerReady(room: RoomState, playerId: string) {
    if (room.phase !== 'round_intro' || room.phaseEndsAt !== null) return;
    if (room.readyIds.has(playerId)) return;

    room.readyIds.add(playerId);
    this.broadcast(room);
    this.checkAllReady(room);
  }

  private checkAllReady(room: RoomState) {
    if (room.phase !== 'round_intro' || room.phaseEndsAt !== null) return;
    // 연결이 끊긴 유예 상태 플레이어 때문에 게임 시작이 멈추지 않도록 제외
    const activePlayers = room.players.filter((p) => p.connected);
    if (activePlayers.length === 0) return;
    const allReady = activePlayers.every((p) => room.readyIds.has(p.id));
    if (!allReady) return;

    const COUNTDOWN_MS = 3000;
    room.phaseEndsAt = Date.now() + COUNTDOWN_MS;
    this.broadcast(room);

    const t = setTimeout(() => {
      if (room.phase !== 'round_intro' || !room.currentGameId) return;
      this.startSubRound(room);
    }, COUNTDOWN_MS);
    room.timers.add(t);
  }

  private finishRound(room: RoomState, results: RoundResultItem[]) {
    if (room.phase !== 'playing') return;
    this.clearTimers(room);

    for (const item of results) {
      const player = room.players.find((p) => p.id === item.playerId);
      if (player) {
        player.score = Math.max(0, player.score + item.delta);
      }
    }

    room.roundResults = results;
    room.phase = 'round_result';
    room.phaseEndsAt = null;
    this.broadcast(room);
  }

  handleGameAction(socket: Socket, action: GameActionPayload) {
    if (!isRecord(action) || typeof action.type !== 'string') return;
    const info = this.socketToRoom.get(socket.id);
    if (!info) return;
    const room = this.rooms.get(info.code);
    if (!room || room.phase !== 'playing' || !room.currentGameId) return;

    const engine = ENGINES[room.currentGameId];
    engine.handleAction(
      room,
      info.playerId,
      action,
      () => this.broadcast(room),
      (results) => this.finishRound(room, results)
    );
  }

  nextRound(socket: Socket) {
    const room = this.getHostRoom(socket);
    if (!room || room.phase !== 'round_result') return;

    if (room.subRound + 1 < SUB_ROUNDS_PER_GAME) {
      room.subRound += 1;
      this.startSubRound(room);
      return;
    }

    room.currentGameIndex += 1;
    room.subRound = 0;
    if (room.currentGameIndex >= room.selectedGames.length) {
      room.phase = 'final_podium';
      room.currentGameId = null;
      room.gameState = null;
      room.phaseEndsAt = null;
      this.broadcast(room);
    } else {
      this.beginGameIntro(room);
    }
  }

  playAgain(socket: Socket) {
    const room = this.getHostRoom(socket);
    if (!room) return;
    this.clearTimers(room);
    for (const p of room.players) p.score = 0;
    room.phase = 'lobby';
    room.currentGameIndex = 0;
    room.subRound = 0;
    room.currentGameId = null;
    room.gameState = null;
    room.roundResults = [];
    room.phaseEndsAt = null;
    this.broadcast(room);
  }

  handleDisconnect(socket: Socket) {
    const info = this.socketToRoom.get(socket.id);
    if (!info) return;
    this.socketToRoom.delete(socket.id);

    const room = this.rooms.get(info.code);
    if (!room) return;

    const player = room.players.find((p) => p.id === info.playerId);
    if (!player) return;

    player.connected = false;

    const prevTimer = room.disconnectTimers.get(info.playerId);
    if (prevTimer) clearTimeout(prevTimer);

    // 유예 시간 내 재접속하지 않으면 방에서 완전히 제거
    const graceTimer = setTimeout(() => {
      room.disconnectTimers.delete(info.playerId);
      if (!this.rooms.has(room.code)) return;
      this.removePlayerFromRoom(room, info.playerId);
    }, DISCONNECT_GRACE_MS);
    room.disconnectTimers.set(info.playerId, graceTimer);

    // 방장이 끊기면 진행이 막히지 않도록 10초 내 미복귀 시 접속 중인 다른 사람에게 위임
    if (room.hostId === info.playerId) {
      if (room.hostTransferTimer) clearTimeout(room.hostTransferTimer);
      room.hostTransferTimer = setTimeout(() => {
        room.hostTransferTimer = null;
        if (!this.rooms.has(room.code)) return;
        const curHost = room.players.find((p) => p.id === room.hostId);
        if (!curHost || curHost.connected) return;
        const nextHost = room.players.find(
          (p) => !p.isBot && p.connected && p.id !== room.hostId
        );
        if (!nextHost) return;
        room.hostId = nextHost.id;
        for (const p of room.players) {
          p.isHost = p.id === nextHost.id;
        }
        this.broadcast(room);
      }, HOST_TRANSFER_MS);
    }

    // 폭탄 돌리기 보유자가 끊겼다면 유예 시간 중 게임이 멈추지 않도록 즉시 인계
    if (room.phase === 'playing' && room.currentGameId === 'bomb_pass') {
      ENGINES.bomb_pass.onPlayerLeave?.(
        room,
        info.playerId,
        () => this.broadcast(room),
        (results) => this.finishRound(room, results)
      );
    }

    this.broadcast(room);
    if (room.phase === 'round_intro') {
      this.checkAllReady(room);
    }
  }

  leaveCurrentRoom(socket: Socket) {
    const info = this.socketToRoom.get(socket.id);
    if (!info) return;
    this.socketToRoom.delete(socket.id);
    socket.leave(info.code);

    const room = this.rooms.get(info.code);
    if (!room) return;

    this.removePlayerFromRoom(room, info.playerId);
  }

  private removePlayerFromRoom(room: RoomState, playerId: string) {
    const pendingTimer = room.disconnectTimers.get(playerId);
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      room.disconnectTimers.delete(playerId);
    }

    const token = room.playerIdToToken.get(playerId);
    if (token) {
      room.playerIdToToken.delete(playerId);
      room.tokenToPlayerId.delete(token);
    }

    room.players = room.players.filter((p) => p.id !== playerId);
    room.readyIds.delete(playerId);
    const humansLeft = room.players.filter((p) => !p.isBot);

    if (humansLeft.length === 0) {
      if (room.hostTransferTimer) {
        clearTimeout(room.hostTransferTimer);
        room.hostTransferTimer = null;
      }
      for (const dt of room.disconnectTimers.values()) clearTimeout(dt);
      room.disconnectTimers.clear();
      this.clearTimers(room);
      this.rooms.delete(room.code);
      return;
    }

    if (room.hostId === playerId) {
      if (room.hostTransferTimer) {
        clearTimeout(room.hostTransferTimer);
        room.hostTransferTimer = null;
      }
      const nextHost = humansLeft.find((p) => p.connected) ?? humansLeft[0];
      room.hostId = nextHost.id;
      for (const p of room.players) {
        p.isHost = p.id === nextHost.id;
      }
    }

    if (room.phase === 'playing' && room.currentGameId) {
      ENGINES[room.currentGameId].onPlayerLeave?.(
        room,
        playerId,
        () => this.broadcast(room),
        (results) => this.finishRound(room, results)
      );
    }

    this.broadcast(room);
    if (room.phase === 'round_intro') {
      this.checkAllReady(room);
    }
  }

  private getHostRoom(socket: Socket): RoomState | null {
    const info = this.socketToRoom.get(socket.id);
    if (!info) return null;
    const room = this.rooms.get(info.code);
    if (!room || room.hostId !== info.playerId) return null;
    return room;
  }
}
