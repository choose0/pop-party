import { useEffect, useState } from 'react';
import type {
  EmojiCipherState,
  GameActionPayload,
  RoomSnapshot,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { getServerNow } from '../utils/serverTime';
import { sound, vibrate } from '../utils/sound';

interface EmojiCipherGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

export function EmojiCipherGame({
  room,
  playerId,
  onAction,
}: EmojiCipherGameProps) {
  const state = room.gameState as EmojiCipherState | null;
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
    onAction({ type: 'emoji_guess', answer: ans });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          🧩 이모지 암호 해독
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

      {/* Emoji Card */}
      <div
        className="toy-card pop-in"
        style={{
          textAlign: 'center',
          padding: '26px 14px',
        }}
      >
        <span className="toy-pill" style={{ background: 'var(--brand-yellow)', marginBottom: 10 }}>
          분야: {state.category}
        </span>
        <div style={{ fontSize: '3.4rem', letterSpacing: 6, marginTop: 6 }}>
          {state.emojis}
        </div>
      </div>

      {/* 4 Options */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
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
                fontSize: '1.12rem',
                padding: '15px 14px',
                opacity: submitted && !picked ? 0.55 : 1,
              }}
            >
              {opt}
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
