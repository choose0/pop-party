import { useEffect, useState } from 'react';
import type {
  GameActionPayload,
  RoomSnapshot,
  TriviaQuizState,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { getServerNow } from '../utils/serverTime';
import { sound, vibrate } from '../utils/sound';

interface TriviaQuizGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

const DIFF_BADGE: Record<
  'easy' | 'normal' | 'hard',
  { label: string; bg: string }
> = {
  easy: { label: '🟢 쉬움 (+100)', bg: 'var(--brand-mint-soft)' },
  normal: { label: '🟡 보통 (+150)', bg: 'var(--brand-yellow-soft)' },
  hard: { label: '🔴 어려움 (+220)', bg: 'var(--brand-red-soft)' },
};

export function TriviaQuizGame({
  room,
  playerId,
  onAction,
}: TriviaQuizGameProps) {
  const state = room.gameState as TriviaQuizState | null;
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [leftSec, setLeftSec] = useState(8);

  useEffect(() => {
    setSelectedIdx(null);
  }, [state?.questionIndex]);

  useEffect(() => {
    const iv = setInterval(() => {
      if (!room.phaseEndsAt) return;
      setLeftSec(Math.max(0, Math.ceil((room.phaseEndsAt - getServerNow()) / 1000)));
    }, 150);
    return () => clearInterval(iv);
  }, [room.phaseEndsAt]);

  if (!state) return null;

  const submitted = state.submittedIds.includes(playerId);
  const isRevealed = state.correctIndex !== undefined;
  const diffMeta = DIFF_BADGE[state.difficulty];

  const handleAnswer = (idx: number) => {
    if (submitted || isRevealed) return;
    sound.playPop();
    vibrate(25);
    setSelectedIdx(idx);
    onAction({ type: 'trivia_answer', index: idx });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: diffMeta.bg }}>
          {diffMeta.label}
        </span>
        <span className="toy-pill" style={{ background: 'var(--brand-yellow)' }}>
          문제 {state.questionIndex + 1}/{state.totalQuestions} | ⏳ {leftSec}초
        </span>
      </div>

      {/* Question Card */}
      <div className="toy-card pop-in" style={{ textAlign: 'center', padding: '20px 16px' }}>
        <div className="font-display" style={{ fontSize: '1.38rem', lineHeight: 1.4 }}>
          {state.question}
        </div>
      </div>

      {/* 4 Options */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {state.options.map((opt, idx) => {
          const isCorrect = isRevealed && state.correctIndex === idx;
          const isWrongMine =
            isRevealed && selectedIdx === idx && state.correctIndex !== idx;
          const isMyPick = selectedIdx === idx;

          let bg = 'var(--surface)';
          if (isCorrect) bg = 'var(--brand-mint-soft)';
          else if (isWrongMine) bg = 'var(--brand-red)';
          else if (isMyPick) bg = 'var(--brand-yellow)';

          return (
            <button
              key={idx}
              type="button"
              className="toy-btn"
              disabled={submitted || isRevealed}
              onClick={() => handleAnswer(idx)}
              style={{
                background: bg,
                color: isWrongMine ? '#FFFFFF' : '#1A1A2E',
                justifyContent: 'flex-start',
                textAlign: 'left',
                padding: '14px 16px',
                fontSize: '1.08rem',
                opacity:
                  (submitted || isRevealed) && !isCorrect && !isMyPick ? 0.6 : 1,
              }}
            >
              <span
                style={{
                  background: '#1A1A2E',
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

      {/* Live Scores */}
      <div className="toy-card" style={{ padding: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {room.players.map((p) => {
            const done = state.submittedIds.includes(p.id);
            return (
              <span
                key={p.id}
                className="toy-pill"
                style={{
                  background: done ? 'var(--brand-yellow-soft)' : 'var(--surface-muted)',
                  fontSize: '0.78rem',
                }}
              >
                <CharacterAvatar avatar={p.avatar} color={p.color} size={20} />
                {p.name} ({state.scores[p.id] ?? 0}점)
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
