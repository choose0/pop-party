import type { RoundResultItem, TelepathyState } from '../../shared/types';
import {
  TELEPATHY_QUESTIONS,
  type TelepathyQuestionItem,
} from '../data/telepathyQuestions';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface TelepathyInternal {
  question: TelepathyQuestionItem;
  choices: Record<string, string | number>;
  finished: boolean;
}

const roomInternals = new WeakMap<ServerRoomContext, TelepathyInternal>();

function pickQuestion(room: ServerRoomContext): TelepathyQuestionItem {
  const unused = TELEPATHY_QUESTIONS.filter(
    (q) => !room.usedQuestionIds.has(q.id)
  );
  const pool = unused.length > 0 ? unused : TELEPATHY_QUESTIONS;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  room.usedQuestionIds.add(picked.id);
  return picked;
}

function finalizeTelepathy(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  internal.finished = true;

  const { question, choices } = internal;
  const activePlayers = room.players;
  const results: RoundResultItem[] = [];

  if (question.mode === 'ab' || question.mode === 'ox') {
    const key1 = question.mode === 'ox' ? 'O' : 'A';
    const key2 = question.mode === 'ox' ? 'X' : 'B';

    const count1 = Object.values(choices).filter((v) => v === key1).length;
    const count2 = Object.values(choices).filter((v) => v === key2).length;
    const majority = count1 >= count2 ? key1 : key2;
    const majorityCount = Math.max(count1, count2);
    const isUnanimous =
      majorityCount === activePlayers.length && activePlayers.length > 1;
    const isTie = count1 === count2 && count1 > 0;

    const state = room.gameState as TelepathyState;
    state.revealedChoices = { ...choices };
    state.groupTarget = isTie ? '무승부' : majority;
    state.perfectSync = isUnanimous;

    const labelFor = (val: string | number) => {
      if (question.mode === 'ox') return val === 'O' ? '⭕ O' : '❌ X';
      return val === 'A' ? question.optionA : question.optionB;
    };

    for (const p of activePlayers) {
      const choice = choices[p.id];
      if (!choice) {
        results.push({
          playerId: p.id,
          delta: 0,
          detail: '시간 초과! 미응답',
          rank: 99,
        });
        continue;
      }
      const chosenText = labelFor(choice);
      if (isUnanimous) {
        results.push({
          playerId: p.id,
          delta: 200,
          detail: `"${chosenText}" (만장일치!)`,
          badge: '완벽 텔레파시!',
          rank: 1,
        });
      } else if (isTie || choice === majority) {
        results.push({
          playerId: p.id,
          delta: isTie ? 80 : 120,
          detail: `"${chosenText}" (${isTie ? '동률' : '다수파 통함!'})`,
          badge: !isTie ? '이심전심' : undefined,
          rank: 1,
        });
      } else {
        results.push({
          playerId: p.id,
          delta: 20,
          detail: `"${chosenText}" (혼자 다른 길...)`,
          badge: '마이웨이',
          rank: 2,
        });
      }
    }
  } else {
    // Spectrum with per-question min/max/unit
    const min = question.min ?? 0;
    const max = question.max ?? 100;
    const span = Math.max(1, max - min);
    const unit = question.unit ?? '';

    const numericEntries = Object.entries(choices)
      .map(([id, val]) => [id, Number(val)] as const)
      .filter(([, val]) => !Number.isNaN(val));

    const sortedVals = numericEntries
      .map(([, val]) => val)
      .sort((a, b) => a - b);
    const mid = Math.floor(sortedVals.length / 2);
    // 짝수 명일 때는 가운데 두 값의 평균을 사용해 큰 숫자를 고른 쪽만 유리해지지 않게 보정
    const median =
      sortedVals.length === 0
        ? Math.round((min + max) / 2)
        : sortedVals.length % 2 === 1
          ? sortedVals[mid]
          : (sortedVals[mid - 1] + sortedVals[mid]) / 2;

    const maxNormDiff =
      numericEntries.length > 1
        ? Math.max(...numericEntries.map(([, v]) => Math.abs(v - median) / span))
        : 0;
    const isTightSync = numericEntries.length > 1 && maxNormDiff <= 0.14;

    const state = room.gameState as TelepathyState;
    state.revealedChoices = { ...choices };
    state.groupTarget = median;
    state.perfectSync = isTightSync;

    const scored = activePlayers.map((p) => {
      const raw = choices[p.id];
      if (raw === undefined) {
        return { p, diff: 9999, normDiff: 1, val: undefined as number | undefined };
      }
      const val = Number(raw);
      const diff = Math.abs(val - median);
      return { p, diff, normDiff: diff / span, val };
    });

    scored.sort((a, b) => a.normDiff - b.normDiff);

    scored.forEach((entry, idx) => {
      if (entry.val === undefined) {
        results.push({
          playerId: entry.p.id,
          delta: 0,
          detail: '시간 초과! 미응답',
          rank: idx + 1,
        });
        return;
      }
      const base = Math.max(20, Math.round(160 - entry.normDiff * 240));
      const bonus = isTightSync ? 50 : 0;
      const delta = base + bonus;
      results.push({
        playerId: entry.p.id,
        delta,
        detail: `${entry.val}${unit} 선택 (중앙값 ${median}${unit})`,
        badge:
          entry.normDiff <= 0.05
            ? '텔레파시 천재!'
            : isTightSync
              ? '단체 싱크로!'
              : undefined,
        rank: idx + 1,
      });
    });
  }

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

export const telepathyEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const question = pickQuestion(room);
    const internal: TelepathyInternal = {
      question,
      choices: {},
      finished: false,
    };
    roomInternals.set(room, internal);

    const DURATION_MS = 14000;
    room.phaseEndsAt = Date.now() + DURATION_MS;

    const publicState: TelepathyState = {
      mode: question.mode,
      question: question.question,
      optionA: question.optionA,
      optionB: question.optionB,
      min: question.min,
      max: question.max,
      unit: question.unit,
      minLabel: question.minLabel,
      maxLabel: question.maxLabel,
      submittedIds: [],
    };
    room.gameState = publicState;
    onBroadcast();

    // Schedule bot answers
    const min = question.min ?? 0;
    const max = question.max ?? 100;
    const span = max - min;
    const spectrumAnchor = min + Math.round(span * (0.25 + Math.random() * 0.5));
    const binBias =
      question.mode === 'ox'
        ? Math.random() < 0.5
          ? 'O'
          : 'X'
        : Math.random() < 0.5
          ? 'A'
          : 'B';

    for (const player of room.players) {
      if (!player.isBot) continue;
      const delay = 1400 + Math.floor(Math.random() * 3800);
      const t = setTimeout(() => {
        if (internal.finished) return;
        let val: string | number;
        if (question.mode === 'ox') {
          val = Math.random() < 0.72 ? binBias : binBias === 'O' ? 'X' : 'O';
        } else if (question.mode === 'ab') {
          val = Math.random() < 0.72 ? binBias : binBias === 'A' ? 'B' : 'A';
        } else {
          val = Math.max(
            min,
            Math.min(
              max,
              Math.round(spectrumAnchor + (Math.random() - 0.5) * span * 0.34)
            )
          );
        }
        this.handleAction(
          room,
          player.id,
          { type: 'telepathy_submit', value: val },
          onBroadcast,
          onFinish
        );
      }, delay);
      room.timers.add(t);
    }

    const endTimer = setTimeout(() => {
      finalizeTelepathy(room, onBroadcast, onFinish);
    }, DURATION_MS);
    room.timers.add(endTimer);
  },

  handleAction(room, playerId, action, onBroadcast, onFinish) {
    if (action.type !== 'telepathy_submit') return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;
    if (internal.choices[playerId] !== undefined) return;

    internal.choices[playerId] = action.value;
    const state = room.gameState as TelepathyState;
    state.submittedIds = Object.keys(internal.choices);
    onBroadcast();

    if (state.submittedIds.length >= room.players.length) {
      const t = setTimeout(() => {
        finalizeTelepathy(room, onBroadcast, onFinish);
      }, 450);
      room.timers.add(t);
    }
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
