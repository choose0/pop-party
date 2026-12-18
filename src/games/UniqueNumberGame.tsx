import { useEffect, useState } from 'react';
import type {
  GameActionPayload,
  RoomSnapshot,
  UniqueNumberState,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { getServerNow } from '../utils/serverTime';
import { sound, vibrate } from '../utils/sound';

interface UniqueNumberGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export function UniqueNumberGame({
  room,
  playerId,
  onAction,
}: UniqueNumberGameProps) {
  const state = room.gameState as UniqueNumberState | null;
  const [picked, setPicked] = useState<number | null>(null);
  const [leftSec, setLeftSec] = useState(10);

  useEffect(() => {
    const iv = setInterval(() => {
      if (!room.phaseEndsAt) return;
      setLeftSec(Math.max(0, Math.ceil((room.phaseEndsAt - getServerNow()) / 1000)));
    }, 150);
    return () => clearInterval(iv);
  }, [room.phaseEndsAt]);

  if (!state) return null;

  const submitted = state.submittedIds.includes(playerId);

  const pickNum = (num: number) => {
    if (submitted) return;
    sound.playPop();
    vibrate(25);
    setPicked(num);
    onAction({ type: 'unique_number_pick', num });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          🔢 눈치 숫자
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

      {/* Mode Banner */}
      <div className="toy-card pop-in" style={{ textAlign: 'center', padding: '16px 14px' }}>
        <div
          className="toy-pill"
          style={{ background: 'var(--brand-yellow)', marginBottom: 8 }}
        >
          {state.mode === 'lowest' ? '⬇️ 최소 숫자 규칙' : '⬆️ 최대 숫자 규칙'}
        </div>
        <div className="font-display" style={{ fontSize: '1.35rem', lineHeight: 1.4 }}>
          {state.mode === 'lowest'
            ? '남과 안 겹치는 가장 작은 숫자가 1등!'
            : '이번 판은 반대로! 안 겹치는 가장 큰 숫자가 1등!'}
        </div>
      </div>

      {/* 3x3 Number Pad */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        {NUMBERS.map((num) => {
          const isMine = picked === num;
          return (
            <button
              key={num}
              type="button"
              className="toy-btn"
              disabled={submitted}
              onClick={() => pickNum(num)}
              style={{
                background: isMine ? 'var(--brand-yellow)' : 'var(--surface)',
                fontSize: '2rem',
                padding: '20px 0',
                opacity: submitted && !isMine ? 0.5 : 1,
              }}
            >
              {num}
            </button>
          );
        })}
      </div>

      {/* Player submission chips */}
      <div className="toy-card" style={{ padding: 12 }}>
        <div style={{ fontSize: '0.8rem', fontWeight: 800, marginBottom: 8, opacity: 0.75 }}>
          선택 현황 ({state.submittedIds.length}/{room.players.length})
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {room.players.map((p) => {
            const done = state.submittedIds.includes(p.id);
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
                {p.name} {done ? '✓' : '...'}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
