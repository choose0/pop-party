import { useEffect, useRef, useState } from 'react';
import { MINI_GAMES } from '../../shared/games';
import type { RoomSnapshot } from '../../shared/types';
import { sound, vibrate } from '../utils/sound';
import { CharacterAvatar } from './CharacterAvatar';

interface RoundIntroProps {
  room: RoomSnapshot;
  playerId: string;
  onReady: () => void;
}

export function RoundIntro({ room, playerId, onReady }: RoundIntroProps) {
  const meta = room.currentGameId ? MINI_GAMES[room.currentGameId] : null;
  const [leftSec, setLeftSec] = useState<number>(3);
  const [motionStatus, setMotionStatus] = useState<'idle' | 'granted' | 'denied'>('idle');
  const prevSecRef = useRef<number | null>(null);

  useEffect(() => {
    if (!room.phaseEndsAt) {
      setLeftSec(3);
      prevSecRef.current = null;
      return;
    }

    const update = () => {
      if (!room.phaseEndsAt) return;
      const diff = Math.max(0, Math.ceil((room.phaseEndsAt - Date.now()) / 1000));
      setLeftSec(diff);
      if (prevSecRef.current !== diff) {
        if (diff > 0) {
          sound.playTick();
        } else {
          sound.playGo();
          vibrate(40);
        }
        prevSecRef.current = diff;
      }
    };

    update();
    const iv = setInterval(update, 100);
    return () => clearInterval(iv);
  }, [room.phaseEndsAt]);

  if (!meta) return null;

  const isReady = room.readyIds.includes(playerId);
  const countingDown = room.phaseEndsAt !== null;
  const canRequestIosMotion =
    room.currentGameId === 'soda_shake' &&
    typeof DeviceMotionEvent !== 'undefined' &&
    typeof (DeviceMotionEvent as unknown as { requestPermission?: unknown })
      .requestPermission === 'function';

  const canRequestIosOrientation =
    room.currentGameId === 'gyro_balance' &&
    typeof DeviceOrientationEvent !== 'undefined' &&
    typeof (DeviceOrientationEvent as unknown as { requestPermission?: unknown })
      .requestPermission === 'function';

  const handleRequestSensor = async () => {
    const TargetEvent =
      room.currentGameId === 'gyro_balance'
        ? (DeviceOrientationEvent as unknown as {
            requestPermission?: () => Promise<'granted' | 'denied'>;
          })
        : (DeviceMotionEvent as unknown as {
            requestPermission?: () => Promise<'granted' | 'denied'>;
          });
    if (typeof TargetEvent.requestPermission !== 'function') return;
    try {
      const res = await TargetEvent.requestPermission();
      setMotionStatus(res === 'granted' ? 'granted' : 'denied');
      if (res === 'granted') sound.playSuccess();
    } catch {
      setMotionStatus('denied');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, flex: 1 }}>
      {/* Game Explanation Card */}
      <div
        className="toy-card pop-in"
        style={{
          background: 'var(--surface)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 12,
          padding: '22px 18px',
        }}
      >
        <span className="toy-pill" style={{ background: 'var(--brand-yellow)', fontSize: '0.95rem' }}>
          GAME {room.currentGameIndex + 1} / {room.totalGames} · {room.subRoundsPerGame}라운드
        </span>

        <div className="float-bob" style={{ fontSize: '4.5rem', lineHeight: 1 }}>
          {meta.emoji}
        </div>

        <h2 className="font-display" style={{ margin: 0, fontSize: '2rem' }}>
          {meta.title}
        </h2>

        <div
          style={{
            background: 'var(--surface-muted)',
            border: '2px solid var(--ink)',
            borderRadius: 16,
            padding: '14px 16px',
            fontWeight: 800,
            fontSize: '0.98rem',
            lineHeight: 1.55,
            whiteSpace: 'pre-line',
            wordBreak: 'keep-all',
            width: '100%',
          }}
        >
          {meta.howToPlay}
          {room.currentGameId === 'soda_shake' && (
            <div style={{ marginTop: 6, fontSize: '0.82rem', color: '#E11D48' }}>
              💡 폰 흔들기 또는 화면 버튼 연타 모두 지원!
            </div>
          )}
          {room.currentGameId === 'gyro_balance' && (
            <div style={{ marginTop: 6, fontSize: '0.82rem', color: '#0F766E' }}>
              💡 폰 기울이기(자이로) 또는 좌우 버튼 모두 지원!
            </div>
          )}
          {room.currentGameId === 'color_hunter' && (
            <div style={{ marginTop: 6, fontSize: '0.82rem', color: '#1D4ED8' }}>
              💡 카메라 촬영 / 사진 업로드 / PC 컬러 피커 모두 지원!
            </div>
          )}
        </div>

        {(canRequestIosMotion || canRequestIosOrientation) &&
          motionStatus !== 'granted' && (
            <button
              type="button"
              className="toy-btn toy-btn-sm"
              style={{ background: '#E0F2FE', width: '100%' }}
              onClick={() => void handleRequestSensor()}
            >
              {motionStatus === 'denied'
                ? '⚠️ 센서 거부됨 (화면 버튼으로 플레이 가능)'
                : '📱 iPhone 모션/자이로 센서 미리 허용하기'}
            </button>
          )}
      </div>

      {/* Player Ready Status Chips */}
      <div className="toy-card pop-in" style={{ padding: 14 }}>
        <div style={{ fontSize: '0.85rem', fontWeight: 800, marginBottom: 8 }}>
          준비 현황 ({room.readyIds.length}/{room.players.length})
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {room.players.map((p) => {
            const ready = room.readyIds.includes(p.id);
            return (
              <span
                key={p.id}
                className="toy-pill"
                style={{
                  background: ready ? 'var(--brand-mint-soft)' : 'var(--surface-muted)',
                  opacity: ready ? 1 : 0.78,
                  fontSize: '0.82rem',
                }}
              >
                <CharacterAvatar avatar={p.avatar} color={p.color} size={22} /> {p.name} {ready ? '✅ 준비' : '⏳ 대기'}
              </span>
            );
          })}
        </div>
      </div>

      {/* Countdown or Ready Button */}
      {countingDown ? (
        <div
          className="toy-card pop-in"
          style={{
            background: 'var(--brand-yellow)',
            textAlign: 'center',
            padding: '20px 16px',
          }}
        >
          <div style={{ fontWeight: 800, fontSize: '0.95rem', marginBottom: 4 }}>
            모두 준비 완료! 곧 시작합니다!
          </div>
          <div className="font-display" style={{ fontSize: '3.2rem', lineHeight: 1.1 }}>
            {leftSec > 0 ? `${leftSec}` : 'START! 🚀'}
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="toy-btn"
          disabled={isReady}
          onClick={() => {
            sound.playPop();
            vibrate(25);
            onReady();
          }}
          style={{
            background: isReady ? 'var(--surface-muted)' : 'var(--brand-red)',
            color: isReady ? 'var(--ink)' : '#FFFFFF',
            fontSize: '1.35rem',
            padding: '18px 20px',
          }}
        >
          {isReady
            ? '✅ 준비 완료! 다른 친구들 대기 중...'
            : '🙋 준비 완료! (READY)'}
        </button>
      )}
    </div>
  );
}
