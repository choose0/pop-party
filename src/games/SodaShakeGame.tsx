import { useEffect, useRef, useState } from 'react';
import type {
  GameActionPayload,
  RoomSnapshot,
  SodaShakeState,
} from '../../shared/types';
import { getServerNow } from '../utils/serverTime';
import { sound, vibrate } from '../utils/sound';
import { CharacterAvatar } from '../components/CharacterAvatar';

interface SodaShakeGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

export function SodaShakeGame({ room, playerId, onAction }: SodaShakeGameProps) {
  const state = room.gameState as SodaShakeState | null;
  const [localPress, setLocalPress] = useState(0);
  const [leftSec, setLeftSec] = useState(10);
  const [motionEnabled, setMotionEnabled] = useState(false);
  const lastMotionRef = useRef(0);

  useEffect(() => {
    const iv = setInterval(() => {
      if (!room.phaseEndsAt) return;
      setLeftSec(Math.max(0, Math.ceil((room.phaseEndsAt - getServerNow()) / 1000)));
    }, 150);
    return () => clearInterval(iv);
  }, [room.phaseEndsAt]);

  useEffect(() => {
    const handleMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.hypot(acc.x ?? 0, acc.y ?? 0, acc.z ?? 0);
      const now = Date.now();
      if (mag > 19 && now - lastMotionRef.current > 90) {
        lastMotionRef.current = now;
        sound.playFizz();
        vibrate(15);
        setLocalPress((v) => v + 1);
        onAction({ type: 'soda_shake', amount: 2.2 });
      }
    };

    window.addEventListener('devicemotion', handleMotion);
    return () => window.removeEventListener('devicemotion', handleMotion);
  }, [onAction]);

  const requestIosMotion = async () => {
    const DME = DeviceMotionEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DME.requestPermission === 'function') {
      try {
        const res = await DME.requestPermission();
        if (res === 'granted') setMotionEnabled(true);
      } catch {
        // Ignore
      }
    } else {
      setMotionEnabled(true);
    }
  };

  if (!state) return null;

  const triggerTap = () => {
    sound.playFizz();
    vibrate(15);
    setLocalPress((v) => v + 1);
    onAction({ type: 'soda_shake', amount: 1.5 });
  };

  const myPsi = Math.round(state.progress[playerId] ?? 0);
  const maxPsi = Math.max(
    45,
    ...Object.values(state.progress).map((v) => Math.round(v))
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          🥤 쉐이크 탄산폭탄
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

      {/* Bottle + Pressure */}
      <div
        className="toy-card pop-in"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          background: 'var(--surface)',
          padding: '16px 14px',
        }}
      >
        <div
          className={localPress > 0 ? 'wobble-shake' : 'float-bob'}
          style={{ fontSize: '4.5rem', lineHeight: 1 }}
        >
          🍾
        </div>
        <div className="font-display" style={{ fontSize: '1.5rem' }}>
          내 압력: {myPsi} PSI
        </div>

        {/* Live Leaderboard Bars */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {room.players.map((p) => {
            const val = Math.round(state.progress[p.id] ?? 0);
            const pct = Math.min(100, Math.round((val / maxPsi) * 100));
            return (
              <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CharacterAvatar avatar={p.avatar} color={p.color} size={26} />
                <div
                  style={{
                    flex: 1,
                    height: 18,
                    background: '#FFFFFF',
                    border: '2px solid #1A1A2E',
                    borderRadius: 999,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      background: p.color,
                      transition: 'width 0.14s linear',
                    }}
                  />
                </div>
                <span style={{ width: 36, textAlign: 'right', fontWeight: 900, fontSize: '0.8rem' }}>
                  {val}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {!motionEnabled &&
        typeof DeviceMotionEvent !== 'undefined' &&
        typeof (DeviceMotionEvent as unknown as { requestPermission?: unknown })
          .requestPermission === 'function' && (
          <button
            type="button"
            className="toy-btn toy-btn-sm"
            style={{ background: '#E0F2FE', width: '100%' }}
            onClick={() => void requestIosMotion()}
          >
            📱 iPhone 흔들기 센서 켜기
          </button>
        )}

      <button
        type="button"
        className="toy-btn"
        onPointerDown={triggerTap}
        style={{
          flex: 1,
          minHeight: 110,
          background: 'var(--brand-red)',
          color: '#FFFFFF',
          fontSize: '1.65rem',
        }}
      >
        🫨 흔들기 / 마구 탭!!
      </button>
    </div>
  );
}
