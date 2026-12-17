export interface TelepathyQuestionItem {
  id: string;
  mode: 'ox' | 'ab' | 'spectrum';
  question: string;
  optionA?: string;
  optionB?: string;
  min?: number;
  max?: number;
  unit?: string;
  minLabel?: string;
  maxLabel?: string;
}

export const TELEPATHY_QUESTIONS: TelepathyQuestionItem[] = [
  // O/X 직관 텔레파시 질문
  {
    id: 'ox-ex',
    mode: 'ox',
    question: '헤어진 전 애인과도 진정한 친구로 지낼 수 있다?',
  },
  {
    id: 'ox-late',
    mode: 'ox',
    question: '약속 시간에 10분 정도 늦는 건 지각으로 안 쳐도 된다?',
  },
  {
    id: 'ox-mint',
    mode: 'ox',
    question: '민트초코는 치약 맛이 아니라 맛있는 디저트다?',
  },
  {
    id: 'ox-read',
    mode: 'ox',
    question: '단톡방에서 내 말에 다들 읽씹만 해도 전혀 신경 안 쓴다?',
  },
  {
    id: 'ox-plan',
    mode: 'ox',
    question: '여행 갈 때 분 단위 계획표는 꼭 필요하다?',
  },
  {
    id: 'ox-meat',
    mode: 'ox',
    question: '고깃집에 혼자 가서 삼겹살 2인분 구워 먹기 가능하다?',
  },
  {
    id: 'ox-pineapple',
    mode: 'ox',
    question: '하와이안(파인애플) 피자는 충분히 맛있고 인정한다?',
  },
  {
    id: 'ox-ghost',
    mode: 'ox',
    question: '나는 귀신이나 UFO가 실제로 존재한다고 믿는다?',
  },

  // A/B 밸런스 & MBTI 텔레파시 질문
  {
    id: 'ab-plant',
    mode: 'ab',
    question: '친구가 "우울해서 화분 샀어"라고 할 때\n우리 모임의 국룰 대답은?',
    optionA: '무슨 화분? 얼마야?',
    optionB: '헐 왜 우울해 무슨 일 있어ㅠㅠ',
  },
  {
    id: 'ab-chicken',
    mode: 'ab',
    question: '지금 치킨 1마리 시킨다면 딱 하나만 고를 수 있을 때!',
    optionA: '바삭한 후라이드',
    optionB: '달콤매콤 양념치킨',
  },
  {
    id: 'ab-reply',
    mode: 'ab',
    question: '카톡 읽고 3시간 뒤에 답장하는 친구,\n어떨 때 더 킹받나?',
    optionA: '단톡방에서는 딴소리 중일 때',
    optionB: '인스타 스토리는 방금 올렸을 때',
  },
  {
    id: 'ab-superpower',
    mode: 'ab',
    question: '둘 중 하나만 공짜로 얻을 수 있다면?',
    optionA: '하루 2시간만 자도 풀충전',
    optionB: '아무리 먹어도 살 절대 안 찜',
  },
  {
    id: 'ab-coffee',
    mode: 'ab',
    question: '한겨울 영하 10도, 카페에 들어가서 시킬 음료는?',
    optionA: '얼죽아 (아이스 아메리카노)',
    optionB: '따뜻한 라떼 / 아메리카노',
  },
  {
    id: 'ab-money',
    mode: 'ab',
    question: '10억 바로 받기 vs 확률 50%로 100억 받기!',
    optionA: '안전하게 10억 바로 챙긴다',
    optionB: '인생은 한방! 50% 100억 도전',
  },
  {
    id: 'ab-pork',
    mode: 'ab',
    question: '탕수육 먹을 때 우리 모임의 통일된 자세는?',
    optionA: '부먹 (소스가 스며들어야 제맛)',
    optionB: '찍먹 (바삭함은 타협 불가)',
  },
  {
    id: 'ab-karaoke',
    mode: 'ab',
    question: '노래방 마지막 1분 남았을 때 국룰 선곡은?',
    optionA: '떼창 가능한 신나는 댄스곡',
    optionB: '감성 폭발하는 발라드',
  },

  // 숫자 스펙트럼 텔레파시 질문 (문항별 단위/범위 맞춤)
  {
    id: 'sp-late',
    mode: 'spectrum',
    question: '친구가 약속에 지각했을 때\n화 안 나고 봐줄 수 있는 최대 시간은?',
    min: 0,
    max: 60,
    unit: '분',
    minLabel: '0분 (칼각)',
    maxLabel: '60분 (괜찮아~)',
  },
  {
    id: 'sp-battery',
    mode: 'spectrum',
    question: '외출할 때 휴대폰 배터리가 몇 % 이하면\n불안해서 충전기를 찾나요?',
    min: 5,
    max: 80,
    unit: '%',
    minLabel: '5% (배짱)',
    maxLabel: '80% (불안함)',
  },
  {
    id: 'sp-spicy',
    mode: 'spectrum',
    question: '오늘 야식으로 떡볶이 시킨다면!\n우리 모임의 매운맛 합의점은?',
    min: 1,
    max: 10,
    unit: '단계',
    minLabel: '1단계 (순한맛)',
    maxLabel: '10단계 (불맛)',
  },
  {
    id: 'sp-gift',
    mode: 'spectrum',
    question: '친한 친구 생일 선물,\n부담스럽지 않고 딱 좋은 가격대는?',
    min: 1,
    max: 10,
    unit: '만 원',
    minLabel: '1만 원',
    maxLabel: '10만 원',
  },
  {
    id: 'sp-sleep',
    mode: 'spectrum',
    question: '주말에 아무도 안 깨우면\n보통 몇 시간까지 내리 잘 수 있을까?',
    min: 6,
    max: 16,
    unit: '시간',
    minLabel: '6시간',
    maxLabel: '16시간',
  },
  {
    id: 'sp-extrovert',
    mode: 'spectrum',
    question: '지금 이 자리에 모인 우리 텐션,\n0~100점 중 몇 점쯤 될까?',
    min: 0,
    max: 100,
    unit: '점',
    minLabel: '0점 (차분함)',
    maxLabel: '100점 (광란의 파티)',
  },
];
