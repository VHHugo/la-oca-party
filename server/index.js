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
    if (req.path.startsWith('/api/') || req.path.startsWith('/socket.io/')) {
      return next();
    }
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

io.on('connection', (socket) => {
  socket.on('room:create', (payload, cb) => {
    const res = rooms.createRoom(socket, payload || {});
    if (typeof cb === 'function') cb(res);
  });

  socket.on('room:join', (payload, cb) => {
    const res = rooms.joinRoom(socket, payload || {});
    if (typeof cb === 'function') cb(res);
  });

  socket.on('room:leave', () => {
    rooms.leaveCurrentRoom(socket);
  });

  socket.on('room:updateConfig', (payload, cb) => {
    const res = rooms.updateConfig(socket, payload || {});
    if (typeof cb === 'function') cb(res);
  });

  socket.on('room:selectCharacter', (payload, cb) => {
    const res = rooms.selectCharacter(socket, payload || {});
    if (typeof cb === 'function') cb(res);
  });

  socket.on('room:addBot', (_payload, cb) => {
    const res = rooms.addBot(socket);
    if (typeof cb === 'function') cb(res);
  });

  socket.on('room:removeBot', (payload, cb) => {
    const res = rooms.removeBot(socket, payload || {});
    if (typeof cb === 'function') cb(res);
  });

  socket.on('room:start', (_payload, cb) => {
    const res = rooms.startGame(socket);
    if (typeof cb === 'function') cb(res);
  });

  socket.on('room:playAgain', (_payload, cb) => {
    const res = rooms.playAgain(socket);
    if (typeof cb === 'function') cb(res);
  });

  socket.on('game:roll', (payload, cb) => {
    const res = rooms.handleRoll(socket, payload || {});
    if (typeof cb === 'function') cb(res);
  });

  socket.on('game:useItem', (payload, cb) => {
    const res = rooms.useItem(socket, payload || {});
    if (typeof cb === 'function') cb(res);
  });

  socket.on('game:buyItem', (_payload, cb) => {
    const res = rooms.buyItem(socket);
    if (typeof cb === 'function') cb(res);
  });

  socket.on('minigame:progress', (payload) => {
    rooms.handleMinigameProgress(socket, payload || {});
  });

  socket.on('minigame:submit', (payload) => {
    rooms.handleMinigameSubmit(socket, payload || {});
  });

  socket.on('disconnect', () => {
    rooms.leaveCurrentRoom(socket);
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
