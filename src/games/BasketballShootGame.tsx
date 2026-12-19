import { useEffect, useRef, useState } from 'react';
import type {
  BasketballShootState,
  GameActionPayload,
  RoomSnapshot,
} from '../../shared/types';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { getServerNow } from '../utils/serverTime';
import { sound, vibrate } from '../utils/sound';

interface BasketballShootGameProps {
  room: RoomSnapshot;
  playerId: string;
  onAction: (action: GameActionPayload) => void;
}

const W = 320;
const H = 300;
const BALL_START_X = 160;
const BALL_START_Y = 252;
const BALL_R = 16;

export function BasketballShootGame({
  room,
  playerId,
  onAction,
}: BasketballShootGameProps) {
  const state = room.gameState as BasketballShootState | null;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [leftSec, setLeftSec] = useState(15);
  const [banner, setBanner] = useState<string>('공을 아래로 당겨 슛을 쏘세요!');

  const physicsRef = useRef({
    ballX: BALL_START_X,
    ballY: BALL_START_Y,
    vx: 0,
    vy: 0,
    flying: false,
    scoredThisShot: false,
    touchedRim: false,
    wasAboveHoop: false,
    dragging: false,
    dragX: BALL_START_X,
    dragY: BALL_START_Y,
    hoopX: 160,
    hoopDir: 1,
  });

  useEffect(() => {
    const iv = setInterval(() => {
      if (!room.phaseEndsAt) return;
      setLeftSec(Math.max(0, Math.ceil((room.phaseEndsAt - getServerNow()) / 1000)));
    }, 150);
    return () => clearInterval(iv);
  }, [room.phaseEndsAt]);

  useEffect(() => {
    let rafId = 0;
    const movingHoop = state?.movingHoop ?? false;

    const resetBall = () => {
      const p = physicsRef.current;
      p.ballX = BALL_START_X;
      p.ballY = BALL_START_Y;
      p.vx = 0;
      p.vy = 0;
      p.flying = false;
      p.scoredThisShot = false;
      p.touchedRim = false;
      p.wasAboveHoop = false;
    };

    const step = () => {
      const p = physicsRef.current;

      if (movingHoop) {
        p.hoopX += p.hoopDir * 1.0;
        if (p.hoopX > 240) {
          p.hoopX = 240;
          p.hoopDir = -1;
        } else if (p.hoopX < 80) {
          p.hoopX = 80;
          p.hoopDir = 1;
        }
      }

      const hoopY = 82;
      const rimHalf = 34;

      if (p.flying) {
        const prevY = p.ballY;
        p.vy += 0.38; // gravity
        p.ballX += p.vx;
        p.ballY += p.vy;

        // 공이 림보다 충분히 위쪽까지 올라간 적이 있는지 기록
        if (p.ballY < hoopY - 10) {
          p.wasAboveHoop = true;
        }

        // Rim post collisions
        const rims = [p.hoopX - rimHalf, p.hoopX + rimHalf];
        for (const rx of rims) {
          const dx = p.ballX - rx;
          const dy = p.ballY - hoopY;
          const dist = Math.hypot(dx, dy);
          if (dist < BALL_R + 4 && dist > 0) {
            p.touchedRim = true;
            const nx = dx / dist;
            const ny = dy / dist;
            const dot = p.vx * nx + p.vy * ny;
            p.vx = (p.vx - 2 * dot * nx) * 0.65;
            p.vy = (p.vy - 2 * dot * ny) * 0.65;
            p.ballX = rx + nx * (BALL_R + 4);
            p.ballY = hoopY + ny * (BALL_R + 4);
          }
        }

        // 진짜 위에서 아래로 림 선을 통과했을 때만 골인 판정
        if (
          !p.scoredThisShot &&
          p.wasAboveHoop &&
          p.vy > 0 &&
          prevY <= hoopY &&
          p.ballY > hoopY &&
          Math.abs(p.ballX - p.hoopX) < rimHalf - 4
        ) {
          p.scoredThisShot = true;
          const swish = !p.touchedRim;
          if (swish) {
            sound.playSuccess();
            vibrate([25, 20, 25]);
            setBanner('🔥 클린 스위시! +2점!');
          } else {
            sound.playPop();
            vibrate(25);
            setBanner('🏀 골인! +1점!');
          }
          onAction({ type: 'basketball_score', swish });
        }

        if (p.ballY > H + 30 || p.ballX < -30 || p.ballX > W + 30) {
          resetBall();
        }
      }

      // Draw court
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#FAF7F0';
        ctx.fillRect(0, 0, W, H);

        // Backboard
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#1C1B29';
        ctx.lineWidth = 3;
        ctx.fillRect(p.hoopX - 38, hoopY - 40, 76, 44);
        ctx.strokeRect(p.hoopX - 38, hoopY - 40, 76, 44);
        ctx.strokeStyle = '#FF4F5E';
        ctx.strokeRect(p.hoopX - 16, hoopY - 26, 32, 22);

        // Net
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.hoopX - rimHalf + 3, hoopY);
        ctx.lineTo(p.hoopX - 14, hoopY + 26);
        ctx.lineTo(p.hoopX + 14, hoopY + 26);
        ctx.lineTo(p.hoopX + rimHalf - 3, hoopY);
        ctx.stroke();

        // Rim
        ctx.strokeStyle = '#FF4F5E';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.hoopX - rimHalf, hoopY);
        ctx.lineTo(p.hoopX + rimHalf, hoopY);
        ctx.stroke();

        // Aim trajectory preview
        if (p.dragging && !p.flying) {
          const dx = BALL_START_X - p.dragX;
          const dy = BALL_START_Y - p.dragY;
          const vx = dx * 0.16;
          const vy = Math.min(-6, dy * 0.22);
          ctx.fillStyle = '#1C1B29';
          for (let t = 2; t <= 28; t += 2) {
            const px = BALL_START_X + vx * t;
            const py = BALL_START_Y + vy * t + 0.5 * 0.38 * t * t;
            ctx.globalAlpha = Math.max(0.2, 1 - t / 32);
            ctx.beginPath();
            ctx.arc(px, py, 3, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }

        // Basketball
        ctx.fillStyle = '#FB923C';
        ctx.strokeStyle = '#1C1B29';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.ballX, p.ballY, BALL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(p.ballX - BALL_R, p.ballY);
        ctx.lineTo(p.ballX + BALL_R, p.ballY);
        ctx.moveTo(p.ballX, p.ballY - BALL_R);
        ctx.lineTo(p.ballX, p.ballY + BALL_R);
        ctx.stroke();
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [state?.movingHoop, onAction]);

  if (!state) return null;

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = physicsRef.current;
    if (p.flying) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pos = getPos(e);
    p.dragging = true;
    p.dragX = pos.x;
    p.dragY = pos.y;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = physicsRef.current;
    if (!p.dragging || p.flying) return;
    const pos = getPos(e);
    p.dragX = pos.x;
    p.dragY = pos.y;
  };

  const onPointerUp = () => {
    const p = physicsRef.current;
    if (!p.dragging || p.flying) return;
    p.dragging = false;
    const dx = BALL_START_X - p.dragX;
    const dy = BALL_START_Y - p.dragY;
    if (Math.hypot(dx, dy) < 12) return;
    p.vx = dx * 0.16;
    p.vy = Math.min(-6, dy * 0.22);
    p.flying = true;
    sound.playPop();
  };

  const myPts = state.scores[playerId] ?? 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="toy-pill" style={{ background: 'var(--surface)' }}>
          🏀 포켓 농구 ({myPts}점)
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

      <div
        className="toy-card pop-in"
        style={{ padding: 10, textAlign: 'center' }}
      >
        <div style={{ fontSize: '0.85rem', fontWeight: 800, marginBottom: 6 }}>
          {banner}
        </div>
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          style={{
            width: '100%',
            height: 280,
            borderRadius: 16,
            border: '2.5px solid var(--ink)',
            touchAction: 'none',
            display: 'block',
          }}
        />
      </div>

      <div className="toy-card" style={{ padding: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {room.players.map((p) => (
            <span
              key={p.id}
              className="toy-pill"
              style={{ background: 'var(--surface-muted)', fontSize: '0.78rem' }}
            >
              <CharacterAvatar avatar={p.avatar} color={p.color} size={20} />
              {p.name} ({state.scores[p.id] ?? 0}점)
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
