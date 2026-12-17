export interface TargetQuestionItem {
  id: string;
  template: string;
  options: string[];
}

export const TARGET_QUESTIONS: TargetQuestionItem[] = [
  {
    id: 'tq-lotto',
    template: '{name}님이 로또 1등에 당첨되면 가장 먼저 할 일은?',
    options: [
      '아무한테도 말 안 하고 잠적',
      '일단 퇴사부터 외치기',
      '가족·친구들한테 한턱 쏘기',
      '건물/집부터 바로 계약',
    ],
  },
  {
    id: 'tq-desert',
    template: '무인도에 딱 하나만 가져갈 수 있다면 {name}님의 선택은?',
    options: ['초고속 와이파이 폰', '만능 생존 칼', '평생 먹을 라면', '친한 친구 한 명'],
  },
  {
    id: 'tq-superpower',
    template: '{name}님이 초능력 하나를 고른다면?',
    options: ['투명인간', '순간이동', '마음 읽기', '시간 되돌리기'],
  },
  {
    id: 'tq-weekend',
    template: '{name}님이 아무 약속 없는 토요일 오후에 가장 먼저 할 일은?',
    options: [
      '오후 2시까지 꿀잠',
      '넷플릭스/유튜브 정주행',
      '일단 카페나 밖으로 나감',
      '밀린 청소·정리 시작',
    ],
  },
  {
    id: 'tq-angry',
    template: '{name}님이 진짜 화났을 때 나타나는 특징은?',
    options: [
      '말수가 0에 수렴함',
      '조곤조곤 팩트 폭격함',
      '표정부터 바로 티가 남',
      '웃으면서 무서워짐',
    ],
  },
  {
    id: 'tq-food',
    template: '오늘 밤 11시, {name}님이 야식으로 가장 끌릴 메뉴는?',
    options: ['바삭한 치킨', '매콤한 떡볶이', '뜨끈한 라면', '족발 / 보쌈'],
  },
  {
    id: 'tq-trip',
    template: '{name}님이 지금 당장 떠나고 싶은 여행지는?',
    options: [
      '에메랄드빛 휴양지 바다',
      '먹거리 천국 대도시',
      '조용한 산속 풀빌라',
      '유럽 감성 배낭여행',
    ],
  },
  {
    id: 'tq-money',
    template: '{name}님이 길에서 주인 없는 10만 원을 주웠다면?',
    options: [
      '바로 경찰서/우체국 신고',
      '주변 두리번대다 일단 챙김',
      '친구들이랑 바로 맛있는 거 먹음',
      '기부함이나 좋은 일에 씀',
    ],
  },
  {
    id: 'tq-karaoke',
    template: '{name}님이 노래방에서 마이크 잡으면 부를 1순위 곡은?',
    options: [
      '분위기 띄우는 신나는 댄스곡',
      '고음 폭발 감성 발라드',
      '스웨그 넘치는 힙합/랩',
      '추억의 애니메이션·올드팝',
    ],
  },
  {
    id: 'tq-ghost',
    template: '공포체험방에 같이 들어갔을 때 {name}님의 포지션은?',
    options: [
      '앞장서서 길 뚫는 탱커',
      '비명 지르며 뒤에 매달리기',
      '아무 반응 없이 구경하는 강심장',
      '놀래키는 귀신이랑 눈 마주치고 웃기',
    ],
  },
  {
    id: 'tq-habit',
    template: '{name}님이 핸드폰을 손에서 못 놓는 주된 이유는?',
    options: ['유튜브 / 릴스 쇼츠', '단톡방 수다', '게임', '쇼핑몰 구경'],
  },
  {
    id: 'tq-past',
    template: '{name}님이 타임머신을 타고 딱 한 번 갈 수 있다면?',
    options: [
      '비트코인 1달러 시절 과거',
      '아무 걱정 없던 어린 시절',
      '100년 뒤 미래 구경',
      '딱 1주일 전 로또 번호 외우기',
    ],
  },
];
