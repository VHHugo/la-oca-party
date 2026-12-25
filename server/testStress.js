import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { io } from '../client/node_modules/socket.io-client/build/esm/index.js';
import { createPlayerStats, resolveMove } from './gameEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = 3098;
const URL = `http://127.0.0.1:${PORT}`;

function emitAck(socket, event, payload = {}) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`Timeout waiting for ack: ${event}`)), 5000);
    socket.emit(event, payload, (res) => {
      clearTimeout(t);
      resolve(res);
    });
  });
}

function waitFor(predicate, label, timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const id = setInterval(() => {
      if (predicate()) {
        clearInterval(id);
        resolve();
      } else if (Date.now() - start > timeoutMs) {
        clearInterval(id);
        reject(new Error(`Timeout esperando: ${label}`));
      }
    }, 30);
  });
}

async function run() {
  console.log('\n=== Prueba de Estrés Completa (0 -> 63) — La Oca Party ===\n');

  // 1. Direct regression assertion for the exact user-reported crash scenario:
  //    "¡Choque! Hugo mandó a Doña Lupe (IA) de la 1 a la 0."
  {
    const hugo = {
      id: 'h',
      name: 'Hugo',
      characterId: 'oca',
      position: 0,
      coins: 0,
      items: [],
      skipTurns: 0,
      trappedInWell: false,
      trappedInJail: false,
      wellTurnsLeft: 0,
      jailTurnsLeft: 0,
      stats: createPlayerStats(),
    };
    const lupe = {
      id: 'l',
      name: 'Doña Lupe (IA)',
      characterId: 'ajolote',
      position: 1,
      coins: 0,
      items: [],
      skipTurns: 0,
      trappedInWell: false,
      trappedInJail: false,
      wellTurnsLeft: 0,
      jailTurnsLeft: 0,
      stats: createPlayerStats(),
    };
    const res = resolveMove([hugo, lupe], 'h', 1, 'party');
    assert.equal(hugo.position, 1);
    assert.equal(lupe.position, 0);
    assert.equal(res.swaps.length, 1);
    assert.equal(res.swaps[0].occupantFrom, 1);
    assert.equal(res.swaps[0].occupantTo, 0);
    console.log('  PASS: Regresión choque exacto (1 -> 0) verificada en modo Party');
  }

  // 2. Full real Socket.io game to square 63 with 1 human + 3 bots
  const serverProc = spawn(process.execPath, [path.join(__dirname, 'index.js')], {
    env: { ...process.env, PORT: String(PORT), FAST_TEST: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let serverLogs = '';
  serverProc.stderr.on('data', (chunk) => {
    serverLogs += chunk.toString();
  });

  let socket = null;

  try {
    for (let i = 0; i < 40; i++) {
      try {
        const res = await fetch(`${URL}/api/health`);
        if (res.ok) break;
      } catch {
        // retry
      }
      await new Promise((r) => setTimeout(r, 100));
    }

    socket = io(URL, { transports: ['websocket'] });
    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('Socket connect timeout')), 5000);
      socket.on('connect', () => {
        clearTimeout(t);
        resolve();
      });
    });

    let latestState = null;
    let totalRolls = 0;
    let swapEvents = 0;
    let lastProgressAt = Date.now();
    let maxRound = 1;

    socket.on('room:state', (st) => {
      latestState = st;
      if (st.round > maxRound) maxRound = st.round;
      lastProgressAt = Date.now();
    });
    socket.on('game:rolled', ({ resolution }) => {
      totalRolls += 1;
      lastProgressAt = Date.now();
      if (resolution.swaps?.length > 0) {
        swapEvents += resolution.swaps.length;
      }
    });

    const createRes = await emitAck(socket, 'room:create', { nickname: 'Hugo' });
    assert.equal(createRes.ok, true);
    const humanId = createRes.playerId;

    // Classic mode so the race runs all the way to 63 continuously across many rounds & collisions
    const cfgRes = await emitAck(socket, 'room:updateConfig', { mode: 'classic' });
    assert.equal(cfgRes.ok, true);

    for (let i = 0; i < 3; i++) {
      const botRes = await emitAck(socket, 'room:addBot');
      assert.equal(botRes.ok, true);
    }
    await waitFor(() => latestState?.players?.length === 4, '4 jugadores');
    const uniqueNames = new Set(latestState.players.map((p) => p.name));
    assert.equal(uniqueNames.size, 4, 'Los 4 nombres deben ser únicos');

    const startRes = await emitAck(socket, 'room:start');
    assert.equal(startRes.ok, true);
    await waitFor(() => latestState?.phase === 'turn_order', 'fase turn_order');
    for (const p of latestState.players) {
      assert.equal(p.position, 0);
    }

    const orderRes = await emitAck(socket, 'game:rollTurnOrder');
    assert.equal(orderRes.ok, true);
    await waitFor(() => latestState?.phase === 'playing', 'fase playing');
    await emitAck(socket, 'game:boardReady');

    // Play until a winner reaches 63!
    const started = Date.now();
    let humanRolls = 0;
    while (latestState.phase !== 'finished') {
      if (Date.now() - started > 45000) {
        throw new Error(
          `La partida tardó >45s (phase=${latestState.phase}, round=${latestState.round}, active=${latestState.activePlayerId}, busy=${latestState.busy})`
        );
      }
      if (Date.now() - lastProgressAt > 4000) {
        throw new Error(
          `Partida CONGELADA >4s sin eventos! active=${latestState.activePlayerId}, busy=${latestState.busy}, event=${JSON.stringify(latestState.lastEvent)}`
        );
      }

      if (
        latestState.phase === 'playing' &&
        latestState.activePlayerId === humanId &&
        !latestState.busy
      ) {
        const res = await emitAck(socket, 'game:roll', { diceType: 'normal' });
        if (res.ok) {
          humanRolls += 1;
          lastProgressAt = Date.now();
        }
        await new Promise((r) => setTimeout(r, 35));
      } else {
        await new Promise((r) => setTimeout(r, 25));
      }
    }

    const winner = latestState.players.find((p) => p.id === latestState.winnerId);
    assert.ok(winner, 'Debe existir un ganador');
    assert.equal(winner.position, 63, 'El ganador debe terminar exacto en la casilla 63');
    assert.ok(humanRolls >= 1, 'El humano debe haber tirado');
    assert.ok(totalRolls >= 10, `Deben haber ocurrido varias tiradas (total=${totalRolls})`);
    assert.equal(serverLogs.trim(), '', `Errores en stderr del servidor:\n${serverLogs}`);

    console.log(`  PASS: Partida completa finalizada en ${((Date.now() - started) / 1000).toFixed(2)}s`);
    console.log(`  PASS: Ganador: ${winner.name} en la casilla ${winner.position}`);
    console.log(`  PASS: Rondas=${maxRound}, Tiradas=${totalRolls} (humano=${humanRolls}), Choques=${swapEvents}`);
    console.log(`  PASS: Cero congelamientos y cero errores en stderr`);
    console.log('\n¡PRUEBA DE ESTRÉS COMPLETA SUPERADA 100%!\n');
  } finally {
    if (socket) socket.disconnect();
    serverProc.kill();
  }
  process.exit(0);
}

run().catch((err) => {
  console.error('\nFALLO ESTRÉS:', err);
  process.exit(1);
});
