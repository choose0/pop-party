import { useEffect, useRef, useState } from 'react';
import type {
  GameActionPayload,
  GyroBalanceState,
  RoomSnapshot,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { getServerNow } from '../utils/serverTime';

interface GyroBalanceGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

export function GyroBalanceGame({
  room,
  playerId,
  onAction,
}: GyroBalanceGameProps) {
  const state = room.gameState as GyroBalanceState | null;
  const [leftSec, setLeftSec] = useState(12);
  const [btnTilt, setBtnTilt] = useState(0);
  const pressingBtnRef = useRef(false);

  useEffect(() => {
    const iv = setInterval(() => {
      if (!room.phaseEndsAt) return;
      setLeftSec(Math.max(0, Math.ceil((room.phaseEndsAt - getServerNow()) / 1000)));
    }, 150);
    return () => clearInterval(iv);
  }, [room.phaseEndsAt]);

  useEffect(() => {
    let lastSent = 0;
    const handleOrient = (e: DeviceOrientationEvent) => {
      // 좌우 버튼을 누르고 있는 동안에는 센서 값이 버튼 입력을 덮어쓰지 않도록 무시
      if (pressingBtnRef.current) return;
      if (e.gamma === null) return;
      const now = Date.now();
      if (now - lastSent < 80) return;
      lastSent = now;
      // gamma is -90..90 left/right tilt
      const normalized = Math.max(-1, Math.min(1, e.gamma / 32));
      onAction({ type: 'gyro_tilt', tilt: normalized });
    };

    window.addEventListener('deviceorientation', handleOrient);
    return () => window.removeEventListener('deviceorientation', handleOrient);
  }, [onAction]);

  if (!state) return null;

  const myState = state.players[playerId] ?? {
    pos: 0,
    alive: true,
    survivalMs: 0,
    centerScore: 0,
  };
  const pct = Math.max(0, Math.min(100, (myState.pos + 100) / 2));

  const setTilt = (val: number) => {
    pressingBtnRef.current = val !== 0;
    setBtnTilt(val);
    onAction({ type: 'gyro_tilt', tilt: val });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          ⚖️ 자이로 균형 잡기
        </span>
        <span className="toy-pill" style={{ background: 'var(--brand-yellow)' }}>
          ⏳ {leftSec}초
        </span>
      </div>

      {/* Balance Rail */}
      <div
        className="toy-card pop-in"
        style={{
          flex: 1,
          minHeight: 200,
          background: myState.alive ? 'var(--surface)' : 'var(--brand-red-soft)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
        }}
      >
        <div className="toy-pill" style={{ background: 'var(--surface-muted)' }}>
          💨 바람 방향:{' '}
          {state.windForce > 0.2
            ? '오른쪽 강풍 →→'
            : state.windForce < -0.2
              ? '←← 왼쪽 강풍'
              : '잔잔함'}
        </div>

        {/* Track */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: 44,
            background: '#F1F5F9',
            border: '3px solid #1A1A2E',
            borderRadius: 999,
            overflow: 'hidden',
          }}
        >
          {/* Center safe zone */}
          <div
            style={{
              position: 'absolute',
              left: '32.5%',
              width: '35%',
              height: '100%',
              background: '#BBF7D0',
              borderLeft: '2px dashed #16A34A',
              borderRight: '2px dashed #16A34A',
            }}
          />
          {/* Rolling Marble */}
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: `${pct}%`,
              transform: 'translate(-50%, -50%)',
              width: 34,
              height: 34,
              borderRadius: '50%',
              background: myState.alive ? '#FF4D6D' : '#64748B',
              border: '3px solid #1A1A2E',
              transition: 'left 0.09s linear',
            }}
          />
        </div>

        <div className="font-display" style={{ fontSize: '1.35rem' }}>
          {myState.alive
            ? `중앙 보너스: ${Math.round(myState.centerScore)}점`
            : '💥 레일 밖으로 떨어졌어요!'}
        </div>
      </div>

      {/* Fallback Left/Right Tilt Buttons */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <button
          type="button"
          className="toy-btn"
          disabled={!myState.alive}
          onPointerDown={() => setTilt(-1)}
          onPointerUp={() => setTilt(0)}
          onPointerLeave={() => setTilt(0)}
          onPointerCancel={() => setTilt(0)}
          style={{
            background: btnTilt < 0 ? 'var(--brand-yellow)' : 'var(--surface)',
            fontSize: '1.3rem',
            padding: '20px 10px',
          }}
        >
          ◀ 왼쪽 기울기
        </button>
        <button
          type="button"
          className="toy-btn"
          disabled={!myState.alive}
          onPointerDown={() => setTilt(1)}
          onPointerUp={() => setTilt(0)}
          onPointerLeave={() => setTilt(0)}
          onPointerCancel={() => setTilt(0)}
          style={{
            background: btnTilt > 0 ? 'var(--brand-yellow)' : 'var(--surface)',
            fontSize: '1.3rem',
            padding: '20px 10px',
          }}
        >
          오른쪽 기울기 ▶
        </button>
      </div>

      {/* Other players */}
      <div className="toy-card" style={{ padding: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {room.players.map((p) => {
            const st = state.players[p.id];
            return (
              <span
                key={p.id}
                className="toy-pill"
                style={{
                  background: st?.alive ? 'var(--brand-mint-soft)' : 'var(--brand-red-soft)',
                  fontSize: '0.78rem',
                }}
              >
                <CharacterAvatar avatar={p.avatar} color={p.color} size={20} />
                {p.name} {st?.alive ? '⚖️' : '💥'}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
