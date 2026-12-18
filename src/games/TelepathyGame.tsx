import { useEffect, useState } from 'react';
import type {
  GameActionPayload,
  RoomSnapshot,
  TelepathyState,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { getServerNow } from '../utils/serverTime';
import { sound, vibrate } from '../utils/sound';

interface TelepathyGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

export function TelepathyGame({ room, playerId, onAction }: TelepathyGameProps) {
  const state = room.gameState as TelepathyState | null;
  const minVal = state?.min ?? 0;
  const maxVal = state?.max ?? 100;
  const unit = state?.unit ?? '';

  const [sliderVal, setSliderVal] = useState(Math.round((minVal + maxVal) / 2));
  const [myChoice, setMyChoice] = useState<string | number | null>(null);
  const [leftSec, setLeftSec] = useState(14);

  useEffect(() => {
    setMyChoice(null);
    setSliderVal(Math.round((minVal + maxVal) / 2));
  }, [state?.question, minVal, maxVal]);

  useEffect(() => {
    const iv = setInterval(() => {
      if (!room.phaseEndsAt) return;
      setLeftSec(Math.max(0, Math.ceil((room.phaseEndsAt - getServerNow()) / 1000)));
    }, 200);
    return () => clearInterval(iv);
  }, [room.phaseEndsAt]);

  if (!state) return null;

  const submitted = state.submittedIds.includes(playerId);

  const submitBinary = (choice: 'O' | 'X' | 'A' | 'B') => {
    if (submitted) return;
    sound.playPop();
    vibrate(25);
    setMyChoice(choice);
    onAction({ type: 'telepathy_submit', value: choice });
  };

  const submitSpectrum = () => {
    if (submitted) return;
    sound.playPop();
    vibrate(25);
    setMyChoice(sliderVal);
    onAction({ type: 'telepathy_submit', value: sliderVal });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, flex: 1 }}>
      {/* Timer & Status */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          🧠 텔레파시 밸런스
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

      {/* Question */}
      <div
        className="toy-card pop-in"
        style={{
          background: 'var(--surface)',
          textAlign: 'center',
          padding: '22px 18px',
        }}
      >
        <div
          style={{
            fontSize: '0.85rem',
            fontWeight: 800,
            color: 'var(--ink-soft)',
            marginBottom: 8,
          }}
        >
          다 같이 통하는 답을 골라보세요!
        </div>
        <div
          className="font-display"
          style={{
            fontSize: '1.45rem',
            lineHeight: 1.4,
            whiteSpace: 'pre-line',
            wordBreak: 'keep-all',
          }}
        >
          {state.question}
        </div>
      </div>

      {/* Input Area */}
      {state.mode === 'ox' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <button
            type="button"
            className="toy-btn"
            disabled={submitted}
            onClick={() => submitBinary('O')}
            style={{
              background: myChoice === 'O' ? 'var(--brand-yellow)' : 'var(--surface)',
              flexDirection: 'column',
              padding: '26px 12px',
              opacity: submitted && myChoice !== 'O' ? 0.5 : 1,
            }}
          >
            <span style={{ fontSize: '2.6rem', lineHeight: 1 }}>⭕</span>
            <span className="font-display" style={{ fontSize: '1.3rem' }}>
              그렇다 (O)
            </span>
          </button>

          <button
            type="button"
            className="toy-btn"
            disabled={submitted}
            onClick={() => submitBinary('X')}
            style={{
              background: myChoice === 'X' ? 'var(--brand-yellow)' : 'var(--surface)',
              flexDirection: 'column',
              padding: '26px 12px',
              opacity: submitted && myChoice !== 'X' ? 0.5 : 1,
            }}
          >
            <span style={{ fontSize: '2.6rem', lineHeight: 1 }}>❌</span>
            <span className="font-display" style={{ fontSize: '1.3rem' }}>
              아니다 (X)
            </span>
          </button>
        </div>
      ) : state.mode === 'ab' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button
            type="button"
            className="toy-btn"
            disabled={submitted}
            onClick={() => submitBinary('A')}
            style={{
              background: myChoice === 'A' ? 'var(--brand-yellow)' : 'var(--surface)',
              padding: '20px 18px',
              fontSize: '1.15rem',
              justifyContent: 'flex-start',
              textAlign: 'left',
              opacity: submitted && myChoice !== 'A' ? 0.5 : 1,
            }}
          >
            <span
              style={{
                background: 'var(--ink)',
                color: '#FFF',
                borderRadius: 10,
                padding: '2px 10px',
                fontSize: '0.95rem',
                flexShrink: 0,
              }}
            >
              A
            </span>
            <span>{state.optionA}</span>
          </button>

          <button
            type="button"
            className="toy-btn"
            disabled={submitted}
            onClick={() => submitBinary('B')}
            style={{
              background: myChoice === 'B' ? 'var(--brand-yellow)' : 'var(--surface)',
              color: 'var(--ink)',
              padding: '20px 18px',
              fontSize: '1.15rem',
              justifyContent: 'flex-start',
              textAlign: 'left',
              opacity: submitted && myChoice !== 'B' ? 0.5 : 1,
            }}
          >
            <span
              style={{
                background: 'var(--ink)',
                color: '#FFF',
                borderRadius: 10,
                padding: '2px 10px',
                fontSize: '0.95rem',
                flexShrink: 0,
              }}
            >
              B
            </span>
            <span>{state.optionB}</span>
          </button>
        </div>
      ) : (
        <div className="toy-card pop-in" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ textAlign: 'center' }}>
            <span
              className="font-display"
              style={{
                display: 'inline-block',
                fontSize: '2.4rem',
                background: 'var(--brand-yellow)',
                border: '2px solid var(--ink)',
                borderRadius: 18,
                padding: '4px 22px',
              }}
            >
              {submitted ? myChoice : sliderVal}
              {unit}
            </span>
          </div>

          <input
            type="range"
            min={minVal}
            max={maxVal}
            value={submitted ? Number(myChoice ?? sliderVal) : sliderVal}
            disabled={submitted}
            onChange={(e) => setSliderVal(Number(e.target.value))}
            className="toy-slider"
          />

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '0.82rem',
              fontWeight: 800,
              opacity: 0.85,
            }}
          >
            <span>{state.minLabel}</span>
            <span>{state.maxLabel}</span>
          </div>

          <button
            type="button"
            className="toy-btn"
            disabled={submitted}
            onClick={submitSpectrum}
            style={{
              background: submitted ? 'var(--surface-muted)' : 'var(--brand-red)',
              color: submitted ? 'var(--ink)' : '#FFFFFF',
              fontSize: '1.2rem',
            }}
          >
            {submitted ? '✅ 선택 완료! 친구들 기다리는 중...' : '텔레파시 전송! ✨'}
          </button>
        </div>
      )}

      {/* Player submission chips */}
      <div className="toy-card" style={{ padding: 12 }}>
        <div style={{ fontSize: '0.8rem', fontWeight: 800, marginBottom: 8, opacity: 0.75 }}>
          응답 현황 ({state.submittedIds.length}/{room.players.length})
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
                  opacity: done ? 1 : 0.65,
                  fontSize: '0.78rem',
                }}
              >
                <CharacterAvatar avatar={p.avatar} color={p.color} size={20} /> {p.name} {done ? '✓' : '...'}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
