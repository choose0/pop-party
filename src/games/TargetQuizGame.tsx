import { useEffect, useState } from 'react';
import type {
  GameActionPayload,
  RoomSnapshot,
  TargetQuizState,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { getServerNow } from '../utils/serverTime';
import { sound, vibrate } from '../utils/sound';

interface TargetQuizGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

export function TargetQuizGame({
  room,
  playerId,
  onAction,
}: TargetQuizGameProps) {
  const state = room.gameState as TargetQuizState | null;
  const [myPick, setMyPick] = useState<number | null>(null);
  const [leftSec, setLeftSec] = useState(13);

  useEffect(() => {
    const iv = setInterval(() => {
      if (!room.phaseEndsAt) return;
      setLeftSec(Math.max(0, Math.ceil((room.phaseEndsAt - getServerNow()) / 1000)));
    }, 150);
    return () => clearInterval(iv);
  }, [room.phaseEndsAt]);

  if (!state) return null;

  const isTarget = state.targetId === playerId;
  const targetPlayer = room.players.find((p) => p.id === state.targetId);
  const submitted = state.submittedIds.includes(playerId);

  const pickOption = (idx: number) => {
    if (submitted) return;
    sound.playPop();
    vibrate(25);
    setMyPick(idx);
    onAction({ type: 'target_quiz_pick', index: idx });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          🎯 이 친구를 맞혀라!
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

      {/* Target Spotlight + Question */}
      <div
        className="toy-card pop-in"
        style={{
          background: isTarget ? 'var(--brand-yellow-soft)' : 'var(--surface)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 10,
          padding: '18px 16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {targetPlayer && (
            <CharacterAvatar
              avatar={targetPlayer.avatar}
              color={targetPlayer.color}
              size={40}
            />
          )}
          <span
            className="toy-pill"
            style={{
              background: isTarget ? 'var(--brand-red)' : 'var(--brand-yellow)',
              color: isTarget ? '#FFF' : 'var(--ink)',
            }}
          >
            {isTarget
              ? '👑 내가 주인공! 진짜 내 선택을 고르세요'
              : `🕵️ ${targetPlayer?.name ?? '친구'}님의 선택을 맞혀보세요!`}
          </span>
        </div>

        <div className="font-display" style={{ fontSize: '1.38rem', lineHeight: 1.4 }}>
          {state.question}
        </div>
      </div>

      {/* 4 Options */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {state.options.map((opt, idx) => {
          const picked = myPick === idx;
          return (
            <button
              key={idx}
              type="button"
              className="toy-btn"
              disabled={submitted}
              onClick={() => pickOption(idx)}
              style={{
                background: picked ? 'var(--brand-yellow)' : 'var(--surface)',
                justifyContent: 'flex-start',
                textAlign: 'left',
                padding: '14px 16px',
                fontSize: '1.05rem',
                opacity: submitted && !picked ? 0.55 : 1,
              }}
            >
              <span
                style={{
                  background: 'var(--ink)',
                  color: '#FFF',
                  borderRadius: 8,
                  padding: '2px 9px',
                  fontSize: '0.88rem',
                  flexShrink: 0,
                }}
              >
                {idx + 1}
              </span>
              <span>{opt}</span>
            </button>
          );
        })}
      </div>

      {/* Player submission chips */}
      <div className="toy-card" style={{ padding: 10 }}>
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
