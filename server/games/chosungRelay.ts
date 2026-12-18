import type { ChosungRelayState, RoundResultItem } from '../../shared/types';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

const CHOSUNG_LIST = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ',
  'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
];

const CHOSUNG_POOLS: Array<{ chosung: string; botWords: string[] }> = [
  { chosung: 'ㅅㄱ', botWords: ['사과', '시간', '시계', '소금', '수건', '선물', '세계', '성공', '신고', '수고'] },
  { chosung: 'ㅂㄴ', botWords: ['바나나', '비누', '분노', '보너스', '바늘', '비닐', '보내', '번뇌'] },
  { chosung: 'ㄱㅈ', botWords: ['감자', '가족', '과자', '공주', '거짓', '기적', '간장', '구조', '검정'] },
  { chosung: 'ㅁㄹ', botWords: ['미래', '모래', '마음', '물리', '무릎', '마리', '머리', '목록'] },
  { chosung: 'ㅎㄱ', botWords: ['학교', '한글', '휴가', '호기', '합격', '향기', '환경', '현금'] },
  { chosung: 'ㅇㅅ', botWords: ['우산', '음식', '의사', '역사', '약속', '예술', '인사', '연습', '열쇠'] },
  { chosung: 'ㅊㄱ', botWords: ['친구', '축구', '출근', '창고', '최고', '천국', '충격', '참기'] },
  { chosung: 'ㅅㄹ', botWords: ['사랑', '사람', '소리', '서류', '실력', '수리', '선물', '신뢰'] },
  { chosung: 'ㅈㅂ', botWords: ['준비', '지붕', '주변', '정보', '절반', '자부', '제비', '진보'] },
  { chosung: 'ㄱㅁ', botWords: ['고민', '구멍', '가면', '국민', '건물', '금물', '계명', '고모'] },
  { chosung: 'ㄱㅂ', botWords: ['가방', '기분', '경비', '공부', '갈비', '공백', '강변', '기본'] },
  { chosung: 'ㄴㄹ', botWords: ['노래', '나라', '노력', '나름', '난로', '노루', '내리', '날림', '누리'] },
  { chosung: 'ㄷㅂ', botWords: ['두부', '담배', '달빛', '대본', '동백', '독백', '답변', '등불'] },
  { chosung: 'ㅁㅈ', botWords: ['문자', '모자', '문제', '만장', '먼지', '매점', '무지', '맥주', '명절'] },
  { chosung: 'ㅂㄷ', botWords: ['바다', '배달', '반대', '밴드', '부대', '복도', '보드', '별당', '반달'] },
  { chosung: 'ㅂㄱ', botWords: ['베개', '보기', '번개', '반격', '배구', '보검', '비극', '부기', '비결'] },
  { chosung: 'ㅅㅈ', botWords: ['사진', '상자', '시장', '사자', '시점', '성장', '소주', '수저', '숙제'] },
  { chosung: 'ㅇㅈ', botWords: ['의자', '우정', '인정', '안전', '유적', '영주', '안주', '오전', '연장'] },
  { chosung: 'ㅇㄱ', botWords: ['안경', '연기', '야구', '인기', '아기', '일기', '용기', '연극', '애기'] },
  { chosung: 'ㅈㅈ', botWords: ['정자', '주제', '전자', '자전', '진정', '존재', '저장', '전쟁', '자장'] },
  { chosung: 'ㅊㅈ', botWords: ['창조', '천재', '출장', '충전', '체중', '참조', '초점', '차주', '취준'] },
  { chosung: 'ㅍㄹ', botWords: ['파리', '피리', '포로', '파란', '평론', '폭력', '편람', '표류', '푸름'] },
  { chosung: 'ㅌㄹ', botWords: ['토론', '통로', '탈락', '타락', '테러', '토란', '트림', '투룸', '틀림'] },
  { chosung: 'ㅍㅈ', botWords: ['편지', '표정', '포즈', '피자', '포장', '표준', '편집', '품절', '표지'] },
  { chosung: 'ㅎㅁ', botWords: ['희망', '화면', '해물', '혁명', '흥미', '해명', '현명', '항목', '호미'] },
  { chosung: 'ㅎㅅ', botWords: ['회사', '학생', '항상', '현실', '형성', '홍수', '핵심', '휴식', '행사'] },
  { chosung: 'ㄱㅅ', botWords: ['감성', '가슴', '고속', '계산', '간식', '가수', '교수', '감사', '고수'] },
  { chosung: 'ㄷㅅ', botWords: ['도시', '독서', '대신', '당시', '대상', '대사', '단서', '동생', '도심'] },
  { chosung: 'ㅁㅅ', botWords: ['미소', '모순', '모습', '문서', '무사', '미술', '명성', '명상', '마술', '맹수'] },
  { chosung: 'ㅈㅅ', botWords: ['점수', '정신', '자세', '정성', '진심', '주소', '조상', '자신', '지식', '질서'] },
];

