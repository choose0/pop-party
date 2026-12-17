export interface KoreanCipherItem {
  id: string;
  cipherText: string;
  hint: string;
  accepted: string[];
  displayAnswer: string;
}

export const KOREAN_CIPHERS: KoreanCipherItem[] = [
  {
    id: 'kc-kimchi',
    cipherText: '긺칱찎갞',
    hint: '한국인 소울푸드 찌개',
    accepted: ['김치찌개'],
    displayAnswer: '김치찌개',
  },
  {
    id: 'kc-aa',
    cipherText: '아ㅇ1스 아메ㄹ1카노',
    hint: '얼죽아의 최애 음료',
    accepted: ['아이스아메리카노', '아아'],
    displayAnswer: '아이스 아메리카노',
  },
  {
    id: 'kc-samgyeopsal',
    cipherText: '삻곂삻 솢줏',
    hint: '회식 국룰 메뉴 조합',
    accepted: ['삼겹살소주', '삼겹살에소주'],
    displayAnswer: '삼겹살 소주',
  },
  {
    id: 'kc-tteok',
    cipherText: '떢뽂이 순대 튀긺',
    hint: '분식집 3대장',
    accepted: ['떡볶이순대튀김', '떡순튀'],
    displayAnswer: '떡볶이 순대 튀김',
  },
  {
    id: 'kc-buldak',
    cipherText: '붏닭뽂음면',
    hint: '화끈하게 매운 볶음 라면',
    accepted: ['불닭볶음면'],
    displayAnswer: '불닭볶음면',
  },
  {
    id: 'kc-gohome',
    cipherText: '퇼근하곺싶다',
    hint: '직장인이 매일 외치는 말',
    accepted: ['퇴근하고싶다'],
    displayAnswer: '퇴근하고 싶다',
  },
  {
    id: 'kc-jjajang',
    cipherText: '짲잗먿 탕숚육',
    hint: '중국집 배달 국룰 조합',
    accepted: ['짜장면탕수육', '자장면탕수육'],
    displayAnswer: '짜장면 탕수육',
  },
  {
    id: 'kc-daebak',
    cipherText: '대박삮건 진짜 믜쳤따',
    hint: '깜짝 놀랐을 때 하는 리액션',
    accepted: ['대박사건진짜미쳤다', '대박사건미쳤다'],
    displayAnswer: '대박사건 진짜 미쳤다',
  },
  {
    id: 'kc-delivery',
    cipherText: '뱊닭의믠족',
    hint: '야식 시킬 때 켜는 앱',
    accepted: ['배달의민족', '배민'],
    displayAnswer: '배달의 민족',
  },
  {
    id: 'kc-seoul',
    cipherText: '갅남역 춡구',
    hint: '약속 잡을 때 많이 만나는 곳',
    accepted: ['강남역출구'],
    displayAnswer: '강남역 출구',
  },
  {
    id: 'kc-weekend',
    cipherText: '금욝일 저녁 치맥',
    hint: '일주일 중 가장 행복한 시간',
    accepted: ['금요일저녁치맥'],
    displayAnswer: '금요일 저녁 치맥',
  },
  {
    id: 'kc-melon',
    cipherText: '읺생은 실전ㅇ1다',
    hint: '뼈 때리는 명언',
    accepted: ['인생은실전이다'],
    displayAnswer: '인생은 실전이다',
  },
  {
    id: 'kc-tanghulu',
    cipherText: '탕후루 마랕탕',
    hint: '단짠 유행 조합',
    accepted: ['탕후루마라탕'],
    displayAnswer: '탕후루 마라탕',
  },
  {
    id: 'kc-coffee',
    cipherText: '월요병 귺복 커피',
    hint: '월요일 아침에 필요한 것',
    accepted: ['월요병극복커피'],
    displayAnswer: '월요병 극복 커피',
  },
];
