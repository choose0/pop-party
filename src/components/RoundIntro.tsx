import { useEffect, useRef, useState } from 'react';
import { MINI_GAMES } from '../../shared/games';
import type { RoomSnapshot } from '../../shared/types';
import { getServerNow } from '../utils/serverTime';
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
      const diff = Math.max(0, Math.ceil((room.phaseEndsAt - getServerNow()) / 1000));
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
    <>
      {/* Center (flex: 1): Game Explanation Card */}
      <div
        className="toy-card pop-in"
        style={{
          flex: 1,
          minHeight: 0,
          background: 'var(--surface)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: 12,
          padding: '18px 16px',
        }}
      >
        <span className="toy-pill" style={{ background: 'var(--brand-yellow)', fontSize: '0.88rem' }}>
          GAME {room.currentGameIndex + 1} / {room.totalGames} · {room.subRoundsPerGame}라운드
        </span>

        <div className="float-bob" style={{ fontSize: '4.2rem', lineHeight: 1 }}>
          {meta.emoji}
        </div>

        <h2 className="font-display" style={{ margin: 0, fontSize: '1.85rem' }}>
          {meta.title}
        </h2>

        <div
          style={{
            background: 'var(--surface-muted)',
            border: '2px solid var(--ink)',
            borderRadius: 16,
            padding: '12px 14px',
            fontWeight: 500,
            fontSize: '0.94rem',
            lineHeight: 1.55,
            whiteSpace: 'pre-line',
            wordBreak: 'keep-all',
            width: '100%',
          }}
        >
          {meta.howToPlay}
          {room.currentGameId === 'soda_shake' && (
            <div style={{ marginTop: 6, fontSize: '0.8rem', fontWeight: 500, color: '#E11D48' }}>
              💡 폰 흔들기 또는 화면 버튼 연타 모두 지원!
            </div>
          )}
          {room.currentGameId === 'gyro_balance' && (
            <div style={{ marginTop: 6, fontSize: '0.8rem', fontWeight: 500, color: '#0F766E' }}>
              💡 폰 기울이기(자이로) 또는 좌우 버튼 모두 지원!
            </div>
          )}
          {room.currentGameId === 'color_hunter' && (
            <div style={{ marginTop: 6, fontSize: '0.8rem', fontWeight: 500, color: '#1D4ED8' }}>
              💡 카메라 촬영 / 사진 업로드 / PC 컬러 피커 모두 지원!
            </div>
          )}
        </div>

        {(canRequestIosMotion || canRequestIosOrientation) &&
          motionStatus !== 'granted' && (
            <button
              type="button"
              className="toy-btn toy-btn-sm"
              style={{ background: 'var(--surface-muted)', width: '100%' }}
              onClick={() => void handleRequestSensor()}
            >
              {motionStatus === 'denied'
                ? '⚠️ 센서 거부됨 (화면 버튼으로 플레이 가능)'
                : '📱 iPhone 모션/자이로 센서 미리 허용하기'}
            </button>
          )}
      </div>

      {/* Bottom: Ready Chips + Ready CTA / Countdown */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0 }}>
        <div className="toy-card pop-in" style={{ padding: 12 }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--ink-soft)', marginBottom: 6 }}>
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
                    fontWeight: 500,
                    opacity: ready ? 1 : 0.8,
                    fontSize: '0.78rem',
                  }}
                >
                  <CharacterAvatar avatar={p.avatar} color={p.color} size={20} /> {p.name} {ready ? '✅' : '⏳'}
                </span>
              );
            })}
          </div>
        </div>

        {countingDown ? (
          <div
            className="toy-card pop-in"
            style={{
              background: 'var(--brand-yellow)',
              textAlign: 'center',
              padding: '14px 16px',
            }}
          >
            <div style={{ fontWeight: 500, fontSize: '0.9rem', marginBottom: 2 }}>
              모두 준비 완료! 곧 시작합니다!
            </div>
            <div className="font-display" style={{ fontSize: '2.6rem', lineHeight: 1.05 }}>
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
              fontSize: '1.2rem',
            }}
          >
            {isReady
              ? '✅ 준비 완료! 다른 친구들 대기 중...'
              : '🙋 준비 완료! (READY)'}
          </button>
        )}
      </div>
    </>
  );
}
