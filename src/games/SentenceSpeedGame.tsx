import { useEffect, useState } from 'react';
import type {
  GameActionPayload,
  RoomSnapshot,
  SentenceSpeedState,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { getServerNow } from '../utils/serverTime';
import { sound, vibrate } from '../utils/sound';

interface SentenceSpeedGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

function normalize(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export function SentenceSpeedGame({
  room,
  playerId,
  onAction,
}: SentenceSpeedGameProps) {
  const state = room.gameState as SentenceSpeedState | null;
  const [text, setText] = useState('');
  const [leftSec, setLeftSec] = useState(18);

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
    if (normalize(text) === normalize(state.text)) {
      sound.playSuccess();
      vibrate(35);
    } else {
      sound.playBuzz();
      vibrate(25);
    }
    onAction({ type: 'sentence_speed_guess', text });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          ⌨️ 문장 스피드 타자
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

      <div
        className="toy-card pop-in"
        style={{
          background: 'var(--surface)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: 10,
          padding: '22px 16px',
        }}
      >
        <div style={{ fontSize: '0.82rem', color: 'var(--ink-soft)' }}>
          아래 문장을 그대로 빠르게 입력하세요!
        </div>
        <div
          className="font-display"
          style={{ fontSize: '1.45rem', lineHeight: 1.45 }}
        >
          {state.text}
        </div>
      </div>

      {!solved ? (
        <form onSubmit={handleSubmit} className="toy-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input
            type="text"
            className="toy-input"
            placeholder="여기에 그대로 입력..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            onPaste={(e) => e.preventDefault()}
            autoFocus
            autoComplete="off"
          />
          <button
            type="submit"
            className="toy-btn"
            style={{ background: 'var(--brand-yellow)' }}
          >
            완타 제출!
          </button>
        </form>
      ) : (
        <div
          className="toy-card pop-in"
          style={{
            background: 'var(--brand-mint-soft)',
            textAlign: 'center',
            padding: '20px 14px',
          }}
        >
          <div className="font-display" style={{ fontSize: '1.5rem' }}>
            🎉 {solvedIdx + 1}등 완타!
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--ink-soft)', marginTop: 4 }}>
            다른 친구들이 입력 중이에요...
          </div>
        </div>
      )}

      <div className="toy-card" style={{ padding: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {room.players.map((p) => {
            const rank = state.solvedOrder.indexOf(p.id);
            const done = rank !== -1;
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
                {p.name} {done ? `(${rank + 1}등)` : '...'}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
