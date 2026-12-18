import type { RoundResultItem, TriviaQuizState } from '../../shared/types';
import {
  TRIVIA_QUESTIONS,
  type TriviaQuestionItem,
} from '../data/triviaQuestions';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface TriviaInternal {
  question: TriviaQuestionItem;
  qStartedAt: number;
  answers: Record<string, { index: number; ms: number }>;
  revealing: boolean;
  finished: boolean;
}

const DIFF_POINTS: Record<'easy' | 'normal' | 'hard', number> = {
  easy: 100,
  normal: 150,
  hard: 220,
};

const TIER_BY_SUBROUND: Array<'easy' | 'normal' | 'hard'> = [
  'easy',
  'normal',
  'hard',
];

const Q_DURATION_MS = 9000;
const roomInternals = new WeakMap<ServerRoomContext, TriviaInternal>();

function pickQuestionForTier(
  room: ServerRoomContext,
  tier: 'easy' | 'normal' | 'hard'
): TriviaQuestionItem {
  const unused = TRIVIA_QUESTIONS.filter(
    (q) => q.difficulty === tier && !room.usedQuestionIds.has(q.id)
  );
  const pool =
    unused.length > 0
      ? unused
      : TRIVIA_QUESTIONS.filter((q) => q.difficulty === tier);
  const picked = pool[Math.floor(Math.random() * pool.length)];
  room.usedQuestionIds.add(picked.id);
  return picked;
}

function revealAndFinish(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished || internal.revealing) return;
  internal.revealing = true;

  const q = internal.question;
  const basePts = DIFF_POINTS[q.difficulty];
  const roundScores: Record<string, number> = {};

  for (const p of room.players) {
    const ans = internal.answers[p.id];
    if (ans && ans.index === q.correctIndex) {
      const speedBonus = Math.max(
        0,
        Math.round(40 * (1 - ans.ms / Q_DURATION_MS))
      );
      roundScores[p.id] = basePts + speedBonus;
    } else {
      roundScores[p.id] = 0;
    }
  }

  const state = room.gameState as TriviaQuizState;
  state.correctIndex = q.correctIndex;
  state.scores = roundScores;
  onBroadcast();

  const finishTimer = setTimeout(() => {
    if (internal.finished) return;
    internal.finished = true;

    const sorted = [...room.players].sort(
      (a, b) => (roundScores[b.id] ?? 0) - (roundScores[a.id] ?? 0)
    );

    const results: RoundResultItem[] = sorted.map((p, idx) => {
      const pts = roundScores[p.id] ?? 0;
      const ans = internal.answers[p.id];
      const isCorrect = ans && ans.index === q.correctIndex;
      return {
        playerId: p.id,
        delta: pts,
        detail: isCorrect
          ? `정답! (${(ans.ms / 1000).toFixed(1)}초)`
          : ans
            ? `오답! (정답: ${q.options[q.correctIndex]})`
            : `시간 초과! (정답: ${q.options[q.correctIndex]})`,
        badge: isCorrect && idx === 0 ? '번개 정답!' : undefined,
        rank: idx + 1,
      };
    });

    onFinish(results);
  }, 1400);
  room.timers.add(finishTimer);
}

export const triviaQuizEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const tier = TIER_BY_SUBROUND[room.subRound % TIER_BY_SUBROUND.length];
    const q = pickQuestionForTier(room, tier);

    const internal: TriviaInternal = {
      question: q,
      qStartedAt: Date.now(),
      answers: {},
      revealing: false,
      finished: false,
    };
    roomInternals.set(room, internal);
    room.phaseEndsAt = internal.qStartedAt + Q_DURATION_MS;

    const scores: Record<string, number> = {};
    for (const p of room.players) scores[p.id] = 0;

    const state: TriviaQuizState = {
      questionIndex: room.subRound,
      totalQuestions: 3,
      difficulty: q.difficulty,
      points: DIFF_POINTS[q.difficulty],
      question: q.question,
      options: q.options,
      submittedIds: [],
      scores,
    };
    room.gameState = state;
    onBroadcast();

    const botAccuracy =
      q.difficulty === 'easy' ? 0.85 : q.difficulty === 'normal' ? 0.65 : 0.4;

    for (const p of room.players) {
      if (!p.isBot) continue;
      const delay = 1400 + Math.floor(Math.random() * 4200);
      const bt = setTimeout(() => {
        if (internal.finished || internal.revealing) return;
        const isCorrect = Math.random() < botAccuracy;
        const wrongIndices = [0, 1, 2, 3].filter((i) => i !== q.correctIndex);
        const chosen = isCorrect
          ? q.correctIndex
          : wrongIndices[Math.floor(Math.random() * wrongIndices.length)];

        this.handleAction(
          room,
          p.id,
          { type: 'trivia_answer', index: chosen },
          onBroadcast,
          onFinish
        );
      }, delay);
      room.timers.add(bt);
    }

    const endQTimer = setTimeout(() => {
      revealAndFinish(room, onBroadcast, onFinish);
    }, Q_DURATION_MS);
    room.timers.add(endQTimer);
  },

  handleAction(room, playerId, action, onBroadcast, onFinish) {
    if (action.type !== 'trivia_answer') return;
    if (typeof action.index !== 'number' || !Number.isFinite(action.index)) return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished || internal.revealing) return;
    if (internal.answers[playerId]) return;

    internal.answers[playerId] = {
      index: action.index,
      ms: Date.now() - internal.qStartedAt,
    };

    const state = room.gameState as TriviaQuizState;
    state.submittedIds = Object.keys(internal.answers);
    onBroadcast();

    if (state.submittedIds.length >= room.players.length) {
      const t = setTimeout(() => {
        revealAndFinish(room, onBroadcast, onFinish);
      }, 350);
      room.timers.add(t);
    }
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
