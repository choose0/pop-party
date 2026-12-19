import { useEffect, useState } from 'react';
import type {
  ColorPickerState,
  GameActionPayload,
  RoomSnapshot,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { getServerNow } from '../utils/serverTime';
import { sound, vibrate } from '../utils/sound';

interface ColorPickerGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

export function ColorPickerGame({
  room,
  playerId,
  onAction,
}: ColorPickerGameProps) {
  const state = room.gameState as ColorPickerState | null;
  const [pickedHex, setPickedHex] = useState('#808080');
  const [leftSec, setLeftSec] = useState(3);

  useEffect(() => {
    const iv = setInterval(() => {
      if (!room.phaseEndsAt) return;
      setLeftSec(Math.max(0, Math.ceil((room.phaseEndsAt - getServerNow()) / 1000)));
    }, 100);
    return () => clearInterval(iv);
  }, [room.phaseEndsAt]);

  useEffect(() => {
    if (state?.phase === 'pick') {
      sound.playGo();
      vibrate(25);
    }
  }, [state?.phase]);

  if (!state) return null;

  const submitted = state.submittedIds.includes(playerId);
  const mySubmission = state.submissions[playerId];
  const canPick = state.phase === 'pick' && !submitted;

  const handleSubmit = () => {
    if (!canPick) return;
    sound.playSuccess();
    vibrate(30);
    onAction({ type: 'color_picker_submit', hex: pickedHex });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          🖌️ 색깔 기억 피커
        </span>
        <span className="toy-pill" style={{ background: 'var(--brand-yellow)' }}>
          {state.phase === 'memorize' ? `👀 기억 ${leftSec}초` : `⏳ ${leftSec}초`}
        </span>
      </div>

      {/* Target Color / Hidden Stage */}
      <div
        className="toy-card pop-in"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: 12,
          padding: '22px 16px',
          minHeight: 170,
          background: '#FFFFFF',
        }}
      >
        {state.phase === 'memorize' && state.targetHex ? (
          <>
            <div
              style={{
                width: 96,
                height: 96,
                borderRadius: 24,
                background: state.targetHex,
                border: '3px solid var(--ink)',
              }}
            />
            <div className="font-display" style={{ fontSize: '1.35rem' }}>
              이 색깔을 기억하세요!
            </div>
          </>
        ) : (
          <>
            <div
              style={{
                width: 96,
                height: 96,
                borderRadius: 24,
                background: 'var(--surface-muted)',
                border: '3px dashed var(--ink)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '2.2rem',
              }}
            >
              🎨
            </div>
            <div className="font-display" style={{ fontSize: '1.25rem' }}>
              {state.phase === 'done'
                ? '결과 집계 중...'
                : '방금 본 색깔을 피커로 재현하세요!'}
            </div>
          </>
        )}
      </div>

      {/* Color Picker Control */}
      <div className="toy-card pop-in" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                background: mySubmission?.hex ?? pickedHex,
                border: '2.5px solid var(--ink)',
              }}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>
                {submitted ? '제출된 내 색' : '내가 고른 색'}
              </div>
              <div className="font-display" style={{ fontSize: '1.2rem' }}>
                {mySubmission?.hex ?? pickedHex}
              </div>
            </div>
          </div>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              border: '2px solid var(--ink)',
              borderRadius: 12,
              padding: '8px 12px',
              background: canPick ? 'var(--brand-yellow)' : 'var(--surface-muted)',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: canPick ? 'pointer' : 'not-allowed',
              opacity: canPick ? 1 : 0.55,
            }}
          >
            🎨 색 고르기
            <input
              type="color"
              value={pickedHex}
              disabled={!canPick}
              onChange={(e) => setPickedHex(e.target.value.toUpperCase())}
              style={{ width: 24, height: 24, border: 'none', background: 'none', padding: 0 }}
            />
          </label>
        </div>

        <button
          type="button"
          className="toy-btn"
          disabled={!canPick}
          onClick={handleSubmit}
          style={{
            background: submitted ? 'var(--surface-muted)' : 'var(--brand-red)',
            color: submitted ? 'var(--ink)' : '#FFFFFF',
            fontSize: '1.2rem',
          }}
        >
          {submitted
            ? '✅ 제출 완료! 친구들 대기 중...'
            : state.phase === 'memorize'
              ? '잠시 후 색을 고를 수 있어요'
              : '🚀 이 색깔로 제출하기!'}
        </button>
      </div>

      {/* Player chips */}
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
