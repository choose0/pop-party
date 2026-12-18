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
  solvedOrder: Array<{ playerId: string; ms: number }>;
  startedAt: number;
  finished: boolean;
}

const DURATION_MS = 15000;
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
    const startedAt = Date.now();
    const internal: ReverseInternal = {
      item,
      expected,
      solvedOrder: [],
      startedAt,
      finished: false,
    };
    roomInternals.set(room, internal);
    room.phaseEndsAt = startedAt + DURATION_MS;

    const publicState: ReverseTypingState = {
      word: item.word,
      hint: item.hint,
      solvedOrder: [],
    };
    room.gameState = publicState;
    onBroadcast();

    // 봇 응답 예약
    for (const p of room.players) {
      if (!p.isBot) continue;
      if (Math.random() < 0.72) {
        const delay = 4200 + Math.floor(Math.random() * 6800);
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

    const endTimer = setTimeout(() => {
      finalizeReverse(room, onBroadcast, onFinish);
    }, DURATION_MS);
    room.timers.add(endTimer);
  },

  handleAction(room, playerId, action, onBroadcast, onFinish) {
    if (action.type !== 'reverse_typing_guess') return;
    if (typeof action.text !== 'string') return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;
    if (internal.solvedOrder.some((s) => s.playerId === playerId)) return;

    const cleaned = action.text.replace(/\s+/g, '').trim();
    if (cleaned !== internal.expected) return;

    internal.solvedOrder.push({
      playerId,
      ms: Date.now() - internal.startedAt,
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
