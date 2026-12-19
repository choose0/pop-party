import { useEffect, useRef, useState } from 'react';
import type {
  GameActionPayload,
  ReverseTypingState,
  RoomSnapshot,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { getServerNow } from '../utils/serverTime';
import { sound, vibrate } from '../utils/sound';

interface ReverseTypingGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

export function ReverseTypingGame({
  room,
  playerId,
  onAction,
}: ReverseTypingGameProps) {
  const state = room.gameState as ReverseTypingState | null;
  const [text, setText] = useState('');
  const [leftSec, setLeftSec] = useState(3);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const iv = setInterval(() => {
      if (!room.phaseEndsAt) return;
      setLeftSec(Math.max(0, Math.ceil((room.phaseEndsAt - getServerNow()) / 1000)));
    }, 100);
    return () => clearInterval(iv);
  }, [room.phaseEndsAt]);

  useEffect(() => {
    if (state?.phase === 'input') {
      sound.playGo();
      vibrate(25);
      inputRef.current?.focus();
    }
  }, [state?.phase]);

  if (!state) return null;

  const solvedIdx = state.solvedOrder.indexOf(playerId);
  const solved = solvedIdx !== -1;
  const canInput = state.phase === 'input' && !solved;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canInput || !text.trim()) return;
    sound.playPop();
    vibrate(20);
    onAction({ type: 'reverse_typing_guess', text });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          🔁 거꾸로 타이핑
        </span>
        <span
          className="toy-pill"
          style={{
            background:
              state.phase === 'input' && leftSec <= 4
                ? 'var(--brand-red)'
                : 'var(--brand-yellow)',
            color: state.phase === 'input' && leftSec <= 4 ? '#FFF' : 'var(--ink)',
          }}
        >
          {state.phase === 'memorize'
            ? `👀 기억 ${leftSec}초`
            : state.phase === 'blank'
              ? '⏳ 준비...'
              : `⏳ ${leftSec}초`}
        </span>
      </div>

      <div
        className="toy-card pop-in"
        style={{
          background:
            state.phase === 'memorize'
              ? 'var(--brand-yellow-soft)'
              : state.phase === 'blank'
                ? 'var(--surface-muted)'
                : 'var(--surface)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: 10,
          padding: '24px 16px',
          minHeight: 150,
        }}
      >
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          💡 {state.hint}
        </span>

        {state.phase === 'memorize' && (
          <>
            <div
              className="font-display"
              style={{ fontSize: '2.2rem', letterSpacing: '0.04em', lineHeight: 1.25 }}
            >
              {state.word}
            </div>
            <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--brand-red)' }}>
              잠시 후 가려집니다! 단어를 기억하세요!
            </div>
          </>
        )}

        {state.phase === 'blank' && (
          <>
            <div className="font-display" style={{ fontSize: '2.1rem', opacity: 0.45 }}>
              ? ? ?
            </div>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--ink-soft)' }}>
              머릿속으로 거꾸로 뒤집는 중...
            </div>
          </>
        )}

        {state.phase === 'input' && (
          <>
            <div className="font-display" style={{ fontSize: '1.65rem' }}>
              🙈 단어 숨김!
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--ink-soft)' }}>
              방금 본 단어를 거꾸로 입력하세요!
            </div>
          </>
        )}
      </div>

      {!solved ? (
        <form onSubmit={handleSubmit} className="toy-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input
            ref={inputRef}
            type="text"
            className="toy-input"
            placeholder={
              state.phase === 'input'
                ? '거꾸로 입력...'
                : '잠시 후 입력할 수 있어요!'
            }
            value={text}
            disabled={!canInput}
            onChange={(e) => setText(e.target.value)}
            autoComplete="off"
          />
          <button
            type="submit"
            className="toy-btn"
            disabled={!canInput}
            style={{ background: 'var(--brand-mint)', color: '#FFFFFF' }}
          >
            {canInput ? '정답 제출!' : '입력 대기 중...'}
          </button>
        </form>
      ) : (
        <div
          className="toy-card pop-in"
          style={{
            background: 'var(--brand-mint-soft)',
            textAlign: 'center',
            padding: '20px 14px',
          }}
        >
          <div className="font-display" style={{ fontSize: '1.5rem' }}>
            🎉 {solvedIdx + 1}등 통과!
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--ink-soft)', marginTop: 4 }}>
            다른 친구들이 입력 중이에요...
          </div>
        </div>
      )}

      <div className="toy-card" style={{ padding: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {room.players.map((p) => {
            const rank = state.solvedOrder.indexOf(p.id);
            const done = rank !== -1;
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
                {p.name} {done ? `(${rank + 1}등)` : '...'}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
