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

const DURATION_MS = 24000;
const roomInternals = new WeakMap<ServerRoomContext, KcInternal>();

// 모든 한글 음절의 받침을 반드시 변형해 원본 글자가 그대로 남지 않게 만듦
const FAKE_JONGSUNG = [1, 4, 7, 8, 16, 17, 19, 21, 22, 23, 24, 25, 26, 27];
const VOWEL_TWIST: Record<number, number> = {
  0: 0, // ㅏ
  1: 1, // ㅑ
  4: 4, // ㅓ
  8: 8, // ㅗ
  13: 13, // ㅜ
  18: 18, // ㅡ
  20: 20, // ㅣ
};

function distortSyllable(ch: string): string {
  const code = ch.charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return ch;

  const base = code - 0xac00;
  const cho = Math.floor(base / 588);
  const jung = Math.floor((base % 588) / 28);
  const jong = base % 28;

  // 이미 있는 받침과 겹치지 않는 다른 받침을 강제로 부여
  const candidates = FAKE_JONGSUNG.filter((j) => j !== jong);
  const nextJong = candidates[Math.floor(Math.random() * candidates.length)];
  const nextJung = VOWEL_TWIST[jung] ?? jung;

  return String.fromCharCode(0xac00 + cho * 588 + nextJung * 28 + nextJong);
}

function buildScrambledCipher(displayAnswer: string): string {
  const chars = [...displayAnswer.replace(/\s+/g, '')];
  const distorted = chars.map(distortSyllable);

  // 음절 단위 셔플 (2글자 이상이면 원래 순서와 다르게 보장)
  const shuffled = [...distorted];
  if (shuffled.length > 1) {
    for (let attempt = 0; attempt < 10; attempt++) {
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      if (shuffled.join('') !== distorted.join('')) break;
    }
  }
  return shuffled.join('');
}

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
      cipherText: buildScrambledCipher(item.displayAnswer),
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
