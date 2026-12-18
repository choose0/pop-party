import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { CHARACTER_CHOICES } from '../../shared/games';
import type { RoomSnapshot } from '../../shared/types';
import { sound } from '../utils/sound';
import { CharacterAvatar } from './CharacterAvatar';

interface LobbyScreenProps {
  room: RoomSnapshot;
  playerId: string;
  error: string | null;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onChangeAvatar: (avatarId: string) => void;
  onUpdateRoundCount: (count: number) => void;
  onStart: () => void;
}

const ROUND_OPTIONS = [5, 10, 15, 20];

export function LobbyScreen({
  room,
  playerId,
  error,
  onAddBot,
  onRemoveBot,
  onChangeAvatar,
  onUpdateRoundCount,
  onStart,
}: LobbyScreenProps) {
  const isHost = room.hostId === playerId;
  const [showQr, setShowQr] = useState(false);
  const [showCharPicker, setShowCharPicker] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [shareUrl, setShareUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadHostUrl() {
      const envServerUrl = import.meta.env.VITE_SERVER_URL as string | undefined;
      let base = envServerUrl
        ? envServerUrl.replace(/\/$/, '')
        : window.location.origin;
      if (!envServerUrl) {
        try {
          const res = await fetch('/api/host-info');
          if (res.ok) {
            const data = (await res.json()) as { lanUrl?: string };
            if (
              data.lanUrl &&
              (window.location.hostname === 'localhost' ||
                window.location.hostname === '127.0.0.1')
            ) {
              base = data.lanUrl;
            }
          }
        } catch {
          // Fallback to current origin
        }
      }
      const url = `${base}/?room=${room.code}`;
      if (!active) return;
      setShareUrl(url);
      try {
        const dataUrl = await QRCode.toDataURL(url, {
          width: 220,
          margin: 2,
          color: { dark: '#1A1A2E', light: '#FFFFFF' },
        });
        if (active) setQrDataUrl(dataUrl);
      } catch {
        // Ignore QR generation errors
      }
    }
    void loadHostUrl();
    return () => {
      active = false;
    };
  }, [room.code]);

  const selectRoundCount = (count: number) => {
    if (!isHost) return;
    sound.playPop();
    onUpdateRoundCount(count);
  };

  const copyLink = async () => {
    sound.playPop();
    try {
      await navigator.clipboard.writeText(shareUrl || window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <>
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

      {/* Room Code & Invite */}
      <div
        className="toy-card pop-in"
        style={{
          background: 'var(--surface)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <div style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--ink-soft)' }}>
          친구들에게 방 코드를 알려주세요!
        </div>
        <div
          className="font-display"
          style={{
            fontSize: '2.8rem',
            letterSpacing: 10,
            background: 'var(--brand-yellow)',
            border: '2px solid var(--ink)',
            borderRadius: 18,
            padding: '6px 22px',
          }}
        >
          {room.code}
        </div>

        <div style={{ display: 'flex', gap: 8, width: '100%' }}>
          <button
            type="button"
            className="toy-btn toy-btn-sm"
            style={{ flex: 1, background: 'var(--surface-muted)' }}
            onClick={() => void copyLink()}
          >
            {copied ? '✅ 복사됨!' : '🔗 초대 링크 복사'}
          </button>
          <button
            type="button"
            className="toy-btn toy-btn-sm"
            style={{ flex: 1, background: 'var(--surface-muted)' }}
            onClick={() => {
              sound.playPop();
              setShowQr((v) => !v);
            }}
          >
            {showQr ? 'QR 닫기' : '📱 QR로 초대'}
          </button>
        </div>

        {showQr && qrDataUrl && (
          <div
            className="pop-in"
            style={{
              background: '#FFFFFF',
              border: '3px solid #1A1A2E',
              borderRadius: 18,
              padding: 12,
              textAlign: 'center',
              width: '100%',
            }}
          >
            <img
              src={qrDataUrl}
              alt="방 초대 QR 코드"
              style={{ width: 170, height: 170, borderRadius: 10 }}
            />
            <div style={{ fontSize: '0.78rem', fontWeight: 700, wordBreak: 'break-all', opacity: 0.75 }}>
              {shareUrl}
            </div>
          </div>
        )}
      </div>

      {/* Players */}
      <div className="toy-card pop-in" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <span className="font-display" style={{ fontSize: '1.2rem' }}>
            참가자 ({room.players.length}/8)
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="toy-btn toy-btn-sm"
              style={{ background: 'var(--surface-muted)', fontSize: '0.82rem' }}
              onClick={() => {
                sound.playPop();
                setShowCharPicker((v) => !v);
              }}
            >
              {showCharPicker ? '닫기' : '🎭 캐릭터 변경'}
            </button>
            {isHost && (
              <button
                type="button"
                className="toy-btn toy-btn-sm"
                style={{ background: 'var(--surface-muted)', fontSize: '0.82rem' }}
                onClick={() => {
                  sound.playPop();
                  onAddBot();
                }}
                disabled={room.players.length >= 8}
              >
                🤖 + 봇
              </button>
            )}
          </div>
        </div>

        {showCharPicker && (
          <div
            className="pop-in"
            style={{
              background: 'var(--surface-muted)',
              border: '2px solid var(--ink)',
              borderRadius: 16,
              padding: 10,
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 6,
            }}
          >
            {CHARACTER_CHOICES.map((char) => {
              const myAvatar = room.players.find((p) => p.id === playerId)?.avatar;
              const isMine = myAvatar === char.id;
              const takenByOther = room.players.some(
                (p) => p.id !== playerId && p.avatar === char.id
              );
              return (
                <button
                  key={char.id}
                  type="button"
                  disabled={takenByOther}
                  onClick={() => {
                    sound.playPop();
                    onChangeAvatar(char.id);
                    setShowCharPicker(false);
                  }}
                  style={{
                    border: '2px solid var(--ink)',
                    borderRadius: 12,
                    padding: '6px 2px',
                    background: isMine ? 'var(--brand-yellow-soft)' : 'var(--surface)',
                    opacity: takenByOther ? 0.35 : 1,
                    cursor: takenByOther ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 2,
                  }}
                >
                  <CharacterAvatar avatar={char.id} color={char.color} size={32} />
                  <span style={{ fontSize: '0.7rem', fontWeight: 800 }}>
                    {takenByOther ? '사용중' : char.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {room.players.map((p) => (
            <div
              key={p.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
                padding: '8px 10px',
                borderRadius: 16,
                border: '2px solid var(--ink)',
                background: p.id === playerId ? 'var(--brand-yellow-soft)' : 'var(--surface-muted)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <CharacterAvatar avatar={p.avatar} color={p.color} size={36} />
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 800,
                      fontSize: '0.9rem',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {p.name}
                  </div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, opacity: 0.7 }}>
                    {p.isHost ? '👑 방장' : p.isBot ? '🤖 AI 봇' : '플레이어'}
                  </div>
                </div>
              </div>

              {isHost && p.isBot && (
                <button
                  type="button"
                  onClick={() => onRemoveBot(p.id)}
                  style={{
                    border: '2px solid #1A1A2E',
                    borderRadius: 8,
                    background: '#FFE4E6',
                    fontWeight: 900,
                    fontSize: '0.75rem',
                    padding: '2px 6px',
                    cursor: 'pointer',
                  }}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Game count selector */}
      <div className="toy-card pop-in" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="font-display" style={{ fontSize: '1.15rem' }}>
            🎮 몇 개의 게임을 할까요?
          </span>
          <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--ink-soft)' }}>
            게임당 3라운드 · 총 {room.roundCount * 3}R
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
          {ROUND_OPTIONS.map((cnt) => {
            const active = room.roundCount === cnt;
            return (
              <button
                key={cnt}
                type="button"
                disabled={!isHost}
                onClick={() => selectRoundCount(cnt)}
                className="toy-btn toy-btn-sm"
                style={{
                  width: '100%',
                  background: active ? 'var(--brand-yellow)' : 'var(--surface-muted)',
                  fontSize: '1rem',
                  padding: '10px 4px',
                }}
              >
                {cnt}개
              </button>
            );
          })}
        </div>
      </div>

      {/* Start Button */}
      {isHost ? (
        <button
          type="button"
          className="toy-btn"
          style={{
            background: 'var(--brand-red)',
            color: '#FFFFFF',
            fontSize: '1.35rem',
            padding: '16px 20px',
          }}
          onClick={() => {
            sound.playGo();
            onStart();
          }}
        >
          🔥 파티 시작! ({room.players.length}명)
        </button>
      ) : (
        <div
          className="toy-card"
          style={{ textAlign: 'center', fontWeight: 800, background: '#E0F2FE' }}
        >
          ⏳ 방장이 게임을 시작할 때까지 기다리는 중...
        </div>
      )}
    </>
  );
}
