import { useEffect, useState } from 'react';
import type {
  GameActionPayload,
  MiniLiarState,
  RoomSnapshot,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { sound, vibrate } from '../utils/sound';

interface MiniLiarGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

export function MiniLiarGame({ room, playerId, onAction }: MiniLiarGameProps) {
  const state = room.gameState as MiniLiarState | null;
  const [hintText, setHintText] = useState('');
  const [myVote, setMyVote] = useState<string | null>(null);
  const [leftSec, setLeftSec] = useState(12);

  useEffect(() => {
    const iv = setInterval(() => {
      if (!room.phaseEndsAt) return;
      setLeftSec(Math.max(0, Math.ceil((room.phaseEndsAt - Date.now()) / 1000)));
    }, 150);
    return () => clearInterval(iv);
  }, [room.phaseEndsAt]);

  if (!state) return null;

  const myWord = state.words[playerId] ?? '';
  const hintSubmitted = Boolean(state.hints[playerId]);
  const voteSubmitted = state.votedIds.includes(playerId);

  const submitHint = (e: React.FormEvent) => {
    e.preventDefault();
    if (hintSubmitted || !hintText.trim()) return;
    sound.playPop();
    vibrate(20);
    onAction({ type: 'liar_hint', text: hintText.trim() });
  };

  const castVote = (targetId: string) => {
    if (voteSubmitted || targetId === playerId) return;
    sound.playPop();
    vibrate(25);
    setMyVote(targetId);
    onAction({ type: 'liar_vote', targetId });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          🕵️ 초고속 미니 라이어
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

      {/* Secret Word Card */}
      <div
        className="toy-card pop-in"
        style={{
          background: 'var(--brand-yellow-soft)',
          textAlign: 'center',
          padding: '14px 16px',
        }}
      >
        <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--ink-soft)' }}>
          내 비밀 제시어 (다른 사람과 다를 수도 있음!)
        </div>
        <div className="font-display" style={{ fontSize: '2rem', marginTop: 4 }}>
          {myWord}
        </div>
      </div>

      {state.stage === 'hint' ? (
        <form
          onSubmit={submitHint}
          className="toy-card pop-in"
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>
            1단계: 너무 티 나지 않게 한 줄 힌트를 적어주세요!
          </div>
          <input
            className="toy-input"
            placeholder="예: 밤에 야식으로 최고 (최대 24자)"
            maxLength={24}
            disabled={hintSubmitted}
            value={hintText}
            onChange={(e) => setHintText(e.target.value)}
          />
          <button
            type="submit"
            className="toy-btn"
            disabled={hintSubmitted || !hintText.trim()}
            style={{
              background: hintSubmitted ? 'var(--surface-muted)' : 'var(--brand-red)',
              color: hintSubmitted ? 'var(--ink)' : '#FFFFFF',
            }}
          >
            {hintSubmitted ? '✅ 힌트 제출 완료! 대기 중...' : '힌트 등록!'}
          </button>
        </form>
      ) : (
        <div className="toy-card pop-in" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="font-display" style={{ fontSize: '1.15rem' }}>
            2단계: 힌트를 보고 라이어를 지목하세요!
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {room.players.map((p) => {
              const isSelf = p.id === playerId;
              const picked = myVote === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={voteSubmitted || isSelf}
                  onClick={() => castVote(p.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 16,
                    border: '2.5px solid var(--ink)',
                    background: picked
                      ? 'var(--brand-yellow)'
                      : 'var(--surface-muted)',
                    opacity: isSelf ? 0.65 : 1,
                    cursor: voteSubmitted || isSelf ? 'default' : 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <CharacterAvatar avatar={p.avatar} color={p.color} size={32} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 900, fontSize: '0.88rem' }}>
                        {p.name} {isSelf ? '(나)' : ''}
                      </div>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--ink-soft)' }}>
                        "{state.hints[p.id] ?? '...'}"
                      </div>
                    </div>
                  </div>
                  {!isSelf && (
                    <span className="toy-pill" style={{ background: 'var(--surface)', fontSize: '0.75rem' }}>
                      {picked ? '지목!' : '투표'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
