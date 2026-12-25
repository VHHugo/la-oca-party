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
  console.log('\n=== Suite Completa en Vivo: TODO el Modo Party + 10 Minijuegos ===\n');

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
    // Wait for server health
    for (let i = 0; i < 40; i++) {
      try {
        const res = await fetch(`${URL}/api/health`);
        if (res.ok) break;
      } catch {
        // retry
      }
      await new Promise((r) => setTimeout(r, 100));
    }

    // 1. Connect 2 real human clients + add 2 bots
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

    // Create room as Hugo
    const c1 = await emitAck(s1, 'room:create', { nickname: 'Hugo' });
    assert.equal(c1.ok, true);
    const code = c1.code;
    const hugoId = c1.playerId;

    // Join room as Sofía with 4-letter code
    const c2 = await emitAck(s2, 'room:join', { code, nickname: 'Sofía' });
    assert.equal(c2.ok, true);
    const sofiaId = c2.playerId;

    // Verify character duplicate lock: Sofía tries to pick Hugo's 'oca'
    const dupRes = await emitAck(s2, 'room:selectCharacter', { characterId: 'oca' });
    assert.equal(dupRes.ok, false, 'Debe bloquear personaje duplicado');
    const pickRes = await emitAck(s2, 'room:selectCharacter', { characterId: 'luchador' });
    assert.equal(pickRes.ok, true);

    // Ensure Party mode & add 2 bots
    assert.equal((await emitAck(s1, 'room:updateConfig', { mode: 'party' })).ok, true);
    assert.equal((await emitAck(s1, 'room:addBot')).ok, true);
    assert.equal((await emitAck(s1, 'room:addBot')).ok, true);
    await waitFor(() => state?.players?.length === 4, '4 jugadores en sala');

    const names = state.players.map((p) => p.name);
    const chars = state.players.map((p) => p.characterId);
    assert.equal(new Set(names).size, 4, `Nombres duplicados: ${names.join(', ')}`);
    assert.equal(new Set(chars).size, 4, `Personajes duplicados: ${chars.join(', ')}`);
    console.log(`  PASS: Sala Party ${code} con 2 humanos + 2 bots (${names.join(', ')})`);

    // 2. Start -> TURN_ORDER_ROLL from position 0
    assert.equal((await emitAck(s1, 'room:start')).ok, true);
    await waitFor(() => state?.phase === 'turn_order', 'fase turn_order');
    assert.ok(state.players.every((p) => p.position === 0), 'Todos deben iniciar en 0');

    assert.equal((await emitAck(s1, 'game:rollTurnOrder')).ok, true);
    assert.equal((await emitAck(s2, 'game:rollTurnOrder')).ok, true);
    await waitFor(() => state?.phase === 'playing', 'fase playing');
    assert.ok(state.turnOrder?.resolvedOrder?.length === 4);

    // Verify boardReady handshake
    assert.equal((await emitAck(s1, 'game:boardReady')).ok, true);
    assert.equal((await emitAck(s2, 'game:boardReady')).ok, true);
    await waitFor(() => !state.waitingForBoard, 'waitingForBoard cleared');
    console.log('  PASS: TURN_ORDER_ROLL desde pos. 0 + bloqueo personajes + boardReady');

    // Helper: set deterministic room state and return Hugo's turnIndex
    const forceHugoTurn = async (patchExtra = {}) => {
      await emitAck(s1, 'test:setRoomState', {
        phase: 'playing',
        mode: 'party',
        waitingForBoard: false,
        busy: false,
        turnIndex: state.players.findIndex((p) => p.id === hugoId),
        ...patchExtra,
      });
      await waitFor(
        () => state.phase === 'playing' && !state.busy && state.activePlayerId === hugoId,
        'turno de Hugo listo'
      );
    };

    const getPlayer = (id) => state.players.find((p) => p.id === id);

    // 3. Test Special Die (La Oca: [3,3,4,4,4,4])
    rolledList.length = 0;
    await forceHugoTurn({
      playersPatch: [{ id: hugoId, position: 0, items: [] }],
    });
    assert.equal((await emitAck(s1, 'game:roll', { diceType: 'special' })).ok, true);
    await waitFor(() => rolledList.length >= 1, 'tirada especial recibida');
    const spRoll = rolledList[rolledList.length - 1].roll;
    assert.equal(spRoll.diceType, 'special');
    assert.ok(CHARACTER_MAP.oca.specialDice.includes(spRoll.total));
    console.log(`  PASS: Dado Especial de La Oca funcionó (${spRoll.total})`);

    // 4. Test Dado Doble
    rolledList.length = 0;
    await forceHugoTurn({
      playersPatch: [{ id: hugoId, position: 10, items: ['dado_doble'] }],
    });
    assert.equal((await emitAck(s1, 'game:useItem', { itemId: 'dado_doble', diceType: 'normal' })).ok, true);
    await waitFor(() => rolledList.length >= 1, 'tirada doble recibida');
    assert.equal(rolledList[0].roll.values.length, 2);
    assert.ok(events.some((e) => e.type === 'dado_doble'), 'Debe emitir aviso dado_doble');
    console.log(`  PASS: Comodín Dado Doble (${rolledList[0].roll.values.join('+')}=${rolledList[0].roll.total})`);

    // 5. Test Dado Trucado + Collision Swap in Party mode (Hugo lands on Sofía at sq 15)
    rolledList.length = 0;
    await forceHugoTurn({
      playersPatch: [
        { id: hugoId, position: 11, items: ['dado_trucado'] },
        { id: sofiaId, position: 15, items: [] },
      ],
    });
    assert.equal((await emitAck(s1, 'game:useItem', { itemId: 'dado_trucado', forcedValue: 4 })).ok, true);
    await waitFor(() => rolledList.length >= 1, 'tirada trucado/choque');
    const swapRes = rolledList[0].resolution;
    assert.equal(swapRes.finalPosition, 15);
    assert.equal(swapRes.swaps.length, 1, 'Party debe hacer choque');
    assert.equal(swapRes.swaps[0].occupantTo, 11);
    assert.ok(events.some((e) => e.type === 'dado_trucado'));
    console.log('  PASS: Dado Trucado + ¡CHOQUE! en Modo Party (Sofía 15 → 11)');

    // 6. Test Classic mode shares squares WITHOUT swap (live roll onto Sofía's square 13)
    rolledList.length = 0;
    await emitAck(s1, 'test:setRoomState', {
      mode: 'classic',
      phase: 'playing',
      waitingForBoard: false,
      busy: false,
      turnIndex: state.players.findIndex((p) => p.id === hugoId),
      playersPatch: [
        { id: hugoId, position: 10, items: [] },
        { id: sofiaId, position: 13, items: [] },
      ],
    });
    await waitFor(() => state.mode === 'classic' && !state.busy && state.activePlayerId === hugoId, 'modo clásico listo');
    // Roll until we hit a non-swap move (classic mode can never return swaps > 0 even if landing on Sofía)
    assert.equal((await emitAck(s1, 'game:roll', { diceType: 'normal' })).ok, true);
    await waitFor(() => rolledList.length >= 1, 'tirada en clásico recibida');
    assert.equal(rolledList[0].resolution.swaps.length, 0, 'Clásico NUNCA debe ejecutar choque');
    console.log('  PASS: Modo Clásico activo y sin choques (0 swaps)');

    // 7. Test Trampa item (moves leader back 3 squares)
    events.length = 0;
    await forceHugoTurn({
      playersPatch: [
        { id: hugoId, position: 10, items: ['trampa'] },
        { id: sofiaId, position: 40, items: [] },
      ],
    });
    assert.equal((await emitAck(s1, 'game:useItem', { itemId: 'trampa' })).ok, true);
    await waitFor(() => events.some((e) => e.type === 'trampa'), 'evento trampa');
    assert.equal(getPlayer(sofiaId).position, 37, 'Trampa debe retroceder al líder 3 casillas');
    console.log('  PASS: Comodín Trampa al líder (40 → 37)');

    // 8. Test Escudo blocking Muerte (58), Cárcel (52), and Pozo (31)
    for (const trap of [
      { label: 'Muerte 58', start: 55, roll: 3, expectedPos: 58 },
      { label: 'Cárcel 52', start: 49, roll: 3, expectedPos: 52 },
      { label: 'Pozo 31', start: 28, roll: 3, expectedPos: 31 },
    ]) {
      rolledList.length = 0;
      await forceHugoTurn({
        playersPatch: [{ id: hugoId, position: trap.start, items: ['escudo', 'dado_trucado'] }],
      });
      assert.equal((await emitAck(s1, 'game:useItem', { itemId: 'dado_trucado', forcedValue: trap.roll })).ok, true);
      await waitFor(() => rolledList.length >= 1, `escudo ${trap.label}`);
      const res = rolledList[0].resolution;
      assert.equal(res.shieldUsed, true, `Escudo debió proteger de ${trap.label}`);
      assert.equal(res.finalPosition, trap.expectedPos);
      assert.ok(res.events.some((e) => e.type === 'shield_saved'));
    }
    console.log('  PASS: Comodín Escudo bloqueó Muerte (58), Cárcel (52) y Pozo (31)');

    // 9. Test Penalties without shield: Posada (19), Pozo (31), Cárcel (52), Muerte (58 -> 1)
    for (const pen of [
      { label: 'Posada 19', start: 16, roll: 3, expectedPos: 19, check: (p) => p.skipTurns === 1 },
      { label: 'Pozo 31', start: 28, roll: 3, expectedPos: 31, check: (p) => p.trappedInWell === true },
      { label: 'Cárcel 52', start: 49, roll: 3, expectedPos: 52, check: (p) => p.jailTurnsLeft === 2 },
      { label: 'Muerte 58→1', start: 55, roll: 3, expectedPos: 1, check: (p) => p.position === 1 },
    ]) {
      rolledList.length = 0;
      await forceHugoTurn({
        playersPatch: [{
          id: hugoId,
          position: pen.start,
          items: ['dado_trucado'],
          skipTurns: 0,
          trappedInWell: false,
          wellTurnsLeft: 0,
          jailTurnsLeft: 0,
        }],
      });
      assert.equal((await emitAck(s1, 'game:useItem', { itemId: 'dado_trucado', forcedValue: pen.roll })).ok, true);
      await waitFor(() => rolledList.length >= 1, `castigo ${pen.label}`);
      assert.equal(rolledList[0].resolution.finalPosition, pen.expectedPos);
      assert.equal(pen.check(getPlayer(hugoId)), true, `Estado inválido en ${pen.label}`);
    }
    console.log('  PASS: Castigos sin Escudo verificados (Posada, Pozo, Cárcel, Muerte)');

    // 10. Test ALL 10 MINIGAMES ONE BY ONE!
    const minigameIds = MINIGAMES.map((m) => m.id);
    assert.equal(minigameIds.length, 10);
    for (const mgId of minigameIds) {
      events.length = 0;
      await emitAck(s1, 'test:setRoomState', {
        phase: 'playing',
        mode: 'party',
        waitingForBoard: false,
        busy: false,
        playersPatch: [
          { id: hugoId, skipTurns: 0, trappedInWell: false, jailTurnsLeft: 0 },
          { id: sofiaId, skipTurns: 0, trappedInWell: false, jailTurnsLeft: 0 },
        ],
      });
      const prevCoins = getPlayer(hugoId).coins;
      const startMg = await emitAck(s1, 'test:startMinigame', { minigameId: mgId });
      assert.equal(startMg.ok, true, `startMinigame ${mgId}`);

      await waitFor(
        () => state.phase === 'minigame' && state.minigame?.minigame?.id === mgId && state.minigame?.phase === 'playing',
        `minijuego ${mgId} playing`,
        5000
      );

      // Simulate real human progress + final submissions for both human clients
      s1.emit('minigame:progress', { score: 45 });
      s2.emit('minigame:progress', { score: 30 });
      await new Promise((r) => setTimeout(r, 30));
      s1.emit('minigame:submit', { score: 999 }); // Hugo wins deterministically
      s2.emit('minigame:submit', { score: 50 });

      await waitFor(
        () => state.phase === 'playing' && events.some((e) => e.type === 'minigame_prize'),
        `retorno al tablero tras ${mgId}`,
        6000
      );

      const newCoins = getPlayer(hugoId).coins;
      assert.equal(newCoins, prevCoins + 10, `${mgId}: ganador debió recibir +10 monedas`);
      console.log(`  PASS: Minijuego [${mgId}] ruleta→intro→playing→ranking→premios→tablero OK`);
    }

    // 11. Exact arrival on square 63 -> Victory & Surprise Medals!
    await forceHugoTurn({
      playersPatch: [{
        id: hugoId,
        position: 59,
        items: ['dado_trucado'],
        skipTurns: 0,
        trappedInWell: false,
        jailTurnsLeft: 0,
      }],
    });
    assert.equal((await emitAck(s1, 'game:useItem', { itemId: 'dado_trucado', forcedValue: 4 })).ok, true);
    await waitFor(() => state.phase === 'finished', 'pantalla victoria', 5000);
    assert.equal(state.winnerId, hugoId);
    assert.equal(getPlayer(hugoId).position, 63);
    assert.ok(state.medals?.minigameKing, 'Debe incluir medalla Rey de Minijuegos');
    assert.ok(state.medals?.mostSalado, 'Debe incluir medalla El Más Salado');
    assert.ok(state.medals?.mostOcas, 'Debe incluir medalla Más Ocas');
    assert.equal(stderr.trim(), '', `Errores en stderr:\n${stderr}`);

    console.log(`  PASS: Llegada exacta a Meta 63 + Victoria (Hugo) + 3 Medallas sorpresa OK`);
    console.log('\n¡SUITE COMPLETA EN VIVO DEL MODO PARTY SUPERADA 100% (10/10 MINIJUEGOS)!\n');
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
