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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div
        className="toy-card pop-in"
        style={{
          background: 'var(--brand-yellow)',
          textAlign: 'center',
          padding: 24,
        }}
      >
        <div style={{ fontSize: '3.5rem' }} className="float-bob">
          🏆
        </div>
        <h2 className="font-display" style={{ margin: '4px 0', fontSize: '2rem' }}>
          최종 파티 우승!
        </h2>
        {winner && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              background: '#FFFFFF',
              border: '3px solid #1A1A2E',
              borderRadius: 999,
              padding: '8px 18px',
              marginTop: 6,
              boxShadow: '0 4px 0 #1A1A2E',
            }}
          >
            <CharacterAvatar avatar={winner.avatar} color={winner.color} size={42} />
            <span className="font-display" style={{ fontSize: '1.4rem' }}>
              {winner.name}
            </span>
            <span className="font-display" style={{ fontSize: '1.2rem', color: '#FF4D6D' }}>
              {winner.score}점
            </span>
          </div>
        )}
      </div>

      {/* Full Rankings */}
      <div className="toy-card pop-in" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="font-display" style={{ fontSize: '1.15rem', marginBottom: 4 }}>
          전체 순위표
        </div>
        {sorted.map((p, idx) => (
          <div
            key={p.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 14px',
              borderRadius: 16,
              border: '2px solid var(--ink)',
              background: idx === 0 ? 'var(--brand-yellow-soft)' : p.id === playerId ? 'var(--brand-mint-soft)' : 'var(--surface-muted)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="font-display" style={{ fontSize: '1.25rem', width: 28 }}>
                {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}위`}
              </span>
              <CharacterAvatar avatar={p.avatar} color={p.color} size={30} />
              <span style={{ fontWeight: 900 }}>{p.name}</span>
            </div>
            <span className="font-display" style={{ fontSize: '1.2rem' }}>
              {p.score}점
            </span>
          </div>
        ))}
      </div>

      {isHost ? (
        <button
          type="button"
          className="toy-btn"
          style={{ background: 'var(--brand-red)', color: '#FFFFFF', fontSize: '1.25rem' }}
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
          style={{ textAlign: 'center', fontWeight: 800, background: '#E0F2FE' }}
        >
          ⏳ 방장이 다음 판을 준비 중이에요...
        </div>
      )}
    </div>
  );
}
