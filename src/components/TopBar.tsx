import { useState } from 'react';
import type { RoomSnapshot } from '../../shared/types';
import { sound } from '../utils/sound';

interface TopBarProps {
  room: RoomSnapshot;
  onLeave: () => void;
}

export function TopBar({ room, onLeave }: TopBarProps) {
  const [muted, setMuted] = useState(sound.muted);

  const toggleMute = () => {
    const next = !muted;
    sound.muted = next;
    setMuted(next);
    if (!next) sound.playPop();
  };

  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        flexShrink: 0,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {room.phase === 'lobby' ? (
          <span
            className="toy-pill"
            style={{ background: 'var(--brand-yellow)', fontSize: '0.85rem' }}
          >
            🎪 POP! PARTY
          </span>
        ) : (
          <span
            className="toy-pill"
            style={{ background: 'var(--brand-yellow)', fontSize: '0.85rem' }}
          >
            🎪 {room.code}
          </span>
        )}
        {room.phase !== 'lobby' && room.phase !== 'final_podium' && (
          <span
            className="toy-pill"
            style={{ background: 'var(--surface)', fontWeight: 500 }}
          >
            게임 {room.currentGameIndex + 1}/{room.totalGames} · {room.subRound + 1}/{room.subRoundsPerGame}R
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button
          type="button"
          className="toy-btn toy-btn-sm"
          style={{ background: 'var(--surface)' }}
          onClick={toggleMute}
          aria-label="소리 켜기/끄기"
        >
          {muted ? '🔇' : '🔊'}
        </button>
        <button
          type="button"
          className="toy-btn toy-btn-sm"
          style={{ background: 'var(--surface-muted)', fontSize: '0.82rem' }}
          onClick={onLeave}
        >
          나가기
        </button>
      </div>
    </header>
  );
}
