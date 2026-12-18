import { useEffect, useState } from 'react';
import type {
  ColorHunterState,
  GameActionPayload,
  RoomSnapshot,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import {
  computeColorSimilarity,
  extractDominantCenterHex,
} from '../utils/colorMath';
import { getServerNow } from '../utils/serverTime';
import { sound, vibrate } from '../utils/sound';

interface ColorHunterGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

export function ColorHunterGame({
  room,
  playerId,
  onAction,
}: ColorHunterGameProps) {
  const state = room.gameState as ColorHunterState | null;
  const [pickedHex, setPickedHex] = useState('#FFFFFF');
  const [leftSec, setLeftSec] = useState(40);
  const [loadingPhoto, setLoadingPhoto] = useState(false);

  useEffect(() => {
    const iv = setInterval(() => {
      if (!room.phaseEndsAt) return;
      setLeftSec(Math.max(0, Math.ceil((room.phaseEndsAt - getServerNow()) / 1000)));
    }, 150);
    return () => clearInterval(iv);
  }, [room.phaseEndsAt]);

  if (!state) return null;

  const submitted = state.submittedIds.includes(playerId);
  const mySubmission = state.submissions[playerId];
  const previewSim = computeColorSimilarity(state.targetHex, pickedHex);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || submitted) return;
    setLoadingPhoto(true);
    try {
      const hex = await extractDominantCenterHex(file);
      setPickedHex(hex);
      sound.playPop();
    } catch {
      sound.playBuzz();
    } finally {
      setLoadingPhoto(false);
    }
  };

  const handleSubmit = () => {
    if (submitted) return;
    sound.playSuccess();
    vibrate(30);
    onAction({
      type: 'color_submit',
      hex: pickedHex,
      similarity: previewSim,
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          📸 컬러 헌터
        </span>
        <span className="toy-pill" style={{ background: 'var(--brand-yellow)' }}>
          ⏳ {leftSec}초
        </span>
      </div>

      {/* Target Color Card */}
      <div
        className="toy-card pop-in"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          background: '#FFFFFF',
        }}
      >
        <div>
          <div style={{ fontSize: '0.85rem', fontWeight: 800, opacity: 0.75 }}>
            이 색깔을 찾아라!
          </div>
          <div className="font-display" style={{ fontSize: '1.65rem' }}>
            {state.targetName}
          </div>
          <div style={{ fontSize: '0.82rem', fontWeight: 800, opacity: 0.65 }}>
            {state.targetHex}
          </div>
        </div>
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: 20,
            background: state.targetHex,
            border: '2px solid var(--ink)',
            flexShrink: 0,
          }}
        />
      </div>

      {/* Capture / Pick Controls */}
      <div className="toy-card pop-in" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div
          style={{
            background: 'var(--brand-yellow-soft)',
            borderRadius: 12,
            padding: '7px 10px',
            fontSize: '0.8rem',
            fontWeight: 600,
            textAlign: 'center',
          }}
        >
          🎯 피사체가 사진 가운데에 오도록 찍어주세요! (중앙 최빈 색 추출)
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                background: mySubmission?.hex ?? pickedHex,
                border: '3px solid #1A1A2E',
              }}
            />
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.85rem' }}>
                {submitted ? '제출된 색' : '추출된 내 색'}
              </div>
              <div className="font-display" style={{ fontSize: '1.25rem' }}>
                일치도 {mySubmission?.similarity ?? previewSim}%
              </div>
            </div>
          </div>

          {!submitted && (
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                border: '2.5px solid #1A1A2E',
                borderRadius: 14,
                padding: '6px 10px',
                background: '#F1F5F9',
                fontWeight: 800,
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              🎨 피커
              <input
                type="color"
                value={pickedHex}
                onChange={(e) => setPickedHex(e.target.value.toUpperCase())}
                style={{ width: 24, height: 24, border: 'none', background: 'none', padding: 0 }}
              />
            </label>
          )}
        </div>

        <label
          className="toy-btn"
          style={{
            background: 'var(--brand-yellow)',
            opacity: submitted ? 0.55 : 1,
            pointerEvents: submitted ? 'none' : 'auto',
          }}
        >
          {loadingPhoto ? '색상 분석 중...' : '📷 사진 찍기 / 이미지 고르기'}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            disabled={submitted}
            onChange={(e) => void handlePhotoChange(e)}
            style={{ display: 'none' }}
          />
        </label>

        <button
          type="button"
          className="toy-btn"
          disabled={submitted}
          onClick={handleSubmit}
          style={{
            background: submitted ? 'var(--surface-muted)' : 'var(--brand-red)',
            color: submitted ? 'var(--ink)' : '#FFFFFF',
            fontSize: '1.25rem',
          }}
        >
          {submitted ? '✅ 제출 완료! 친구들 대기 중...' : '🚀 이 색깔로 제출하기!'}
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
