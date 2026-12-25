import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { io } from '../client/node_modules/socket.io-client/build/esm/index.js';
import { CHARACTER_MAP, MINIGAMES } from './constants.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = 3097;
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

function waitFor(predicate, label, timeoutMs = 15000) {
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
    }, 25);
  });
}

async function connectClient(name) {
  const socket = io(URL, { transports: ['websocket'] });
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`Connect timeout for ${name}`)), 5000);
    socket.on('connect', () => {
      clearTimeout(t);
      resolve();
    });
  });
  return socket;
}

async function run() {
  console.log('\n=== Suite Completa en Vivo: Reglas Nuevas + Economía + 10 Minijuegos ===\n');

  const serverProc = spawn(process.execPath, [path.join(__dirname, 'index.js')], {
    env: { ...process.env, PORT: String(PORT), FAST_TEST: '1', ALLOW_TEST_HOOKS: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let stderr = '';
  serverProc.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });

  let s1 = null;
  let s2 = null;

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

    s1 = await connectClient('Hugo');
    s2 = await connectClient('Sofía');

    let state = null;
    const events = [];
    const rolledList = [];
    s1.on('room:state', (st) => {
      state = st;
    });
    s1.on('game:event', (ev) => {
      events.push(ev);
    });
    s1.on('game:rolled', (payload) => {
      rolledList.push(payload);
    });

    const c1 = await emitAck(s1, 'room:create', { nickname: 'Hugo' });
    assert.equal(c1.ok, true);
    const code = c1.code;
    const hugoId = c1.playerId;

    const c2 = await emitAck(s2, 'room:join', { code, nickname: 'Sofía' });
    assert.equal(c2.ok, true);
    const sofiaId = c2.playerId;

    assert.equal((await emitAck(s2, 'room:selectCharacter', { characterId: 'oca' })).ok, false);
    assert.equal((await emitAck(s2, 'room:selectCharacter', { characterId: 'luchador' })).ok, true);
    assert.equal((await emitAck(s1, 'room:updateConfig', { mode: 'party' })).ok, true);
    assert.equal((await emitAck(s1, 'room:addBot')).ok, true);
    assert.equal((await emitAck(s1, 'room:addBot')).ok, true);
    await waitFor(() => state?.players?.length === 4, '4 jugadores');

    assert.equal((await emitAck(s1, 'room:start')).ok, true);
    await waitFor(() => state?.phase === 'turn_order', 'turn_order');
    assert.ok(state.players.every((p) => p.position === 0));

    assert.equal((await emitAck(s1, 'game:rollTurnOrder')).ok, true);
    assert.equal((await emitAck(s2, 'game:rollTurnOrder')).ok, true);
    await waitFor(() => state?.phase === 'playing', 'playing');
    assert.equal((await emitAck(s1, 'game:boardReady')).ok, true);
    assert.equal((await emitAck(s2, 'game:boardReady')).ok, true);
    await waitFor(() => !state.waitingForBoard, 'boardReady');
    console.log(`  PASS: Sala Party ${code} + orden de turno desde 0 + boardReady`);

    const forceHugoTurn = async (patchExtra = {}) => {
      await emitAck(s1, 'test:setRoomState', {
        phase: 'playing',
        mode: 'party',
        waitingForBoard: false,
        busy: false,
        itemUsedThisTurn: false,
        turnIndex: state.players.findIndex((p) => p.id === hugoId),
        ...patchExtra,
      });
      await waitFor(
        () => state.phase === 'playing' && !state.busy && !state.itemUsedThisTurn && state.activePlayerId === hugoId,
        'turno de Hugo'
      );
    };
    const getPlayer = (id) => state.players.find((p) => p.id === id);

    // 1. Test specific Shop purchase + max 1 item per turn
    await forceHugoTurn({
      playersPatch: [{ id: hugoId, position: 10, coins: 12, items: ['trampa'] }, { id: sofiaId, position: 30, items: [] }],
    });
    const buyTrampa = await emitAck(s1, 'game:buyItem', { itemId: 'trampa' });
    assert.equal(buyTrampa.ok, true);
    assert.equal(buyTrampa.item, 'trampa');
    assert.equal(getPlayer(hugoId).coins, 7, '12 - 5 = 7 monedas');

    assert.equal((await emitAck(s1, 'game:useItem', { itemId: 'trampa' })).ok, true);
    const secondItemSameTurn = await emitAck(s1, 'game:useItem', { itemId: 'trampa' });
    assert.equal(secondItemSameTurn.ok, false, 'Máximo 1 comodín por turno');
    console.log('  PASS: Tienda por precio (Trampa 5🪙) + límite de 1 comodín por turno');

    // 2. Test Pato repeats exact same advance (0 + 5 -> 5 -> 10)
    rolledList.length = 0;
    await forceHugoTurn({
      playersPatch: [{ id: hugoId, position: 0, items: ['dado_trucado'] }],
    });
    assert.equal((await emitAck(s1, 'game:useItem', { itemId: 'dado_trucado', forcedValue: 5 })).ok, true);
    await waitFor(() => rolledList.length >= 1, 'pato roll');
    assert.equal(rolledList[0].resolution.finalPosition, 10);
    assert.equal(rolledList[0].resolution.extraTurn, false);
    console.log('  PASS: Pato (5) repite avance 0→5→10 sin tiro extra');

    // 3. Test Special Die + Dado Trucado + Choque in Party
    rolledList.length = 0;
    await forceHugoTurn({
      playersPatch: [{ id: hugoId, position: 2, items: [] }],
    });
    assert.equal((await emitAck(s1, 'game:roll', { diceType: 'special' })).ok, true);
    await waitFor(() => rolledList.length >= 1, 'dado especial');
    assert.ok(CHARACTER_MAP.oca.specialDice.includes(rolledList[0].roll.total));

    rolledList.length = 0;
    await forceHugoTurn({
      playersPatch: [
        { id: hugoId, position: 11, items: ['dado_trucado'] },
        { id: sofiaId, position: 15, items: [] },
      ],
    });
    assert.equal((await emitAck(s1, 'game:useItem', { itemId: 'dado_trucado', forcedValue: 4 })).ok, true);
    await waitFor(() => rolledList.length >= 1, 'choque party');
    assert.equal(rolledList[0].resolution.swaps.length, 1);
    console.log('  PASS: Dado Especial + ¡CHOQUE! en Party (15 → 11)');

    // 4. Test Connected Pozo (31) <-> Cárcel (52) live rescue
    rolledList.length = 0;
    await forceHugoTurn({
      playersPatch: [
        { id: hugoId, position: 49, items: ['dado_trucado'], trappedInWell: false, trappedInJail: false },
        { id: sofiaId, position: 31, items: [], trappedInWell: true, trappedInJail: false },
      ],
    });
    assert.equal((await emitAck(s1, 'game:useItem', { itemId: 'dado_trucado', forcedValue: 3 })).ok, true);
    await waitFor(() => rolledList.length >= 1, 'rescate pozo->carcel');
    assert.equal(getPlayer(sofiaId).trappedInWell, false, 'Sofía debió quedar libre');
    assert.equal(getPlayer(hugoId).trappedInJail, true, 'Hugo ahora atrapado en Cárcel (52)');
    console.log('  PASS: Pozo (31) ↔ Cárcel (52) conectados en vivo');

    // 5. Test Escudo blocking Muerte (58)
    rolledList.length = 0;
    await forceHugoTurn({
      playersPatch: [
        { id: hugoId, position: 55, items: ['escudo', 'dado_trucado'], trappedInWell: false, trappedInJail: false },
      ],
    });
    assert.equal((await emitAck(s1, 'game:useItem', { itemId: 'dado_trucado', forcedValue: 3 })).ok, true);
    await waitFor(() => rolledList.length >= 1, 'escudo muerte');
    assert.equal(rolledList[0].resolution.shieldUsed, true);
    console.log('  PASS: Escudo protegió de La Muerte (58)');

    // 6. Test ALL 10 MINIGAMES with live progress + new rewards (+3/+1/0, NO free items)
    for (const mg of MINIGAMES) {
      events.length = 0;
      await emitAck(s1, 'test:setRoomState', {
        phase: 'playing',
        mode: 'party',
        waitingForBoard: false,
        busy: false,
        itemUsedThisTurn: false,
        playersPatch: [
          { id: hugoId, skipTurns: 0, trappedInWell: false, trappedInJail: false, items: [] },
          { id: sofiaId, skipTurns: 0, trappedInWell: false, trappedInJail: false, items: [] },
        ],
      });
      const prevCoins = getPlayer(hugoId).coins;
      assert.equal((await emitAck(s1, 'test:startMinigame', { minigameId: mg.id })).ok, true);

      await waitFor(
        () => state.phase === 'minigame' && state.minigame?.minigame?.id === mg.id && state.minigame?.phase === 'playing',
        `${mg.id} playing`,
        5000
      );

      s1.emit('minigame:progress', { score: 45, metricText: `45 ${mg.unit}`, progress: 0.5, x: 0.3, y: 0.5 });
      s2.emit('minigame:progress', { score: 25, metricText: `25 ${mg.unit}`, progress: 0.3, x: 0.7, y: 0.5 });
      await new Promise((r) => setTimeout(r, 25));
      s1.emit('minigame:submit', { score: 1450, metricText: `1450 ${mg.unit}`, progress: 1 });
      s2.emit('minigame:submit', { score: 500, metricText: `500 ${mg.unit}`, progress: 0.8 });

      await waitFor(
        () => state.phase === 'playing' && events.some((e) => e.type === 'minigame_prize'),
        `${mg.id} retorno al tablero`,
        6000
      );

      assert.equal(getPlayer(hugoId).coins, prevCoins + 3, `${mg.id}: 1° debe recibir +3 monedas`);
      assert.equal(getPlayer(hugoId).items.length, 0, `${mg.id}: NO debe regalar comodín gratis`);
      console.log(`  PASS: Minijuego [${mg.id}] live+podio+economía (+3🪙, 0 ítems gratis) OK`);
    }

    // 7. Victory at square 63 + surprise medals
    await forceHugoTurn({
      playersPatch: [{ id: hugoId, position: 59, items: ['dado_trucado'], trappedInWell: false, trappedInJail: false }],
    });
    assert.equal((await emitAck(s1, 'game:useItem', { itemId: 'dado_trucado', forcedValue: 4 })).ok, true);
    await waitFor(() => state.phase === 'finished', 'victoria');
    assert.equal(state.winnerId, hugoId);
    assert.ok(state.medals?.minigameKing && state.medals?.mostSalado && state.medals?.mostOcas);
    assert.equal(stderr.trim(), '', `Errores en stderr:\n${stderr}`);

    console.log('\n¡SUITE COMPLETA EN VIVO SUPERADA 100% (10/10 MINIJUEGOS)!\n');
  } finally {
    if (s1) s1.disconnect();
    if (s2) s2.disconnect();
    serverProc.kill();
  }
  process.exit(0);
}

run().catch((err) => {
  console.error('\nFALLO TEST PARTY LIVE:', err);
  process.exit(1);
});
