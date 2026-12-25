import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { io } from '../client/node_modules/socket.io-client/build/esm/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = 3099;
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

function waitFor(predicate, label, timeoutMs = 25000) {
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
    }, 60);
  });
}

async function run() {
  console.log('\n=== Prueba End-to-End Socket.io — La Oca Party ===\n');

  const serverProc = spawn(process.execPath, [path.join(__dirname, 'index.js')], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let serverLogs = '';
  serverProc.stderr.on('data', (chunk) => {
    serverLogs += chunk.toString();
  });

  let socket = null;

  try {
    // Wait until server health endpoint responds
    await waitFor(async () => false, 'dummy', 350).catch(() => {});
    for (let i = 0; i < 30; i++) {
      try {
        const res = await fetch(`${URL}/api/health`);
        if (res.ok) break;
      } catch {
        // retry
      }
      await new Promise((r) => setTimeout(r, 150));
    }

    socket = io(URL, { transports: ['websocket'] });
    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('Socket connect timeout')), 5000);
      socket.on('connect', () => {
        clearTimeout(t);
        resolve();
      });
    });
    console.log('  PASS: Cliente Socket.io conectado a', URL);

    let latestState = null;
    let rolledEvents = [];
    socket.on('room:state', (st) => {
      latestState = st;
    });
    socket.on('game:rolled', (ev) => {
      rolledEvents.push(ev);
    });

    // 1. Create room
    const createRes = await emitAck(socket, 'room:create', { nickname: 'Probador' });
    assert.equal(createRes.ok, true, 'room:create debe ser ok');
    const humanId = createRes.playerId;
    assert.ok(createRes.code && createRes.code.length === 4);
    console.log(`  PASS: Sala creada (${createRes.code})`);

    // 2. Add 3 bots & verify unique names & characters
    for (let i = 0; i < 3; i++) {
      const botRes = await emitAck(socket, 'room:addBot');
      assert.equal(botRes.ok, true, `addBot #${i + 1} debe ser ok`);
    }
    await waitFor(() => latestState?.players?.length === 4, '4 jugadores en sala', 3000);

    const names = latestState.players.map((p) => p.name);
    const chars = latestState.players.map((p) => p.characterId);
    assert.equal(new Set(names).size, 4, `Nombres repetidos: ${names.join(', ')}`);
    assert.equal(new Set(chars).size, 4, `Personajes repetidos: ${chars.join(', ')}`);
    console.log(`  PASS: 4 nombres únicos (${names.join(', ')})`);

    // 3. Start game -> enters turn_order with all positions = 0
    const startRes = await emitAck(socket, 'room:start');
    assert.equal(startRes.ok, true, 'room:start debe ser ok');
    await waitFor(() => latestState?.phase === 'turn_order', 'fase turn_order', 3000);
    for (const p of latestState.players) {
      assert.equal(p.position, 0, `${p.name} debe iniciar en posición 0`);
    }
    console.log('  PASS: Fase turn_order activa y todos en posición 0 (Salida)');

    // 4. Human rolls for turn order; wait for bots + transition into playing
    const orderRes = await emitAck(socket, 'game:rollTurnOrder');
    assert.equal(orderRes.ok, true, 'game:rollTurnOrder debe ser ok');
    assert.ok(orderRes.value >= 1 && orderRes.value <= 6);

    await waitFor(() => latestState?.phase === 'playing', 'transición a playing tras orden de turno', 8000);
    assert.ok(latestState.turnOrder?.resolvedOrder?.length === 4, 'resolvedOrder debe tener 4 jugadores');
    // Check descending order
    const ro = latestState.turnOrder.resolvedOrder;
    for (let i = 0; i < ro.length - 1; i++) {
      assert.ok(
        ro[i].roll > ro[i + 1].roll ||
          (ro[i].roll === ro[i + 1].roll && ro[i].tieBreak > ro[i + 1].tieBreak),
        'El orden debe estar de mayor a menor'
      );
    }
    console.log(
      '  PASS: Orden de turno resuelto (mayor a menor):',
      ro.map((x) => `${x.rank}° ${x.name}=${x.roll}`).join(' | ')
    );

    // Signal boardReady (simulating img.decode() finished on phone)
    const readyRes = await emitAck(socket, 'game:boardReady');
    assert.equal(readyRes.ok, true, 'game:boardReady debe ser ok');

    // 5. Handle human turn(s) — bots roll automatically with human-paced delays!
    let humanRolled = false;
    let guardIterations = 0;
    const initialPhaseAfterRound = () => latestState.phase === 'minigame' || latestState.round >= 2 || latestState.phase === 'finished';

    while (!initialPhaseAfterRound() && guardIterations < 160) {
      guardIterations += 1;
      if (
        latestState.phase === 'playing' &&
        !latestState.waitingForBoard &&
        latestState.activePlayerId === humanId &&
        !latestState.busy
      ) {
        const res = await emitAck(socket, 'game:roll', { diceType: 'normal' });
        assert.equal(res.ok, true, `game:roll debe responder ok: ${JSON.stringify(res)}`);
        humanRolled = true;
        console.log('  PASS: Jugador humano tiró el dado con éxito');
        await new Promise((r) => setTimeout(r, 600));
      } else {
        await new Promise((r) => setTimeout(r, 350));
      }
    }

    assert.equal(humanRolled, true, 'El jugador humano debió tener su turno y tirar');
    assert.ok(rolledEvents.length >= 4, `Se esperaban ≥4 tiradas (hubo ${rolledEvents.length})`);
    const humanPlayer = latestState.players.find((p) => p.id === humanId);
    assert.ok(humanPlayer.position > 0, `El humano debió avanzar desde 0 (pos=${humanPlayer.position})`);
    assert.equal(initialPhaseAfterRound(), true, `No se completó la ronda (phase=${latestState.phase}, round=${latestState.round})`);

    console.log(
      `  PASS: Ronda 1 completada! Estado actual: phase=${latestState.phase}, round=${latestState.round}, tiradas=${rolledEvents.length}, pos humano=${humanPlayer.position}`
    );
    assert.equal(serverLogs.trim(), '', `Errores en stderr del servidor:\n${serverLogs}`);
    console.log('\n¡PRUEBA E2E SOCKET.IO SUPERADA 100%!\n');
  } finally {
    if (socket) socket.disconnect();
    serverProc.kill();
  }
  process.exit(0);
}

run().catch((err) => {
  console.error('\nFALLO E2E:', err);
  process.exit(1);
});
