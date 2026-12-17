import type {
  MathComparePrompt,
  MathCompareState,
  RoundResultItem,
} from '../../shared/types';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface MathInternal {
  prompts: MathComparePrompt[];
  progress: Record<string, number>;
  scores: Record<string, { correct: number; wrong: number }>;
  finished: boolean;
}

const DURATION_MS = 12000;
const roomInternals = new WeakMap<ServerRoomContext, MathInternal>();

function makeExpr(): { text: string; val: number } {
  const kind = Math.floor(Math.random() * 3);
  if (kind === 0) {
    const a = 3 + Math.floor(Math.random() * 11);
    const b = 2 + Math.floor(Math.random() * 8);
    return { text: `${a} × ${b}`, val: a * b };
  }
  if (kind === 1) {
    const a = 12 + Math.floor(Math.random() * 35);
    const b = 5 + Math.floor(Math.random() * 25);
    return { text: `${a} + ${b}`, val: a + b };
  }
  const a = 25 + Math.floor(Math.random() * 45);
  const b = 4 + Math.floor(Math.random() * 20);
  return { text: `${a} - ${b}`, val: a - b };
}

function generatePrompts(count: number): MathComparePrompt[] {
  const list: MathComparePrompt[] = [];
  for (let i = 0; i < count; i++) {
    const L = makeExpr();
    let R = makeExpr();
    // Ensure ~18% equal cases, otherwise clear difference
    if (Math.random() < 0.18) {
      const a = 2 + Math.floor(Math.random() * 8);
      const offset = L.val - a;
      if (offset >= 0) {
        R = { text: `${a} + ${offset}`, val: L.val };
      }
    }
    const answer: 'left' | 'equal' | 'right' =
      L.val > R.val ? 'left' : L.val < R.val ? 'right' : 'equal';
    list.push({ left: L.text, right: R.text, answer });
  }
  return list;
}

function finalizeMath(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  internal.finished = true;

  const computed = room.players
    .map((p) => {
      const sc = internal.scores[p.id] ?? { correct: 0, wrong: 0 };
      const pts = Math.max(0, sc.correct * 25 - sc.wrong * 15);
      return { p, sc, pts };
    })
    .sort((a, b) => b.pts - a.pts);

  const results: RoundResultItem[] = computed.map((entry, idx) => {
    const bonus = idx === 0 && entry.pts > 0 ? 40 : 0;
    return {
      playerId: entry.p.id,
      delta: entry.pts + bonus,
      detail: `정답 ${entry.sc.correct}개 / 실수 ${entry.sc.wrong}개`,
      badge: idx === 0 && entry.pts > 0 ? '암산왕!' : undefined,
      rank: idx + 1,
    };
  });

  onBroadcast();
  onFinish(results);
}

export const mathCompareEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const prompts = generatePrompts(35);
    const progress: Record<string, number> = {};
    const scores: Record<string, { correct: number; wrong: number }> = {};

    for (const p of room.players) {
      progress[p.id] = 0;
      scores[p.id] = { correct: 0, wrong: 0 };
    }

    const internal: MathInternal = {
      prompts,
      progress,
      scores,
      finished: false,
    };
    roomInternals.set(room, internal);
    room.phaseEndsAt = Date.now() + DURATION_MS;

    const publicState: MathCompareState = {
      startedAt: Date.now(),
      durationMs: DURATION_MS,
      prompts,
      scores: { ...scores },
    };
    room.gameState = publicState;
    onBroadcast();

    const botInterval = setInterval(() => {
      if (internal.finished) return;
      for (const p of room.players) {
        if (!p.isBot) continue;
        if (Math.random() < 0.7) {
          const idx = internal.progress[p.id] ?? 0;
          const prompt = internal.prompts[idx % internal.prompts.length];
          const choices: Array<'left' | 'equal' | 'right'> = [
            'left',
            'equal',
            'right',
          ];
          const choice =
            Math.random() < 0.8
              ? prompt.answer
              : choices.filter((c) => c !== prompt.answer)[0];
          this.handleAction(
            room,
            p.id,
            { type: 'math_answer', promptIndex: idx, choice },
            onBroadcast,
            onFinish
          );
        }
      }
    }, 1250);
    room.intervals.add(botInterval);

    const endTimer = setTimeout(() => {
      finalizeMath(room, onBroadcast, onFinish);
    }, DURATION_MS);
    room.timers.add(endTimer);
  },

  handleAction(room, playerId, action, onBroadcast) {
    if (action.type !== 'math_answer') return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;

    const curIdx = internal.progress[playerId] ?? 0;
    if (action.promptIndex !== curIdx) return;

    const prompt = internal.prompts[curIdx % internal.prompts.length];
    const sc = internal.scores[playerId] ?? { correct: 0, wrong: 0 };
    if (action.choice === prompt.answer) {
      sc.correct += 1;
    } else {
      sc.wrong += 1;
    }
    internal.scores[playerId] = sc;
    internal.progress[playerId] = curIdx + 1;

    (room.gameState as MathCompareState).scores = { ...internal.scores };
    onBroadcast();
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
