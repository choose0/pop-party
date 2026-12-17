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

function getLanIp(): string {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    const ifaceList = nets[name];
    if (!ifaceList) continue;
    for (const iface of ifaceList) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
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
  socket.on('create_room', (payload: CreateRoomPayload) => {
    roomManager.createRoom(socket, payload);
  });

  socket.on('join_room', (payload: JoinRoomPayload) => {
    roomManager.joinRoom(socket, payload);
  });

  socket.on('add_bot', () => {
    roomManager.addBot(socket);
  });

  socket.on('remove_bot', (botId: string) => {
    roomManager.removeBot(socket, botId);
  });

  socket.on('change_avatar', (avatarId: string) => {
    roomManager.changeAvatar(socket, avatarId);
  });

  socket.on('update_settings', (games: MiniGameId[]) => {
    roomManager.updateSelectedGames(socket, games);
  });

  socket.on('update_round_count', (count: number) => {
    roomManager.updateRoundCount(socket, count);
  });

  socket.on('start_game', () => {
    roomManager.startGame(socket);
  });

  socket.on('player_ready', () => {
    roomManager.playerReady(socket);
  });

  socket.on('game_action', (action: GameActionPayload) => {
    roomManager.handleGameAction(socket, action);
  });

  socket.on('next_round', () => {
    roomManager.nextRound(socket);
  });

  socket.on('play_again', () => {
    roomManager.playAgain(socket);
  });

  socket.on('leave_room', () => {
    roomManager.leaveCurrentRoom(socket);
  });

  socket.on('disconnect', () => {
    roomManager.leaveCurrentRoom(socket);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const ip = getLanIp();
  console.log(`POP! PARTY server running on http://localhost:${PORT}`);
  console.log(`LAN URL for mobile QR join: http://${ip}:${PORT}`);
});
