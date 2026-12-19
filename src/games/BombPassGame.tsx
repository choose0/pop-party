import type {
  BombPassState,
  GameActionPayload,
  RoomSnapshot,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { sound, vibrate } from '../utils/sound';

interface BombPassGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

const ARROWS = ['⬆️', '⬇️', '⬅️', '➡️'];

export function BombPassGame({ room, playerId, onAction }: BombPassGameProps) {
  const state = room.gameState as BombPassState | null;
  if (!state) return null;

  const isHolder = state.holderId === playerId;
  const holder = room.players.find((p) => p.id === state.holderId);
  const missionDone = state.missionProgress >= state.missionSeq.length;

  const pressArrow = (arrow: string) => {
    if (!isHolder || missionDone || state.exploded) return;
    const expected = state.missionSeq[state.missionProgress];
    if (arrow === expected) {
      sound.playPop();
      vibrate(20);
    } else {
      sound.playBuzz();
      vibrate([50, 30, 50]);
    }
    onAction({ type: 'bomb_mission_step', arrow });
  };

  const passTo = (targetId: string) => {
    if (!isHolder || !missionDone || state.exploded) return;
    sound.playGo();
    vibrate(40);
    onAction({ type: 'bomb_pass_to', targetId });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          💣 시한폭탄 패스
        </span>
        <span className="toy-pill" style={{ background: 'var(--brand-red-soft)' }}>
          ⏱️ 언제 터질지 모름!
        </span>
      </div>

      {/* Bomb Stage */}
      <div
        className="toy-card pop-in"
        style={{
          background: isHolder ? 'var(--brand-red-soft)' : 'var(--surface)',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          padding: '18px 14px',
        }}
      >
        <div
          className={isHolder ? 'wobble-shake' : 'float-bob'}
          style={{ fontSize: '4.4rem', lineHeight: 1 }}
        >
          {state.exploded ? '💥' : '💣'}
        </div>

        <div className="font-display" style={{ fontSize: '1.45rem' }}>
          {state.exploded
            ? `${holder?.name ?? '누군가'} 폭탄 당첨! 💥`
            : isHolder
              ? '으악! 나한테 폭탄이 있다!!'
              : `${holder?.name ?? '친구'}님이 폭탄을 들고 있어요!`}
        </div>
      </div>

      {isHolder && !state.exploded ? (
        !missionDone ? (
          <div className="toy-card pop-in" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ textAlign: 'center', fontWeight: 800, fontSize: '0.92rem' }}>
              잠금 해제! 순서대로 누르세요:
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
              {state.missionSeq.map((arr, idx) => {
                const cleared = idx < state.missionProgress;
                const current = idx === state.missionProgress;
                return (
                  <span
                    key={idx}
                    style={{
                      fontSize: '2rem',
                      padding: '8px 14px',
                      borderRadius: 16,
                      border: '3px solid #1A1A2E',
                      background: cleared
                        ? 'var(--brand-mint-soft)'
                        : current
                          ? 'var(--brand-yellow)'
                          : 'var(--surface-muted)',
                      opacity: cleared ? 0.55 : 1,
                    }}
                  >
                    {arr}
                  </span>
                );
              })}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              {ARROWS.map((arr) => (
                <button
                  key={arr}
                  type="button"
                  className="toy-btn"
                  style={{ background: '#FFFFFF', fontSize: '1.8rem', padding: '14px 0' }}
                  onPointerDown={() => pressArrow(arr)}
                >
                  {arr}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="toy-card pop-in" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="font-display" style={{ fontSize: '1.2rem', textAlign: 'center', color: '#E11D48' }}>
              🚀 잠금 해제 완료! 누구에게 넘길까요?
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {room.players
                .filter((p) => p.id !== playerId && p.connected)
                .map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="toy-btn toy-btn-sm"
                    style={{
                      width: '100%',
                      background: 'var(--brand-yellow)',
                      justifyContent: 'flex-start',
                      padding: '12px',
                    }}
                    onClick={() => passTo(p.id)}
                  >
                    <CharacterAvatar avatar={p.avatar} color={p.color} size={28} />
                    <span>{p.name}</span>
                  </button>
                ))}
            </div>
          </div>
        )
      ) : (
        <div className="toy-card" style={{ padding: 14 }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 800, marginBottom: 8 }}>
            폭탄 패스 횟수
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {room.players.map((p) => (
              <span
                key={p.id}
                className="toy-pill"
                style={{
                  background: p.id === state.holderId ? 'var(--brand-red)' : 'var(--surface-muted)',
                  color: p.id === state.holderId ? '#FFF' : 'var(--ink)',
                  fontSize: '0.8rem',
                }}
              >
                <CharacterAvatar avatar={p.avatar} color={p.color} size={20} />
                {p.name} ({state.passCounts[p.id] ?? 0}회)
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
