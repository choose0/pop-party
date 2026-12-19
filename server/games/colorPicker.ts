import { computeColorSimilarity } from '../../shared/colorMath';
import type { ColorPickerState, RoundResultItem } from '../../shared/types';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface ColorPickerInternal {
  targetHex: string;
  targetName: string;
  phase: 'memorize' | 'pick' | 'done';
  submissions: Record<string, { hex: string; similarity: number }>;
  finished: boolean;
}

const MEMORIZE_MS = 3000;
const PICK_MS = 18000;
const roomInternals = new WeakMap<ServerRoomContext, ColorPickerInternal>();

const TARGET_PALETTE: Array<{ name: string; hex: string }> = [
  { name: '딸기 레드', hex: '#E63946' },
  { name: '바나나 옐로우', hex: '#F4D35E' },
  { name: '민트 초코', hex: '#2EC4B6' },
  { name: '코발트 블루', hex: '#3A86FF' },
  { name: '라벤더 퍼플', hex: '#9B5DE5' },
  { name: '당근 오렌지', hex: '#FB8500' },
  { name: '말차 그린', hex: '#52B788' },
  { name: '체리 핑크', hex: '#FF4D6D' },
  { name: '코랄 피치', hex: '#FF8A7A' },
  { name: '네이비 블루', hex: '#274C77' },
  { name: '머스터드', hex: '#D4A33A' },
  { name: '올리브 그린', hex: '#6A994E' },
  { name: '플럼 와인', hex: '#7B2D5F' },
  { name: '스카이 블루', hex: '#64B5F6' },
  { name: '테라코타', hex: '#C86D51' },
  { name: '레몬 라임', hex: '#C6E342' },
];

function randomNearHex(baseHex: string): string {
  const n = parseInt(baseHex.replace('#', ''), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const clamp = (v: number) => Math.max(0, Math.min(255, v));
  const jitter = () => Math.floor((Math.random() - 0.5) * 95);
  const nr = clamp(r + jitter()).toString(16).padStart(2, '0');
  const ng = clamp(g + jitter()).toString(16).padStart(2, '0');
  const nb = clamp(b + jitter()).toString(16).padStart(2, '0');
  return `#${nr}${ng}${nb}`.toUpperCase();
}

function finalizeColorPicker(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  internal.finished = true;
  internal.phase = 'done';

  const state = room.gameState as ColorPickerState;
  state.phase = 'done';
  state.targetHex = internal.targetHex;
  state.submissions = { ...internal.submissions };

  const sorted = [...room.players].sort(
    (a, b) =>
      (internal.submissions[b.id]?.similarity ?? -1) -
      (internal.submissions[a.id]?.similarity ?? -1)
  );

  const rankPoints = [200, 140, 90, 50];
  let currentRank = 1;
  let prevSim = -1;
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
    if (prevSim !== -1 && sub.similarity < prevSim) {
      currentRank = idx + 1;
    }
    prevSim = sub.similarity;

    const base = rankPoints[currentRank - 1] ?? 30;
    const isMaster = sub.similarity >= 90;
    return {
      playerId: p.id,
      delta: base + (isMaster ? 40 : 0),
      detail: `일치도 ${sub.similarity}% (${sub.hex})`,
      badge: isMaster ? '절대색감!' : currentRank === 1 ? '조색 장인' : undefined,
      rank: currentRank,
    };
  });

  onBroadcast();
  onFinish(results);
}

export const colorPickerEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const picked =
      TARGET_PALETTE[Math.floor(Math.random() * TARGET_PALETTE.length)];
    const internal: ColorPickerInternal = {
      targetHex: picked.hex,
      targetName: picked.name,
      phase: 'memorize',
      submissions: {},
      finished: false,
    };
    roomInternals.set(room, internal);
    room.phaseEndsAt = Date.now() + MEMORIZE_MS;

    const publicState: ColorPickerState = {
      phase: 'memorize',
      targetHex: picked.hex,
      targetName: picked.name,
      submittedIds: [],
      submissions: {},
    };
    room.gameState = publicState;
    onBroadcast();

    // 기억 시간 후 목표 색 숨기고 피커 입력 단계 시작
    const pickTimer = setTimeout(() => {
      if (internal.finished) return;
      internal.phase = 'pick';
      room.phaseEndsAt = Date.now() + PICK_MS;
      const st = room.gameState as ColorPickerState;
      st.phase = 'pick';
      st.targetHex = null;
      onBroadcast();

      // 봇 응답은 입력 단계 시작 이후에만 예약
      for (const p of room.players) {
        if (!p.isBot) continue;
        const delay = 2200 + Math.floor(Math.random() * 5600);
        const bt = setTimeout(() => {
          if (internal.finished) return;
          this.handleAction(
            room,
            p.id,
            { type: 'color_picker_submit', hex: randomNearHex(internal.targetHex) },
            onBroadcast,
            onFinish
          );
        }, delay);
        room.timers.add(bt);
      }
    }, MEMORIZE_MS);
    room.timers.add(pickTimer);

    const endTimer = setTimeout(() => {
      finalizeColorPicker(room, onBroadcast, onFinish);
    }, MEMORIZE_MS + PICK_MS);
    room.timers.add(endTimer);
  },

  handleAction(room, playerId, action, onBroadcast, onFinish) {
    if (action.type !== 'color_picker_submit') return;
    if (typeof action.hex !== 'string') return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished || internal.phase !== 'pick') return;
    if (internal.submissions[playerId]) return;

    const cleanHex = /^#[0-9A-Fa-f]{6}$/.test(action.hex)
      ? action.hex.toUpperCase()
      : '#808080';
    const verifiedSim = computeColorSimilarity(internal.targetHex, cleanHex);

    internal.submissions[playerId] = {
      hex: cleanHex,
      similarity: verifiedSim,
    };

    const state = room.gameState as ColorPickerState;
    state.submittedIds = Object.keys(internal.submissions);
    state.submissions = { ...internal.submissions };
    onBroadcast();

    const activeCount = room.players.filter((p) => p.connected).length;
    if (state.submittedIds.length >= activeCount) {
      const t = setTimeout(() => {
        finalizeColorPicker(room, onBroadcast, onFinish);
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
      finalizeColorPicker(room, onBroadcast, onFinish);
    }
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
