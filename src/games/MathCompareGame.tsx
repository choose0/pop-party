import { useEffect, useState } from 'react';
import type {
  GameActionPayload,
  MathCompareState,
  RoomSnapshot,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { getServerNow } from '../utils/serverTime';
import { sound, vibrate } from '../utils/sound';

interface MathCompareGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

export function MathCompareGame({
  room,
  playerId,
  onAction,
}: MathCompareGameProps) {
  const state = room.gameState as MathCompareState | null;
  const [promptIdx, setPromptIdx] = useState(0);
  const [leftSec, setLeftSec] = useState(12);

  useEffect(() => {
    const iv = setInterval(() => {
      if (!room.phaseEndsAt) return;
      setLeftSec(Math.max(0, Math.ceil((room.phaseEndsAt - getServerNow()) / 1000)));
    }, 150);
    return () => clearInterval(iv);
  }, [room.phaseEndsAt]);

  if (!state) return null;

  const prompt = state.prompts[promptIdx % state.prompts.length];
  const myScore = state.scores[playerId] ?? { correct: 0, wrong: 0 };

  const handlePick = (choice: 'left' | 'equal' | 'right') => {
    if (choice === prompt.answer) {
      sound.playPop();
      vibrate(15);
    } else {
      sound.playBuzz();
      vibrate(40);
    }

    onAction({
      type: 'math_answer',
      promptIndex: promptIdx,
      choice,
    });
    setPromptIdx((v) => v + 1);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          🧮 부등호 스피드 암산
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

      {/* Two Expressions */}
      <div
        className="toy-card pop-in"
        style={{
          flex: 1,
          minHeight: 185,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 14,
          textAlign: 'center',
        }}
      >
        <div style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--ink-soft)' }}>
          어느 쪽 계산 결과가 더 클까요?
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              background: 'var(--surface-muted)',
              border: '2.5px solid var(--ink)',
              borderRadius: 16,
              padding: '20px 8px',
            }}
          >
            <div className="font-display" style={{ fontSize: '1.75rem' }}>
              {prompt.left}
            </div>
          </div>

          <span className="font-display" style={{ fontSize: '1.8rem', color: 'var(--brand-red)' }}>
            ?
          </span>

          <div
            style={{
              background: 'var(--surface-muted)',
              border: '2.5px solid var(--ink)',
              borderRadius: 16,
              padding: '20px 8px',
            }}
          >
            <div className="font-display" style={{ fontSize: '1.75rem' }}>
              {prompt.right}
            </div>
          </div>
        </div>

        <div style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--ink-soft)' }}>
          정답 {myScore.correct}개 · 실수 {myScore.wrong}개
        </div>
      </div>

      {/* 3 Buttons */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 0.8fr 1fr', gap: 8 }}>
        <button
          type="button"
          className="toy-btn"
          onPointerDown={() => handlePick('left')}
          style={{ background: 'var(--surface)', fontSize: '1.25rem', padding: '20px 6px' }}
        >
          ◀ 왼쪽 큼
        </button>
        <button
          type="button"
          className="toy-btn"
          onPointerDown={() => handlePick('equal')}
          style={{ background: 'var(--brand-yellow)', fontSize: '1.25rem', padding: '20px 6px' }}
        >
          = 같음
        </button>
        <button
          type="button"
          className="toy-btn"
          onPointerDown={() => handlePick('right')}
          style={{ background: 'var(--surface)', fontSize: '1.25rem', padding: '20px 6px' }}
        >
          오른쪽 큼 ▶
        </button>
      </div>

      {/* Live Scores */}
      <div className="toy-card" style={{ padding: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {room.players.map((p) => {
            const sc = state.scores[p.id] ?? { correct: 0, wrong: 0 };
            return (
              <span
                key={p.id}
                className="toy-pill"
                style={{ background: 'var(--surface-muted)', fontSize: '0.78rem' }}
              >
                <CharacterAvatar avatar={p.avatar} color={p.color} size={20} />
                {p.name} ({sc.correct}✓)
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
