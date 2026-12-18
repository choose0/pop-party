import type { BombPassState, RoundResultItem } from '../../shared/types';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface BombInternal {
  holderId: string;
  missionSeq: string[];
  missionProgress: number;
  passCounts: Record<string, number>;
  finished: boolean;
}

const ARROWS = ['⬆️', '⬇️', '⬅️', '➡️'];
const roomInternals = new WeakMap<ServerRoomContext, BombInternal>();

function randomMission(): string[] {
  return [
    ARROWS[Math.floor(Math.random() * ARROWS.length)],
    ARROWS[Math.floor(Math.random() * ARROWS.length)],
    ARROWS[Math.floor(Math.random() * ARROWS.length)],
  ];
}

function scheduleBotTurn(
  room: ServerRoomContext,
  internal: BombInternal,
  onBroadcast: BroadcastFn
) {
  const holder = room.players.find((p) => p.id === internal.holderId);
  if (!holder || !holder.isBot || internal.finished) return;

  const t = setTimeout(() => {
    if (internal.finished || internal.holderId !== holder.id) return;

    if (internal.missionProgress < internal.missionSeq.length) {
      internal.missionProgress += 1;
      const state = room.gameState as BombPassState;
      state.missionProgress = internal.missionProgress;
      onBroadcast();
      scheduleBotTurn(room, internal, onBroadcast);
    } else {
      const connectedOthers = room.players.filter(
        (p) => p.id !== holder.id && p.connected
      );
      const others =
        connectedOthers.length > 0
          ? connectedOthers
          : room.players.filter((p) => p.id !== holder.id);
      if (others.length === 0) return;
      const target = others[Math.floor(Math.random() * others.length)];
      passBombTo(room, internal, holder.id, target.id, onBroadcast);
    }
  }, 550);
  room.timers.add(t);
}

function passBombTo(
  room: ServerRoomContext,
  internal: BombInternal,
  fromId: string,
  targetId: string,
  onBroadcast: BroadcastFn
) {
  if (internal.finished || internal.holderId !== fromId) return;
  if (targetId === fromId) return;
  if (!room.players.some((p) => p.id === targetId)) return;

  internal.passCounts[fromId] = (internal.passCounts[fromId] ?? 0) + 1;
  internal.holderId = targetId;
  internal.missionSeq = randomMission();
  internal.missionProgress = 0;

  const state = room.gameState as BombPassState;
  state.holderId = internal.holderId;
  state.missionSeq = internal.missionSeq;
  state.missionProgress = 0;
  state.passCounts = { ...internal.passCounts };
  onBroadcast();

  scheduleBotTurn(room, internal, onBroadcast);
}

function explodeBomb(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  internal.finished = true;

  const victimId = internal.holderId;
  const state = room.gameState as BombPassState;
  state.exploded = true;
  state.victimId = victimId;

  const results: RoundResultItem[] = room.players
    .map((p) => {
      const passes = internal.passCounts[p.id] ?? 0;
      if (p.id === victimId) {
        return {
          playerId: p.id,
          delta: 0,
          detail: `폭탄 터짐! 💥 (${passes}번 넘김)`,
          badge: '폭탄 당첨!',
          rank: 99,
        };
      }
      const delta = 140 + passes * 20;
      return {
        playerId: p.id,
        delta,
        detail: `생존 성공! (${passes}번 떠넘김)`,
        badge: passes >= 2 ? '폭탄 배달부' : undefined,
        rank: 1,
      };
    })
    .sort((a, b) => b.delta - a.delta);

  results.forEach((r, i) => {
    r.rank = i + 1;
  });

  onBroadcast();
  onFinish(results);
}

export const bombPassEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const initialHolder =
      room.players[Math.floor(Math.random() * room.players.length)];
    const passCounts: Record<string, number> = {};
    for (const p of room.players) passCounts[p.id] = 0;

    const internal: BombInternal = {
      holderId: initialHolder.id,
      missionSeq: randomMission(),
      missionProgress: 0,
      passCounts,
      finished: false,
    };
    roomInternals.set(room, internal);

    const fuseMs = 13000 + Math.floor(Math.random() * 6000);
    room.phaseEndsAt = null; // Hidden fuse!

    const publicState: BombPassState = {
      holderId: internal.holderId,
      missionSeq: internal.missionSeq,
      missionProgress: 0,
      passCounts: { ...passCounts },
    };
    room.gameState = publicState;
    onBroadcast();

    scheduleBotTurn(room, internal, onBroadcast);

    const boomTimer = setTimeout(() => {
      explodeBomb(room, onBroadcast, onFinish);
    }, fuseMs);
    room.timers.add(boomTimer);
  },

  handleAction(room, playerId, action, onBroadcast) {
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;
    if (internal.holderId !== playerId) return;

    if (action.type === 'bomb_mission_step') {
      if (typeof action.arrow !== 'string') return;
      const expected = internal.missionSeq[internal.missionProgress];
      if (action.arrow === expected) {
        internal.missionProgress += 1;
      } else {
        internal.missionProgress = 0;
      }
      (room.gameState as BombPassState).missionProgress =
        internal.missionProgress;
      onBroadcast();
    } else if (action.type === 'bomb_pass_to') {
      if (typeof action.targetId !== 'string') return;
      if (internal.missionProgress >= internal.missionSeq.length) {
        passBombTo(room, internal, playerId, action.targetId, onBroadcast);
      }
    }
  },

  onPlayerLeave(room, playerId, onBroadcast, onFinish) {
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;
    if (internal.holderId !== playerId) return;

    // 폭탄 보유자가 나가거나 끊겼을 때 남은 접속자 중 한 명에게 즉시 넘김
    const connectedCandidates = room.players.filter(
      (p) => p.id !== playerId && p.connected
    );
    const candidates =
      connectedCandidates.length > 0
        ? connectedCandidates
        : room.players.filter((p) => p.id !== playerId);

    if (candidates.length === 0) {
      explodeBomb(room, onBroadcast, onFinish);
      return;
    }

    const nextHolder =
      candidates[Math.floor(Math.random() * candidates.length)];
    internal.holderId = nextHolder.id;
    internal.missionSeq = randomMission();
    internal.missionProgress = 0;

    const state = room.gameState as BombPassState;
    state.holderId = internal.holderId;
    state.missionSeq = internal.missionSeq;
    state.missionProgress = 0;
    onBroadcast();

    scheduleBotTurn(room, internal, onBroadcast);
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
