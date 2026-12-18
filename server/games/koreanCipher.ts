import type { KoreanCipherState, RoundResultItem } from '../../shared/types';
import {
  KOREAN_CIPHERS,
  type KoreanCipherItem,
} from '../data/koreanCiphers';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface KcInternal {
  item: KoreanCipherItem;
  solvedOrder: Array<{ playerId: string; ms: number }>;
  startedAt: number;
  finished: boolean;
}

const DURATION_MS = 16000;
const roomInternals = new WeakMap<ServerRoomContext, KcInternal>();

function normalizeKo(text: string): string {
  return text.replace(/\s+/g, '').toLowerCase().trim();
}

function pickKoreanCipher(room: ServerRoomContext): KoreanCipherItem {
  const unused = KOREAN_CIPHERS.filter((c) => !room.usedQuestionIds.has(c.id));
  const pool = unused.length > 0 ? unused : KOREAN_CIPHERS;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  room.usedQuestionIds.add(picked.id);
  return picked;
}

function finalizeKoreanCipher(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  internal.finished = true;

  const rankPoints = [200, 150, 110, 70];
  const solvedMap = new Map<string, { idx: number; ms: number }>();
  internal.solvedOrder.forEach((s, idx) =>
    solvedMap.set(s.playerId, { idx, ms: s.ms })
  );

  const results: RoundResultItem[] = room.players
    .map((p) => {
      const hit = solvedMap.get(p.id);
      if (!hit) {
        return {
          playerId: p.id,
          delta: 0,
          detail: `해독 실패! (정답: ${internal.item.displayAnswer})`,
          rank: 99,
        };
      }
      const delta = rankPoints[hit.idx] ?? 50;
      return {
        playerId: p.id,
        delta,
        detail: `"${internal.item.displayAnswer}" 해독! (${(hit.ms / 1000).toFixed(1)}초)`,
        badge: hit.idx === 0 ? '원어민 1등!' : undefined,
        rank: hit.idx + 1,
      };
    })
    .sort((a, b) => b.delta - a.delta);

  results.forEach((r, i) => {
    r.rank = i + 1;
  });

  onBroadcast();
  onFinish(results);
}

export const koreanCipherEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const item = pickKoreanCipher(room);
    const startedAt = Date.now();

    const internal: KcInternal = {
      item,
      solvedOrder: [],
      startedAt,
      finished: false,
    };
    roomInternals.set(room, internal);
    room.phaseEndsAt = startedAt + DURATION_MS;

    const publicState: KoreanCipherState = {
      cipherText: item.cipherText,
      hint: item.hint,
      solvedOrder: [],
    };
    room.gameState = publicState;
    onBroadcast();

    for (const p of room.players) {
      if (!p.isBot) continue;
      if (Math.random() < 0.8) {
        const delay = 4200 + Math.floor(Math.random() * 6800);
        const bt = setTimeout(() => {
          if (internal.finished) return;
          this.handleAction(
            room,
            p.id,
            { type: 'korean_cipher_guess', text: item.displayAnswer },
            onBroadcast,
            onFinish
          );
        }, delay);
        room.timers.add(bt);
      }
    }

    const endTimer = setTimeout(() => {
      finalizeKoreanCipher(room, onBroadcast, onFinish);
    }, DURATION_MS);
    room.timers.add(endTimer);
  },

  handleAction(room, playerId, action, onBroadcast, onFinish) {
    if (action.type !== 'korean_cipher_guess') return;
    if (typeof action.text !== 'string') return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;
    if (internal.solvedOrder.some((s) => s.playerId === playerId)) return;

    const norm = normalizeKo(action.text);
    const isCorrect = internal.item.accepted.some(
      (acc) => normalizeKo(acc) === norm
    );
    if (!isCorrect) return;

    internal.solvedOrder.push({
      playerId,
      ms: Date.now() - internal.startedAt,
    });
    const state = room.gameState as KoreanCipherState;
    state.solvedOrder = internal.solvedOrder.map((s) => s.playerId);
    onBroadcast();

    if (state.solvedOrder.length >= room.players.length) {
      const t = setTimeout(() => {
        finalizeKoreanCipher(room, onBroadcast, onFinish);
      }, 450);
      room.timers.add(t);
    }
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
