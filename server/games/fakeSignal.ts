import type {
  FakeSignalReaction,
  FakeSignalState,
  RoundResultItem,
} from '../../shared/types';
import type {
  BroadcastFn,
  FinishRoundFn,
  MiniGameEngine,
  ServerRoomContext,
} from './types';

interface FakeSignalInternal {
  status: 'waiting' | 'fake' | 'real' | 'done';
  signalStartedAt: number;
  reactions: Record<string, FakeSignalReaction>;
  finished: boolean;
}

const FAKE_BAITS = [
  { label: '잠깐만... 준비!', color: '#FACC15' },
  { label: '속았지?! 😜', color: '#A78BFA' },
  { label: '아직 누르지 마!!', color: '#FB7185' },
  { label: '초록색인가? 아님!', color: '#FB923C' },
];

const roomInternals = new WeakMap<ServerRoomContext, FakeSignalInternal>();

function finalizeFakeSignal(
  room: ServerRoomContext,
  onBroadcast: BroadcastFn,
  onFinish: FinishRoundFn
) {
  const internal = roomInternals.get(room);
  if (!internal || internal.finished) return;
  internal.finished = true;
  internal.status = 'done';

  const state = room.gameState as FakeSignalState;
  state.status = 'done';
  state.reactions = { ...internal.reactions };

  const scored = room.players.map((p) => {
    const rec = internal.reactions[p.id] ?? { penalties: 0 };
    return { player: p, ms: rec.ms, penalties: rec.penalties };
  });

  scored.sort((a, b) => {
    if (a.ms !== undefined && b.ms !== undefined) return a.ms - b.ms;
    if (a.ms !== undefined) return -1;
    if (b.ms !== undefined) return 1;
    return a.penalties - b.penalties;
  });

  const rankPoints = [200, 140, 90, 50];
  let reactRank = 0;

  const results: RoundResultItem[] = scored.map((entry, idx) => {
    const penaltyPts = entry.penalties * 40;
    if (entry.ms === undefined) {
      return {
        playerId: entry.player.id,
        delta: Math.max(0, -penaltyPts),
        detail:
          entry.penalties > 0
            ? `함정에 ${entry.penalties}번 속음! (미입력)`
            : '반응 시간 초과!',
        badge: entry.penalties > 0 ? '낚시 왕' : undefined,
        rank: idx + 1,
      };
    }

    const base = rankPoints[reactRank] ?? 30;
    const isLightning = entry.ms <= 320 && entry.penalties === 0;
    const delta = Math.max(10, base - penaltyPts + (isLightning ? 30 : 0));
    const currentRank = reactRank;
    reactRank += 1;

    return {
      playerId: entry.player.id,
      delta,
      detail: `${entry.ms}ms${entry.penalties > 0 ? ` (함정 -${penaltyPts}점)` : ''}`,
      badge: isLightning
        ? '빛의 반사신경!'
        : currentRank === 0
          ? '1등 반응!'
          : undefined,
      rank: idx + 1,
    };
  });

  onBroadcast();
  onFinish(results);
}

