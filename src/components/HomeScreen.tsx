import { useEffect, useState } from 'react';
import { CHARACTER_CHOICES } from '../../shared/games';
import type { CreateRoomPayload, JoinRoomPayload } from '../../shared/types';
import { sound } from '../utils/sound';
import { CharacterAvatar } from './CharacterAvatar';

interface HomeScreenProps {
  connected: boolean;
  error: string | null;
  onCreate: (payload: CreateRoomPayload) => void;
  onJoin: (payload: JoinRoomPayload) => void;
}

export function HomeScreen({
  connected,
  error,
  onCreate,
  onJoin,
}: HomeScreenProps) {
  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [name, setName] = useState('');
  const [character, setCharacter] = useState(CHARACTER_CHOICES[0]);
  const [roomCode, setRoomCode] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('room');
    if (code) {
      setRoomCode(code.toUpperCase().slice(0, 4));
      setTab('join');
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sound.playPop();
    const cleanName = name.trim() || '파티피플';
    if (tab === 'create') {
      onCreate({ name: cleanName, avatar: character.id, color: character.color });
    } else {
      onJoin({
        code: roomCode.trim().toUpperCase(),
        name: cleanName,
        avatar: character.id,
        color: character.color,
      });
    }
  };

  return (
    <div className="app-shell" style={{ justifyContent: 'center' }}>
      <div style={{ textAlign: 'center', marginBottom: 4 }} className="pop-in">
        <div
          className="toy-pill float-bob"
          style={{
            background: 'var(--brand-yellow)',
            fontSize: '0.85rem',
            marginBottom: 10,
          }}
        >
          🎉 각자 폰으로 즐기는 포켓 파티!
        </div>
        <h1
          className="font-display"
          style={{
            margin: 0,
            fontSize: '3.2rem',
            lineHeight: 1.05,
            color: 'var(--brand-red)',
            textShadow:
              '3px 3px 0 #1C1B29, -2px -2px 0 #1C1B29, 2px -2px 0 #1C1B29, -2px 2px 0 #1C1B29, 0 6px 0 #1C1B29',
          }}
        >
          POP! PARTY
        </h1>
      </div>

      {error && (
        <div
          className="toy-card pop-in"
          style={{
            background: '#FFE4E6',
            padding: '10px 14px',
            fontWeight: 800,
            textAlign: 'center',
            color: '#BE123C',
          }}
        >
          ⚠️ {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="toy-card pop-in"
        style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
      >
        {/* Mode Switcher */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <button
            type="button"
            className="toy-btn toy-btn-sm"
            style={{
              width: '100%',
              background: tab === 'create' ? 'var(--brand-yellow)' : 'var(--surface-muted)',
              fontSize: '1rem',
            }}
            onClick={() => {
              sound.playPop();
              setTab('create');
            }}
          >
            🎪 방 만들기
          </button>
          <button
            type="button"
            className="toy-btn toy-btn-sm"
            style={{
              width: '100%',
              background: tab === 'join' ? 'var(--brand-yellow)' : 'var(--surface-muted)',
              fontSize: '1rem',
            }}
            onClick={() => {
              sound.playPop();
              setTab('join');
            }}
          >
            🎟️ 코드로 입장
          </button>
        </div>

        {/* Profile */}
        <div>
          <label
            style={{
              display: 'block',
              fontWeight: 800,
              fontSize: '0.9rem',
              marginBottom: 6,
            }}
          >
            닉네임
          </label>
          <input
            className="toy-input"
            placeholder="이름을 입력하세요 (최대 12자)"
            maxLength={12}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        {/* Character Picker */}
        <div>
          <label
            style={{
              display: 'block',
              fontWeight: 800,
              fontSize: '0.9rem',
              marginBottom: 6,
            }}
          >
            캐릭터 선택
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {CHARACTER_CHOICES.map((char) => {
              const selected = character.id === char.id;
              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => {
                    sound.playPop();
                    setCharacter(char);
                  }}
                  style={{
                    border: '2.5px solid var(--ink)',
                    borderRadius: 16,
                    padding: '8px 4px',
                    background: selected ? 'var(--brand-yellow-soft)' : 'var(--surface-muted)',
                    boxShadow: selected ? '0 4px 0 var(--ink)' : 'none',
                    transform: selected ? 'translateY(-2px)' : 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <CharacterAvatar avatar={char.id} color="#FFFFFF" size={44} />
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 900,
                      color: '#1A1A2E',
                    }}
                  >
                    {char.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {tab === 'join' && (
          <div>
            <label
              style={{
                display: 'block',
                fontWeight: 800,
                fontSize: '0.9rem',
                marginBottom: 6,
              }}
            >
              방 코드 (4글자)
            </label>
            <input
              className="toy-input"
              placeholder="예: ABCD"
              maxLength={4}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              style={{ textAlign: 'center', fontSize: '1.4rem', letterSpacing: 6 }}
            />
          </div>
        )}

        <button
          type="submit"
          className="toy-btn"
          disabled={!connected || (tab === 'join' && roomCode.trim().length < 4)}
          style={{
            background: 'var(--brand-red)',
            color: '#FFFFFF',
            fontSize: '1.25rem',
            marginTop: 4,
          }}
        >
          {!connected
            ? '서버 연결 중...'
            : tab === 'create'
              ? '🚀 파티 방 만들기!'
              : '🎮 파티 합류하기!'}
        </button>
      </form>
    </div>
  );
}
