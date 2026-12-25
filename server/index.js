import express from 'express';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import { Server } from 'socket.io';
import { RoomManager } from './roomManager.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(cors({ origin: '*' }));
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const rooms = new RoomManager(io);

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    rooms: rooms.getRoomCount(),
    timestamp: Date.now(),
  });
});

// Serve production frontend if built
const distPath = path.resolve(__dirname, '../client/dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (
      req.path === '/api' ||
      req.path.startsWith('/api/') ||
      req.path.startsWith('/socket.io')
    ) {
      return next();
    }
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

io.on('connection', (socket) => {
  const safeHandle = (event, fn) => {
    socket.on(event, (payload, cb) => {
      try {
        const res = fn(payload || {});
        if (typeof cb === 'function') cb(res);
      } catch (err) {
        console.error(`[socket:${event}]`, err);
        if (typeof cb === 'function') {
          cb({ ok: false, error: err?.message || 'Error interno del servidor.' });
        }
      }
    });
  };

  safeHandle('room:create', (payload) => rooms.createRoom(socket, payload));
  safeHandle('room:join', (payload) => rooms.joinRoom(socket, payload));
  safeHandle('room:rejoin', (payload) => rooms.rejoinRoom(socket, payload));
  safeHandle('room:updateConfig', (payload) => rooms.updateConfig(socket, payload));
  safeHandle('room:selectCharacter', (payload) => rooms.selectCharacter(socket, payload));
  safeHandle('room:addBot', () => rooms.addBot(socket));
  safeHandle('room:removeBot', (payload) => rooms.removeBot(socket, payload));
  safeHandle('room:start', () => rooms.startGame(socket));
  safeHandle('room:playAgain', () => rooms.playAgain(socket));
  safeHandle('game:rollTurnOrder', () => rooms.handleTurnOrderRoll(socket));
  safeHandle('game:boardReady', () => rooms.handleBoardReady(socket));
  safeHandle('game:roll', (payload) => rooms.handleRoll(socket, payload));
  safeHandle('game:useItem', (payload) => rooms.useItem(socket, payload));
  safeHandle('game:buyItem', (payload) => rooms.buyItem(socket, payload));

  // Optional deterministic test hooks (strictly disabled unless ALLOW_TEST_HOOKS=1)
  if (process.env.ALLOW_TEST_HOOKS === '1') {
    safeHandle('test:setRoomState', (payload) => {
      const room = rooms.getRoomForSocket(socket);
      if (!room) return { ok: false, error: 'Room not found' };
      rooms.clearRoomTimers(room);
      if (room.minigameManager) {
        room.minigameManager.clearTimers();
        room.minigameManager = null;
      }
      if (typeof payload.mode === 'string') room.mode = payload.mode;
      if (typeof payload.phase === 'string') room.phase = payload.phase;
      if (typeof payload.turnIndex === 'number') room.turnIndex = payload.turnIndex;
      if (typeof payload.waitingForBoard === 'boolean') room.waitingForBoard = payload.waitingForBoard;
      if (typeof payload.busy === 'boolean') room.busy = payload.busy;
      if (Array.isArray(payload.playersPatch)) {
        for (const patch of payload.playersPatch) {
          const p = room.players.find((pl) => pl.id === patch.id || pl.name === patch.name);
          if (!p) continue;
          if (typeof patch.position === 'number') p.position = patch.position;
          if (typeof patch.coins === 'number') p.coins = patch.coins;
          if (Array.isArray(patch.items)) p.items = [...patch.items];
          if (typeof patch.skipTurns === 'number') p.skipTurns = patch.skipTurns;
          if (typeof patch.trappedInWell === 'boolean') p.trappedInWell = patch.trappedInWell;
          if (typeof patch.trappedInJail === 'boolean') p.trappedInJail = patch.trappedInJail;
          if (typeof patch.wellTurnsLeft === 'number') p.wellTurnsLeft = patch.wellTurnsLeft;
          if (typeof patch.jailTurnsLeft === 'number') p.jailTurnsLeft = patch.jailTurnsLeft;
        }
      }
      if (typeof payload.itemUsedThisTurn === 'boolean') {
        room.itemUsedThisTurn = payload.itemUsedThisTurn;
      }
      rooms.emitRoomState(room);
      return { ok: true };
    });

    safeHandle('test:startMinigame', ({ minigameId }) => {
      const room = rooms.getRoomForSocket(socket);
      if (!room) return { ok: false, error: 'Room not found' };
      rooms.launchMinigame(room, minigameId || null);
      return { ok: true, minigameId };
    });
  }

  socket.on('room:leave', () => {
    try {
      rooms.leaveCurrentRoom(socket);
    } catch (err) {
      console.error('[socket:room:leave]', err);
    }
  });

  socket.on('minigame:progress', (payload) => {
    try {
      rooms.handleMinigameProgress(socket, payload || {});
    } catch (err) {
      console.error('[socket:minigame:progress]', err);
    }
  });

  socket.on('minigame:submit', (payload) => {
    try {
      rooms.handleMinigameSubmit(socket, payload || {});
    } catch (err) {
      console.error('[socket:minigame:submit]', err);
    }
  });

  socket.on('disconnect', () => {
    try {
      rooms.leaveCurrentRoom(socket);
    } catch (err) {
      console.error('[socket:disconnect]', err);
    }
  });
});

function getLocalIPv4s() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      const isV4 = net.family === 'IPv4' || net.family === 4;
      if (isV4 && !net.internal) ips.push(net.address);
    }
  }
  return ips;
}

const PORT = Number(process.env.PORT || 3001);
server.listen(PORT, '0.0.0.0', () => {
  const ips = getLocalIPv4s();
  console.log('\n┌────────────────────────────────────────────────────┐');
  console.log('│         LA OCA PARTY — SERVIDOR ACTIVO             │');
  console.log('├────────────────────────────────────────────────────┤');
  console.log(`│  Local:     http://localhost:${PORT}`.padEnd(53) + '│');
  for (const ip of ips) {
    console.log(`│  Red Wi-Fi: http://${ip}:${PORT}`.padEnd(53) + '│');
  }
  console.log('│  Escuchando en 0.0.0.0 (CORS abierto)              │');
  console.log('└────────────────────────────────────────────────────┘\n');
});
