import type { EmojiCipherState, RoundResultItem } from '../../shared/types';
import {
  EMOJI_CIPHERS,
  type EmojiCipherItem,
} from '../data/emojiCiphers';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface EmojiInternal {
  item: EmojiCipherItem;
  guesses: Record<string, { answer: string; ms: number }>;
  startedAt: number;
  finished: boolean;
}

const DURATION_MS = 12000;
const roomInternals = new WeakMap<ServerRoomContext, EmojiInternal>();

function pickCipher(room: ServerRoomContext): EmojiCipherItem {
  const unused = EMOJI_CIPHERS.filter((c) => !room.usedQuestionIds.has(c.id));
  const pool = unused.length > 0 ? unused : EMOJI_CIPHERS;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  room.usedQuestionIds.add(picked.id);
  return picked;
}

function finalizeEmoji(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  internal.finished = true;

  const entries = room.players
    .map((p) => {
      const g = internal.guesses[p.id];
      const ok = g?.answer === internal.item.answer;
      return { p, g, ok };
    })
    .sort((a, b) => {
      if (a.ok && !b.ok) return -1;
      if (!a.ok && b.ok) return 1;
      return (a.g?.ms ?? 99999) - (b.g?.ms ?? 99999);
    });

  const rankPoints = [200, 150, 110, 70];
  let hitRank = 0;

  const results: RoundResultItem[] = entries.map((e, idx) => {
    if (!e.ok) {
      return {
        playerId: e.p.id,
        delta: 0,
        detail: e.g
          ? `오답! (정답: ${internal.item.answer})`
          : `시간 초과! (정답: ${internal.item.answer})`,
        rank: idx + 1,
      };
    }
    const delta = rankPoints[hitRank] ?? 50;
    const curHit = hitRank;
    hitRank += 1;
    return {
      playerId: e.p.id,
      delta,
      detail: `정답 "${internal.item.answer}" (${(e.g.ms / 1000).toFixed(1)}초)`,
      badge: curHit === 0 ? '암호 해독왕!' : undefined,
      rank: idx + 1,
    };
  });

  onBroadcast();
  onFinish(results);
}

export const emojiCipherEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const item = pickCipher(room);
    const options = [item.answer, ...item.decoys].sort(
      () => Math.random() - 0.5
    );
    const startedAt = Date.now();

    const internal: EmojiInternal = {
      item,
      guesses: {},
      startedAt,
      finished: false,
    };
    roomInternals.set(room, internal);
    room.phaseEndsAt = startedAt + DURATION_MS;

    const publicState: EmojiCipherState = {
      emojis: item.emojis,
      category: item.category,
      options,
      submittedIds: [],
      correctIds: [],
    };
    room.gameState = publicState;
    onBroadcast();

    for (const p of room.players) {
      if (!p.isBot) continue;
      const delay = 1800 + Math.floor(Math.random() * 4200);
      const bt = setTimeout(() => {
        if (internal.finished) return;
        const ans =
          Math.random() < 0.72
            ? item.answer
            : item.decoys[Math.floor(Math.random() * item.decoys.length)];
        this.handleAction(
          room,
          p.id,
          { type: 'emoji_guess', answer: ans },
          onBroadcast,
          onFinish
        );
      }, delay);
      room.timers.add(bt);
    }

    const endTimer = setTimeout(() => {
      finalizeEmoji(room, onBroadcast, onFinish);
    }, DURATION_MS);
    room.timers.add(endTimer);
  },

  handleAction(room, playerId, action, onBroadcast, onFinish) {
    if (action.type !== 'emoji_guess') return;
    if (typeof action.answer !== 'string') return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;
    if (internal.guesses[playerId]) return;

    internal.guesses[playerId] = {
      answer: action.answer,
      ms: Date.now() - internal.startedAt,
    };

    const state = room.gameState as EmojiCipherState;
    state.submittedIds = Object.keys(internal.guesses);
    state.correctIds = Object.entries(internal.guesses)
      .filter(([, g]) => g.answer === internal.item.answer)
      .map(([id]) => id);
    onBroadcast();

    if (state.submittedIds.length >= room.players.length) {
      const t = setTimeout(() => {
        finalizeEmoji(room, onBroadcast, onFinish);
      }, 400);
      room.timers.add(t);
    }
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
