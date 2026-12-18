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
        <span
          className="topbar-chip"
          style={{ background: 'var(--brand-yellow)', fontWeight: 700 }}
        >
          🎪 {room.phase === 'lobby' ? 'POP! PARTY' : room.code}
        </span>
        {room.phase !== 'lobby' && room.phase !== 'final_podium' && (
          <span
            className="topbar-chip"
            style={{ background: 'var(--surface)' }}
            title={`총 ${room.totalGames}개 게임 중 ${room.currentGameIndex + 1}번째 · 라운드 ${room.subRound + 1}/${room.subRoundsPerGame}`}
          >
            게임 {room.currentGameIndex + 1}/{room.totalGames} · {room.subRound + 1}R
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button
          type="button"
          className="topbar-chip"
          style={{ background: 'var(--surface)', width: 38, padding: 0 }}
          onClick={toggleMute}
          aria-label="소리 켜기/끄기"
        >
          {muted ? '🔇' : '🔊'}
        </button>
        <button
          type="button"
          className="topbar-chip"
          style={{ background: 'var(--surface-muted)' }}
          onClick={onLeave}
        >
          나가기
        </button>
      </div>
    </header>
  );
}
