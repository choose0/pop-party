import { useEffect, useState } from 'react';
import type {
  GameActionPayload,
  RoomSnapshot,
  StroopColorKey,
  StroopSpeedState,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { getServerNow } from '../utils/serverTime';
import { sound, vibrate } from '../utils/sound';

interface StroopSpeedGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

const BUTTONS: Array<{ key: StroopColorKey; label: string; hex: string }> = [
  { key: 'red', label: '빨강', hex: '#EF4444' },
  { key: 'blue', label: '파랑', hex: '#3B82F6' },
  { key: 'yellow', label: '노랑', hex: '#EAB308' },
  { key: 'green', label: '초록', hex: '#22C55E' },
];

const INK_HEX: Record<StroopColorKey, string> = {
  red: '#EF4444',
  blue: '#3B82F6',
  yellow: '#EAB308',
  green: '#22C55E',
};

export function StroopSpeedGame({
  room,
  playerId,
  onAction,
}: StroopSpeedGameProps) {
  const state = room.gameState as StroopSpeedState | null;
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

  const handlePick = (choiceKey: StroopColorKey) => {
    const expected =
      prompt.ask === 'ink'
        ? prompt.colorKey
        : BUTTONS.find((b) => b.label === prompt.word)?.key;

    if (choiceKey === expected) {
      sound.playPop();
      vibrate(15);
    } else {
      sound.playBuzz();
      vibrate(40);
    }

    onAction({
      type: 'stroop_answer',
      promptIndex: promptIdx,
      choiceKey,
    });
    setPromptIdx((v) => v + 1);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          🎨 색깔 배신자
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

      {/* Prompt Card */}
      <div
        className="toy-card pop-in"
        style={{
          flex: 1,
          minHeight: 190,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          textAlign: 'center',
        }}
      >
        <span
          className="toy-pill"
          style={{
            background:
              prompt.ask === 'ink'
                ? 'var(--brand-yellow)'
                : 'var(--brand-mint-soft)',
            fontSize: '1rem',
          }}
        >
          {prompt.ask === 'ink'
            ? '🎨 글자 색깔을 누르세요!'
            : '📖 글자 뜻을 누르세요!'}
        </span>

        <div
          className="font-display"
          style={{
            fontSize: '4.2rem',
            lineHeight: 1,
            color: INK_HEX[prompt.colorKey],
            textShadow:
              '2px 2px 0 #1C1B29, -1.5px -1.5px 0 #1C1B29, 1.5px -1.5px 0 #1C1B29, -1.5px 1.5px 0 #1C1B29',
          }}
        >
          {prompt.word}
        </div>

        <div style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--ink-soft)' }}>
          정답 {myScore.correct}개 · 실수 {myScore.wrong}개
        </div>
      </div>

      {/* 4 Color Choices */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {BUTTONS.map((btn) => (
          <button
            key={btn.key}
            type="button"
            className="toy-btn"
            onPointerDown={() => handlePick(btn.key)}
            style={{
              background: 'var(--surface)',
              fontSize: '1.3rem',
              padding: '18px 10px',
            }}
          >
            <span
              style={{
                width: 20,
                height: 20,
                borderRadius: '50%',
                background: btn.hex,
                border: '2px solid var(--ink)',
                display: 'inline-block',
              }}
            />
            {btn.label}
          </button>
        ))}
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
