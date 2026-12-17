export interface TriviaQuestionItem {
  id: string;
  difficulty: 'easy' | 'normal' | 'hard';
  question: string;
  options: string[];
  correctIndex: number;
}

export const TRIVIA_QUESTIONS: TriviaQuestionItem[] = [
  // EASY (8)
  {
    id: 'ez-1',
    difficulty: 'easy',
    question: '태양계에서 가장 큰 행성은 무엇일까요?',
    options: ['지구', '화성', '목성', '토성'],
    correctIndex: 2,
  },
  {
    id: 'ez-2',
    difficulty: 'easy',
    question: '대한민국의 국보 1호였던(현재 지정번호 폐지) 문화재는?',
    options: ['경복궁', '숭례문', '석굴암', '첨성대'],
    correctIndex: 1,
  },
  {
    id: 'ez-3',
    difficulty: 'easy',
    question: '빛의 삼원색에 포함되지 않는 색은?',
    options: ['빨강(R)', '초록(G)', '파랑(B)', '노랑(Y)'],
    correctIndex: 3,
  },
  {
    id: 'ez-4',
    difficulty: 'easy',
    question: '한글을 창제하고 반포한 조선의 왕은?',
    options: ['태조', '세종대왕', '영조', '정조'],
    correctIndex: 1,
  },
  {
    id: 'ez-5',
    difficulty: 'easy',
    question: '다음 중 포유류가 아닌 동물은?',
    options: ['고래', '박쥐', '펭귄', '오리너구리'],
    correctIndex: 2,
  },
  {
    id: 'ez-6',
    difficulty: 'easy',
    question: '축구 경기에서 한 팀의 정규 선발 인원은 몇 명인가요?',
    options: ['9명', '10명', '11명', '12명'],
    correctIndex: 2,
  },
  {
    id: 'ez-7',
    difficulty: 'easy',
    question: '물의 화학식은 무엇인가요?',
    options: ['CO2', 'H2O', 'O2', 'NaCl'],
    correctIndex: 1,
  },
  {
    id: 'ez-8',
    difficulty: 'easy',
    question: '피아노의 표준 건반 개수는 총 몇 개일까요?',
    options: ['72개', '84개', '88개', '96개'],
    correctIndex: 2,
  },

  // NORMAL (8)
  {
    id: 'nm-1',
    difficulty: 'normal',
    question: '세계에서 면적이 가장 넓은 나라는?',
    options: ['캐나다', '중국', '미국', '러시아'],
    correctIndex: 3,
  },
  {
    id: 'nm-2',
    difficulty: 'normal',
    question: '인체에서 가장 단단한 부위는 어디일까요?',
    options: ['대퇴골(허벅지뼈)', '두개골', '치아의 법랑질', '무릎뼈'],
    correctIndex: 2,
  },
  {
    id: 'nm-3',
    difficulty: 'normal',
    question: '에펠탑은 여름철 기온이 올라가면 열팽창으로 높이가 어떻게 될까요?',
    options: ['약 15cm 높아진다', '약 15cm 낮아진다', '변화가 없다', '1m 이상 높아진다'],
    correctIndex: 0,
  },
  {
    id: 'nm-4',
    difficulty: 'normal',
    question: '원소기호 "Au"가 뜻하는 금속은 무엇인가요?',
    options: ['은(Silver)', '금(Gold)', '알루미늄', '구리(Copper)'],
    correctIndex: 1,
  },
  {
    id: 'nm-5',
    difficulty: 'normal',
    question: '올림픽 오륜기 색상에 포함되지 않는 색은?',
    options: ['노랑', '초록', '보라', '검정'],
    correctIndex: 2,
  },
  {
    id: 'nm-6',
    difficulty: 'normal',
    question: '커피의 원산지로 알려진 나라는 어디인가요?',
    options: ['브라질', '콜롬비아', '에티오피아', '베트남'],
    correctIndex: 2,
  },
  {
    id: 'nm-7',
    difficulty: 'normal',
    question: '다음 중 소리의 속도가 가장 빠른 매질은?',
    options: ['진공', '공기', '물', '철(고체)'],
    correctIndex: 3,
  },
  {
    id: 'nm-8',
    difficulty: 'normal',
    question: '컴퓨터 마우스를 처음 발명한 사람은?',
    options: ['스티브 잡스', '더글러스 엥겔바트', '빌 게이츠', '앨런 튜링'],
    correctIndex: 1,
  },

  // HARD (8)
  {
    id: 'hd-1',
    difficulty: 'hard',
    question: '문어의 심장은 총 몇 개일까요?',
    options: ['1개', '2개', '3개', '4개'],
    correctIndex: 2,
  },
  {
    id: 'hd-2',
    difficulty: 'hard',
    question: '금성에서 태양이 뜨는 방향은 어디일까요?',
    options: ['동쪽', '서쪽', '남쪽', '북쪽'],
    correctIndex: 1,
  },
  {
    id: 'hd-3',
    difficulty: 'hard',
    question: '바나나는 식물학적으로 어떤 분류에 속할까요?',
    options: ['나무 열매', '장과(베리류)', '견과류', '뿌리줄기'],
    correctIndex: 1,
  },
  {
    id: 'hd-4',
    difficulty: 'hard',
    question: '세계에서 가장 짧은 전쟁(영국 vs 잔지바르, 1896)은 몇 분 만에 끝났을까요?',
    options: ['약 38분', '약 3시간', '약 12시간', '약 24시간'],
    correctIndex: 0,
  },
  {
    id: 'hd-5',
    difficulty: 'hard',
    question: '고대 로마에서 처음 "샐러리(월급, Salary)"의 어원이 된 지급 물품은?',
    options: ['올리브유', '소금', '포도주', '은화'],
    correctIndex: 1,
  },
  {
    id: 'hd-6',
    difficulty: 'hard',
    question: '체스 판의 총 칸 수는 몇 칸일까요?',
    options: ['49칸', '64칸', '81칸', '100칸'],
    correctIndex: 1,
  },
  {
    id: 'hd-7',
    difficulty: 'hard',
    question: '꿀벌이 1kg의 꿀을 모으기 위해 방문하는 꽃의 수는 대략 몇 송이일까요?',
    options: ['약 1만 송이', '약 10만 송이', '약 400만 송이', '약 1억 송이'],
    correctIndex: 2,
  },
  {
    id: 'hd-8',
    difficulty: 'hard',
    question: '지구에서 가장 깊은 해구인 마리아나 해구의 최대 수심은 약 몇 m일까요?',
    options: ['약 5,500m', '약 8,800m', '약 11,000m', '약 15,000m'],
    correctIndex: 2,
  },
];
