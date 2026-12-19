import { FinalPodium } from './components/FinalPodium';
import { HomeScreen } from './components/HomeScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { RoundIntro } from './components/RoundIntro';
import { RoundResult } from './components/RoundResult';
import { TopBar } from './components/TopBar';
import { BalloonChickenGame } from './games/BalloonChickenGame';
import { BasketballShootGame } from './games/BasketballShootGame';
import { BombPassGame } from './games/BombPassGame';
import { CelebQuizGame } from './games/CelebQuizGame';
import { ChosungRelayGame } from './games/ChosungRelayGame';
import { ColorHunterGame } from './games/ColorHunterGame';
import { ColorPickerGame } from './games/ColorPickerGame';
import { EmojiCipherGame } from './games/EmojiCipherGame';
import { FakeSignalGame } from './games/FakeSignalGame';
import { FlagCapitalGame } from './games/FlagCapitalGame';
import { GyroBalanceGame } from './games/GyroBalanceGame';
import { KoreanCipherGame } from './games/KoreanCipherGame';
import { MathCompareGame } from './games/MathCompareGame';
import { MiniLiarGame } from './games/MiniLiarGame';
import { QuickDrawGame } from './games/QuickDrawGame';
import { ReverseTypingGame } from './games/ReverseTypingGame';
import { SentenceSpeedGame } from './games/SentenceSpeedGame';
import { SodaShakeGame } from './games/SodaShakeGame';
import { StopwatchGame } from './games/StopwatchGame';
import { StroopSpeedGame } from './games/StroopSpeedGame';
import { TargetQuizGame } from './games/TargetQuizGame';
import { TelepathyGame } from './games/TelepathyGame';
import { TriviaQuizGame } from './games/TriviaQuizGame';
import { UniqueNumberGame } from './games/UniqueNumberGame';
import { usePartySocket } from './hooks/usePartySocket';

export function App() {
  const {
    connected,
    reconnecting,
    playerId,
    room,
    error,
    createRoom,
    joinRoom,
    addBot,
    removeBot,
    changeAvatar,
    updateRoundCount,
    startGame,
    sendReady,
    sendAction,
    nextRound,
    playAgain,
    leaveRoom,
  } = usePartySocket();

  if (!room || !playerId) {
    return (
      <HomeScreen
        connected={connected}
        error={error}
        onCreate={createRoom}
        onJoin={joinRoom}
      />
    );
  }

  return (
    <div className="app-shell">
      <TopBar room={room} onLeave={leaveRoom} />

      {(!connected || reconnecting) && (
        <div
          className="toy-pill"
          style={{
            background: 'var(--brand-yellow)',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          🔄 서버에 재연결 중...
        </div>
      )}

      <main className="stage-body">
          {room.phase === 'lobby' && (
        <LobbyScreen
          room={room}
          playerId={playerId}
          error={error}
          onAddBot={addBot}
          onRemoveBot={removeBot}
          onChangeAvatar={changeAvatar}
          onUpdateRoundCount={updateRoundCount}
          onStart={startGame}
        />
      )}

      {room.phase === 'round_intro' && (
        <RoundIntro room={room} playerId={playerId} onReady={sendReady} />
      )}

      {room.phase === 'playing' && room.currentGameId === 'telepathy' && (
        <TelepathyGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'stopwatch' && (
        <StopwatchGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'soda_shake' && (
        <SodaShakeGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'fake_signal' && (
        <FakeSignalGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'balloon_chicken' && (
        <BalloonChickenGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'trivia_quiz' && (
        <TriviaQuizGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'bomb_pass' && (
        <BombPassGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'quick_draw' && (
        <QuickDrawGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'gyro_balance' && (
        <GyroBalanceGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'color_hunter' && (
        <ColorHunterGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'unique_number' && (
        <UniqueNumberGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'stroop_speed' && (
        <StroopSpeedGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'target_quiz' && (
        <TargetQuizGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'mini_liar' && (
        <MiniLiarGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'chosung_relay' && (
        <ChosungRelayGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'math_compare' && (
        <MathCompareGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'emoji_cipher' && (
        <EmojiCipherGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'korean_cipher' && (
        <KoreanCipherGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'celeb_quiz' && (
        <CelebQuizGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'basketball_shoot' && (
        <BasketballShootGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'reverse_typing' && (
        <ReverseTypingGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'sentence_speed' && (
        <SentenceSpeedGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'flag_capital' && (
        <FlagCapitalGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}
      {room.phase === 'playing' && room.currentGameId === 'color_picker' && (
        <ColorPickerGame key={`${room.currentGameIndex}-${room.subRound}`} room={room} playerId={playerId} onAction={sendAction} />
      )}

      {room.phase === 'round_result' && (
        <RoundResult room={room} playerId={playerId} onNextRound={nextRound} />
      )}

          {room.phase === 'final_podium' && (
            <FinalPodium room={room} playerId={playerId} onPlayAgain={playAgain} />
          )}
      </main>
    </div>
  );
}

export default App;
