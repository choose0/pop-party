import type { GyroBalanceState, RoundResultItem } from '../../shared/types';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface GyroInternal {
  windForce: number;
  tilts: Record<string, number>;
  players: Record<
    string,
    { pos: number; alive: boolean; survivalMs: number; centerScore: number }
  >;
  finished: boolean;
}

const DURATION_MS = 12000;
const roomInternals = new WeakMap<ServerRoomContext, GyroInternal>();

function finalizeGyro(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  internal.finished = true;

  const sorted = [...room.players].sort((a, b) => {
    const pa = internal.players[a.id];
    const pb = internal.players[b.id];
    const scoreA = (pa?.alive ? 10000 : pa?.survivalMs ?? 0) + (pa?.centerScore ?? 0);
    const scoreB = (pb?.alive ? 10000 : pb?.survivalMs ?? 0) + (pb?.centerScore ?? 0);
    return scoreB - scoreA;
  });

  const rankPoints = [200, 140, 90, 50];
  const results: RoundResultItem[] = sorted.map((p, idx) => {
    const st = internal.players[p.id];
    const delta = st?.alive ? rankPoints[idx] ?? 40 : Math.max(10, Math.round((st?.survivalMs ?? 0) / 120));
    return {
      playerId: p.id,
      delta,
      detail: st?.alive
        ? `완주 성공! (중앙 유지 ${Math.round(st.centerScore)}점)`
        : `${((st?.survivalMs ?? 0) / 1000).toFixed(1)}초 만에 낙하!`,
      badge: st?.alive && idx === 0 ? '균형 마스터!' : undefined,
      rank: idx + 1,
    };
  });

  onBroadcast();
  onFinish(results);
}

export const gyroBalanceEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const tilts: Record<string, number> = {};
    const players: GyroInternal['players'] = {};
    for (const p of room.players) {
      tilts[p.id] = 0;
      players[p.id] = { pos: 0, alive: true, survivalMs: 0, centerScore: 0 };
    }

    const internal: GyroInternal = {
      windForce: (Math.random() < 0.5 ? -1 : 1) * 1.1,
      tilts,
      players,
      finished: false,
    };
    roomInternals.set(room, internal);

    const startedAt = Date.now();
    room.phaseEndsAt = startedAt + DURATION_MS;

    const publicState: GyroBalanceState = {
      startedAt,
      durationMs: DURATION_MS,
      windForce: internal.windForce,
      players: { ...players },
    };
    room.gameState = publicState;
    onBroadcast();

    const windInterval = setInterval(() => {
      if (internal.finished) return;
      internal.windForce = (Math.random() * 2 - 1) * 1.7;
      (room.gameState as GyroBalanceState).windForce = internal.windForce;
    }, 2000);
    room.intervals.add(windInterval);

    const physicsInterval = setInterval(() => {
      if (internal.finished) return;
      const now = Date.now();

      for (const p of room.players) {
        const st = internal.players[p.id];
        if (!st || !st.alive) continue;

        if (p.isBot) {
          const desired = -st.pos / 45 - internal.windForce * 0.65;
          internal.tilts[p.id] = Math.max(
            -1,
            Math.min(1, desired + (Math.random() - 0.5) * 0.7)
          );
        }

        const tilt = internal.tilts[p.id] ?? 0;
        // Wind pushes + user tilt steers
        st.pos += internal.windForce * 2.1 + tilt * 3.8;
        st.survivalMs = now - startedAt;

        if (Math.abs(st.pos) <= 35) {
          st.centerScore += 2;
        }
        if (Math.abs(st.pos) >= 100) {
          st.pos = st.pos > 0 ? 100 : -100;
          st.alive = false;
        }
      }

      (room.gameState as GyroBalanceState).players = { ...internal.players };
      onBroadcast();

      const anyAlive = room.players.some((p) => internal.players[p.id]?.alive);
      if (!anyAlive) {
        const t = setTimeout(() => {
          finalizeGyro(room, onBroadcast, onFinish);
        }, 450);
        room.timers.add(t);
      }
    }, 100);
    room.intervals.add(physicsInterval);

    const endTimer = setTimeout(() => {
      finalizeGyro(room, onBroadcast, onFinish);
    }, DURATION_MS);
    room.timers.add(endTimer);
  },

  handleAction(room, playerId, action) {
    if (action.type !== 'gyro_tilt') return;
    if (typeof action.tilt !== 'number' || !Number.isFinite(action.tilt)) return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;
    const safeTilt = Math.max(-1, Math.min(1, action.tilt));
    internal.tilts[playerId] = safeTilt;
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
