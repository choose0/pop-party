export interface LiarPair {
  id: string;
  citizen: string;
  liar: string;
  citizenHints: string[];
  liarHints: string[];
}

export const LIAR_PAIRS: LiarPair[] = [
  {
    id: 'lr-noodle',
    citizen: '라면',
    liar: '우동',
    citizenHints: ['밤에 야식으로 최고', '꼬불꼬불한 면', '스프 넣고 3분'],
    liarHints: ['국물이 따끈함', '휴게소 인기 메뉴', '통통한 면발'],
  },
  {
    id: 'lr-fastfood',
    citizen: '치킨',
    liar: '피자',
    citizenHints: ['배달 음식 1티어', '맥주랑 찰떡궁합', '바삭한 튀김옷'],
    liarHints: ['배달 시켜 먹음', '치즈가 쭉 늘어남', '조각으로 나눠 먹음'],
  },
  {
    id: 'lr-pet',
    citizen: '강아지',
    liar: '고양이',
    citizenHints: ['꼬리 흔들며 반김', '산책을 좋아함', '충성심이 강함'],
    liarHints: ['털이 복슬복슬', '귀여운 발바닥 젤리', '집에서 키우는 동물'],
  },
  {
    id: 'lr-drink',
    citizen: '아메리카노',
    liar: '콜라',
    citizenHints: ['카페인 충전용', '얼음 넣어 시원하게', '카페에서 주문'],
    liarHints: ['갈색 탄산음료', '얼음 동동 띄워서', '단짠 음식과 잘 어울림'],
  },
  {
    id: 'lr-season',
    citizen: '여름',
    liar: '겨울',
    citizenHints: ['휴가철 바다 가기', '선풍기 에어컨 필수', '아이스크림이 땡김'],
    liarHints: ['방학이 있음', '날씨가 극단적임', '실내에서 귤 까먹기'],
  },
  {
    id: 'lr-fruit',
    citizen: '수박',
    liar: '멜론',
    citizenHints: ['초록 줄무늬 껍질', '빨간 속살에 검은 씨', '시원하게 화채로'],
    liarHints: ['둥글고 달콤함', '초록색 과일', '여름에 먹기 좋음'],
  },
  {
    id: 'lr-sport',
    citizen: '축구',
    liar: '농구',
    citizenHints: ['발로 공을 참', '골키퍼가 있음', '11명이 한 팀'],
    liarHints: ['공을 골대에 넣음', '팀 스포츠 경기', '뛰어다니며 땀 흘림'],
  },
  {
    id: 'lr-place',
    citizen: '놀이공원',
    liar: '워터파크',
    citizenHints: ['롤러코스터 타기', '머리띠 쓰고 사진', '퍼레이드 구경'],
    liarHints: ['주말에 줄 서서 놈', '스릴 넘치는 기구', '친구들과 놀러 감'],
  },
  {
    id: 'lr-snack',
    citizen: '떡볶이',
    liar: '김밥',
    citizenHints: ['매콤달콤 빨간 소스', '어묵이랑 같이 먹음', '분식집 대표 메뉴'],
    liarHints: ['분식집에서 시킴', '돌돌 말려 있음', '소풍 갈 때 생각남'],
  },
  {
    id: 'lr-device',
    citizen: '노트북',
    liar: '태블릿',
    citizenHints: ['접었다 폈다 함', '키보드가 붙어 있음', '카페에서 작업용'],
    liarHints: ['들고 다니는 기기', '화면으로 영상 봄', '충전해서 사용함'],
  },
];
