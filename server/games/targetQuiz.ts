import type { RoundResultItem, TargetQuizState } from '../../shared/types';
import {
  TARGET_QUESTIONS,
  type TargetQuestionItem,
} from '../data/targetQuestions';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface TargetQuizInternal {
  targetId: string;
  question: TargetQuestionItem;
  picks: Record<string, number>;
  finished: boolean;
}

const DURATION_MS = 13000;
const roomInternals = new WeakMap<ServerRoomContext, TargetQuizInternal>();

function pickTargetQuestion(room: ServerRoomContext): TargetQuestionItem {
  const unused = TARGET_QUESTIONS.filter((q) => !room.usedQuestionIds.has(q.id));
  const pool = unused.length > 0 ? unused : TARGET_QUESTIONS;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  room.usedQuestionIds.add(picked.id);
  return picked;
}

function finalizeTargetQuiz(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  internal.finished = true;

  const targetChoice = internal.picks[internal.targetId];
  const state = room.gameState as TargetQuizState;
  state.targetChoiceIndex = targetChoice;

  const targetPlayer = room.players.find((p) => p.id === internal.targetId);
  const guessers = room.players.filter((p) => p.id !== internal.targetId);

  let matchCount = 0;
  const results: RoundResultItem[] = [];

  for (const g of guessers) {
    const pick = internal.picks[g.id];
    if (pick === undefined) {
      results.push({
        playerId: g.id,
        delta: 0,
        detail: '시간 초과! 미응답',
        rank: 99,
      });
    } else if (targetChoice !== undefined && pick === targetChoice) {
      matchCount += 1;
      results.push({
        playerId: g.id,
        delta: 160,
        detail: `"${internal.question.options[pick]}" 정확히 맞힘!`,
        badge: '찐친 인증!',
        rank: 1,
      });
    } else {
      results.push({
        playerId: g.id,
        delta: 15,
        detail: `"${internal.question.options[pick]}" (빗나감!)`,
        rank: 2,
      });
    }
  }

  if (targetPlayer) {
    const delta =
      targetChoice === undefined ? 0 : Math.min(210, matchCount * 70);
    results.push({
      playerId: targetPlayer.id,
      delta,
      detail:
        targetChoice === undefined
          ? '주인공 미응답!'
          : `주인공 (${matchCount}/${guessers.length}명이 내 맘을 맞힘)`,
      badge:
        matchCount === guessers.length && guessers.length > 0
          ? '투명 인간!'
          : matchCount === 0 && targetChoice !== undefined
            ? '미스터리!'
            : undefined,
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

export const targetQuizEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const humans = room.players.filter((p) => !p.isBot && p.connected);
    const pool =
      humans.length > 0
        ? humans
        : room.players.filter((p) => p.connected).length > 0
          ? room.players.filter((p) => p.connected)
          : room.players;

    // 한 게임(3R) 시작 시 이전 주인공 기록 초기화
    const usedPrefix = 'tq_target:';
    if (room.subRound === 0) {
      for (const k of Array.from(room.usedQuestionIds)) {
        if (k.startsWith(usedPrefix)) room.usedQuestionIds.delete(k);
      }
    }
    let candidates = pool.filter(
      (p) => !room.usedQuestionIds.has(`${usedPrefix}${p.id}`)
    );
    if (candidates.length === 0) {
      for (const k of Array.from(room.usedQuestionIds)) {
        if (k.startsWith(usedPrefix)) room.usedQuestionIds.delete(k);
      }
      candidates = pool;
    }
    const target = candidates[Math.floor(Math.random() * candidates.length)];
    room.usedQuestionIds.add(`${usedPrefix}${target.id}`);

    const q = pickTargetQuestion(room);
    const questionText = q.template.replace('{name}', target.name);

    const internal: TargetQuizInternal = {
      targetId: target.id,
      question: q,
      picks: {},
      finished: false,
    };
    roomInternals.set(room, internal);
    room.phaseEndsAt = Date.now() + DURATION_MS;

    const publicState: TargetQuizState = {
      targetId: target.id,
      question: questionText,
      options: q.options,
      submittedIds: [],
    };
    room.gameState = publicState;
    onBroadcast();

    const botBiasIdx = Math.floor(Math.random() * 4);
    for (const p of room.players) {
      if (!p.isBot) continue;
      const delay = 1400 + Math.floor(Math.random() * 3400);
      const bt = setTimeout(() => {
        if (internal.finished) return;
        const idx =
          Math.random() < 0.55
            ? botBiasIdx
            : Math.floor(Math.random() * 4);
        this.handleAction(
          room,
          p.id,
          { type: 'target_quiz_pick', index: idx },
          onBroadcast,
          onFinish
        );
      }, delay);
      room.timers.add(bt);
    }

    const endTimer = setTimeout(() => {
      finalizeTargetQuiz(room, onBroadcast, onFinish);
    }, DURATION_MS);
    room.timers.add(endTimer);
  },

  handleAction(room, playerId, action, onBroadcast, onFinish) {
    if (action.type !== 'target_quiz_pick') return;
    if (typeof action.index !== 'number' || !Number.isFinite(action.index)) return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;
    if (internal.picks[playerId] !== undefined) return;

    internal.picks[playerId] = Math.max(0, Math.min(3, Math.round(action.index)));
    const state = room.gameState as TargetQuizState;
    state.submittedIds = Object.keys(internal.picks);
    onBroadcast();

    if (state.submittedIds.length >= room.players.length) {
      const t = setTimeout(() => {
        finalizeTargetQuiz(room, onBroadcast, onFinish);
      }, 450);
      room.timers.add(t);
    }
  },

  onPlayerLeave(room, playerId, onBroadcast, onFinish) {
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;

    // 주인공이 아직 고르지 않고 나갔다면 즉시 종료
    if (
      playerId === internal.targetId &&
      internal.picks[internal.targetId] === undefined
    ) {
      finalizeTargetQuiz(room, onBroadcast, onFinish);
      return;
    }

    const activePlayers = room.players.filter((p) => p.connected);
    if (
      activePlayers.length > 0 &&
      activePlayers.every((p) => internal.picks[p.id] !== undefined)
    ) {
      finalizeTargetQuiz(room, onBroadcast, onFinish);
    }
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
