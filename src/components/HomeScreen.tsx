import { useEffect, useState } from 'react';
import { CHARACTER_CHOICES } from '../../shared/games';
import type { CreateRoomPayload, JoinRoomPayload } from '../../shared/types';
import { sound } from '../utils/sound';
import { CharacterAvatar } from './CharacterAvatar';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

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
  const [muted, setMuted] = useState(sound.muted);
  const [installEvent, setInstallEvent] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('room');
    if (code) {
      setRoomCode(code.toUpperCase().slice(0, 4));
      setTab('join');
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallEvent(null);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!installEvent) return;
    sound.playPop();
    await installEvent.prompt();
    const res = await installEvent.userChoice;
    if (res.outcome === 'accepted') {
      setInstallEvent(null);
    }
  };

  const toggleMute = () => {
    const next = !muted;
    sound.muted = next;
    setMuted(next);
    if (!next) sound.playPop();
  };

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
    <form onSubmit={handleSubmit} className="app-shell">
      {/* Top Row: Optional PWA Install + Mute button */}
      <header
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: 6,
          flexShrink: 0,
        }}
      >
        {installEvent && (
          <button
            type="button"
            className="toy-btn toy-btn-sm"
            style={{ background: 'var(--brand-yellow)', fontSize: '0.82rem' }}
            onClick={() => void handleInstallApp()}
          >
            📲 앱 설치
          </button>
        )}
        <button
          type="button"
          className="toy-btn toy-btn-sm"
          style={{ background: 'var(--surface)' }}
          onClick={toggleMute}
          aria-label="소리 켜기/끄기"
        >
          {muted ? '🔇' : '🔊'}
        </button>
      </header>

      {/* Center: Title directly above Profile Card, slightly lifted */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          paddingBottom: 28,
          gap: 14,
          minHeight: 0,
        }}
      >
        <h1
          className="font-display pop-in"
          style={{
            margin: 0,
            textAlign: 'center',
            fontSize: '2.9rem',
            lineHeight: 1.02,
            color: 'var(--brand-red)',
            textShadow:
              '2.5px 2.5px 0 #1C1B29, -1.5px -1.5px 0 #1C1B29, 1.5px -1.5px 0 #1C1B29, -1.5px 1.5px 0 #1C1B29, 0 5px 0 #1C1B29',
          }}
        >
          POP! PARTY
        </h1>

        {error && (
          <div
            className="toy-card pop-in"
            style={{
              background: 'var(--brand-red-soft)',
              padding: '10px 14px',
              fontWeight: 600,
              fontSize: '0.88rem',
              textAlign: 'center',
              color: '#BE123C',
            }}
          >
            ⚠️ {error}
          </div>
        )}

        <div
          className="toy-card pop-in"
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          {/* Mode Switcher */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              className="toy-btn toy-btn-sm"
              style={{
                width: '100%',
                background: tab === 'create' ? 'var(--brand-yellow)' : 'var(--surface-muted)',
                fontWeight: tab === 'create' ? 700 : 500,
                fontSize: '0.95rem',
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
                fontWeight: tab === 'join' ? 700 : 500,
                fontSize: '0.95rem',
              }}
              onClick={() => {
                sound.playPop();
                setTab('join');
              }}
            >
              🎟️ 코드로 입장
            </button>
          </div>

          {/* Nickname */}
          <div>
            <label
              style={{
                display: 'block',
                fontWeight: 500,
                fontSize: '0.82rem',
                color: 'var(--ink-soft)',
                marginBottom: 4,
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
              style={{ padding: '10px 14px', fontSize: '0.98rem', fontWeight: 500 }}
            />
          </div>

          {/* Square 4x2 Character Picker */}
          <div>
            <label
              style={{
                display: 'block',
                fontWeight: 500,
                fontSize: '0.82rem',
                color: 'var(--ink-soft)',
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
                      aspectRatio: '1 / 1',
                      border: '2px solid var(--ink)',
                      borderRadius: 14,
                      padding: 4,
                      background: selected ? 'var(--brand-yellow-soft)' : 'var(--surface-muted)',
                      boxShadow: selected ? '0 3px 0 var(--ink)' : 'none',
                      transform: selected ? 'translateY(-1px)' : 'none',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 3,
                    }}
                  >
                    <CharacterAvatar avatar={char.id} color="#FFFFFF" size={38} />
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: selected ? 700 : 500,
                        color: 'var(--ink)',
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
                  fontWeight: 500,
                  fontSize: '0.82rem',
                  color: 'var(--ink-soft)',
                  marginBottom: 4,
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
                style={{
                  textAlign: 'center',
                  fontSize: '1.3rem',
                  fontWeight: 700,
                  letterSpacing: 6,
                  padding: '10px 14px',
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Bottom CTA */}
      <button
        type="submit"
        className="toy-btn"
        disabled={!connected || (tab === 'join' && roomCode.trim().length < 4)}
        style={{
          background: 'var(--brand-red)',
          color: '#FFFFFF',
          fontSize: '1.2rem',
          flexShrink: 0,
        }}
      >
        {!connected
          ? '서버 연결 중...'
          : tab === 'create'
            ? '🚀 파티 방 만들기!'
            : '🎮 파티 합류하기!'}
      </button>
    </form>
  );
}
