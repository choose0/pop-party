import type { CelebQuizState, RoundResultItem } from '../../shared/types';
import { CELEB_LIST, type CelebItem } from '../data/celebList';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface CelebInternal {
  pool: CelebItem[];
  currentCeleb: CelebItem;
  questionNum: number;
  solvedOrder: string[];
  finished: boolean;
}

const DURATION_MS = 28000;
const thumbCache = new Map<string, string | null>();
const roomInternals = new WeakMap<ServerRoomContext, CelebInternal>();

function normalizeName(text: string): string {
  return text.replace(/\s+/g, '').toLowerCase().trim();
}

async function fetchWikiThumbnail(wikiTitle: string): Promise<string | null> {
  if (thumbCache.has(wikiTitle)) {
    return thumbCache.get(wikiTitle) ?? null;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const url = `https://ko.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
      wikiTitle
    )}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'PopPartyGame/1.0' },
    });
    clearTimeout(timer);
    if (!res.ok) {
      thumbCache.set(wikiTitle, null);
      return null;
    }
    const data = (await res.json()) as {
      thumbnail?: { source?: string };
      originalimage?: { source?: string };
    };
    const img = data.thumbnail?.source ?? data.originalimage?.source ?? null;
    thumbCache.set(wikiTitle, img);
    return img;
  } catch {
    thumbCache.set(wikiTitle, null);
    return null;
  }
}

async function loadNextCeleb(
  room: ServerRoomContext,
  internal: CelebInternal,
  onBroadcast: BroadcastFn,
  lastSolvedName?: string
) {
  if (internal.finished) return;
  const next = internal.pool.shift() ?? CELEB_LIST[0];
  internal.currentCeleb = next;
  internal.questionNum += 1;

  const imageUrl = await fetchWikiThumbnail(next.wikiTitle);
  if (internal.finished) return;

  const state: CelebQuizState = {
    imageUrl,
    hint: next.hint,
    questionNum: internal.questionNum,
    solvedOrder: [...internal.solvedOrder],
    lastSolvedName,
  };
  room.gameState = state;
  onBroadcast();
}

function finalizeCelebQuiz(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  internal.finished = true;

  const rankPoints = [200, 140, 90, 50];
  const results: RoundResultItem[] = room.players
    .map((p) => {
      const idx = internal.solvedOrder.indexOf(p.id);
      if (idx === -1) {
        return {
          playerId: p.id,
          delta: 0,
          detail: `미통과 (마지막 인물: ${internal.currentCeleb.name})`,
          rank: 99,
        };
      }
      return {
        playerId: p.id,
        delta: rankPoints[idx] ?? 30,
        detail: `${idx + 1}등으로 선착순 통과!`,
        badge: idx === 0 ? '인물 박사!' : undefined,
        rank: idx + 1,
      };
    })
    .sort((a, b) => b.delta - a.delta);

  results.forEach((r, i) => {
    r.rank = i + 1;
  });

  onBroadcast();
  onFinish(results);
}

export const celebQuizEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const shuffled = [...CELEB_LIST].sort(() => Math.random() - 0.5);
    const internal: CelebInternal = {
      pool: shuffled,
      currentCeleb: shuffled[0],
      questionNum: 0,
      solvedOrder: [],
      finished: false,
    };
    roomInternals.set(room, internal);
    room.phaseEndsAt = Date.now() + DURATION_MS;

    const placeholderState: CelebQuizState = {
      imageUrl: null,
      hint: '사진 불러오는 중...',
      questionNum: 1,
      solvedOrder: [],
    };
    room.gameState = placeholderState;
    onBroadcast();

    void loadNextCeleb(room, internal, onBroadcast);

    // Bots try to solve periodically if still unsolved
    const botInterval = setInterval(() => {
      if (internal.finished) return;
      const unsolvedBots = room.players.filter(
        (p) => p.isBot && !internal.solvedOrder.includes(p.id)
      );
      if (unsolvedBots.length === 0) return;
      if (Math.random() < 0.35) {
        const bot =
          unsolvedBots[Math.floor(Math.random() * unsolvedBots.length)];
        this.handleAction(
          room,
          bot.id,
          { type: 'celeb_guess', text: internal.currentCeleb.name },
          onBroadcast,
          onFinish
        );
      }
    }, 3200);
    room.intervals.add(botInterval);

    const endTimer = setTimeout(() => {
      finalizeCelebQuiz(room, onBroadcast, onFinish);
    }, DURATION_MS);
    room.timers.add(endTimer);
  },

  handleAction(room, playerId, action, onBroadcast, onFinish) {
    if (action.type !== 'celeb_guess') return;
    if (typeof action.text !== 'string') return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;

    // Already solved players cannot answer subsequent questions!
    if (internal.solvedOrder.includes(playerId)) return;

    const norm = normalizeName(action.text);
    const matched = internal.currentCeleb.aliases.some(
      (a) => normalizeName(a) === norm
    );
    if (!matched) return;

    const solvedName = internal.currentCeleb.name;
    internal.solvedOrder.push(playerId);

    const unsolvedCount = room.players.length - internal.solvedOrder.length;
    if (unsolvedCount <= 1 || internal.solvedOrder.length >= room.players.length) {
      finalizeCelebQuiz(room, onBroadcast, onFinish);
      return;
    }

    // Advance immediately to next celeb for remaining players
    void loadNextCeleb(room, internal, onBroadcast, solvedName);
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
