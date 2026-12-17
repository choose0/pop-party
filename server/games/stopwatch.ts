import type {
  RoundResultItem,
  StopwatchState,
} from '../../shared/types';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface StopwatchInternal {
  targetMs: number;
  startedAt: number;
  times: Record<string, number>;
  finished: boolean;
}

const HIDE_AFTER_MS = 3000;
const roomInternals = new WeakMap<ServerRoomContext, StopwatchInternal>();
const lastTargetByRoom = new WeakMap<ServerRoomContext, number>();

function pickRandomTargetMs(room: ServerRoomContext): number {
  const prev = lastTargetByRoom.get(room);
  for (let i = 0; i < 20; i++) {
    // 4.50s ~ 9.90s in 10ms (0.01s) steps
    const candidate = (450 + Math.floor(Math.random() * 541)) * 10;
    if (prev === undefined || Math.abs(candidate - prev) >= 800) {
      lastTargetByRoom.set(room, candidate);
      return candidate;
    }
  }
  const fallback = (450 + Math.floor(Math.random() * 541)) * 10;
  lastTargetByRoom.set(room, fallback);
  return fallback;
}

function finalizeStopwatch(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  internal.finished = true;

  const state = room.gameState as StopwatchState;
  state.revealedTimes = { ...internal.times };

  const entries = room.players.map((p) => {
    const time = internal.times[p.id];
    const diff = time !== undefined ? Math.abs(time - internal.targetMs) : 999999;
    return { player: p, time, diff };
  });

  entries.sort((a, b) => a.diff - b.diff);

  const rankPoints = [200, 130, 80, 40];
  const results: RoundResultItem[] = entries.map((entry, idx) => {
    if (entry.time === undefined) {
      return {
        playerId: entry.player.id,
        delta: 0,
        detail: '멈추지 못함 (시간 초과)',
        rank: idx + 1,
      };
    }
    const base = rankPoints[idx] ?? 20;
    const isGodHand = entry.diff <= 120;
    const delta = base + (isGodHand ? 50 : 0);
    const secStr = (entry.time / 1000).toFixed(2);
    const diffStr = (entry.diff / 1000).toFixed(2);

    return {
      playerId: entry.player.id,
      delta,
      detail: `${secStr}초 (오차 ${diffStr}초)`,
      badge: isGodHand ? '신의 손!' : idx === 0 ? '칼박자 1등' : undefined,
      rank: idx + 1,
    };
  });

  onBroadcast();
  onFinish(results);
}

export const stopwatchEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const targetMs = pickRandomTargetMs(room);
    const startedAt = Date.now();
    const maxDurationMs = targetMs + 5000;

    const internal: StopwatchInternal = {
      targetMs,
      startedAt,
      times: {},
      finished: false,
    };
    roomInternals.set(room, internal);
    room.phaseEndsAt = startedAt + maxDurationMs;

    const publicState: StopwatchState = {
      targetMs,
      hideAfterMs: HIDE_AFTER_MS,
      startedAt,
      stoppedIds: [],
    };
    room.gameState = publicState;
    onBroadcast();

    for (const player of room.players) {
      if (!player.isBot) continue;
      const jitter = Math.floor((Math.random() - 0.5) * 1400);
      const botStopAt = Math.max(HIDE_AFTER_MS + 400, targetMs + jitter);
      const t = setTimeout(() => {
        if (internal.finished) return;
        this.handleAction(
          room,
          player.id,
          { type: 'stopwatch_stop', elapsedMs: botStopAt },
          onBroadcast,
          onFinish
        );
      }, botStopAt);
      room.timers.add(t);
    }

    const endTimer = setTimeout(() => {
      finalizeStopwatch(room, onBroadcast, onFinish);
    }, maxDurationMs);
    room.timers.add(endTimer);
  },

  handleAction(room, playerId, action, onBroadcast, onFinish) {
    if (action.type !== 'stopwatch_stop') return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;
    if (internal.times[playerId] !== undefined) return;

    const serverElapsed = Date.now() - internal.startedAt;
    const clientElapsed =
      typeof action.elapsedMs === 'number' && Number.isFinite(action.elapsedMs)
        ? action.elapsedMs
        : serverElapsed;

    // Trust client timing only within ±350ms of server elapsed to compensate network jitter fairly
    const clamped =
      Math.abs(clientElapsed - serverElapsed) <= 350
        ? Math.max(0, Math.round(clientElapsed))
        : Math.max(0, serverElapsed);

    internal.times[playerId] = clamped;
    const state = room.gameState as StopwatchState;
    state.stoppedIds = Object.keys(internal.times);
    onBroadcast();

    if (state.stoppedIds.length >= room.players.length) {
      const t = setTimeout(() => {
        finalizeStopwatch(room, onBroadcast, onFinish);
      }, 450);
      room.timers.add(t);
    }
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
