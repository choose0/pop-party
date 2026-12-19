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
          color: { dark: '#1C1B29', light: '#FFFFFF' },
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
            background: 'var(--brand-red-soft)',
            padding: '10px 14px',
            fontWeight: 600,
            fontSize: '0.88rem',
            textAlign: 'center',
            color: '#BE123C',
            flexShrink: 0,
          }}
        >
          ⚠️ {error}
        </div>
      )}

      {/* Top: Compact Room Code Bar */}
      <div
        className="toy-card pop-in"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 400, color: 'var(--ink-soft)' }}>
              방 코드
            </div>
            <div
              className="font-display"
              style={{
                fontSize: '1.75rem',
                letterSpacing: 6,
                lineHeight: 1.1,
              }}
            >
              {room.code}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="toy-btn toy-btn-sm"
              style={{ background: 'var(--surface-muted)', fontSize: '0.82rem' }}
              onClick={() => void copyLink()}
            >
              {copied ? '✅ 복사됨!' : '🔗 링크'}
            </button>
            <button
              type="button"
              className="toy-btn toy-btn-sm"
              style={{ background: 'var(--brand-yellow)', fontSize: '0.82rem' }}
              onClick={() => {
                sound.playPop();
                setShowQr((v) => !v);
              }}
            >
              {showQr ? 'QR 닫기' : '📱 QR 초대'}
            </button>
          </div>
        </div>

        {showQr && qrDataUrl && (
          <div
            className="pop-in"
            style={{
              background: 'var(--surface-muted)',
              border: '2px solid var(--ink)',
              borderRadius: 14,
              padding: 10,
              textAlign: 'center',
              width: '100%',
            }}
          >
            <img
              src={qrDataUrl}
              alt="방 초대 QR 코드"
              style={{ width: 150, height: 150, borderRadius: 10 }}
            />
            <div
              style={{
                fontSize: '0.72rem',
                fontWeight: 400,
                wordBreak: 'break-all',
                color: 'var(--ink-soft)',
                marginTop: 4,
              }}
            >
              {shareUrl}
            </div>
          </div>
        )}
      </div>

      {/* Center (flex: 1): 2x4 Equal-Height Participant Slots */}
      <div
        className="toy-card pop-in"
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 6,
            flexShrink: 0,
          }}
        >
          <span className="font-display" style={{ fontSize: '1.1rem' }}>
            참가자 ({room.players.length}/8)
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="toy-btn toy-btn-sm"
              style={{ background: 'var(--surface-muted)', fontSize: '0.8rem' }}
              onClick={() => {
                sound.playPop();
                setShowCharPicker((v) => !v);
              }}
            >
              {showCharPicker ? '닫기' : '🎭 변경'}
            </button>
            {isHost && (
              <button
                type="button"
                className="toy-btn toy-btn-sm"
                style={{ background: 'var(--surface-muted)', fontSize: '0.8rem' }}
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
              borderRadius: 14,
              padding: 8,
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 6,
              flexShrink: 0,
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
                  <CharacterAvatar avatar={char.id} color={char.color} size={30} />
                  <span style={{ fontSize: '0.7rem', fontWeight: isMine ? 700 : 500 }}>
                    {takenByOther ? '사용중' : char.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gridTemplateRows: 'repeat(4, minmax(46px, 1fr))',
            gap: 8,
            flex: 1,
            minHeight: 0,
          }}
        >
          {Array.from({ length: 8 }).map((_, idx) => {
            const p = room.players[idx];
            if (!p) {
              return (
                <div
                  key={`empty-${idx}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 14,
                    border: '1.5px dashed rgba(28, 27, 41, 0.18)',
                    fontSize: '0.76rem',
                    fontWeight: 400,
                    color: 'rgba(100, 97, 117, 0.65)',
                  }}
                >
                  대기 중...
                </div>
              );
            }
            return (
              <div
                key={p.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                  padding: '6px 10px',
                  borderRadius: 14,
                  border: '2px solid var(--ink)',
                  background: p.id === playerId ? 'var(--brand-yellow-soft)' : 'var(--surface-muted)',
                  minWidth: 0,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <CharacterAvatar avatar={p.avatar} color={p.color} size={32} />
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: '0.84rem',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {p.name}
                    </div>
                    <div style={{ fontSize: '0.7rem', fontWeight: 400, color: 'var(--ink-soft)' }}>
                      {p.isHost ? '👑 방장' : p.isBot ? '🤖 AI 봇' : '플레이어'}
                    </div>
                  </div>
                </div>

                {isHost && p.isBot && (
                  <button
                    type="button"
                    onClick={() => onRemoveBot(p.id)}
                    style={{
                      border: '1.5px solid var(--ink)',
                      borderRadius: 8,
                      background: 'var(--brand-red-soft)',
                      fontWeight: 700,
                      fontSize: '0.72rem',
                      padding: '2px 6px',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    ✕
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom: Game Count + Primary CTA */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0 }}>
        <div className="toy-card pop-in" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="font-display" style={{ fontSize: '1rem' }}>
              🎮 몇 개의 게임을 할까요?
            </span>
            <span style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--ink-soft)' }}>
              게임당 {3}라운드 (총 {room.roundCount * 3}라운드)
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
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
                    fontWeight: active ? 700 : 500,
                    fontSize: '0.92rem',
                    padding: '8px 4px',
                  }}
                >
                  {cnt}개
                </button>
              );
            })}
          </div>
        </div>

        {isHost ? (
          <button
            type="button"
            className="toy-btn"
            style={{
              background: 'var(--brand-red)',
              color: '#FFFFFF',
              fontSize: '1.2rem',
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
            style={{ textAlign: 'center', fontWeight: 500, fontSize: '0.92rem', background: 'var(--brand-yellow-soft)' }}
          >
            ⏳ 방장이 게임을 시작할 때까지 기다리는 중...
          </div>
        )}
      </div>
    </>
  );
}
