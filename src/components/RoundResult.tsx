import { useEffect } from 'react';
import { MINI_GAMES } from '../../shared/games';
import type { RoomSnapshot } from '../../shared/types';
import { sound } from '../utils/sound';
import { CharacterAvatar } from './CharacterAvatar';

interface RoundResultProps {
  room: RoomSnapshot;
  playerId: string;
  onNextRound: () => void;
}

export function RoundResult({ room, playerId, onNextRound }: RoundResultProps) {
  const isHost = room.hostId === playerId;
  const meta = room.currentGameId ? MINI_GAMES[room.currentGameId] : null;
  const hasMoreSubRounds = room.subRound + 1 < room.subRoundsPerGame;
  const isLast = !hasMoreSubRounds && room.currentGameIndex + 1 >= room.totalGames;

  useEffect(() => {
    sound.playSuccess();
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div
        className="toy-card pop-in"
        style={{
          background: 'var(--surface)',
          textAlign: 'center',
        }}
      >
        <span className="toy-pill" style={{ background: 'var(--brand-yellow)', marginBottom: 6 }}>
          {meta?.emoji} {meta?.title} ({room.subRound + 1}/{room.subRoundsPerGame}R) 결과
        </span>
        <h2 className="font-display" style={{ margin: '4px 0 0', fontSize: '1.9rem' }}>
          라운드 점수 발표!
        </h2>
      </div>

      <div className="toy-card pop-in" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {room.roundResults.map((res, idx) => {
          const player = room.players.find((p) => p.id === res.playerId);
          if (!player) return null;
          return (
            <div
              key={res.playerId}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 16,
                border: '2px solid var(--ink)',
                background: idx === 0 ? 'var(--brand-yellow-soft)' : 'var(--surface-muted)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <span className="font-display" style={{ fontSize: '1.2rem', width: 24 }}>
                  {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}.`}
                </span>
                <CharacterAvatar avatar={player.avatar} color={player.color} size={36} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 900, fontSize: '0.95rem' }}>{player.name}</span>
                    {res.badge && (
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 800,
                          background: '#FF4D6D',
                          color: '#FFFFFF',
                          padding: '2px 7px',
                          borderRadius: 999,
                          border: '1.5px solid #1A1A2E',
                        }}
                      >
                        {res.badge}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, opacity: 0.78 }}>
                    {res.detail}
                  </div>
                </div>
              </div>

              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div className="font-display" style={{ fontSize: '1.15rem', color: '#0F9D8F' }}>
                  +{res.delta}
                </div>
                <div style={{ fontSize: '0.75rem', fontWeight: 800, opacity: 0.7 }}>
                  총 {player.score}점
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {isHost ? (
        <button
          type="button"
          className="toy-btn"
          style={{ background: 'var(--brand-red)', color: '#FFFFFF', fontSize: '1.25rem' }}
          onClick={() => {
            sound.playPop();
            onNextRound();
          }}
        >
          {isLast
            ? '🏆 최종 순위 보기!'
            : hasMoreSubRounds
              ? `다음 라운드 (${room.subRound + 2}/${room.subRoundsPerGame}) →`
              : '다음 게임으로! →'}
        </button>
      ) : (
        <div
          className="toy-card"
          style={{ textAlign: 'center', fontWeight: 800, background: '#E0F2FE' }}
        >
          ⏳ 방장이 다음 라운드를 준비 중이에요...
        </div>
      )}
    </div>
  );
}