const TURN_MS = 7500;

interface RelayInternal {
  chosung: string;
  botWords: string[];
  aliveIds: string[];
  eliminatedIds: string[];
  turnIndex: number;
  usedWords: Array<{ playerId: string; word: string }>;
  turnTimer: ReturnType<typeof setTimeout> | null;
  finished: boolean;
}

const roomInternals = new WeakMap<ServerRoomContext, RelayInternal>();

function extractChosung(word: string): string | null {
  const chars = [...word];
  let out = '';
  for (const ch of chars) {
    const code = ch.charCodeAt(0);
    if (code < 0xac00 || code > 0xd7a3) return null;
    const idx = Math.floor((code - 0xac00) / 588);
    out += CHOSUNG_LIST[idx] ?? '';
  }
  return out;
}

function finalizeRelay(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  internal.finished = true;
  if (internal.turnTimer) clearTimeout(internal.turnTimer);

  const countWords = (pid: string) =>
    internal.usedWords.filter((u) => u.playerId === pid).length;

  // 생존자는 성공 단어 수 내림차순으로 정렬하고 동률은 같은 순위/점수 부여
  const sortedSurvivors = [...internal.aliveIds].sort(
    (a, b) => countWords(b) - countWords(a)
  );
  const reversedEliminated = [...internal.eliminatedIds].reverse();

  const rankPoints = [200, 140, 90, 50];
  const results: RoundResultItem[] = [];

  let currentRank = 1;
  sortedSurvivors.forEach((pid, idx) => {
    const wordCount = countWords(pid);
    if (idx > 0 && wordCount < countWords(sortedSurvivors[idx - 1])) {
      currentRank = idx + 1;
    }
    results.push({
      playerId: pid,
      delta: rankPoints[currentRank - 1] ?? 30,
      detail: `최후 생존! (${wordCount}단어 성공)`,
      badge: currentRank === 1 ? '최후의 1인!' : undefined,
      rank: currentRank,
    });
  });

  reversedEliminated.forEach((pid, idx) => {
    const rank = sortedSurvivors.length + idx + 1;
    const wordCount = countWords(pid);
    results.push({
      playerId: pid,
      delta: rankPoints[rank - 1] ?? 30,
      detail: `${rank}위 탈락 (${wordCount}단어 성공)`,
      rank,
    });
  });

  onBroadcast();
  onFinish(results);
}

