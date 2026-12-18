import type {
  GameActionPayload,
  MiniGamePublicState,
  Player,
  RoundResultItem,
} from '../../shared/types';

export interface ServerRoomContext {
  code: string;
  players: Player[];
  subRound: number;
  usedQuestionIds: Set<string>;
  gameState: MiniGamePublicState;
  phaseEndsAt: number | null;
  timers: Set<ReturnType<typeof setTimeout>>;
  intervals: Set<ReturnType<typeof setInterval>>;
}

export type BroadcastFn = () => void;
export type FinishRoundFn = (results: RoundResultItem[]) => void;

export interface MiniGameEngine {
  start(
    room: ServerRoomContext,
    onBroadcast: BroadcastFn,
    onFinish: FinishRoundFn
  ): void;
  handleAction(
    room: ServerRoomContext,
    playerId: string,
    action: GameActionPayload,
    onBroadcast: BroadcastFn,
    onFinish: FinishRoundFn
  ): void;
  onPlayerLeave?(
    room: ServerRoomContext,
    playerId: string,
    onBroadcast: BroadcastFn,
    onFinish: FinishRoundFn
  ): void;
  cleanup(room: ServerRoomContext): void;
}
