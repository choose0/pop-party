import { computeColorSimilarity } from '../../shared/colorMath';
import type { ColorHunterState, RoundResultItem } from '../../shared/types';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface ColorTarget {
  name: string;
  hex: string;
}

const TARGET_COLORS: ColorTarget[] = [
  { name: '딸기 레드', hex: '#E63946' },
  { name: '바나나 옐로우', hex: '#F4D35E' },
  { name: '민트 초코', hex: '#2EC4B6' },
  { name: '코발트 블루', hex: '#3A86FF' },
  { name: '라벤더 퍼플', hex: '#9B5DE5' },
  { name: '당근 오렌지', hex: '#FB8500' },
  { name: '말차 그린', hex: '#52B788' },
  { name: '체리 핑크', hex: '#FF4D6D' },
];

interface ColorInternal {
  target: ColorTarget;
  submissions: Record<string, { hex: string; similarity: number }>;
  finished: boolean;
}

const DURATION_MS = 40000;
const roomInternals = new WeakMap<ServerRoomContext, ColorInternal>();

function randomNearHex(baseHex: string): string {
  const n = parseInt(baseHex.replace('#', ''), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const clamp = (v: number) => Math.max(0, Math.min(255, v));
  const jitter = () => Math.floor((Math.random() - 0.5) * 90);
  const nr = clamp(r + jitter()).toString(16).padStart(2, '0');
  const ng = clamp(g + jitter()).toString(16).padStart(2, '0');
  const nb = clamp(b + jitter()).toString(16).padStart(2, '0');
  return `#${nr}${ng}${nb}`.toUpperCase();
}

function finalizeColorHunter(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  internal.finished = true;

  const state = room.gameState as ColorHunterState;
  state.submissions = { ...internal.submissions };

  const sorted = [...room.players].sort(
    (a, b) =>
      (internal.submissions[b.id]?.similarity ?? -1) -
      (internal.submissions[a.id]?.similarity ?? -1)
  );

  const rankPoints = [200, 140, 90, 50];
  let subRank = 0;

  const results: RoundResultItem[] = sorted.map((p, idx) => {
    const sub = internal.submissions[p.id];
    if (!sub) {
      return {
        playerId: p.id,
        delta: 0,
        detail: '제출 시간 초과!',
        rank: idx + 1,
      };
    }
    const base = rankPoints[subRank] ?? 30;
    const isMaster = sub.similarity >= 90;
    const delta = base + (isMaster ? 40 : 0);
    const curRank = subRank;
    subRank += 1;

    return {
      playerId: p.id,
      delta,
      detail: `일치도 ${sub.similarity}% (${sub.hex})`,
      badge: isMaster ? '컬러 마스터!' : curRank === 0 ? '1등 스나이퍼' : undefined,
      rank: idx + 1,
    };
  });

  onBroadcast();
  onFinish(results);
}

export const colorHunterEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const target =
      TARGET_COLORS[Math.floor(Math.random() * TARGET_COLORS.length)];
    const internal: ColorInternal = {
      target,
      submissions: {},
      finished: false,
    };
    roomInternals.set(room, internal);
    room.phaseEndsAt = Date.now() + DURATION_MS;

    const publicState: ColorHunterState = {
      targetHex: target.hex,
      targetName: target.name,
      submittedIds: [],
      submissions: {},
    };
    room.gameState = publicState;
    onBroadcast();

    for (const p of room.players) {
      if (!p.isBot) continue;
      const delay = 2500 + Math.floor(Math.random() * 6000);
      const bt = setTimeout(() => {
        if (internal.finished) return;
        const botHex = randomNearHex(target.hex);
        const sim = computeColorSimilarity(target.hex, botHex);
        this.handleAction(
          room,
          p.id,
          { type: 'color_submit', hex: botHex, similarity: sim },
          onBroadcast,
          onFinish
        );
      }, delay);
      room.timers.add(bt);
    }

    const endTimer = setTimeout(() => {
      finalizeColorHunter(room, onBroadcast, onFinish);
    }, DURATION_MS);
    room.timers.add(endTimer);
  },

  handleAction(room, playerId, action, onBroadcast, onFinish) {
    if (action.type !== 'color_submit') return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;
    if (internal.submissions[playerId]) return;

    const rawHex = typeof action.hex === 'string' ? action.hex : '';
    const cleanHex = /^#[0-9A-Fa-f]{6}$/.test(rawHex)
      ? rawHex.toUpperCase()
      : '#808080';
    const verifiedSim = computeColorSimilarity(internal.target.hex, cleanHex);

    internal.submissions[playerId] = {
      hex: cleanHex,
      similarity: verifiedSim,
    };

    const state = room.gameState as ColorHunterState;
    state.submittedIds = Object.keys(internal.submissions);
    state.submissions = { ...internal.submissions };
    onBroadcast();

    const activeCount = room.players.filter((p) => p.connected).length;
    if (state.submittedIds.length >= activeCount) {
      const t = setTimeout(() => {
        finalizeColorHunter(room, onBroadcast, onFinish);
      }, 450);
      room.timers.add(t);
    }
  },

  onPlayerLeave(room, _playerId, onBroadcast, onFinish) {
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;
    const activePlayers = room.players.filter((p) => p.connected);
    if (
      activePlayers.length > 0 &&
      activePlayers.every((p) => Boolean(internal.submissions[p.id]))
    ) {
      finalizeColorHunter(room, onBroadcast, onFinish);
    }
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
