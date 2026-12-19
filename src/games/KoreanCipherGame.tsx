import { useEffect, useState } from 'react';
import type {
  GameActionPayload,
  KoreanCipherState,
  RoomSnapshot,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { getServerNow } from '../utils/serverTime';
import { sound, vibrate } from '../utils/sound';

interface KoreanCipherGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

export function KoreanCipherGame({
  room,
  playerId,
  onAction,
}: KoreanCipherGameProps) {
  const state = room.gameState as KoreanCipherState | null;
  const [text, setText] = useState('');
  const [leftSec, setLeftSec] = useState(24);

  useEffect(() => {
    const iv = setInterval(() => {
      if (!room.phaseEndsAt) return;
      setLeftSec(Math.max(0, Math.ceil((room.phaseEndsAt - getServerNow()) / 1000)));
    }, 150);
    return () => clearInterval(iv);
  }, [room.phaseEndsAt]);

  if (!state) return null;

  const solvedIdx = state.solvedOrder.indexOf(playerId);
  const solved = solvedIdx !== -1;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (solved || !text.trim()) return;
    sound.playPop();
    vibrate(20);
    onAction({ type: 'korean_cipher_guess', text: text.trim() });
    setText('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          🔡 외국인 금지 한국어
        </span>
        <span
          className="toy-pill"
          style={{
            background: leftSec <= 4 ? 'var(--brand-red)' : 'var(--brand-yellow)',
            color: leftSec <= 4 ? '#FFF' : 'var(--ink)',
          }}
        >
          ⏳ {leftSec}초
        </span>
      </div>

      {/* Cipher Card */}
      <div
        className="toy-card pop-in"
        style={{
          textAlign: 'center',
          padding: '26px 16px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <span className="toy-pill" style={{ background: 'var(--brand-yellow)' }}>
          💡 힌트: {state.hint}
        </span>
        <div
          className="font-display"
          style={{ fontSize: '2.35rem', lineHeight: 1.3, marginTop: 6 }}
        >
          {state.cipherText}
        </div>
      </div>

      {/* Input Form */}
      {solved ? (
        <div
          className="toy-card pop-in"
          style={{
            background: 'var(--brand-mint-soft)',
            textAlign: 'center',
            padding: 20,
          }}
        >
          <div className="font-display" style={{ fontSize: '1.5rem' }}>
            🎉 {solvedIdx + 1}등으로 해독 완료!
          </div>
          <div style={{ fontSize: '0.88rem', fontWeight: 700, marginTop: 4 }}>
            다른 친구들이 맞히길 기다리는 중...
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="toy-card"
          style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
        >
          <input
            className="toy-input"
            placeholder="원래 한국어 단어나 문장을 입력하세요!"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button
            type="submit"
            className="toy-btn"
            disabled={!text.trim()}
            style={{ background: 'var(--brand-red)', color: '#FFFFFF' }}
          >
            정답 제출!
          </button>
        </form>
      )}

      {/* Solved Chips */}
      <div className="toy-card" style={{ padding: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {room.players.map((p) => {
            const idx = state.solvedOrder.indexOf(p.id);
            const done = idx !== -1;
            return (
              <span
                key={p.id}
                className="toy-pill"
                style={{
                  background: done ? 'var(--brand-mint-soft)' : 'var(--surface-muted)',
                  fontSize: '0.78rem',
                }}
              >
                <CharacterAvatar avatar={p.avatar} color={p.color} size={20} />
                {p.name} {done ? `${idx + 1}등!` : '...'}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
