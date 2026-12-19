import type {
  QuickDrawState,
  QuickDrawStroke,
  RoundResultItem,
} from '../../shared/types';
import { DRAW_WORDS } from '../data/drawWords';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface QuickDrawInternal {
  drawerId: string;
  secretWord: string;
  strokes: QuickDrawStroke[];
  guesses: Record<string, { word: string; ms: number }>;
  startedAt: number;
  finished: boolean;
}

const DURATION_MS = 16000;
const roomInternals = new WeakMap<ServerRoomContext, QuickDrawInternal>();

function finalizeQuickDraw(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  internal.finished = true;

  const guesserEntries = room.players
    .filter((p) => p.id !== internal.drawerId)
    .map((p) => {
      const g = internal.guesses[p.id];
      const correct = g?.word === internal.secretWord;
      return { p, g, correct };
    })
    .sort((a, b) => {
      if (a.correct && !b.correct) return -1;
      if (!a.correct && b.correct) return 1;
      return (a.g?.ms ?? 99999) - (b.g?.ms ?? 99999);
    });

  const correctCount = guesserEntries.filter((e) => e.correct).length;
  const guessPoints = [200, 150, 110, 80];
  let hitIdx = 0;

  const results: RoundResultItem[] = [];
  for (const entry of guesserEntries) {
    if (entry.correct) {
      const delta = guessPoints[hitIdx] ?? 60;
      const curHit = hitIdx;
      hitIdx += 1;
      results.push({
        playerId: entry.p.id,
        delta,
        detail: `"${internal.secretWord}" 정답! (${(entry.g.ms / 1000).toFixed(1)}초)`,
        badge: curHit === 0 ? '매의 눈!' : undefined,
        rank: 1,
      });
    } else {
      results.push({
        playerId: entry.p.id,
        delta: 0,
        detail: entry.g ? `오답 ("${entry.g.word}")` : `시간 초과! (정답: ${internal.secretWord})`,
        rank: 99,
      });
    }
  }

  const drawer = room.players.find((p) => p.id === internal.drawerId);
  if (drawer) {
    const drawerDelta = Math.min(220, correctCount * 75);
    results.push({
      playerId: drawer.id,
      delta: drawerDelta,
      detail: `출제자 ("${internal.secretWord}" / ${correctCount}명 맞춤)`,
      badge: correctCount > 0 ? '피카소!' : '추상화가',
      rank: 1,
    });
  }

  results.sort((a, b) => b.delta - a.delta);
  results.forEach((r, i) => {
    r.rank = i + 1;
  });

  onBroadcast();
  onFinish(results);
}

