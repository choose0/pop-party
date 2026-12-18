import { useEffect, useRef, useState } from 'react';
import type {
  GameActionPayload,
  QuickDrawState,
  RoomSnapshot,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { getServerNow } from '../utils/serverTime';
import { sound, vibrate } from '../utils/sound';

interface QuickDrawGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

const PEN_COLORS = ['#1A1A2E', '#FF4D6D', '#38BDF8', '#FACC15', '#4ADE80'];

export function QuickDrawGame({ room, playerId, onAction }: QuickDrawGameProps) {
  const state = room.gameState as QuickDrawState | null;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const currentPtsRef = useRef<Array<[number, number]>>([]);
  const [penColor, setPenColor] = useState(PEN_COLORS[0]);
  const [myGuess, setMyGuess] = useState<string | null>(null);
  const [leftSec, setLeftSec] = useState(16);

  useEffect(() => {
    const iv = setInterval(() => {
      if (!room.phaseEndsAt) return;
      setLeftSec(Math.max(0, Math.ceil((room.phaseEndsAt - getServerNow()) / 1000)));
    }, 150);
    return () => clearInterval(iv);
  }, [room.phaseEndsAt]);

  // Redraw strokes on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !state) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;

    for (const stroke of state.strokes) {
      if (stroke.points.length === 0) continue;
      ctx.strokeStyle = stroke.color;
      ctx.beginPath();
      stroke.points.forEach(([nx, ny], idx) => {
        const x = nx * canvas.width;
        const y = ny * canvas.height;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
  }, [state]);

  if (!state) return null;

  const isDrawer = state.drawerId === playerId;
  const drawer = room.players.find((p) => p.id === state.drawerId);
  const hasGuessed = state.guessedIds.includes(playerId);

  const getNormPos = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    return [Number(x.toFixed(3)), Number(y.toFixed(3))];
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawer) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getNormPos(e);
    currentPtsRef.current = [pt];
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawer || !drawingRef.current) return;
    const pt = getNormPos(e);
    const pts = currentPtsRef.current;
    pts.push(pt);

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx && pts.length >= 2) {
      const prev = pts[pts.length - 2];
      ctx.strokeStyle = penColor;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(prev[0] * canvas.width, prev[1] * canvas.height);
      ctx.lineTo(pt[0] * canvas.width, pt[1] * canvas.height);
      ctx.stroke();
    }
  };

  const finishStroke = () => {
    if (!isDrawer || !drawingRef.current) return;
    drawingRef.current = false;
    const pts = currentPtsRef.current;
    if (pts.length > 0) {
      // 서버의 획당 120점 상한에 맞춰 긴 획은 연결점 1개를 겹쳐 분할 전송
      const CHUNK = 120;
      const STEP = CHUNK - 1;
      for (let i = 0; i < pts.length; i += STEP) {
        const chunk = pts.slice(i, i + CHUNK);
        if (chunk.length > 0) {
          onAction({
            type: 'draw_stroke',
            points: chunk,
            color: penColor,
          });
        }
        if (i + CHUNK >= pts.length) break;
      }
    }
    currentPtsRef.current = [];
  };

  const submitGuess = (word: string) => {
    if (isDrawer || hasGuessed) return;
    sound.playPop();
    vibrate(25);
    setMyGuess(word);
    onAction({ type: 'draw_guess', word });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          🖍️ 15초 스피드 낙서
        </span>
        <span className="toy-pill" style={{ background: 'var(--brand-yellow)' }}>
          ⏳ {leftSec}초
        </span>
      </div>

      {/* Prompt Banner */}
      <div
        className="toy-card pop-in"
        style={{
          padding: '10px 14px',
          textAlign: 'center',
          background: isDrawer ? 'var(--brand-yellow-soft)' : 'var(--surface)',
        }}
      >
        {isDrawer ? (
          <div className="font-display" style={{ fontSize: '1.35rem' }}>
            제시어: <span style={{ color: '#E11D48' }}>{state.secretWord}</span> (그려주세요!)
          </div>
        ) : (
          <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>
            🎨 {drawer?.name ?? '출제자'}님이 그리는 중... 무엇일까요?
          </div>
        )}
      </div>

      {/* Canvas */}
      <div className="toy-card" style={{ padding: 10 }}>
        <canvas
          ref={canvasRef}
          width={320}
          height={230}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          style={{
            width: '100%',
            height: 220,
            borderRadius: 14,
            border: '2.5px solid #1A1A2E',
            background: '#FFFFFF',
            touchAction: 'none',
            display: 'block',
          }}
        />

        {isDrawer && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: 8,
              gap: 6,
            }}
          >
            <div style={{ display: 'flex', gap: 6 }}>
              {PEN_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setPenColor(c)}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: c,
                    border: penColor === c ? '3px solid #1A1A2E' : '2px solid #CBD5E1',
                    transform: penColor === c ? 'scale(1.15)' : 'scale(1)',
                    cursor: 'pointer',
                  }}
                />
              ))}
            </div>
            <button
              type="button"
              className="toy-btn toy-btn-sm"
              style={{ background: '#FFE4E6', fontSize: '0.8rem' }}
              onClick={() => onAction({ type: 'draw_clear' })}
            >
              🗑️ 지우기
            </button>
          </div>
        )}
      </div>

      {/* Guesser Options */}
      {!isDrawer ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {state.options.map((word) => {
            const picked = myGuess === word;
            return (
              <button
                key={word}
                type="button"
                className="toy-btn"
                disabled={hasGuessed}
                onClick={() => submitGuess(word)}
                style={{
                  background: picked ? 'var(--brand-yellow)' : 'var(--surface)',
                  fontSize: '1.1rem',
                  padding: '14px 10px',
                  opacity: hasGuessed && !picked ? 0.55 : 1,
                }}
              >
                {word}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="toy-card" style={{ padding: 10 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {room.players
              .filter((p) => p.id !== state.drawerId)
              .map((p) => {
                const done = state.guessedIds.includes(p.id);
                return (
                  <span
                    key={p.id}
                    className="toy-pill"
                    style={{
                      background: done ? 'var(--brand-mint-soft)' : 'var(--surface-muted)',
                      fontSize: '0.78rem',
                    }}
                  >
                    <CharacterAvatar avatar={p.avatar} color={p.color} size={20} />
                    {p.name} {done ? '✓' : '...'}
                  </span>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}
