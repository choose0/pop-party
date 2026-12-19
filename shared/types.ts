export type MiniGameId =
  | 'telepathy'
  | 'stopwatch'
  | 'soda_shake'
  | 'fake_signal'
  | 'balloon_chicken'
  | 'trivia_quiz'
  | 'bomb_pass'
  | 'quick_draw'
  | 'gyro_balance'
  | 'color_hunter'
  | 'unique_number'
  | 'stroop_speed'
  | 'target_quiz'
  | 'mini_liar'
  | 'chosung_relay'
  | 'math_compare'
  | 'emoji_cipher'
  | 'korean_cipher'
  | 'celeb_quiz'
  | 'basketball_shoot'
  | 'reverse_typing'
  | 'sentence_speed'
  | 'flag_capital'
  | 'color_picker';

export type GamePhase =
  | 'lobby'
  | 'round_intro'
  | 'playing'
  | 'round_result'
  | 'final_podium';

export interface Player {
  id: string;
  name: string;
  avatar: string;
  color: string;
  score: number;
  isHost: boolean;
  isBot: boolean;
  connected: boolean;
}

export interface MiniGameMeta {
  id: MiniGameId;
  title: string;
  subtitle: string;
  emoji: string;
  accentColor: string;
  howToPlay: string;
}

export interface RoundResultItem {
  playerId: string;
  delta: number;
  detail: string;
  badge?: string;
  rank: number;
}

export interface TelepathyState {
  mode: 'ox' | 'ab' | 'spectrum';
  question: string;
  optionA?: string;
  optionB?: string;
  min?: number;
  max?: number;
  unit?: string;
  minLabel?: string;
  maxLabel?: string;
  submittedIds: string[];
  revealedChoices?: Record<string, string | number>;
  groupTarget?: string | number;
  perfectSync?: boolean;
}

export interface StopwatchState {
  targetMs: number;
  hideAfterMs: number;
  startedAt: number;
  stoppedIds: string[];
  revealedTimes?: Record<string, number>;
}

export interface SodaShakeState {
  startedAt: number;
  durationMs: number;
  progress: Record<string, number>;
  exploded?: boolean;
}

export interface FakeSignalReaction {
  ms?: number;
  penalties: number;
  lockedUntil?: number;
}

export interface FakeSignalState {
  status: 'waiting' | 'fake' | 'real' | 'done';
  signalLabel: string;
  signalColor: string;
  signalStartedAt?: number;
  fakeCount: number;
  reactions: Record<string, FakeSignalReaction>;
}

export interface BalloonChickenState {
  startedAt: number;
  durationMs: number;
  balloons: Record<
    string,
    { size: number; status: 'idle' | 'pumping' | 'banked' | 'popped' }
  >;
}

export interface TriviaQuizState {
  questionIndex: number;
  totalQuestions: number;
  difficulty: 'easy' | 'normal' | 'hard';
  points: number;
  question: string;
  options: string[];
  submittedIds: string[];
  correctIndex?: number;
  scores: Record<string, number>;
}

export interface BombPassState {
  holderId: string;
  missionSeq: string[];
  missionProgress: number;
  passCounts: Record<string, number>;
  exploded?: boolean;
  victimId?: string;
}

export interface QuickDrawStroke {
  points: Array<[number, number]>;
  color: string;
}

export interface QuickDrawState {
  drawerId: string;
  secretWord: string;
  options: string[];
  strokes: QuickDrawStroke[];
  guessedIds: string[];
  correctIds: string[];
}

export interface GyroBalanceState {
  startedAt: number;
  durationMs: number;
  windForce: number;
  players: Record<
    string,
    { pos: number; alive: boolean; survivalMs: number; centerScore: number }
  >;
}

export interface ColorHunterState {
  targetHex: string;
  targetName: string;
  submittedIds: string[];
  submissions: Record<string, { hex: string; similarity: number }>;
}

export interface UniqueNumberState {
  mode: 'lowest' | 'highest';
  submittedIds: string[];
  revealedPicks?: Record<string, number>;
}

export type StroopColorKey = 'red' | 'blue' | 'yellow' | 'green';

export interface StroopPrompt {
  word: string;
  colorKey: StroopColorKey;
  ask: 'meaning' | 'ink';
}

export interface StroopSpeedState {
  startedAt: number;
  durationMs: number;
  prompts: StroopPrompt[];
  scores: Record<string, { correct: number; wrong: number }>;
}

export interface TargetQuizState {
  targetId: string;
  question: string;
  options: string[];
  submittedIds: string[];
  targetChoiceIndex?: number;
}

export interface MiniLiarState {
  stage: 'hint' | 'vote' | 'done';
  words: Record<string, string>;
  turnOrder: string[];
  currentTurnId: string | null;
  turnEndsAt: number | null;
  hints: Array<{ playerId: string; text: string }>;
  votedIds: string[];
  liarId?: string;
}