export const fakeSignalEngine: MiniGameEngine = {
  start(room, onBroadcast, onFinish) {
    const reactions: Record<string, FakeSignalReaction> = {};
    for (const p of room.players) {
      reactions[p.id] = { penalties: 0 };
    }

    const internal: FakeSignalInternal = {
      status: 'waiting',
      signalStartedAt: 0,
      reactions,
      finished: false,
    };
    roomInternals.set(room, internal);

    const publicState: FakeSignalState = {
      status: 'waiting',
      signalLabel: '초록불을 기다려...',
      signalColor: '#334155',
      fakeCount: 0,
      reactions: { ...reactions },
    };
    room.gameState = publicState;
    room.phaseEndsAt = null;
    onBroadcast();

    // Schedule 1~2 fake signals before the real green signal
    const fakeTotal = 1 + Math.floor(Math.random() * 2);
    let cursorMs = 1700 + Math.floor(Math.random() * 900);

    for (let i = 0; i < fakeTotal; i++) {
      const bait = FAKE_BAITS[Math.floor(Math.random() * FAKE_BAITS.length)];
      const fakeStart = cursorMs;
      const tFake = setTimeout(() => {
        if (internal.finished) return;
        internal.status = 'fake';
        const state = room.gameState as FakeSignalState;
        state.status = 'fake';
        state.signalLabel = bait.label;
        state.signalColor = bait.color;
        state.fakeCount += 1;
        onBroadcast();

        // Small chance a bot falls for the bait
        for (const p of room.players) {
          if (!p.isBot) continue;
          if (Math.random() < 0.22) {
            const bt = setTimeout(() => {
              if (internal.finished || internal.status !== 'fake') return;
              this.handleAction(
                room,
                p.id,
                { type: 'fake_signal_tap' },
                onBroadcast,
                onFinish
              );
            }, 220 + Math.floor(Math.random() * 250));
            room.timers.add(bt);
          }
        }
      }, fakeStart);
      room.timers.add(tFake);

      const tReset = setTimeout(() => {
        if (internal.finished || internal.status !== 'fake') return;
        internal.status = 'waiting';
        const state = room.gameState as FakeSignalState;
        state.status = 'waiting';
        state.signalLabel = '진정해... 아직 아니야!';
        state.signalColor = '#334155';
        onBroadcast();
      }, fakeStart + 950);
      room.timers.add(tReset);

      cursorMs += 1800 + Math.floor(Math.random() * 1100);
    }

    // Real green signal
    const realStart = cursorMs;
    const tReal = setTimeout(() => {
      if (internal.finished) return;
      internal.status = 'real';
      internal.signalStartedAt = Date.now();
      room.phaseEndsAt = internal.signalStartedAt + 3200;

      const state = room.gameState as FakeSignalState;
      state.status = 'real';
      state.signalLabel = '지금 눌러!! ⚡';
      state.signalColor = '#4ADE80';
      state.signalStartedAt = internal.signalStartedAt;
      onBroadcast();

      // Bots react to real signal
      for (const p of room.players) {
        if (!p.isBot) continue;
        const botMs = 260 + Math.floor(Math.random() * 420);
        const bt = setTimeout(() => {
          if (internal.finished) return;
          this.handleAction(
            room,
            p.id,
            { type: 'fake_signal_tap' },
            onBroadcast,
            onFinish
          );
        }, botMs);
        room.timers.add(bt);
      }

      const endTimer = setTimeout(() => {
        finalizeFakeSignal(room, onBroadcast, onFinish);
      }, 3200);
      room.timers.add(endTimer);
    }, realStart);
    room.timers.add(tReal);
  },

  handleAction(room, playerId, action, onBroadcast, onFinish) {
    if (action.type !== 'fake_signal_tap') return;
    const internal = roomInternals.get(room);
    if (!internal || internal.finished) return;

    const rec = internal.reactions[playerId] ?? { penalties: 0 };
    const now = Date.now();

    if (rec.ms !== undefined) return;
    if (rec.lockedUntil && now < rec.lockedUntil) return;

    if (internal.status === 'waiting' || internal.status === 'fake') {
      rec.penalties += 1;
      rec.lockedUntil = now + 1200;
      internal.reactions[playerId] = rec;
      (room.gameState as FakeSignalState).reactions = { ...internal.reactions };
      onBroadcast();
      return;
    }

    if (internal.status === 'real') {
      rec.ms = Math.max(50, now - internal.signalStartedAt);
      internal.reactions[playerId] = rec;
      (room.gameState as FakeSignalState).reactions = { ...internal.reactions };
      onBroadcast();

      const allReacted = room.players.every(
        (p) => internal.reactions[p.id]?.ms !== undefined
      );
      if (allReacted) {
        const t = setTimeout(() => {
          finalizeFakeSignal(room, onBroadcast, onFinish);
        }, 450);
        room.timers.add(t);
      }
    }
  },

  cleanup(room) {
    roomInternals.delete(room);
  },
};
