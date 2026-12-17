import type {
  RoundResultItem,
  StroopColorKey,
  StroopPrompt,
  StroopSpeedState,
} from '../../shared/types';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

const COLOR_MAP: Record<StroopColorKey, string> = {
  red: '빨강',
  blue: '파랑',
  yellow: '노랑',
  green: '초록',
};
const KEYS: StroopColorKey[] = ['red', 'blue', 'yellow', 'green'];
const WORD_TO_KEY: Record<string, StroopColorKey> = {
  빨강: 'red',
  파랑: 'blue',
  노랑: 'yellow',
  초록: 'green',
};

interface StroopInternal {
  prompts: StroopPrompt[];
  progress: Record<string, number>;
  scores: Record<string, { correct: number; wrong: number }>;
  finished: boolean;
}

const DURATION_MS = 12000;
const roomInternals = new WeakMap<ServerRoomContext, StroopInternal>();

function generatePrompts(count: number): StroopPrompt[] {
  const list: StroopPrompt[] = [];
  for (let i = 0; i < count; i++) {
    const wordKey = KEYS[Math.floor(Math.random() * KEYS.length)];
    let colorKey = KEYS[Math.floor(Math.random() * KEYS.length)];
    // 85% mismatch for real Stroop interference
    if (Math.random() < 0.85 && colorKey === wordKey) {
      const others = KEYS.filter((k) => k !== wordKey);
      colorKey = others[Math.floor(Math.random() * others.length)];
    }
    const ask: 'meaning' | 'ink' = Math.random() < 0.5 ? 'ink' : 'meaning';
    list.push({
      word: COLOR_MAP[wordKey],
      colorKey,
      ask,
    });
  }
  return list;
}

function finalizeStroop(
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
      badge: idx === 0 && entry.pts > 0 ? '뇌지컬 천재!' : undefined,
      rank: idx + 1,
    };
  });

  onBroadcast();
  onFinish(results);
}

export const stroopSpeedEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const prompts = generatePrompts(35);
    const progress: Record<string, number> = {};
    const scores: Record<string, { correct: number; wrong: number }> = {};

    for (const p of room.players) {
      progress[p.id] = 0;
      scores[p.id] = { correct: 0, wrong: 0 };
    }

    const internal: StroopInternal = {
      prompts,
      progress,
      scores,
      finished: false,
    };
    roomInternals.set(room, internal);
    room.phaseEndsAt = Date.now() + DURATION_MS;

    const publicState: StroopSpeedState = {
      startedAt: Date.now(),
      durationMs: DURATION_MS,
      prompts,
      scores: { ...scores },
    };
    room.gameState = publicState;
    onBroadcast();

    // Bots answer periodically
    const botInterval = setInterval(() => {
      if (internal.finished) return;
      for (const p of room.players) {
        if (!p.isBot) continue;
        if (Math.random() < 0.72) {
          const idx = internal.progress[p.id] ?? 0;
          const prompt = internal.prompts[idx % internal.prompts.length];
          const correctKey =
            prompt.ask === 'ink'
              ? prompt.colorKey
              : WORD_TO_KEY[prompt.word];
          const choiceKey =
            Math.random() < 0.82
              ? correctKey
              : KEYS.filter((k) => k !== correctKey)[0];
          this.handleAction(
            room,
            p.id,
            { type: 'stroop_answer', promptIndex: idx, choiceKey },
            onBroadcast,
            onFinish
          );
        }
      }
    }, 1050);
    room.intervals.add(botInterval);

    const endTimer = setTimeout(() => {
      finalizeStroop(room, onBroadcast, onFinish);
    }, DURATION_MS);
    room.timers.add(endTimer);
  },

  handleAction(room, playerId, action, onBroadcast) {
    if (action.type !== 'stroop_answer') return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;

    const curIdx = internal.progress[playerId] ?? 0;
    if (action.promptIndex !== curIdx) return;

    const prompt = internal.prompts[curIdx % internal.prompts.length];
    const expected =
      prompt.ask === 'ink' ? prompt.colorKey : WORD_TO_KEY[prompt.word];

    const sc = internal.scores[playerId] ?? { correct: 0, wrong: 0 };
    if (action.choiceKey === expected) {
      sc.correct += 1;
    } else {
      sc.wrong += 1;
    }
    internal.scores[playerId] = sc;
    internal.progress[playerId] = curIdx + 1;

    (room.gameState as StroopSpeedState).scores = { ...internal.scores };
    onBroadcast();
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
