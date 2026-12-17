import type {
  RoundResultItem,
  SodaShakeState,
} from '../../shared/types';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface SodaInternal {
  progress: Record<string, number>;
  finished: boolean;
  dirty: boolean;
}

const DURATION_MS = 10000;
const roomInternals = new WeakMap<ServerRoomContext, SodaInternal>();

function finalizeSoda(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  internal.finished = true;

  const state = room.gameState as SodaShakeState;
  state.progress = { ...internal.progress };
  state.exploded = true;

  const sorted = [...room.players].sort(
    (a, b) => (internal.progress[b.id] ?? 0) - (internal.progress[a.id] ?? 0)
  );
  const rankPoints = [200, 130, 80, 40];

  const results: RoundResultItem[] = sorted.map((p, idx) => {
    const score = Math.round(internal.progress[p.id] ?? 0);
    const delta = rankPoints[idx] ?? 20;
    return {
      playerId: p.id,
      delta,
      detail: `탄산 압력 ${score} PSI`,
      badge: idx === 0 ? '탄산 폭주!' : undefined,
      rank: idx + 1,
    };
  });

  onBroadcast();
  onFinish(results);
}

export const sodaShakeEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const progress: Record<string, number> = {};
    for (const p of room.players) {
      progress[p.id] = 0;
    }

    const internal: SodaInternal = {
      progress,
      finished: false,
      dirty: false,
    };
    roomInternals.set(room, internal);

    const startedAt = Date.now();
    room.phaseEndsAt = startedAt + DURATION_MS;

    const publicState: SodaShakeState = {
      startedAt,
      durationMs: DURATION_MS,
      progress: { ...progress },
    };
    room.gameState = publicState;
    onBroadcast();

    // Throttled broadcast every 150ms
    const syncInterval = setInterval(() => {
      if (internal.finished) return;
      if (internal.dirty) {
        internal.dirty = false;
        (room.gameState as SodaShakeState).progress = { ...internal.progress };
        onBroadcast();
      }
    }, 150);
    room.intervals.add(syncInterval);

    // Bot shaking simulation every 250ms
    const botSpeeds: Record<string, number> = {};
    for (const p of room.players) {
      if (p.isBot) {
        botSpeeds[p.id] = 1.6 + Math.random() * 1.9;
      }
    }

    const botInterval = setInterval(() => {
      if (internal.finished) return;
      let changed = false;
      for (const p of room.players) {
        if (!p.isBot) continue;
        const inc = botSpeeds[p.id] * (0.7 + Math.random() * 0.8);
        internal.progress[p.id] = (internal.progress[p.id] ?? 0) + inc;
        changed = true;
      }
      if (changed) internal.dirty = true;
    }, 250);
    room.intervals.add(botInterval);

    const endTimer = setTimeout(() => {
      finalizeSoda(room, onBroadcast, onFinish);
    }, DURATION_MS);
    room.timers.add(endTimer);
  },

  handleAction(room, playerId, action) {
    if (action.type !== 'soda_shake') return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;

    const safeAmount = Math.max(0.5, Math.min(5, Number(action.amount) || 1));
    internal.progress[playerId] = (internal.progress[playerId] ?? 0) + safeAmount;
    internal.dirty = true;
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
