import assert from 'node:assert/strict';
import {
  applyTrampa,
  checkTurnPenalty,
  chooseBotTurnAction,
  computeMedals,
  createPlayerStats,
  resolveMove,
  resolveTurnOrder,
  rollDice,
} from './gameEngine.js';
import { ITEMS, OCAS } from './constants.js';

function makePlayer(id, name, characterId, position = 0, items = []) {
  return {
    id,
    name,
    characterId,
    position,
    coins: 0,
    items: [...items],
    skipTurns: 0,
    trappedInWell: false,
    trappedInJail: false,
    wellTurnsLeft: 0,
    jailTurnsLeft: 0,
    stats: createPlayerStats(),
  };
}

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`  PASS: ${name}`);
}

console.log('\n=== Pruebas del Motor de La Oca Party (Reglas Tradicionales) ===\n');

test('Pato (5) repeats the SAME die advance (0+5 -> 5 -> 10), NO extra roll', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 0);
  const res = resolveMove([p1], 'p1', 5, 'classic');
  assert.equal(p1.position, 10);
  assert.equal(res.extraTurn, false);
  assert.equal(p1.stats.ocasHit, 1);
  assert.equal(res.walkSegments.length, 2);
  assert.equal(res.walkSegments[1].kind, 'pato');
});

test('Double Pato chain (1+4 -> 5 -> 9 -> 13)', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 1);
  const res = resolveMove([p1], 'p1', 4, 'classic');
  assert.equal(p1.position, 13);
  assert.equal(res.extraTurn, false);
  assert.equal(p1.stats.ocasHit, 2);
  assert.equal(res.walkSegments.length, 3);
});

test('Squares 6 and 12 are plain normal squares (NO bridge jump)', () => {
  const p1 = makePlayer('p1', 'Ana', 'gallo', 4);
  const r1 = resolveMove([p1], 'p1', 2, 'classic');
  assert.equal(p1.position, 6);
  assert.equal(r1.extraTurn, false);

  const p2 = makePlayer('p2', 'Luis', 'xolo', 10);
  const r2 = resolveMove([p2], 'p2', 2, 'classic');
  assert.equal(p2.position, 12);
  assert.equal(r2.extraTurn, false);
});

test('Dados (26 and 53) stay on square and grant extra turn (NO teleport)', () => {
  const p1 = makePlayer('p1', 'Ana', 'nopal', 24);
  const r1 = resolveMove([p1], 'p1', 2, 'classic');
  assert.equal(p1.position, 26);
  assert.equal(r1.extraTurn, true);

  const p2 = makePlayer('p2', 'Luis', 'jaguar', 50);
  const r2 = resolveMove([p2], 'p2', 3, 'classic');
  assert.equal(p2.position, 53);
  assert.equal(r2.extraTurn, true);
});

test('La Venta (19) skips 1 turn and reports La Venta', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 16);
  const res = resolveMove([p1], 'p1', 3, 'classic');
  assert.equal(p1.position, 19);
  assert.equal(p1.skipTurns, 1);
  assert.ok(res.events.some((e) => e.type === 'venta' && e.message.includes('La Venta')));
  const pen = checkTurnPenalty(p1);
  assert.equal(pen.skipped, true);
  assert.equal(checkTurnPenalty(p1), null);
});

test('Pozo (31) is indefinite; passing over does NOT free; landing on Cárcel (52) DOES free Pozo', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 29);
  const p2 = makePlayer('p2', 'Luis', 'gallo', 28);
  const p3 = makePlayer('p3', 'Eva', 'xolo', 49);

  resolveMove([p1, p2, p3], 'p1', 2, 'classic');
  assert.equal(p1.trappedInWell, true);

  // Indefinite: still trapped even after 5 consecutive turn checks
  for (let i = 0; i < 5; i++) {
    assert.equal(checkTurnPenalty(p1).skipped, true);
  }
  assert.equal(p1.trappedInWell, true);

  // Passing OVER 31 does NOT free p1
  resolveMove([p1, p2, p3], 'p2', 5, 'classic');
  assert.equal(p1.trappedInWell, true);

  // p3 lands EXACTLY on Cárcel (52) -> frees p1 from Pozo (31) and traps p3 in Cárcel (52)!
  const r3 = resolveMove([p1, p2, p3], 'p3', 3, 'classic');
  assert.equal(p1.trappedInWell, false);
  assert.equal(p3.trappedInJail, true);
  assert.ok(r3.events.some((e) => e.type === 'freed_well'));
});

test('Landing on Pozo (31) frees someone trapped in Cárcel (52)', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 49);
  const p2 = makePlayer('p2', 'Luis', 'gallo', 28);

  resolveMove([p1, p2], 'p1', 3, 'classic');
  assert.equal(p1.trappedInJail, true);

  const r2 = resolveMove([p1, p2], 'p2', 3, 'classic');
  assert.equal(p1.trappedInJail, false);
  assert.equal(p2.trappedInWell, true);
  assert.ok(r2.events.some((e) => e.type === 'freed_jail'));
});

test('El Laberinto (42 -> 39)', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 40);
  resolveMove([p1], 'p1', 2, 'classic');
  assert.equal(p1.position, 39);
  assert.equal(p1.stats.badLuckCount, 1);
});

