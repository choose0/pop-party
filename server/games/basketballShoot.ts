import type { BasketballShootState, RoundResultItem } from '../../shared/types';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface BasketInternal {
  scores: Record<string, number>;
  lastShotAt: Record<string, number>;
  finished: boolean;
}

const DURATION_MS = 15000;
const roomInternals = new WeakMap<ServerRoomContext, BasketInternal>();

function finalizeBasketball(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  internal.finished = true;

  const sorted = [...room.players].sort(
    (a, b) => (internal.scores[b.id] ?? 0) - (internal.scores[a.id] ?? 0)
  );
  const rankPoints = [200, 140, 90, 50];

  const results: RoundResultItem[] = sorted.map((p, idx) => {
    const pts = internal.scores[p.id] ?? 0;
    return {
      playerId: p.id,
      delta: pts === 0 ? 10 : rankPoints[idx] ?? 30,
      detail: `${pts}점 기록! 🏀`,
      badge: idx === 0 && pts > 0 ? '슈팅 가드!' : undefined,
      rank: idx + 1,
    };
  });

  onBroadcast();
  onFinish(results);
}

export const basketballShootEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const scores: Record<string, number> = {};
    for (const p of room.players) scores[p.id] = 0;

    const internal: BasketInternal = {
      scores,
      lastShotAt: {},
      finished: false,
    };
    roomInternals.set(room, internal);

    const startedAt = Date.now();
    room.phaseEndsAt = startedAt + DURATION_MS;

    const publicState: BasketballShootState = {
      startedAt,
      durationMs: DURATION_MS,
      movingHoop: room.subRound >= 1,
      scores: { ...scores },
    };
    room.gameState = publicState;
    onBroadcast();

    const botInterval = setInterval(() => {
      if (internal.finished) return;
      for (const p of room.players) {
        if (!p.isBot) continue;
        if (Math.random() < 0.45) {
          const swish = Math.random() < 0.25;
          internal.scores[p.id] = (internal.scores[p.id] ?? 0) + (swish ? 2 : 1);
          (room.gameState as BasketballShootState).scores = { ...internal.scores };
          onBroadcast();
        }
      }
    }, 1800);
    room.intervals.add(botInterval);

    const endTimer = setTimeout(() => {
      finalizeBasketball(room, onBroadcast, onFinish);
    }, DURATION_MS);
    room.timers.add(endTimer);
  },

  handleAction(room, playerId, action, onBroadcast) {
    if (action.type !== 'basketball_score') return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;

    const now = Date.now();
    if (now - (internal.lastShotAt[playerId] ?? 0) < 500) return;
    internal.lastShotAt[playerId] = now;

    internal.scores[playerId] =
      (internal.scores[playerId] ?? 0) + (action.swish ? 2 : 1);
    (room.gameState as BasketballShootState).scores = { ...internal.scores };
    onBroadcast();
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
