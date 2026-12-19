import { useEffect, useState } from 'react';
import type {
  FlagCapitalState,
  GameActionPayload,
  RoomSnapshot,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { getServerNow } from '../utils/serverTime';
import { sound, vibrate } from '../utils/sound';

interface FlagCapitalGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

export function FlagCapitalGame({
  room,
  playerId,
  onAction,
}: FlagCapitalGameProps) {
  const state = room.gameState as FlagCapitalState | null;
  const [myPick, setMyPick] = useState<string | null>(null);
  const [leftSec, setLeftSec] = useState(12);

  useEffect(() => {
    const iv = setInterval(() => {
      if (!room.phaseEndsAt) return;
      setLeftSec(Math.max(0, Math.ceil((room.phaseEndsAt - getServerNow()) / 1000)));
    }, 150);
    return () => clearInterval(iv);
  }, [room.phaseEndsAt]);

  if (!state) return null;

  const submitted = state.submittedIds.includes(playerId);

  const pickOption = (ans: string) => {
    if (submitted) return;
    sound.playPop();
    vibrate(25);
    setMyPick(ans);
    onAction({ type: 'flag_capital_guess', answer: ans });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          🌍 국기 수도 퀴즈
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

      <div
        className="toy-card pop-in"
        style={{
          background: 'var(--brand-mint-soft)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: 10,
          padding: '26px 16px',
        }}
      >
        <div
          className={state.mode === 'flag' ? '' : 'font-display'}
          style={{
            fontSize: state.mode === 'flag' ? '4.8rem' : '2rem',
            lineHeight: 1.15,
          }}
        >
          {state.prompt}
        </div>
        <div style={{ fontSize: '0.92rem', fontWeight: 600 }}>
          {state.subText}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {state.options.map((opt) => {
          const picked = myPick === opt;
          return (
            <button
              key={opt}
              type="button"
              className="toy-btn"
              disabled={submitted}
              onClick={() => pickOption(opt)}
              style={{
                background: picked ? 'var(--brand-yellow)' : 'var(--surface)',
                padding: '16px 10px',
                fontSize: '1.05rem',
                opacity: submitted && !picked ? 0.55 : 1,
              }}
            >
              {opt}
            </button>
          );
        })}
      </div>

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