function startNextTurn(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  if (internal.turnTimer) {
    clearTimeout(internal.turnTimer);
    internal.turnTimer = null;
  }

  if (internal.aliveIds.length <= 1 || internal.usedWords.length >= 16) {
    finalizeRelay(room, onBroadcast, onFinish);
    return;
  }

  internal.turnIndex = internal.turnIndex % internal.aliveIds.length;
  const currentId = internal.aliveIds[internal.turnIndex];
  const turnEndsAt = Date.now() + TURN_MS;
  room.phaseEndsAt = turnEndsAt;

  const state = room.gameState as ChosungRelayState;
  state.currentTurnId = currentId;
  state.turnEndsAt = turnEndsAt;
  state.aliveIds = [...internal.aliveIds];
  state.eliminatedIds = [...internal.eliminatedIds];
  state.usedWords = [...internal.usedWords];
  state.lastError = undefined;
  onBroadcast();

  const currentPlayer = room.players.find((p) => p.id === currentId);
  if (currentPlayer?.isBot) {
    const available = internal.botWords.filter(
      (w) =>
        w.length === 2 &&
        extractChosung(w) === internal.chosung &&
        !internal.usedWords.some((u) => u.word === w)
    );
    if (available.length > 0 && Math.random() < 0.85) {
      const bt = setTimeout(() => {
        if (internal.finished) return;
        const word = available[Math.floor(Math.random() * available.length)];
        chosungRelayEngine.handleAction(
          room,
          currentId,
          { type: 'chosung_word', word },
          onBroadcast,
          onFinish
        );
      }, 1500 + Math.floor(Math.random() * 1800));
      room.timers.add(bt);
    }
  }

  internal.turnTimer = setTimeout(() => {
    if (internal.finished) return;
    // Timeout eliminates current player
    internal.aliveIds = internal.aliveIds.filter((id) => id !== currentId);
    internal.eliminatedIds.push(currentId);
    startNextTurn(room, onBroadcast, onFinish);
  }, TURN_MS);
  room.timers.add(internal.turnTimer);
}

export const chosungRelayEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const picked =
      CHOSUNG_POOLS[Math.floor(Math.random() * CHOSUNG_POOLS.length)];
    const aliveIds = room.players.map((p) => p.id);

    const internal: RelayInternal = {
      chosung: picked.chosung,
      botWords: picked.botWords,
      aliveIds,
      eliminatedIds: [],
      turnIndex: 0,
      usedWords: [],
      turnTimer: null,
      finished: false,
    };
    roomInternals.set(room, internal);

    const publicState: ChosungRelayState = {
      chosung: picked.chosung,
      currentTurnId: aliveIds[0],
      turnEndsAt: Date.now() + TURN_MS,
      aliveIds: [...aliveIds],
      eliminatedIds: [],
      usedWords: [],
    };
    room.gameState = publicState;
    startNextTurn(room, onBroadcast, onFinish);
  },

  handleAction(room, playerId, action, onBroadcast, onFinish) {
    if (action.type !== 'chosung_word') return;
    if (typeof action.word !== 'string') return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;

    const currentId = internal.aliveIds[internal.turnIndex];
    if (playerId !== currentId) return;

    const word = action.word.trim();
    const state = room.gameState as ChosungRelayState;

    if (word.length !== 2) {
      state.lastError = '2글자 한글 단어를 입력하세요!';
      onBroadcast();
      return;
    }

    const chosung = extractChosung(word);
    if (chosung !== internal.chosung) {
      state.lastError = `초성 "${internal.chosung}"에 맞지 않아요!`;
      onBroadcast();
      return;
    }

    if (internal.usedWords.some((u) => u.word === word)) {
      state.lastError = `"${word}"는 이미 나온 단어예요!`;
      onBroadcast();
      return;
    }

    internal.usedWords.push({ playerId, word });
    internal.turnIndex = (internal.turnIndex + 1) % internal.aliveIds.length;
    startNextTurn(room, onBroadcast, onFinish);
  },

  onPlayerLeave(room, playerId, onBroadcast, onFinish) {
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;
    const idx = internal.aliveIds.indexOf(playerId);
    if (idx === -1) return;

    const wasCurrentTurn = idx === internal.turnIndex;
    internal.aliveIds.splice(idx, 1);
    internal.eliminatedIds.push(playerId);
    if (idx < internal.turnIndex) {
      internal.turnIndex = Math.max(0, internal.turnIndex - 1);
    }

    if (wasCurrentTurn || internal.aliveIds.length <= 1) {
      startNextTurn(room, onBroadcast, onFinish);
    } else {
      const state = room.gameState as ChosungRelayState;
      state.aliveIds = [...internal.aliveIds];
      state.eliminatedIds = [...internal.eliminatedIds];
      onBroadcast();
    }
  },

  cleanup(room) {
    const internal = roomInternals.get(room);
    if (internal?.turnTimer) clearTimeout(internal.turnTimer);
    roomInternals.delete(room);
  },
};
