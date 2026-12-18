import { useEffect, useState } from 'react';
import type {
  GameActionPayload,
  MiniLiarState,
  RoomSnapshot,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { getServerNow } from '../utils/serverTime';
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
  const [leftSec, setLeftSec] = useState(10);

  useEffect(() => {
    setHintText('');
  }, [state?.currentTurnId]);

  useEffect(() => {
    const iv = setInterval(() => {
      const target =
        state?.stage === 'hint' ? state.turnEndsAt : room.phaseEndsAt;
      if (!target) return;
      setLeftSec(Math.max(0, Math.ceil((target - getServerNow()) / 1000)));
    }, 150);
    return () => clearInterval(iv);
  }, [state?.stage, state?.turnEndsAt, room.phaseEndsAt]);

  if (!state) return null;

  const myWord = state.words[playerId] ?? '';
  const isMyTurn = state.stage === 'hint' && state.currentTurnId === playerId;
  const currentSpeaker = room.players.find((p) => p.id === state.currentTurnId);
  const voteSubmitted = state.votedIds.includes(playerId);

  const submitHint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMyTurn || !hintText.trim()) return;
    sound.playPop();
    vibrate(20);
    onAction({ type: 'liar_hint', text: hintText.trim() });
    setHintText('');
  };

  const castVote = (targetId: string) => {
    if (voteSubmitted || targetId === playerId) return;
    sound.playPop();
    vibrate(25);
    setMyVote(targetId);
    onAction({ type: 'liar_vote', targetId });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1, minHeight: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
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
          padding: '10px 14px',
          flexShrink: 0,
        }}
      >
        <div style={{ fontSize: '0.76rem', fontWeight: 400, color: 'var(--ink-soft)' }}>
          내 비밀 제시어 (다른 사람과 다를 수도 있음!)
        </div>
        <div className="font-display" style={{ fontSize: '1.65rem', marginTop: 2 }}>
          {myWord}
        </div>
      </div>

      {state.stage === 'hint' ? (
        <>
          {/* Live Turn-by-Turn Hint Feed */}
          <div
            className="toy-card pop-in"
            style={{
              flex: 1,
              minHeight: 0,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                1단계: 랜덤 순서 힌트 공개
              </span>
              <span style={{ fontSize: '0.76rem', fontWeight: 500, color: 'var(--ink-soft)' }}>
                {state.hints.length}/{state.turnOrder.length}명 완료
              </span>
            </div>

            {state.turnOrder.map((pid, idx) => {
              const p = room.players.find((x) => x.id === pid);
              if (!p) return null;
              const spoken = state.hints.find((h) => h.playerId === pid);
              const isCurrent = state.currentTurnId === pid;
              return (
                <div
                  key={pid}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 14,
                    border: isCurrent
                      ? '2px solid var(--ink)'
                      : '1.5px solid rgba(28, 27, 41, 0.16)',
                    background: isCurrent
                      ? 'var(--brand-yellow-soft)'
                      : spoken
                        ? 'var(--surface-muted)'
                        : 'var(--surface)',
                  }}
                >
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, width: 18 }}>
                    {idx + 1}.
                  </span>
                  <CharacterAvatar avatar={p.avatar} color={p.color} size={28} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                      {p.name} {pid === playerId ? '(나)' : ''}
                    </div>
                    <div
                      style={{
                        fontSize: '0.8rem',
                        fontWeight: spoken ? 500 : 400,
                        color: spoken ? 'var(--ink)' : 'var(--ink-soft)',
                      }}
                    >
                      {spoken
                        ? `"${spoken.text}"`
                        : isCurrent
                          ? '🎤 지금 힌트 입력 중...'
                          : '발언 대기 중...'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Input only enabled on my turn */}
          <form
            onSubmit={submitHint}
            className="toy-card"
            style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}
          >
            <input
              className="toy-input"
              placeholder={
                isMyTurn
                  ? '내 차례! 힌트를 입력하세요 (최대 24자)'
                  : `${currentSpeaker?.name ?? '친구'}님의 힌트를 기다리는 중...`
              }
              maxLength={24}
              disabled={!isMyTurn}
              value={hintText}
              onChange={(e) => setHintText(e.target.value)}
              style={{ padding: '10px 12px', fontSize: '0.92rem', fontWeight: 500 }}
            />
            <button
              type="submit"
              className="toy-btn toy-btn-sm"
              disabled={!isMyTurn || !hintText.trim()}
              style={{
                background: isMyTurn ? 'var(--brand-red)' : 'var(--surface-muted)',
                color: isMyTurn ? '#FFF' : 'var(--ink)',
                padding: '10px 16px',
                flexShrink: 0,
              }}
            >
              공개
            </button>
          </form>
        </>
      ) : (
        <div
          className="toy-card pop-in"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
            2단계: 힌트를 보고 라이어를 지목하세요!
          </div>
          {state.turnOrder.map((pid) => {
            const p = room.players.find((x) => x.id === pid);
            if (!p) return null;
            const isSelf = pid === playerId;
            const picked = myVote === pid;
            const hintObj = state.hints.find((h) => h.playerId === pid);
            return (
              <button
                key={pid}
                type="button"
                disabled={voteSubmitted || isSelf}
                onClick={() => castVote(pid)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '9px 11px',
                  borderRadius: 14,
                  border: '2px solid var(--ink)',
                  background: picked ? 'var(--brand-yellow)' : 'var(--surface-muted)',
                  opacity: isSelf ? 0.65 : 1,
                  cursor: voteSubmitted || isSelf ? 'default' : 'pointer',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <CharacterAvatar avatar={p.avatar} color={p.color} size={30} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                      {p.name} {isSelf ? '(나)' : ''}
                    </div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 400, color: 'var(--ink-soft)' }}>
                      "{hintObj?.text ?? '...'}"
                    </div>
                  </div>
                </div>
                {!isSelf && (
                  <span className="toy-pill" style={{ background: 'var(--surface)', fontSize: '0.74rem' }}>
                    {picked ? '지목!' : '투표'}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