export const quickDrawEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const humans = room.players.filter((p) => !p.isBot && p.connected);
    const drawerPool =
      humans.length > 0
        ? humans
        : room.players.filter((p) => p.connected).length > 0
          ? room.players.filter((p) => p.connected)
          : room.players;

    // 한 게임(3R) 시작 시 이전 출제자 기록 초기화
    const usedPrefix = 'qd_drawer:';
    if (room.subRound === 0) {
      for (const k of Array.from(room.usedQuestionIds)) {
        if (k.startsWith(usedPrefix)) room.usedQuestionIds.delete(k);
      }
    }
    let candidates = drawerPool.filter(
      (p) => !room.usedQuestionIds.has(`${usedPrefix}${p.id}`)
    );
    if (candidates.length === 0) {
      for (const k of Array.from(room.usedQuestionIds)) {
        if (k.startsWith(usedPrefix)) room.usedQuestionIds.delete(k);
      }
      candidates = drawerPool;
    }
    const drawer = candidates[Math.floor(Math.random() * candidates.length)];
    room.usedQuestionIds.add(`${usedPrefix}${drawer.id}`);

    const picked = DRAW_WORDS[Math.floor(Math.random() * DRAW_WORDS.length)];
    const decoys = DRAW_WORDS.filter((w) => w.word !== picked.word)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((w) => w.word);
    const options = [picked.word, ...decoys].sort(() => Math.random() - 0.5);

    const startedAt = Date.now();
    const internal: QuickDrawInternal = {
      drawerId: drawer.id,
      secretWord: picked.word,
      strokes: [],
      guesses: {},
      startedAt,
      finished: false,
    };
    roomInternals.set(room, internal);
    room.phaseEndsAt = startedAt + DURATION_MS;

    const publicState: QuickDrawState = {
      drawerId: drawer.id,
      secretWord: picked.word,
      options,
      strokes: [],
      guessedIds: [],
      correctIds: [],
    };
    room.gameState = publicState;
    onBroadcast();

    // If bot is drawer, draw strokes sequentially
    if (drawer.isBot) {
      picked.botStrokes.forEach((st, idx) => {
        const bt = setTimeout(() => {
          if (internal.finished) return;
          internal.strokes.push(st);
          (room.gameState as QuickDrawState).strokes = [...internal.strokes];
          onBroadcast();
        }, 900 + idx * 1400);
        room.timers.add(bt);
      });
    }

    // Bots guess after a realistic delay
    for (const p of room.players) {
      if (!p.isBot || p.id === drawer.id) continue;
      const delay = 4500 + Math.floor(Math.random() * 5500);
      const bt = setTimeout(() => {
        if (internal.finished) return;
        const guessWord =
          Math.random() < 0.72
            ? picked.word
            : decoys[Math.floor(Math.random() * decoys.length)];
        this.handleAction(
          room,
          p.id,
          { type: 'draw_guess', word: guessWord },
          onBroadcast,
          onFinish
        );
      }, delay);
      room.timers.add(bt);
    }

    const endTimer = setTimeout(() => {
      finalizeQuickDraw(room, onBroadcast, onFinish);
    }, DURATION_MS);
    room.timers.add(endTimer);
  },

  handleAction(room, playerId, action, onBroadcast, onFinish) {
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;

    const state = room.gameState as QuickDrawState;

    if (action.type === 'draw_stroke' && playerId === internal.drawerId) {
      if (!Array.isArray(action.points)) return;
      const safePoints = action.points
        .filter(
          (pt): pt is [number, number] =>
            Array.isArray(pt) &&
            pt.length >= 2 &&
            typeof pt[0] === 'number' &&
            Number.isFinite(pt[0]) &&
            typeof pt[1] === 'number' &&
            Number.isFinite(pt[1])
        )
        .slice(0, 120);
      const safeColor =
        typeof action.color === 'string' ? action.color : '#1A1A2E';
      if (safePoints.length > 0) {
        internal.strokes.push({
          points: safePoints,
          color: safeColor,
        });
        state.strokes = [...internal.strokes];
        onBroadcast();
      }
      return;
    }

    if (action.type === 'draw_clear' && playerId === internal.drawerId) {
      internal.strokes = [];
      state.strokes = [];
      onBroadcast();
      return;
    }

    if (action.type === 'draw_guess' && playerId !== internal.drawerId) {
      if (typeof action.word !== 'string') return;
      if (internal.guesses[playerId]) return;
      internal.guesses[playerId] = {
        word: action.word,
        ms: Date.now() - internal.startedAt,
      };
      state.guessedIds = Object.keys(internal.guesses);
      state.correctIds = Object.entries(internal.guesses)
        .filter(([, g]) => g.word === internal.secretWord)
        .map(([id]) => id);
      onBroadcast();

      const totalGuessers = room.players.length - 1;
      if (state.guessedIds.length >= totalGuessers) {
        const t = setTimeout(() => {
          finalizeQuickDraw(room, onBroadcast, onFinish);
        }, 450);
        room.timers.add(t);
      }
    }
  },

  onPlayerLeave(room, playerId, onBroadcast, onFinish) {
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;

    // 출제자가 나가면 즉시 라운드 종료
    if (playerId === internal.drawerId) {
      finalizeQuickDraw(room, onBroadcast, onFinish);
      return;
    }

    const remainingGuessers = room.players.filter(
      (p) => p.id !== internal.drawerId && p.connected
    );
    const allAnswered =
      remainingGuessers.length === 0 ||
      remainingGuessers.every((p) => Boolean(internal.guesses[p.id]));
    if (allAnswered) {
      finalizeQuickDraw(room, onBroadcast, onFinish);
    }
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