test('La Muerte (58 -> 1) without shield, protected with Escudo in Party', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 55);
  resolveMove([p1], 'p1', 3, 'classic');
  assert.equal(p1.position, 1);

  const p2 = makePlayer('p2', 'Luis', 'ajolote', 55, ['escudo']);
  const r2 = resolveMove([p2], 'p2', 3, 'party');
  assert.equal(p2.position, 58);
  assert.equal(r2.shieldUsed, true);
  assert.equal(p2.items.length, 0);
});

test('Bounce back from 63 and resolve landed rule (60 + 8 -> 58 -> 1)', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 60);
  const r1 = resolveMove([p1], 'p1', 8, 'classic');
  assert.equal(p1.position, 1);
  assert.ok(r1.events.some((e) => e.type === 'bounce'));
  assert.ok(r1.events.some((e) => e.type === 'muerte'));
});

test('Exact win on 63', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 60);
  const res = resolveMove([p1], 'p1', 3, 'classic');
  assert.equal(p1.position, 63);
  assert.equal(res.winnerId, 'p1');
});

test('Collision rule separated: Party swaps, Classic shares square', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 10);
  const p2 = makePlayer('p2', 'Luis', 'gallo', 13);
  const rParty = resolveMove([p1, p2], 'p1', 3, 'party');
  assert.equal(p1.position, 13);
  assert.equal(p2.position, 10);
  assert.equal(rParty.swaps.length, 1);

  const c1 = makePlayer('c1', 'Ana', 'oca', 10);
  const c2 = makePlayer('c2', 'Luis', 'gallo', 13);
  const rClassic = resolveMove([c1, c2], 'c1', 3, 'classic');
  assert.equal(c1.position, 13);
  assert.equal(c2.position, 13);
  assert.equal(rClassic.swaps.length, 0);
});

test('Economy prices match balance (Trampa 5, Escudo 6, Dado Doble 7, Dado Trucado 9)', () => {
  assert.equal(ITEMS.trampa.cost, 5);
  assert.equal(ITEMS.escudo.cost, 6);
  assert.equal(ITEMS.dado_doble.cost, 7);
  assert.equal(ITEMS.dado_trucado.cost, 9);
});

test('Special dice & Dado Trucado & Dado Doble in Party mode', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 1);
  const special = rollDice(p1, 'party', { diceType: 'special' }, () => 0.1);
  assert.ok([3, 4].includes(special.total));

  const classicSpecial = rollDice(p1, 'classic', { diceType: 'special' }, () => 0);
  assert.equal(classicSpecial.total, 1);

  const trucado = rollDice(p1, 'party', { forcedValue: 6 });
  assert.equal(trucado.total, 6);

  const doble = rollDice(p1, 'party', { useDoubleDice: true }, () => 0.5);
  assert.equal(doble.values.length, 2);
  assert.equal(doble.total, doble.values[0] + doble.values[1]);
});

test('Trampa moves leader back 3 squares', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 10, ['trampa']);
  const p2 = makePlayer('p2', 'Luis', 'gallo', 25);
  const res = applyTrampa([p1, p2], 'p1');
  assert.equal(p2.position, 22);
  assert.equal(res.targetId, 'p2');
});

test('Bot chooses Dado Trucado to win on 63', () => {
  const p1 = makePlayer('p1', 'Bot', 'oca', 59, ['dado_trucado']);
  const action = chooseBotTurnAction(p1, [p1], 'party');
  assert.equal(action.useItem, 'dado_trucado');
  assert.equal(action.forcedValue, 4);
});

test('Medals pick winners properly & OCAS count is 13', () => {
  assert.equal(OCAS.length, 13);
  const p1 = makePlayer('p1', 'Ana', 'oca');
  const p2 = makePlayer('p2', 'Luis', 'gallo');
  p1.stats.minigameWins = 3;
  p2.stats.badLuckCount = 4;
  p1.stats.ocasHit = 5;
  const medals = computeMedals([p1, p2]);
  assert.deepEqual(medals.minigameKing.result.playerIds, ['p1']);
  assert.deepEqual(medals.mostSalado.result.playerIds, ['p2']);
  assert.deepEqual(medals.mostOcas.result.playerIds, ['p1']);
});

test('resolveTurnOrder sorts descending and breaks ties uniquely', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 0);
  const p2 = makePlayer('p2', 'Luis', 'gallo', 0);
  const p3 = makePlayer('p3', 'Eva', 'ajolote', 0);
  const p4 = makePlayer('p4', 'Sol', 'nopal', 0);
  const { orderedPlayers, summary } = resolveTurnOrder(
    [p1, p2, p3, p4],
    { p1: 2, p2: 6, p3: 4, p4: 4 },
    () => 0.5
  );
  assert.equal(orderedPlayers[0].id, 'p2');
  assert.equal(orderedPlayers[3].id, 'p1');
  const tied = summary.filter((s) => s.roll === 4);
  assert.equal(tied.length, 2);
  assert.ok(tied[0].hadTie && tied[1].hadTie);
  assert.notEqual(tied[0].tieBreak, tied[1].tieBreak);
});

console.log(`\nTodas las pruebas pasaron (${passed}/${passed}).\n`);
