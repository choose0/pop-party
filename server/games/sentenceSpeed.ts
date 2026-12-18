import type {
  RoundResultItem,
  SentenceSpeedState,
} from '../../shared/types';
import {
  SENTENCE_SPEED_PROMPTS,
  type SentenceSpeedItem,
} from '../data/typingPrompts';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface SentenceInternal {
  item: SentenceSpeedItem;
  normalizedExpected: string;
  solvedOrder: Array<{ playerId: string; ms: number }>;
  startedAt: number;
  finished: boolean;
}

const DURATION_MS = 18000;
const roomInternals = new WeakMap<ServerRoomContext, SentenceInternal>();

function normalizeText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function pickSentence(room: ServerRoomContext): SentenceSpeedItem {
  const unused = SENTENCE_SPEED_PROMPTS.filter(
    (s) => !room.usedQuestionIds.has(s.id)
  );
  const pool = unused.length > 0 ? unused : SENTENCE_SPEED_PROMPTS;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  room.usedQuestionIds.add(picked.id);
  return picked;
}

function finalizeSentence(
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
      detail: `${idx + 1}등 완타! (${(entry.ms / 1000).toFixed(1)}초)`,
      badge: idx === 0 ? '빛의 타자왕!' : undefined,
      rank: idx + 1,
    });
  });

  for (const p of room.players) {
    if (internal.solvedOrder.some((s) => s.playerId === p.id)) continue;
    results.push({
      playerId: p.id,
      delta: 0,
      detail: '시간 초과! 미완성',
      rank: results.length + 1,
    });
  }

  onBroadcast();
  onFinish(results);
}

export const sentenceSpeedEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const item = pickSentence(room);
    const startedAt = Date.now();
    const internal: SentenceInternal = {
      item,
      normalizedExpected: normalizeText(item.text),
      solvedOrder: [],
      startedAt,
      finished: false,
    };
    roomInternals.set(room, internal);
    room.phaseEndsAt = startedAt + DURATION_MS;

    const publicState: SentenceSpeedState = {
      text: item.text,
      solvedOrder: [],
    };
    room.gameState = publicState;
    onBroadcast();

    // 봇 타자 완료 예약
    for (const p of room.players) {
      if (!p.isBot) continue;
      if (Math.random() < 0.78) {
        const delay = 6200 + Math.floor(Math.random() * 8200);
        const bt = setTimeout(() => {
          if (internal.finished) return;
          this.handleAction(
            room,
            p.id,
            { type: 'sentence_speed_guess', text: item.text },
            onBroadcast,
            onFinish
          );
        }, delay);
        room.timers.add(bt);
      }
    }

    const endTimer = setTimeout(() => {
      finalizeSentence(room, onBroadcast, onFinish);
    }, DURATION_MS);
    room.timers.add(endTimer);
  },

  handleAction(room, playerId, action, onBroadcast, onFinish) {
    if (action.type !== 'sentence_speed_guess') return;
    if (typeof action.text !== 'string') return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;
    if (internal.solvedOrder.some((s) => s.playerId === playerId)) return;

    if (normalizeText(action.text) !== internal.normalizedExpected) return;

    internal.solvedOrder.push({
      playerId,
      ms: Date.now() - internal.startedAt,
    });
    const state = room.gameState as SentenceSpeedState;
    state.solvedOrder = internal.solvedOrder.map((s) => s.playerId);
    onBroadcast();

    const activeCount = room.players.filter((p) => p.connected).length;
    if (internal.solvedOrder.length >= activeCount) {
      const t = setTimeout(() => {
        finalizeSentence(room, onBroadcast, onFinish);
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
      finalizeSentence(room, onBroadcast, onFinish);
    }
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
