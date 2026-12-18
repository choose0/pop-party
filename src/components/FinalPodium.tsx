import confetti from 'canvas-confetti';
import { useEffect } from 'react';
import type { RoomSnapshot } from '../../shared/types';
import { sound } from '../utils/sound';
import { CharacterAvatar } from './CharacterAvatar';

interface FinalPodiumProps {
  room: RoomSnapshot;
  playerId: string;
  onPlayAgain: () => void;
}

export function FinalPodium({ room, playerId, onPlayAgain }: FinalPodiumProps) {
  const isHost = room.hostId === playerId;
  const sorted = [...room.players].sort((a, b) => b.score - a.score);
  const winner = sorted[0];

  useEffect(() => {
    sound.playFanfare();
    void confetti({
      particleCount: 90,
      spread: 75,
      origin: { y: 0.6 },
    });
  }, []);

  return (
    <>
      <div
        className="toy-card pop-in"
        style={{
          background: 'var(--brand-yellow)',
          textAlign: 'center',
          padding: 18,
          flexShrink: 0,
        }}
      >
        <div style={{ fontSize: '3rem', lineHeight: 1 }} className="float-bob">
          🏆
        </div>
        <h2 className="font-display" style={{ margin: '4px 0', fontSize: '1.8rem' }}>
          최종 파티 우승!
        </h2>
        {winner && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              background: '#FFFFFF',
              border: '2px solid var(--ink)',
              borderRadius: 999,
              padding: '6px 16px',
              marginTop: 4,
            }}
          >
            <CharacterAvatar avatar={winner.avatar} color={winner.color} size={36} />
            <span className="font-display" style={{ fontSize: '1.25rem' }}>
              {winner.name}
            </span>
            <span className="font-display" style={{ fontSize: '1.15rem', color: 'var(--brand-red)' }}>
              {winner.score}점
            </span>
          </div>
        )}
      </div>

      {/* Full Rankings */}
      <div
        className="toy-card pop-in"
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-start',
          gap: 8,
        }}
      >
        <div className="font-display" style={{ fontSize: '1.05rem', marginBottom: 2 }}>
          전체 순위표
        </div>
        {sorted.map((p, idx) => (
          <div
            key={p.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '9px 12px',
              borderRadius: 14,
              border: '2px solid var(--ink)',
              background:
                idx === 0
                  ? 'var(--brand-yellow-soft)'
                  : p.id === playerId
                    ? 'var(--brand-mint-soft)'
                    : 'var(--surface-muted)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="font-display" style={{ fontSize: '1.15rem', width: 28 }}>
                {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}위`}
              </span>
              <CharacterAvatar avatar={p.avatar} color={p.color} size={28} />
              <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>{p.name}</span>
            </div>
            <span className="font-display" style={{ fontSize: '1.1rem' }}>
              {p.score}점
            </span>
          </div>
        ))}
      </div>

      {isHost ? (
        <button
          type="button"
          className="toy-btn"
          style={{
            background: 'var(--brand-red)',
            color: '#FFFFFF',
            fontSize: '1.15rem',
            flexShrink: 0,
          }}
          onClick={() => {
            sound.playPop();
            onPlayAgain();
          }}
        >
          🔄 로비로 돌아가기 (한 판 더!)
        </button>
      ) : (
        <div
          className="toy-card"
          style={{
            textAlign: 'center',
            fontWeight: 500,
            fontSize: '0.9rem',
            background: 'var(--brand-yellow-soft)',
            flexShrink: 0,
          }}
        >
          ⏳ 방장이 다음 판을 준비 중이에요...
        </div>
      )}
    </>
  );
}
