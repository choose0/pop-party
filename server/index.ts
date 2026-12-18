import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { Server } from 'socket.io';
import type {
  CreateRoomPayload,
  GameActionPayload,
  JoinRoomPayload,
  MiniGameId,
  RejoinRoomPayload,
} from '../shared/types';
import { RoomManager } from './roomManager';

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
  },
});

const PORT = Number(process.env.PORT) || 3001;
const roomManager = new RoomManager(io);

const VIRTUAL_ADAPTER_RE =
  /vEthernet|WSL|VirtualBox|VMware|Hyper-V|Docker|Loopback|Tailscale|ZeroTier|Hamachi|vboxnet|vmnet/i;

function getLanIp(): string {
  const nets = os.networkInterfaces();
  const candidates: string[] = [];

  for (const name of Object.keys(nets)) {
    // 가상 네트워크 어댑터는 QR 초대 주소에서 제외
    if (VIRTUAL_ADAPTER_RE.test(name)) continue;
    const ifaceList = nets[name];
    if (!ifaceList) continue;
    for (const iface of ifaceList) {
      if (iface.family === 'IPv4' && !iface.internal) {
        candidates.push(iface.address);
      }
    }
  }

  // 실제 로컬 LAN 대역 우선 선택
  return (
    candidates.find((ip) => ip.startsWith('192.168.')) ??
    candidates.find((ip) => ip.startsWith('10.')) ??
    candidates.find((ip) => /^172\.(1[6-9]|2\d|3[01])\./.test(ip)) ??
    candidates[0] ??
    'localhost'
  );
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, uptime: Math.round(process.uptime()) });
});

app.get('/api/host-info', (_req, res) => {
  const ip = getLanIp();
  res.json({
    lanUrl: `http://${ip}:${PORT}`,
    port: PORT,
  });
});

// Serve built client in production / single-port mode
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(path.join(distDir, 'index.html'))) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

io.on('connection', (socket) => {
  // 잘못된 소켓 메시지로 서버가 종료되지 않도록 공통 예외 처리
  const safeOn = <T extends unknown[]>(
    event: string,
    handler: (...args: T) => void
  ) => {
    socket.on(event, (...args: T) => {
      try {
        handler(...args);
      } catch (err) {
        console.error(`[소켓 핸들러 오류] ${event}:`, err);
      }
    });
  };

  safeOn('create_room', (payload: CreateRoomPayload) => {
    roomManager.createRoom(socket, payload);
  });

  safeOn('join_room', (payload: JoinRoomPayload) => {
    roomManager.joinRoom(socket, payload);
  });

  safeOn('rejoin_room', (payload: RejoinRoomPayload) => {
    roomManager.rejoinRoom(socket, payload);
  });

  safeOn('add_bot', () => {
    roomManager.addBot(socket);
  });

  safeOn('remove_bot', (botId: string) => {
    roomManager.removeBot(socket, botId);
  });

  safeOn('change_avatar', (avatarId: string) => {
    roomManager.changeAvatar(socket, avatarId);
  });

  safeOn('update_settings', (games: MiniGameId[]) => {
    roomManager.updateSelectedGames(socket, games);
  });

  safeOn('update_round_count', (count: number) => {
    roomManager.updateRoundCount(socket, count);
  });

  safeOn('start_game', () => {
    roomManager.startGame(socket);
  });

  safeOn('player_ready', () => {
    roomManager.playerReady(socket);
  });

  safeOn('game_action', (action: GameActionPayload) => {
    roomManager.handleGameAction(socket, action);
  });

  safeOn('next_round', () => {
    roomManager.nextRound(socket);
  });

  safeOn('play_again', () => {
    roomManager.playAgain(socket);
  });

  safeOn('leave_room', () => {
    roomManager.leaveCurrentRoom(socket);
  });

  safeOn('disconnect', () => {
    roomManager.handleDisconnect(socket);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const ip = getLanIp();
  console.log(`POP! PARTY server running on http://localhost:${PORT}`);
  console.log(`LAN URL for mobile QR join: http://${ip}:${PORT}`);
});
