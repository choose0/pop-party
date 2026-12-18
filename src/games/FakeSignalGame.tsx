import { useEffect, useRef } from 'react';
import type {
  FakeSignalState,
  GameActionPayload,
  RoomSnapshot,
} from '../../shared/types';
import { getServerNow } from '../utils/serverTime';
import { sound, vibrate } from '../utils/sound';
import { CharacterAvatar } from '../components/CharacterAvatar';

interface FakeSignalGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

export function FakeSignalGame({ room, playerId, onAction }: FakeSignalGameProps) {
  const state = room.gameState as FakeSignalState | null;
  const prevStatusRef = useRef<string | null>(null);

  useEffect(() => {
    if (!state) return;
    if (prevStatusRef.current !== state.status) {
      if (state.status === 'real') {
        sound.playGo();
        vibrate([30, 20, 30]);
      } else if (state.status === 'fake') {
        sound.playTick();
      }
      prevStatusRef.current = state.status;
    }
  }, [state]);

  if (!state) return null;

  const myRec = state.reactions[playerId] ?? { penalties: 0 };
  const isLocked = Boolean(myRec.lockedUntil && getServerNow() < myRec.lockedUntil);
  const reacted = myRec.ms !== undefined;

  const handleTap = () => {
    if (reacted || isLocked || state.status === 'done') return;
    if (state.status === 'waiting' || state.status === 'fake') {
      sound.playBuzz();
      vibrate([80, 40, 80]);
    } else if (state.status === 'real') {
      sound.playSuccess();
      vibrate(35);
    }
    onAction({ type: 'fake_signal_tap' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          ⚡ 가짜 신호 순발력
        </span>
        <span className="toy-pill" style={{ background: 'var(--brand-yellow)' }}>
          실수: {myRec.penalties}회
        </span>
      </div>

      {/* Traffic Spotlight Stage */}
      <button
        type="button"
        onPointerDown={handleTap}
        className="toy-card pop-in"
        style={{
          flex: 1,
          minHeight: 280,
          background: isLocked ? '#1E293B' : state.signalColor,
          color: state.status === 'waiting' || isLocked ? '#FFFFFF' : '#1A1A2E',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          cursor: 'pointer',
          transition: 'background 0.08s ease',
        }}
      >
        <div style={{ fontSize: '4.5rem', lineHeight: 1 }}>
          {reacted
            ? '⚡'
            : isLocked
              ? '😵'
              : state.status === 'real'
                ? '🟢'
                : state.status === 'fake'
                  ? '🚨'
                  : '👀'}
        </div>

        <div className="font-display" style={{ fontSize: '2.1rem', textAlign: 'center' }}>
          {reacted
            ? `${myRec.ms}ms 성공!`
            : isLocked
              ? '속았지롱! 1.2초 기절!'
              : state.signalLabel}
        </div>

        <div
          style={{
            background: 'rgba(255,255,255,0.9)',
            color: '#1A1A2E',
            border: '2.5px solid #1A1A2E',
            borderRadius: 999,
            padding: '6px 16px',
            fontWeight: 800,
            fontSize: '0.88rem',
          }}
        >
          {reacted
            ? '다른 친구들을 기다리는 중...'
            : '오직 초록불일 때만 화면을 터치!'}
        </div>
      </button>

      {/* Player Reaction Chips */}
      <div className="toy-card" style={{ padding: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {room.players.map((p) => {
            const rec = state.reactions[p.id];
            return (
              <span
                key={p.id}
                className="toy-pill"
                style={{
                  background: rec?.ms !== undefined ? 'var(--brand-mint-soft)' : 'var(--surface-muted)',
                  fontSize: '0.78rem',
                }}
              >
                <CharacterAvatar avatar={p.avatar} color={p.color} size={20} /> {p.name}{' '}
                {rec?.ms !== undefined
                  ? `${rec.ms}ms`
                  : rec?.penalties
                    ? `😵×${rec.penalties}`
                    : '...'}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
