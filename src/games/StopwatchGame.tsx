import { useEffect, useRef, useState } from 'react';
import type {
  GameActionPayload,
  RoomSnapshot,
  StopwatchState,
} from '../../shared/types';
import { sound, vibrate } from '../utils/sound';
import { CharacterAvatar } from '../components/CharacterAvatar';

interface StopwatchGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

export function StopwatchGame({ room, playerId, onAction }: StopwatchGameProps) {
  const state = room.gameState as StopwatchState | null;
  const [elapsedMs, setElapsedMs] = useState(0);
  const [stoppedAt, setStoppedAt] = useState<number | null>(null);
  const startPerfRef = useRef<number>(performance.now());
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    startPerfRef.current = performance.now();
    setStoppedAt(null);

    const tick = () => {
      const nowElapsed = performance.now() - startPerfRef.current;
      setElapsedMs(nowElapsed);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [state?.startedAt]);

  if (!state) return null;

  const isStopped = stoppedAt !== null || state.stoppedIds.includes(playerId);
  const isHidden = elapsedMs >= state.hideAfterMs && !isStopped;
  const targetSec = (state.targetMs / 1000).toFixed(2);
  const displaySec =
    stoppedAt !== null
      ? (stoppedAt / 1000).toFixed(2)
      : (elapsedMs / 1000).toFixed(2);

  const handleStop = () => {
    if (isStopped) return;
    const finalMs = Math.round(performance.now() - startPerfRef.current);
    setStoppedAt(finalMs);
    sound.playPop();
    vibrate(40);
    onAction({ type: 'stopwatch_stop', elapsedMs: finalMs });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          ⏱️ 블라인드 스톱워치
        </span>
        <span className="toy-pill" style={{ background: 'var(--brand-yellow)' }}>
          목표: {targetSec}초
        </span>
      </div>

      {/* Big Toybox Clock */}
      <div
        className="toy-card pop-in"
        style={{
          flex: 1,
          background: isHidden ? '#1A1A2E' : '#FFFFFF',
          color: isHidden ? '#FACC15' : '#1A1A2E',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          minHeight: 220,
          transition: 'background 0.2s ease',
        }}
      >
        <div style={{ fontWeight: 800, fontSize: '0.95rem', opacity: 0.85 }}>
          {isStopped
            ? '내 기록 전송 완료! 결과 대기 중...'
            : isHidden
              ? '🙈 숫자가 가려졌다! 감으로 세어보세요!'
              : '3초 뒤 숫자가 사라집니다!'}
        </div>

        <div
          className="font-display"
          style={{
            fontSize: '4.4rem',
            letterSpacing: 2,
            lineHeight: 1,
          }}
        >
          {isHidden ? '??.??' : `${displaySec}s`}
        </div>

        <div
          style={{
            fontSize: '0.95rem',
            fontWeight: 800,
            background: '#FEF08A',
            color: '#1A1A2E',
            padding: '6px 14px',
            borderRadius: 999,
            border: '2px solid #1A1A2E',
          }}
        >
          🎯 목표 시간: {targetSec}초
        </div>
      </div>

      {/* Giant STOP button */}
      <button
        type="button"
        className="toy-btn"
        disabled={isStopped}
        onPointerDown={handleStop}
        style={{
          background: isStopped ? 'var(--surface-muted)' : 'var(--brand-red)',
          color: isStopped ? 'var(--ink-soft)' : '#FFFFFF',
          fontSize: '1.8rem',
          padding: '24px 20px',
        }}
      >
        {isStopped ? '🔒 멈춤 완료!' : '✋ STOP!'}
      </button>

      {/* Player status */}
      <div className="toy-card" style={{ padding: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {room.players.map((p) => {
            const done = state.stoppedIds.includes(p.id);
            return (
              <span
                key={p.id}
                className="toy-pill"
                style={{
                  background: done ? 'var(--brand-mint-soft)' : 'var(--surface-muted)',
                  fontSize: '0.78rem',
                }}
              >
                <CharacterAvatar avatar={p.avatar} color={p.color} size={20} /> {p.name} {done ? '⏹️' : '⏱️'}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
