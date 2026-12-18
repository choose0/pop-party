import type { FlagCapitalState, RoundResultItem } from '../../shared/types';
import {
  FLAG_CAPITAL_ITEMS,
  type FlagCapitalItem,
} from '../data/flagCapitalQuestions';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface FlagInternal {
  item: FlagCapitalItem;
  answer: string;
  guesses: Record<string, { answer: string; ms: number }>;
  startedAt: number;
  finished: boolean;
}

const DURATION_MS = 12000;
const roomInternals = new WeakMap<ServerRoomContext, FlagInternal>();

function pickItem(room: ServerRoomContext): FlagCapitalItem {
  const unused = FLAG_CAPITAL_ITEMS.filter(
    (item) => !room.usedQuestionIds.has(item.id)
  );
  const pool = unused.length > 0 ? unused : FLAG_CAPITAL_ITEMS;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  room.usedQuestionIds.add(picked.id);
  return picked;
}

function finalizeFlag(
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
      const correct = g?.answer === internal.answer;
      return { p, g, correct };
    })
    .sort((a, b) => {
      if (a.correct && !b.correct) return -1;
      if (!a.correct && b.correct) return 1;
      return (a.g?.ms ?? 99999) - (b.g?.ms ?? 99999);
    });

  const points = [190, 145, 110, 80, 60];
  let hitIdx = 0;

  const results: RoundResultItem[] = entries.map((entry) => {
    if (entry.correct) {
      const delta = points[hitIdx] ?? 50;
      const isFirst = hitIdx === 0;
      hitIdx += 1;
      return {
        playerId: entry.p.id,
        delta,
        detail: `정답 "${internal.answer}" (${(entry.g.ms / 1000).toFixed(1)}초)`,
        badge: isFirst ? '세계여행자!' : undefined,
        rank: 1,
      };
    }
    return {
      playerId: entry.p.id,
      delta: 0,
      detail: entry.g
        ? `오답 "${entry.g.answer}" (정답: ${internal.answer})`
        : `시간 초과! (정답: ${internal.answer})`,
      rank: 99,
    };
  });

  results.sort((a, b) => b.delta - a.delta);
  let currentRank = 1;
  results.forEach((r, i) => {
    if (i > 0 && r.delta < results[i - 1].delta) {
      currentRank = i + 1;
    }
    r.rank = currentRank;
  });

  onBroadcast();
  onFinish(results);
}

export const flagCapitalEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const item = pickItem(room);
    const answer = item.mode === 'flag' ? item.country : item.capital;

    const decoyPool = Array.from(
      new Set(
        FLAG_CAPITAL_ITEMS.map((x) =>
          item.mode === 'flag' ? x.country : x.capital
        ).filter((val) => val !== answer)
      )
    );
    const decoys = decoyPool.sort(() => Math.random() - 0.5).slice(0, 3);
    const options = [answer, ...decoys].sort(() => Math.random() - 0.5);

    const startedAt = Date.now();
    const internal: FlagInternal = {
      item,
      answer,
      guesses: {},
      startedAt,
      finished: false,
    };
    roomInternals.set(room, internal);
    room.phaseEndsAt = startedAt + DURATION_MS;

    const publicState: FlagCapitalState = {
      mode: item.mode,
      prompt: item.mode === 'flag' ? item.flag : `${item.flag} ${item.country}`,
      subText:
        item.mode === 'flag'
          ? '이 국기는 어느 나라일까요?'
          : '이 나라의 수도는 어디일까요?',
      options,
      submittedIds: [],
      correctIds: [],
    };
    room.gameState = publicState;
    onBroadcast();

    // 봇 응답 예약
    for (const p of room.players) {
      if (!p.isBot) continue;
      const delay = 1600 + Math.floor(Math.random() * 4400);
      const bt = setTimeout(() => {
        if (internal.finished) return;
        const ans =
          Math.random() < 0.65
            ? answer
            : decoys[Math.floor(Math.random() * decoys.length)];
        this.handleAction(
          room,
          p.id,
          { type: 'flag_capital_guess', answer: ans },
          onBroadcast,
          onFinish
        );
      }, delay);
      room.timers.add(bt);
    }

    const endTimer = setTimeout(() => {
      finalizeFlag(room, onBroadcast, onFinish);
    }, DURATION_MS);
    room.timers.add(endTimer);
  },

  handleAction(room, playerId, action, onBroadcast, onFinish) {
    if (action.type !== 'flag_capital_guess') return;
    if (typeof action.answer !== 'string') return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;
    if (internal.guesses[playerId]) return;

    internal.guesses[playerId] = {
      answer: action.answer,
      ms: Date.now() - internal.startedAt,
    };

    const state = room.gameState as FlagCapitalState;
    state.submittedIds = Object.keys(internal.guesses);
    state.correctIds = Object.entries(internal.guesses)
      .filter(([, g]) => g.answer === internal.answer)
      .map(([id]) => id);
    onBroadcast();

    const activeCount = room.players.filter((p) => p.connected).length;
    if (state.submittedIds.length >= activeCount) {
      const t = setTimeout(() => {
        finalizeFlag(room, onBroadcast, onFinish);
      }, 400);
      room.timers.add(t);
    }
  },

  onPlayerLeave(room, _playerId, onBroadcast, onFinish) {
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;
    const activePlayers = room.players.filter((p) => p.connected);
    if (
      activePlayers.length > 0 &&
      activePlayers.every((p) => Boolean(internal.guesses[p.id]))
    ) {
      finalizeFlag(room, onBroadcast, onFinish);
    }
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
