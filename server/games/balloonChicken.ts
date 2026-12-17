import type { BalloonChickenState, RoundResultItem } from '../../shared/types';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface BalloonInternal {
  popLimit: number;
  balloons: Record<
    string,
    { size: number; status: 'idle' | 'pumping' | 'banked' | 'popped' }
  >;
  finished: boolean;
}

const DURATION_MS = 16000;
const roomInternals = new WeakMap<ServerRoomContext, BalloonInternal>();

function finalizeBalloon(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  internal.finished = true;

  // Auto-bank anyone still pumping at time up
  for (const p of room.players) {
    const b = internal.balloons[p.id];
    if (b && b.status === 'pumping') {
      b.status = 'banked';
    }
  }

  const state = room.gameState as BalloonChickenState;
  state.balloons = { ...internal.balloons };

  const sorted = [...room.players].sort((a, b) => {
    const ba = internal.balloons[a.id];
    const bb = internal.balloons[b.id];
    const scoreA = ba?.status === 'banked' ? ba.size : -1;
    const scoreB = bb?.status === 'banked' ? bb.size : -1;
    return scoreB - scoreA;
  });

  const rankPoints = [200, 140, 90, 50];
  let bankRank = 0;

  const results: RoundResultItem[] = sorted.map((p, idx) => {
    const b = internal.balloons[p.id];
    if (!b || b.status === 'popped') {
      return {
        playerId: p.id,
        delta: 0,
        detail: `펑! 터져버림 💥 (한계 ${Math.round(internal.popLimit)})`,
        badge: '욕심쟁이',
        rank: idx + 1,
      };
    }
    if (b.status === 'idle' || b.size <= 0) {
      return {
        playerId: p.id,
        delta: 0,
        detail: '풍선을 불지 않음',
        rank: idx + 1,
      };
    }
    const delta = rankPoints[bankRank] ?? 30;
    const isBrave = b.size >= internal.popLimit - 8;
    const curRank = bankRank;
    bankRank += 1;

    return {
      playerId: p.id,
      delta,
      detail: `크기 ${Math.round(b.size)} 세이프! (한계 ${Math.round(internal.popLimit)})`,
      badge: isBrave ? '강심장!' : curRank === 0 ? '1등 세이프!' : undefined,
      rank: idx + 1,
    };
  });

  onBroadcast();
  onFinish(results);
}

export const balloonChickenEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const popLimit = 75 + Math.floor(Math.random() * 26); // 75..100 (~5.2s..7.2s)
    const balloons: BalloonInternal['balloons'] = {};
    for (const p of room.players) {
      balloons[p.id] = { size: 10, status: 'idle' };
    }

    const internal: BalloonInternal = {
      popLimit,
      balloons,
      finished: false,
    };
    roomInternals.set(room, internal);

    const startedAt = Date.now();
    room.phaseEndsAt = startedAt + DURATION_MS;

    const publicState: BalloonChickenState = {
      startedAt,
      durationMs: DURATION_MS,
      balloons: { ...balloons },
    };
    room.gameState = publicState;
    onBroadcast();

    // Bot targets
    const botTargets: Record<string, number> = {};
    for (const p of room.players) {
      if (p.isBot) {
        botTargets[p.id] = 50 + Math.floor(Math.random() * 50);
        const startDelay = 500 + Math.floor(Math.random() * 1200);
        const t = setTimeout(() => {
          if (internal.finished) return;
          if (internal.balloons[p.id]?.status === 'idle') {
            internal.balloons[p.id].status = 'pumping';
          }
        }, startDelay);
        room.timers.add(t);
      }
    }

    const tick = setInterval(() => {
      if (internal.finished) return;
      let changed = false;

      for (const p of room.players) {
        const b = internal.balloons[p.id];
        if (!b || b.status !== 'pumping') continue;

        b.size += 1.25;
        changed = true;

        if (b.size >= internal.popLimit) {
          b.status = 'popped';
        } else if (p.isBot && b.size >= (botTargets[p.id] ?? 70)) {
          b.status = 'banked';
        }
      }

      if (changed) {
        (room.gameState as BalloonChickenState).balloons = {
          ...internal.balloons,
        };
        onBroadcast();
      }

      const allDone = room.players.every((p) => {
        const s = internal.balloons[p.id]?.status;
        return s === 'banked' || s === 'popped';
      });
      if (allDone) {
        const t = setTimeout(() => {
          finalizeBalloon(room, onBroadcast, onFinish);
        }, 450);
        room.timers.add(t);
      }
    }, 100);
    room.intervals.add(tick);

    const endTimer = setTimeout(() => {
      finalizeBalloon(room, onBroadcast, onFinish);
    }, DURATION_MS);
    room.timers.add(endTimer);
  },

  handleAction(room, playerId, action, onBroadcast, onFinish) {
    if (action.type !== 'balloon_pump') return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;

    const b = internal.balloons[playerId];
    if (!b || b.status === 'banked' || b.status === 'popped') return;

    if (action.holding && b.status === 'idle') {
      b.status = 'pumping';
      (room.gameState as BalloonChickenState).balloons = { ...internal.balloons };
      onBroadcast();
    } else if (!action.holding && b.status === 'pumping') {
      b.status = 'banked';
      (room.gameState as BalloonChickenState).balloons = { ...internal.balloons };
      onBroadcast();

      const allDone = room.players.every((p) => {
        const s = internal.balloons[p.id]?.status;
        return s === 'banked' || s === 'popped';
      });
      if (allDone) {
        const t = setTimeout(() => {
          finalizeBalloon(room, onBroadcast, onFinish);
        }, 450);
        room.timers.add(t);
      }
    }
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
