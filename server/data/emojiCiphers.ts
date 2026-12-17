export interface EmojiCipherItem {
  id: string;
  emojis: string;
  category: string;
  answer: string;
  decoys: string[];
}

export const EMOJI_CIPHERS: EmojiCipherItem[] = [
  {
    id: 'em-titanic',
    emojis: '🚢❄️💑🎻',
    category: '영화',
    answer: '타이타닉',
    decoys: ['캐리비안의 해적', '겨울왕국', '인터스텔라'],
  },
  {
    id: 'em-parasite',
    emojis: '🍑🏠🌧️🪜',
    category: '영화',
    answer: '기생충',
    decoys: ['올드보이', '부산행', '극한직업'],
  },
  {
    id: 'em-monkey',
    emojis: '🐒🌳⬇️',
    category: '속담',
    answer: '원숭이도 나무에서 떨어진다',
    decoys: ['호랑이도 제 말 하면 온다', '가는 날이 장날', '소 잃고 외양간 고친다'],
  },
  {
    id: 'em-cow',
    emojis: '🐄❌🏚️🔨',
    category: '속담',
    answer: '소 잃고 외양간 고친다',
    decoys: ['낮말은 새가 듣고', '티끌 모아 태산', '개천에서 용 난다'],
  },
  {
    id: 'em-spiderman',
    emojis: '🕷️🕸️🧑🌆',
    category: '영화',
    answer: '스파이더맨',
    decoys: ['배트맨', '아이언맨', '앤트맨'],
  },
  {
    id: 'em-bibimbap',
    emojis: '🍚🥬🍳🌶️🥄',
    category: '음식',
    answer: '비빔밥',
    decoys: ['김치볶음밥', '오므라이스', '카레라이스'],
  },
  {
    id: 'em-harrypotter',
    emojis: '⚡👓🪄🦉',
    category: '영화',
    answer: '해리포터',
    decoys: ['반지의 제왕', '닥터 스트레인지', '나니아 연대기'],
  },
  {
    id: 'em-frog',
    emojis: '🐸🌊👁️⬆️',
    category: '속담',
    answer: '우물 안 개구리',
    decoys: ['개구리 올챙이 적 생각 못 한다', '누워서 떡 먹기', '돌다리도 두들겨 보고 건너라'],
  },
  {
    id: 'em-chimaek',
    emojis: '🍗🍺🌙',
    category: '문화/음식',
    answer: '치맥',
    decoys: ['삼겹살에 소주', '파전에 막걸리', '떡볶이에 튀김'],
  },
  {
    id: 'em-busan',
    emojis: '🚆🧟‍♂️🏃‍♂️💨',
    category: '영화',
    answer: '부산행',
    decoys: ['설국열차', '월드워Z', '서울의 봄'],
  },
  {
    id: 'em-ricecake',
    emojis: '🛌🍡👄',
    category: '속담',
    answer: '누워서 떡 먹기',
    decoys: ['그림의 떡', '식은 죽 먹기', '빛 좋은 개살구'],
  },
  {
    id: 'em-frozen',
    emojis: '❄️👸⛄🎶',
    category: '애니메이션',
    answer: '겨울왕국',
    decoys: ['라푼젤', '인사이드 아웃', '모아나'],
  },
  {
    id: 'em-slamdunk',
    emojis: '🏀🔥🧑🏻‍🦰🏆',
    category: '만화/영화',
    answer: '슬램덩크',
    decoys: ['하이큐', '테니스의 왕자', '블루 록'],
  },
  {
    id: 'em-squidgame',
    emojis: '🦑🔴🔺🟩💰',
    category: '드라마',
    answer: '오징어 게임',
    decoys: ['더 글로리', '스위트홈', '지금 우리 학교는'],
  },
];
