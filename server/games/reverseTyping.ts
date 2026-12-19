import type {
  ReverseTypingState,
  RoundResultItem,
} from '../../shared/types';
import {
  REVERSE_TYPING_WORDS,
  type ReverseTypingItem,
} from '../data/typingPrompts';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface ReverseInternal {
  item: ReverseTypingItem;
  expected: string;
  phase: 'memorize' | 'blank' | 'input';
  solvedOrder: Array<{ playerId: string; ms: number }>;
  inputStartedAt: number;
  finished: boolean;
}

const MEMORIZE_MS = 2500;
const BLANK_MS = 700;
const INPUT_MS = 12000;
const roomInternals = new WeakMap<ServerRoomContext, ReverseInternal>();

function pickWord(room: ServerRoomContext): ReverseTypingItem {
  const unused = REVERSE_TYPING_WORDS.filter(
    (w) => !room.usedQuestionIds.has(w.id)
  );
  const pool = unused.length > 0 ? unused : REVERSE_TYPING_WORDS;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  room.usedQuestionIds.add(picked.id);
  return picked;
}

function finalizeReverse(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  internal.finished = true;

  const rankPoints = [200, 150, 110, 80, 60];
  const results: RoundResultItem[] = [];

  internal.solvedOrder.forEach((entry, idx) => {
    results.push({
      playerId: entry.playerId,
      delta: rankPoints[idx] ?? 50,
      detail: `${idx + 1}등 성공! (${(entry.ms / 1000).toFixed(1)}초)`,
      badge: idx === 0 ? '거꾸로 장인!' : undefined,
      rank: idx + 1,
    });
  });

  for (const p of room.players) {
    if (internal.solvedOrder.some((s) => s.playerId === p.id)) continue;
    results.push({
      playerId: p.id,
      delta: 0,
      detail: `시간 초과! (정답: ${internal.expected})`,
      rank: results.length + 1,
    });
  }

  onBroadcast();
  onFinish(results);
}

export const reverseTypingEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const item = pickWord(room);
    const expected = [...item.word].reverse().join('');
    const now = Date.now();
    const internal: ReverseInternal = {
      item,
      expected,
      phase: 'memorize',
      solvedOrder: [],
      inputStartedAt: now + MEMORIZE_MS + BLANK_MS,
      finished: false,
    };
    roomInternals.set(room, internal);
    // 보기 단계 카운트다운
    room.phaseEndsAt = now + MEMORIZE_MS;

    const publicState: ReverseTypingState = {
      phase: 'memorize',
      word: item.word,
      hint: item.hint,
      solvedOrder: [],
    };
    room.gameState = publicState;
    onBroadcast();

    // 1) 보기 시간 종료 -> 단어를 숨기고 잠깐 텀을 둠
    const blankTimer = setTimeout(() => {
      if (internal.finished) return;
      internal.phase = 'blank';
      room.phaseEndsAt = Date.now() + BLANK_MS;
      const st = room.gameState as ReverseTypingState;
      st.phase = 'blank';
      st.word = null;
      onBroadcast();
    }, MEMORIZE_MS);
    room.timers.add(blankTimer);

    // 2) 잠깐의 텀 이후 -> 입력 단계 시작
    const inputTimer = setTimeout(() => {
      if (internal.finished) return;
      internal.phase = 'input';
      internal.inputStartedAt = Date.now();
      room.phaseEndsAt = internal.inputStartedAt + INPUT_MS;
      const st = room.gameState as ReverseTypingState;
      st.phase = 'input';
      st.word = null;
      onBroadcast();

      // 봇 응답은 입력 단계 시작 이후에만 예약
      for (const p of room.players) {
        if (!p.isBot) continue;
        if (Math.random() < 0.72) {
          const delay = 2600 + Math.floor(Math.random() * 6200);
          const bt = setTimeout(() => {
            if (internal.finished) return;
            this.handleAction(
              room,
              p.id,
              { type: 'reverse_typing_guess', text: expected },
              onBroadcast,
              onFinish
            );
          }, delay);
          room.timers.add(bt);
        }
      }
    }, MEMORIZE_MS + BLANK_MS);
    room.timers.add(inputTimer);

    const endTimer = setTimeout(() => {
      finalizeReverse(room, onBroadcast, onFinish);
    }, MEMORIZE_MS + BLANK_MS + INPUT_MS);
    room.timers.add(endTimer);
  },

  handleAction(room, playerId, action, onBroadcast, onFinish) {
    if (action.type !== 'reverse_typing_guess') return;
    if (typeof action.text !== 'string') return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;
    // 단어를 보여주는 동안과 대기 텀에는 입력 차단
    if (internal.phase !== 'input') return;
    if (internal.solvedOrder.some((s) => s.playerId === playerId)) return;

    const cleaned = action.text.replace(/\s+/g, '').trim();
    if (cleaned !== internal.expected) return;

    internal.solvedOrder.push({
      playerId,
      ms: Date.now() - internal.inputStartedAt,
    });
    const state = room.gameState as ReverseTypingState;
    state.solvedOrder = internal.solvedOrder.map((s) => s.playerId);
    onBroadcast();

    const activeCount = room.players.filter((p) => p.connected).length;
    if (internal.solvedOrder.length >= activeCount) {
      const t = setTimeout(() => {
        finalizeReverse(room, onBroadcast, onFinish);
      }, 450);
      room.timers.add(t);
    }
  },

  onPlayerLeave(room, _playerId, onBroadcast, onFinish) {
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;
    const activePlayers = room.players.filter((p) => p.connected);
    if (
      activePlayers.length > 0 &&
      activePlayers.every((p) =>
        internal.solvedOrder.some((s) => s.playerId === p.id)
      )
    ) {
      finalizeReverse(room, onBroadcast, onFinish);
    }
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
