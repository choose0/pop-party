export interface ReverseTypingItem {
  id: string;
  word: string;
  hint: string;
}

export const REVERSE_TYPING_WORDS: ReverseTypingItem[] = [
  { id: 'rt1', word: '아메리카노', hint: '카페 기본 커피' },
  { id: 'rt2', word: '치즈떡볶이', hint: '매콤달콤 분식' },
  { id: 'rt3', word: '민트초코칩', hint: '호불호 아이스크림' },
  { id: 'rt4', word: '김치볶음밥', hint: '국민 한 그릇 요리' },
  { id: 'rt5', word: '블루투스', hint: '무선 이어폰 연결' },
  { id: 'rt6', word: '스마트폰', hint: '손 안의 작은 컴퓨터' },
  { id: 'rt7', word: '에어컨바람', hint: '여름철 필수품' },
  { id: 'rt8', word: '딸기생크림', hint: '달콤한 케이크' },
  { id: 'rt9', word: '라면사리추가', hint: '찌개에 빠지면 서운함' },
  { id: 'rt10', word: '고양이발바닥', hint: '말랑한 젤리' },
  { id: 'rt11', word: '무지개다리', hint: '비 온 뒤 하늘' },
  { id: 'rt12', word: '오므라이스', hint: '달걀이불 볶음밥' },
  { id: 'rt13', word: '편의점알바', hint: '삼각김밥과 함께' },
  { id: 'rt14', word: '바나나우유', hint: '뚱바의 정체' },
  { id: 'rt15', word: '새벽감성충', hint: '밤마다 찾아오는 기분' },
  { id: 'rt16', word: '비빔냉면', hint: '여름철 매콤한 면' },
  { id: 'rt17', word: '놀이공원', hint: '롤러코스터가 있는 곳' },
  { id: 'rt18', word: '노래방마이크', hint: '에코 빵빵하게' },
  { id: 'rt19', word: '팥빙수맛집', hint: '시원한 여름 디저트' },
  { id: 'rt20', word: '치킨무추가', hint: '후라이드와 짝꿍' },
  { id: 'rt21', word: '겨울밤군고구마', hint: '호호 불어 먹는 간식' },
  { id: 'rt22', word: '붕어빵슈크림', hint: '팥파 vs 슈파' },
  { id: 'rt23', word: '할머니손맛', hint: '따뜻한 집밥' },
  { id: 'rt24', word: '월요일좋아', hint: '스폰지밥 명대사' },
  { id: 'rt25', word: '배달의민족', hint: '야식 시키는 앱' },
  { id: 'rt26', word: '고속버스터미널', hint: '여행 출발지' },
  { id: 'rt27', word: '수박화채', hint: '시원한 여름 화채' },
  { id: 'rt28', word: '오징어게임', hint: '화제의 서바이벌' },
  { id: 'rt29', word: '아기상어', hint: '뚜루루뚜루' },
  { id: 'rt30', word: '하와이안피자', hint: '파인애플 논란' },
];

export interface SentenceSpeedItem {
  id: string;
  text: string;
}

export const SENTENCE_SPEED_PROMPTS: SentenceSpeedItem[] = [
  { id: 'ss1', text: '오늘 저녁은 치킨에 콜라로 정했다' },
  { id: 'ss2', text: '다람쥐 헌 쳇바퀴에 타고파' },
  { id: 'ss3', text: '간장 공장 공장장은 강 공장장이다' },
  { id: 'ss4', text: '아이스 아메리카노 한 잔 주세요' },
  { id: 'ss5', text: '내가 그린 기린 그림은 잘 그린 그림' },
  { id: 'ss6', text: '주말에는 늦잠 자고 브런치 먹어야지' },
  { id: 'ss7', text: '배터리 삼 퍼센트 남았는데 충전기 어디 갔지' },
  { id: 'ss8', text: '비가 오니까 파전에 막걸리 생각난다' },
  { id: 'ss9', text: '고속도로 휴게소에서는 역시 통감자지' },
  { id: 'ss10', text: '운동은 내일부터 진짜 열심히 할 거야' },
  { id: 'ss11', text: '서울특별시 창경궁 앞 벚꽃이 예쁘다' },
  { id: 'ss12', text: '늦은 밤에 먹는 라면이 세상에서 제일 맛있어' },
  { id: 'ss13', text: '지하철 문이 닫히기 전에 뛰어가지 마세요' },
  { id: 'ss14', text: '고양이 발바닥 젤리는 말랑말랑 귀여워' },
  { id: 'ss15', text: '비밀번호를 또 까먹어서 재설정해야 한다' },
  { id: 'ss16', text: '여름 휴가는 시원한 바다로 떠나고 싶어' },
  { id: 'ss17', text: '김치찌개에는 두부와 돼지고기가 필수지' },
  { id: 'ss18', text: '오늘은 왠지 행운이 가득할 것 같은 날' },
  { id: 'ss19', text: '커피 없으면 아침에 눈을 못 뜨겠어' },
  { id: 'ss20', text: '친구들이랑 게임하면 시간이 너무 빨리가' },
  { id: 'ss21', text: '경찰청 철창살은 외철창살인가 쌍철창살인가' },
  { id: 'ss22', text: '뜨거운 국물 호호 불어 맛있게 드세요' },
  { id: 'ss23', text: '장바구니에 담아만 두고 결제는 안 했다' },
  { id: 'ss24', text: '택배 도착 알림 울릴 때가 제일 설렌다' },
  { id: 'ss25', text: '에어컨 리모컨 찾다가 하루가 다 지나갔어' },
  { id: 'ss26', text: '붕어빵은 머리부터 먹어야 진짜 맛있다' },
  { id: 'ss27', text: '한강 바람 맞으며 돗자리 펴고 쉬고 싶어' },
  { id: 'ss28', text: '이불 밖은 위험하니까 집에서 놀자' },
  { id: 'ss29', text: '오늘의 할 일을 내일로 미루지 말자' },
  { id: 'ss30', text: '파티 게임 우승자는 바로 나야 나' },
];