export interface ChosungRelayState {
  chosung: string;
  currentTurnId: string;
  turnEndsAt: number;
  aliveIds: string[];
  eliminatedIds: string[];
  usedWords: Array<{ playerId: string; word: string }>;
  lastError?: string;
}

export interface MathComparePrompt {
  left: string;
  right: string;
  answer: 'left' | 'equal' | 'right';
}

export interface MathCompareState {
  startedAt: number;
  durationMs: number;
  prompts: MathComparePrompt[];
  scores: Record<string, { correct: number; wrong: number }>;
}

export interface EmojiCipherState {
  emojis: string;
  category: string;
  options: string[];
  submittedIds: string[];
  correctIds: string[];
}

export interface KoreanCipherState {
  cipherText: string;
  hint: string;
  solvedOrder: string[];
}

export interface CelebQuizState {
  imageUrl: string | null;
  hint: string;
  questionNum: number;
  solvedOrder: string[];
  lastSolvedName?: string;
}

export interface BasketballShootState {
  startedAt: number;
  durationMs: number;
  movingHoop: boolean;
  scores: Record<string, number>;
}

export interface ReverseTypingState {
  phase: 'memorize' | 'blank' | 'input';
  word: string | null;
  hint: string;
  solvedOrder: string[];
}

export interface SentenceSpeedState {
  text: string;
  solvedOrder: string[];
}

export interface FlagCapitalState {
  mode: 'flag' | 'capital';
  prompt: string;
  subText: string;
  options: string[];
  submittedIds: string[];
  correctIds: string[];
}

export interface ColorPickerState {
  phase: 'memorize' | 'pick' | 'done';
  targetHex: string | null;
  targetName: string;
  submittedIds: string[];
  submissions: Record<string, { hex: string; similarity: number }>;
}

export type MiniGamePublicState =
  | TelepathyState
  | StopwatchState
  | SodaShakeState
  | FakeSignalState
  | BalloonChickenState
  | TriviaQuizState
  | BombPassState
  | QuickDrawState
  | GyroBalanceState
  | ColorHunterState
  | UniqueNumberState
  | StroopSpeedState
  | TargetQuizState
  | MiniLiarState
  | ChosungRelayState
  | MathCompareState
  | EmojiCipherState
  | KoreanCipherState
  | CelebQuizState
  | BasketballShootState
  | ReverseTypingState
  | SentenceSpeedState
  | FlagCapitalState
  | ColorPickerState
  | null;

export interface RoomSnapshot {
  code: string;
  phase: GamePhase;
  players: Player[];
  hostId: string;
  roundCount: number;
  selectedGames: MiniGameId[];
  currentGameIndex: number;
  totalGames: number;
  subRound: number;
  subRoundsPerGame: number;
  currentRound: number;
  totalRounds: number;
  currentGameId: MiniGameId | null;
  gameState: MiniGamePublicState;
  roundResults: RoundResultItem[];
  readyIds: string[];
  phaseEndsAt: number | null;
  serverNow: number;
}

export interface CreateRoomPayload {
  name: string;
  avatar: string;
  color: string;
  token?: string;
}

export interface JoinRoomPayload {
  code: string;
  name: string;
  avatar: string;
  color: string;
  token?: string;
}

export interface RejoinRoomPayload {
  code: string;
  token: string;
}

export type GameActionPayload =
  | { type: 'telepathy_submit'; value: string | number }
  | { type: 'stopwatch_stop'; elapsedMs?: number }
  | { type: 'soda_shake'; amount: number }
  | { type: 'fake_signal_tap' }
  | { type: 'balloon_pump'; holding: boolean }
  | { type: 'trivia_answer'; index: number }
  | { type: 'bomb_mission_step'; arrow: string }
  | { type: 'bomb_pass_to'; targetId: string }
  | { type: 'draw_stroke'; points: Array<[number, number]>; color: string }
  | { type: 'draw_clear' }
  | { type: 'draw_guess'; word: string }
  | { type: 'gyro_tilt'; tilt: number }
  | { type: 'color_submit'; hex: string; similarity: number }
  | { type: 'unique_number_pick'; num: number }
  | { type: 'stroop_answer'; promptIndex: number; choiceKey: StroopColorKey }
  | { type: 'target_quiz_pick'; index: number }
  | { type: 'liar_hint'; text: string }
  | { type: 'liar_vote'; targetId: string }
  | { type: 'chosung_word'; word: string }
  | { type: 'math_answer'; promptIndex: number; choice: 'left' | 'equal' | 'right' }
  | { type: 'emoji_guess'; answer: string }
  | { type: 'korean_cipher_guess'; text: string }
  | { type: 'celeb_guess'; text: string }
  | { type: 'basketball_score'; swish: boolean }
  | { type: 'reverse_typing_guess'; text: string }
  | { type: 'sentence_speed_guess'; text: string }
  | { type: 'flag_capital_guess'; answer: string }
  | { type: 'color_picker_submit'; hex: string };
