import { useEffect, useState } from 'react';
import type {
  CelebQuizState,
  GameActionPayload,
  RoomSnapshot,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { getServerNow } from '../utils/serverTime';
import { sound, vibrate } from '../utils/sound';

interface CelebQuizGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

export function CelebQuizGame({ room, playerId, onAction }: CelebQuizGameProps) {
  const state = room.gameState as CelebQuizState | null;
  const [guess, setGuess] = useState('');
  const [leftSec, setLeftSec] = useState(28);

  useEffect(() => {
    setGuess('');
  }, [state?.questionNum]);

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
    if (solved || !guess.trim()) return;
    sound.playPop();
    vibrate(20);
    onAction({ type: 'celeb_guess', text: guess.trim() });
    setGuess('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          🌟 유명인 선착순 ({state.questionNum}번 문제)
        </span>
        <span
          className="toy-pill"
          style={{
            background: leftSec <= 5 ? 'var(--brand-red)' : 'var(--brand-yellow)',
            color: leftSec <= 5 ? '#FFF' : 'var(--ink)',
          }}
        >
          ⏳ {leftSec}초
        </span>
      </div>

      {state.lastSolvedName && (
        <div
          className="toy-card pop-in"
          style={{
            background: 'var(--brand-yellow-soft)',
            padding: '8px 12px',
            textAlign: 'center',
            fontWeight: 800,
            fontSize: '0.88rem',
          }}
        >
          ⚡ 직전 정답 "{state.lastSolvedName}" 통과! 다음 인물로 넘어갑니다!
        </div>
      )}

      {/* Portrait Frame */}
      <div
        className="toy-card pop-in"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          textAlign: 'center',
        }}
      >
        {state.imageUrl ? (
          <img
            src={state.imageUrl}
            alt="유명인 퀴즈"
            style={{
              width: 170,
              height: 190,
              objectFit: 'cover',
              borderRadius: 18,
              border: '2px solid var(--ink)',
              background: 'var(--surface-muted)',
            }}
          />
        ) : (
          <div
            style={{
              width: 170,
              height: 150,
              borderRadius: 18,
              border: '3px solid var(--ink)',
              background: 'var(--surface-muted)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '3.2rem',
            }}
          >
            🕵️‍♂️
          </div>
        )}

        <span className="toy-pill" style={{ background: 'var(--surface-muted)' }}>
          💡 힌트: {state.hint}
        </span>
      </div>

      {/* Input or Locked */}
      {solved ? (
        <div
          className="toy-card pop-in"
          style={{
            background: 'var(--brand-mint-soft)',
            textAlign: 'center',
            padding: 18,
          }}
        >
          <div className="font-display" style={{ fontSize: '1.45rem' }}>
            🎉 {solvedIdx + 1}등으로 선착순 통과!
          </div>
          <div style={{ fontSize: '0.85rem', fontWeight: 700, marginTop: 4 }}>
            이미 통과하여 남은 친구들 경기를 관전 중입니다!
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="toy-card"
          style={{ display: 'flex', gap: 8, alignItems: 'center', padding: 12 }}
        >
          <input
            className="toy-input"
            placeholder="이름을 입력하세요! (예: 손흥민)"
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
          />
          <button
            type="submit"
            className="toy-btn toy-btn-sm"
            disabled={!guess.trim()}
            style={{
              background: 'var(--brand-red)',
              color: '#FFF',
              padding: '12px 18px',
              flexShrink: 0,
            }}
          >
            제출
          </button>
        </form>
      )}

      {/* Player progress */}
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
                {p.name} {done ? `${idx + 1}등✓` : '도전중'}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
