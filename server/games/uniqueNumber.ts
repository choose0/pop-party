import type { RoundResultItem, UniqueNumberState } from '../../shared/types';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface UniqueNumInternal {
  mode: 'lowest' | 'highest';
  picks: Record<string, number>;
  finished: boolean;
}

const DURATION_MS = 10000;
const roomInternals = new WeakMap<ServerRoomContext, UniqueNumInternal>();

function finalizeUniqueNumber(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  internal.finished = true;

  const state = room.gameState as UniqueNumberState;
  state.revealedPicks = { ...internal.picks };

  // Count occurrences of each picked number
  const counts: Record<number, number> = {};
  for (const num of Object.values(internal.picks)) {
    counts[num] = (counts[num] ?? 0) + 1;
  }

  const uniqueEntries = room.players
    .filter((p) => {
      const n = internal.picks[p.id];
      return n !== undefined && counts[n] === 1;
    })
    .map((p) => ({ p, num: internal.picks[p.id] }))
    .sort((a, b) =>
      internal.mode === 'lowest' ? a.num - b.num : b.num - a.num
    );

  const uniqueRankMap = new Map<string, number>();
  uniqueEntries.forEach((e, idx) => uniqueRankMap.set(e.p.id, idx));

  const rankPoints = [200, 130, 80, 40];
  const results: RoundResultItem[] = room.players
    .map((p) => {
      const num = internal.picks[p.id];
      if (num === undefined) {
        return {
          playerId: p.id,
          delta: 0,
          detail: '시간 초과! 미선택',
          rank: 99,
        };
      }
      if ((counts[num] ?? 0) > 1) {
        return {
          playerId: p.id,
          delta: 0,
          detail: `숫자 ${num} 선택 (${counts[num]}명 중복 탈락!)`,
          badge: '눈치 실패 💥',
          rank: 50,
        };
      }
      const uRank = uniqueRankMap.get(p.id) ?? 3;
      const delta = rankPoints[uRank] ?? 30;
      return {
        playerId: p.id,
        delta,
        detail: `단독 숫자 ${num} 성공!`,
        badge: uRank === 0 ? '눈치 100단!' : undefined,
        rank: uRank + 1,
      };
    })
    .sort((a, b) => b.delta - a.delta);

  results.forEach((r, i) => {
    r.rank = i + 1;
  });

  onBroadcast();
  onFinish(results);
}

export const uniqueNumberEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const mode: 'lowest' | 'highest' =
      room.subRound === 2 ? 'highest' : 'lowest';

    const internal: UniqueNumInternal = {
      mode,
      picks: {},
      finished: false,
    };
    roomInternals.set(room, internal);
    room.phaseEndsAt = Date.now() + DURATION_MS;

    const publicState: UniqueNumberState = {
      mode,
      submittedIds: [],
    };
    room.gameState = publicState;
    onBroadcast();

    for (const p of room.players) {
      if (!p.isBot) continue;
      const delay = 1300 + Math.floor(Math.random() * 3500);
      const bt = setTimeout(() => {
        if (internal.finished) return;
        // Bots tend to pick near winning end with some spread
        const offset = Math.floor(Math.pow(Math.random(), 1.4) * 6); // 0..5
        const num = mode === 'lowest' ? 1 + offset : 9 - offset;
        this.handleAction(
          room,
          p.id,
          { type: 'unique_number_pick', num },
          onBroadcast,
          onFinish
        );
      }, delay);
      room.timers.add(bt);
    }

    const endTimer = setTimeout(() => {
      finalizeUniqueNumber(room, onBroadcast, onFinish);
    }, DURATION_MS);
    room.timers.add(endTimer);
  },

  handleAction(room, playerId, action, onBroadcast, onFinish) {
    if (action.type !== 'unique_number_pick') return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;
    if (internal.picks[playerId] !== undefined) return;

    const num = Math.max(1, Math.min(9, Math.round(Number(action.num) || 1)));
    internal.picks[playerId] = num;

    const state = room.gameState as UniqueNumberState;
    state.submittedIds = Object.keys(internal.picks);
    onBroadcast();

    if (state.submittedIds.length >= room.players.length) {
      const t = setTimeout(() => {
        finalizeUniqueNumber(room, onBroadcast, onFinish);
      }, 450);
      room.timers.add(t);
    }
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
