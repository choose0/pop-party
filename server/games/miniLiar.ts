import type { MiniLiarState, RoundResultItem } from '../../shared/types';
import { LIAR_PAIRS, type LiarPair } from '../data/liarWords';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface LiarInternal {
  pair: LiarPair;
  liarId: string;
  stage: 'hint' | 'vote' | 'done';
  words: Record<string, string>;
  hints: Record<string, string>;
  votes: Record<string, string>;
  finished: boolean;
}

const HINT_MS = 12000;
const VOTE_MS = 10000;
const roomInternals = new WeakMap<ServerRoomContext, LiarInternal>();

function pickPair(room: ServerRoomContext): LiarPair {
  const unused = LIAR_PAIRS.filter((p) => !room.usedQuestionIds.has(p.id));
  const pool = unused.length > 0 ? unused : LIAR_PAIRS;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  room.usedQuestionIds.add(picked.id);
  return picked;
}

function startVoteStage(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished || internal.stage !== 'hint') return;

  for (const p of room.players) {
    if (!internal.hints[p.id]) {
      internal.hints[p.id] = '(힌트 미입력)';
    }
  }

  internal.stage = 'vote';
  room.phaseEndsAt = Date.now() + VOTE_MS;

  const state = room.gameState as MiniLiarState;
  state.stage = 'vote';
  state.hints = { ...internal.hints };
  onBroadcast();

  // Bots vote
  for (const p of room.players) {
    if (!p.isBot) continue;
    const delay = 1400 + Math.floor(Math.random() * 3200);
    const bt = setTimeout(() => {
      if (internal.finished || internal.stage !== 'vote') return;
      const candidates = room.players.filter((x) => x.id !== p.id);
      if (candidates.length === 0) return;
      // Slight bias toward voting the actual liar if bot is citizen
      const target =
        p.id !== internal.liarId && Math.random() < 0.45
          ? room.players.find((x) => x.id === internal.liarId) ?? candidates[0]
          : candidates[Math.floor(Math.random() * candidates.length)];

      miniLiarEngine.handleAction(
        room,
        p.id,
        { type: 'liar_vote', targetId: target.id },
        onBroadcast,
        onFinish
      );
    }, delay);
    room.timers.add(bt);
  }

  const voteTimer = setTimeout(() => {
    finalizeLiar(room, onBroadcast, onFinish);
  }, VOTE_MS);
  room.timers.add(voteTimer);
}

function finalizeLiar(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  internal.finished = true;
  internal.stage = 'done';

  const state = room.gameState as MiniLiarState;
  state.stage = 'done';
  state.liarId = internal.liarId;

  // Tally votes
  const voteCounts: Record<string, number> = {};
  for (const targetId of Object.values(internal.votes)) {
    voteCounts[targetId] = (voteCounts[targetId] ?? 0) + 1;
  }
  const maxVotes = Math.max(0, ...Object.values(voteCounts));
  const liarVotes = voteCounts[internal.liarId] ?? 0;
  const liarCaught = maxVotes > 0 && liarVotes === maxVotes;

  const results: RoundResultItem[] = room.players
    .map((p) => {
      const isLiar = p.id === internal.liarId;
      if (isLiar) {
        return {
          playerId: p.id,
          delta: liarCaught ? 20 : 220,
          detail: liarCaught
            ? `라이어 검거됨! (제시어: ${internal.pair.liar})`
            : `라이어 생존 성공! (제시어: ${internal.pair.liar})`,
          badge: liarCaught ? '들켰다!' : '완벽한 연기!',
          rank: 1,
        };
      }
      const votedForLiar = internal.votes[p.id] === internal.liarId;
      return {
        playerId: p.id,
        delta: liarCaught && votedForLiar ? 180 : votedForLiar ? 80 : 20,
        detail: votedForLiar
          ? `라이어 지목 적중! (시민어: ${internal.pair.citizen})`
          : `엉뚱한 사람 지목 (시민어: ${internal.pair.citizen})`,
        badge: liarCaught && votedForLiar ? '명탐정!' : undefined,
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

export const miniLiarEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const pair = pickPair(room);
    const liar = room.players[Math.floor(Math.random() * room.players.length)];
    const words: Record<string, string> = {};
    for (const p of room.players) {
      words[p.id] = p.id === liar.id ? pair.liar : pair.citizen;
    }

    const internal: LiarInternal = {
      pair,
      liarId: liar.id,
      stage: 'hint',
      words,
      hints: {},
      votes: {},
      finished: false,
    };
    roomInternals.set(room, internal);
    room.phaseEndsAt = Date.now() + HINT_MS;

    const publicState: MiniLiarState = {
      stage: 'hint',
      words,
      hints: {},
      votedIds: [],
    };
    room.gameState = publicState;
    onBroadcast();

    for (const p of room.players) {
      if (!p.isBot) continue;
      const delay = 1500 + Math.floor(Math.random() * 3500);
      const bt = setTimeout(() => {
        if (internal.finished || internal.stage !== 'hint') return;
        const pool = p.id === liar.id ? pair.liarHints : pair.citizenHints;
        const text = pool[Math.floor(Math.random() * pool.length)];
        this.handleAction(
          room,
          p.id,
          { type: 'liar_hint', text },
          onBroadcast,
          onFinish
        );
      }, delay);
      room.timers.add(bt);
    }

    const hintTimer = setTimeout(() => {
      startVoteStage(room, onBroadcast, onFinish);
    }, HINT_MS);
    room.timers.add(hintTimer);
  },

  handleAction(room, playerId, action, onBroadcast, onFinish) {
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;

    if (action.type === 'liar_hint' && internal.stage === 'hint') {
      if (internal.hints[playerId]) return;
      const clean = (action.text || '').trim().slice(0, 24) || '비밀~';
      internal.hints[playerId] = clean;
      (room.gameState as MiniLiarState).hints = { ...internal.hints };
      onBroadcast();

      if (Object.keys(internal.hints).length >= room.players.length) {
        const t = setTimeout(() => {
          startVoteStage(room, onBroadcast, onFinish);
        }, 400);
        room.timers.add(t);
      }
      return;
    }

    if (action.type === 'liar_vote' && internal.stage === 'vote') {
      if (internal.votes[playerId]) return;
      if (action.targetId === playerId) return;
      internal.votes[playerId] = action.targetId;
      (room.gameState as MiniLiarState).votedIds = Object.keys(internal.votes);
      onBroadcast();

      if (Object.keys(internal.votes).length >= room.players.length) {
        const t = setTimeout(() => {
          finalizeLiar(room, onBroadcast, onFinish);
        }, 400);
        room.timers.add(t);
      }
    }
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
