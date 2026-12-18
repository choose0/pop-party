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
  turnOrder: string[];
  turnIndex: number;
  hints: Array<{ playerId: string; text: string }>;
  votes: Record<string, string>;
  turnTimer: ReturnType<typeof setTimeout> | null;
  finished: boolean;
}

const TURN_MS = 10000;
const VOTE_MS = 12000;
const roomInternals = new WeakMap<ServerRoomContext, LiarInternal>();

function pickPair(room: ServerRoomContext): LiarPair {
  const unused = LIAR_PAIRS.filter((p) => !room.usedQuestionIds.has(p.id));
  const pool = unused.length > 0 ? unused : LIAR_PAIRS;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  room.usedQuestionIds.add(picked.id);
  return picked;
}

function startHintTurn(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished || internal.stage !== 'hint') return;

  if (internal.turnTimer) {
    clearTimeout(internal.turnTimer);
    internal.turnTimer = null;
  }

  if (internal.turnIndex >= internal.turnOrder.length) {
    startVoteStage(room, onBroadcast, onFinish);
    return;
  }

  const currentId = internal.turnOrder[internal.turnIndex];
  const turnEndsAt = Date.now() + TURN_MS;
  room.phaseEndsAt = turnEndsAt;

  const state = room.gameState as MiniLiarState;
  state.currentTurnId = currentId;
  state.turnEndsAt = turnEndsAt;
  state.hints = [...internal.hints];
  onBroadcast();

  const speaker = room.players.find((p) => p.id === currentId);
  if (speaker?.isBot) {
    const delay = 1400 + Math.floor(Math.random() * 1400);
    const bt = setTimeout(() => {
      if (internal.finished || internal.stage !== 'hint') return;
      const pool =
        currentId === internal.liarId
          ? internal.pair.liarHints
          : internal.pair.citizenHints;
      const unusedHints = pool.filter(
        (h) => !internal.hints.some((existing) => existing.text === h)
      );
      const candidates = unusedHints.length > 0 ? unusedHints : pool;
      const text = candidates[Math.floor(Math.random() * candidates.length)];
      miniLiarEngine.handleAction(
        room,
        currentId,
        { type: 'liar_hint', text },
        onBroadcast,
        onFinish
      );
    }, delay);
    room.timers.add(bt);
  }

  internal.turnTimer = setTimeout(() => {
    if (internal.finished || internal.stage !== 'hint') return;
    internal.hints.push({ playerId: currentId, text: '(시간 초과)' });
    internal.turnIndex += 1;
    startHintTurn(room, onBroadcast, onFinish);
  }, TURN_MS);
  room.timers.add(internal.turnTimer);
}

function startVoteStage(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished || internal.stage !== 'hint') return;

  if (internal.turnTimer) {
    clearTimeout(internal.turnTimer);
    internal.turnTimer = null;
  }

  internal.stage = 'vote';
  room.phaseEndsAt = Date.now() + VOTE_MS;

  const state = room.gameState as MiniLiarState;
  state.stage = 'vote';
  state.currentTurnId = null;
  state.turnEndsAt = null;
  state.hints = [...internal.hints];
  onBroadcast();

  for (const p of room.players) {
    if (!p.isBot) continue;
    const delay = 1400 + Math.floor(Math.random() * 3200);
    const bt = setTimeout(() => {
      if (internal.finished || internal.stage !== 'vote') return;
      const candidates = room.players.filter((x) => x.id !== p.id);
      if (candidates.length === 0) return;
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
  if (internal.turnTimer) {
    clearTimeout(internal.turnTimer);
    internal.turnTimer = null;
  }

  const state = room.gameState as MiniLiarState;
  state.stage = 'done';
  state.liarId = internal.liarId;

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

    // Randomize speaking order
    const turnOrder = room.players.map((p) => p.id);
    for (let i = turnOrder.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [turnOrder[i], turnOrder[j]] = [turnOrder[j], turnOrder[i]];
    }

    const internal: LiarInternal = {
      pair,
      liarId: liar.id,
      stage: 'hint',
      words,
      turnOrder,
      turnIndex: 0,
      hints: [],
      votes: {},
      turnTimer: null,
      finished: false,
    };
    roomInternals.set(room, internal);

    const publicState: MiniLiarState = {
      stage: 'hint',
      words,
      turnOrder,
      currentTurnId: turnOrder[0] ?? null,
      turnEndsAt: Date.now() + TURN_MS,
      hints: [],
      votedIds: [],
    };
    room.gameState = publicState;
    startHintTurn(room, onBroadcast, onFinish);
  },

  handleAction(room, playerId, action, onBroadcast, onFinish) {
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;

    if (action.type === 'liar_hint' && internal.stage === 'hint') {
      if (typeof action.text !== 'string') return;
      const currentId = internal.turnOrder[internal.turnIndex];
      if (playerId !== currentId) return;
      const clean = action.text.trim().slice(0, 24) || '비밀~';
      internal.hints.push({ playerId, text: clean });
      internal.turnIndex += 1;
      startHintTurn(room, onBroadcast, onFinish);
      return;
    }

    if (action.type === 'liar_vote' && internal.stage === 'vote') {
      if (typeof action.targetId !== 'string') return;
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

  onPlayerLeave(room, playerId, onBroadcast, onFinish) {
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;

    // 라이어가 나가면 즉시 라운드 종료
    if (playerId === internal.liarId) {
      finalizeLiar(room, onBroadcast, onFinish);
      return;
    }

    if (internal.stage === 'hint') {
      const idx = internal.turnOrder.indexOf(playerId);
      if (idx === -1) return;
      const wasCurrentTurn = idx === internal.turnIndex;
      internal.turnOrder.splice(idx, 1);
      if (idx < internal.turnIndex) {
        internal.turnIndex = Math.max(0, internal.turnIndex - 1);
      }
      (room.gameState as MiniLiarState).turnOrder = [...internal.turnOrder];
      if (wasCurrentTurn) {
        startHintTurn(room, onBroadcast, onFinish);
      } else {
        onBroadcast();
      }
      return;
    }

    if (internal.stage === 'vote') {
      const activeCount = room.players.filter((p) => p.connected).length;
      const votedActiveCount = room.players.filter(
        (p) => p.connected && Boolean(internal.votes[p.id])
      ).length;
      if (activeCount > 0 && votedActiveCount >= activeCount) {
        finalizeLiar(room, onBroadcast, onFinish);
      }
    }
  },

  cleanup(room) {
    const internal = roomInternals.get(room);
    if (internal?.turnTimer) clearTimeout(internal.turnTimer);
    roomInternals.delete(room);
  },
};
