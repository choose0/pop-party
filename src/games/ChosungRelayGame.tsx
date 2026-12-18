import { useEffect, useState } from 'react';
import type {
  ChosungRelayState,
  GameActionPayload,
  RoomSnapshot,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { getServerNow } from '../utils/serverTime';
import { sound, vibrate } from '../utils/sound';

interface ChosungRelayGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

export function ChosungRelayGame({
  room,
  playerId,
  onAction,
}: ChosungRelayGameProps) {
  const state = room.gameState as ChosungRelayState | null;
  const [word, setWord] = useState('');
  const [leftSec, setLeftSec] = useState(7);

  useEffect(() => {
    setWord('');
  }, [state?.currentTurnId, state?.usedWords.length]);

  useEffect(() => {
    const iv = setInterval(() => {
      if (!state?.turnEndsAt) return;
      setLeftSec(Math.max(0, Math.ceil((state.turnEndsAt - getServerNow()) / 1000)));
    }, 150);
    return () => clearInterval(iv);
  }, [state?.turnEndsAt]);

  if (!state) return null;

  const isMyTurn = state.currentTurnId === playerId;
  const isAlive = state.aliveIds.includes(playerId);
  const turnPlayer = room.players.find((p) => p.id === state.currentTurnId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMyTurn || !word.trim()) return;
    sound.playPop();
    vibrate(20);
    onAction({ type: 'chosung_word', word: word.trim() });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          🔤 초성 서바이벌
        </span>
        <span
          className="toy-pill"
          style={{
            background: leftSec <= 3 ? 'var(--brand-red)' : 'var(--brand-yellow)',
            color: leftSec <= 3 ? '#FFF' : 'var(--ink)',
          }}
        >
          ⏳ {leftSec}초
        </span>
      </div>

      {/* Big Chosung Card */}
      <div
        className="toy-card pop-in"
        style={{
          textAlign: 'center',
          background: isMyTurn ? 'var(--brand-yellow-soft)' : 'var(--surface)',
          padding: '18px 14px',
        }}
      >
        <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--ink-soft)' }}>
          제시 초성 (2글자 단어)
        </div>
        <div className="font-display" style={{ fontSize: '3.6rem', letterSpacing: 10, margin: '4px 0' }}>
          {state.chosung}
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          {turnPlayer && (
            <CharacterAvatar
              avatar={turnPlayer.avatar}
              color={turnPlayer.color}
              size={28}
            />
          )}
          <span
            className="toy-pill"
            style={{
              background: isMyTurn ? 'var(--brand-red)' : 'var(--surface-muted)',
              color: isMyTurn ? '#FFF' : 'var(--ink)',
            }}
          >
            {isMyTurn
              ? '🔥 내 차례! 지금 입력하세요!'
              : `${turnPlayer?.name ?? '친구'}님 차례`}
          </span>
        </div>
      </div>

      {state.lastError && isMyTurn && (
        <div
          className="toy-card pop-in"
          style={{
            background: 'var(--brand-red-soft)',
            padding: '8px 12px',
            textAlign: 'center',
            fontWeight: 800,
            color: '#BE123C',
          }}
        >
          ⚠️ {state.lastError}
        </div>
      )}

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="toy-card"
        style={{ display: 'flex', gap: 8, alignItems: 'center', padding: 12 }}
      >
        <input
          className="toy-input"
          placeholder={
            !isAlive
              ? '탈락하여 관전 중입니다'
              : isMyTurn
                ? `"${state.chosung}" 2글자 입력!`
                : '내 차례를 기다리는 중...'
          }
          maxLength={6}
          disabled={!isMyTurn}
          value={word}
          onChange={(e) => setWord(e.target.value)}
        />
        <button
          type="submit"
          className="toy-btn toy-btn-sm"
          disabled={!isMyTurn || !word.trim()}
          style={{
            background: isMyTurn ? 'var(--brand-red)' : 'var(--surface-muted)',
            color: isMyTurn ? '#FFF' : 'var(--ink)',
            padding: '12px 18px',
            flexShrink: 0,
          }}
        >
          전송
        </button>
      </form>

      {/* Used Words + Survivors */}
      <div className="toy-card" style={{ padding: 12, flex: 1 }}>
        <div style={{ fontSize: '0.8rem', fontWeight: 800, marginBottom: 6, color: 'var(--ink-soft)' }}>
          나온 단어 ({state.usedWords.length}개)
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
          {state.usedWords.length === 0 ? (
            <span style={{ fontSize: '0.82rem', opacity: 0.6 }}>아직 없음</span>
          ) : (
            state.usedWords.map((u, idx) => (
              <span
                key={idx}
                className="toy-pill"
                style={{ background: 'var(--brand-yellow-soft)', fontSize: '0.8rem' }}
              >
                {u.word}
              </span>
            ))
          )}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {room.players.map((p) => {
            const alive = state.aliveIds.includes(p.id);
            return (
              <span
                key={p.id}
                className="toy-pill"
                style={{
                  background: alive ? 'var(--brand-mint-soft)' : 'var(--brand-red-soft)',
                  opacity: alive ? 1 : 0.6,
                  fontSize: '0.78rem',
                }}
              >
                <CharacterAvatar avatar={p.avatar} color={p.color} size={20} />
                {p.name} {alive ? '생존' : '💥'}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
