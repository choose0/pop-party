import { useEffect, useState } from 'react';
import type {
  BalloonChickenState,
  GameActionPayload,
  RoomSnapshot,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { getServerNow } from '../utils/serverTime';
import { sound, vibrate } from '../utils/sound';

interface BalloonChickenGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

export function BalloonChickenGame({
  room,
  playerId,
  onAction,
}: BalloonChickenGameProps) {
  const state = room.gameState as BalloonChickenState | null;
  const [leftSec, setLeftSec] = useState(16);

  useEffect(() => {
    const iv = setInterval(() => {
      if (!room.phaseEndsAt) return;
      setLeftSec(Math.max(0, Math.ceil((room.phaseEndsAt - getServerNow()) / 1000)));
    }, 150);
    return () => clearInterval(iv);
  }, [room.phaseEndsAt]);

  if (!state) return null;

  const myBalloon = state.balloons[playerId] ?? { size: 10, status: 'idle' };
  const scale = 0.65 + (myBalloon.size / 100) * 1.15;

  const startHold = () => {
    if (myBalloon.status !== 'idle') return;
    sound.playPop();
    vibrate(20);
    onAction({ type: 'balloon_pump', holding: true });
  };

  const endHold = () => {
    if (myBalloon.status !== 'pumping') return;
    sound.playSuccess();
    vibrate(30);
    onAction({ type: 'balloon_pump', holding: false });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          🎈 풍선 치킨게임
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

      {/* Main Balloon Stage */}
      <div
        className="toy-card pop-in"
        style={{
          flex: 1,
          minHeight: 220,
          background: myBalloon.status === 'popped' ? 'var(--brand-red-soft)' : 'var(--surface)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            fontSize: '4.6rem',
            lineHeight: 1,
            transform:
              myBalloon.status === 'popped' ? 'scale(1.3)' : `scale(${scale})`,
            transition: 'transform 0.1s linear',
          }}
        >
          {myBalloon.status === 'popped' ? '💥' : '🎈'}
        </div>

        <div className="font-display" style={{ fontSize: '1.7rem', marginTop: 10 }}>
          {myBalloon.status === 'popped'
            ? '펑!! 욕심내다 터졌어요!'
            : myBalloon.status === 'banked'
              ? `세이프! 크기 ${Math.round(myBalloon.size)} 확정!`
              : myBalloon.status === 'pumping'
                ? `커지는 중... ${Math.round(myBalloon.size)}`
                : '아래 버튼을 꾹 눌러서 불기!'}
        </div>
      </div>

      {/* Hold Button */}
      <button
        type="button"
        className="toy-btn"
        disabled={myBalloon.status === 'banked' || myBalloon.status === 'popped'}
        onPointerDown={startHold}
        onPointerUp={endHold}
        onPointerCancel={endHold}
        onPointerLeave={endHold}
        style={{
          background:
            myBalloon.status === 'pumping'
              ? 'var(--brand-yellow)'
              : myBalloon.status === 'banked'
                ? 'var(--brand-mint-soft)'
                : myBalloon.status === 'popped'
                  ? 'var(--surface-muted)'
                  : 'var(--brand-red)',
          color:
            myBalloon.status === 'idle' ? '#FFFFFF' : 'var(--ink)',
          fontSize: '1.5rem',
          padding: '22px 18px',
        }}
      >
        {myBalloon.status === 'pumping'
          ? '💨 손 떼면 점수 확정!'
          : myBalloon.status === 'banked'
            ? '🔒 세이프 완료!'
            : myBalloon.status === 'popped'
              ? '💥 0점 탈락!'
              : '🎈 꾹 눌러서 불기!'}
      </button>

      {/* Other Players Status */}
      <div className="toy-card" style={{ padding: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {room.players.map((p) => {
            const b = state.balloons[p.id];
            return (
              <span
                key={p.id}
                className="toy-pill"
                style={{
                  background:
                    b?.status === 'popped'
                      ? 'var(--brand-red-soft)'
                      : b?.status === 'banked'
                        ? 'var(--brand-mint-soft)'
                        : 'var(--surface-muted)',
                  fontSize: '0.78rem',
                }}
              >
                <CharacterAvatar avatar={p.avatar} color={p.color} size={20} />
                {p.name}{' '}
                {b?.status === 'popped'
                  ? '💥'
                  : b?.status === 'banked'
                    ? `🔒${Math.round(b.size)}`
                    : b?.status === 'pumping'
                      ? `🎈${Math.round(b.size)}`
                      : '...'}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
