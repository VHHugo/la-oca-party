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
import { OCAS } from './constants.js';

function makePlayer(id, name, characterId, position = 1, items = []) {
  return {
    id,
    name,
    characterId,
    position,
    coins: 0,
    items: [...items],
    skipTurns: 0,
    trappedInWell: false,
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

console.log('\n=== Pruebas del Motor de La Oca Party ===\n');

test('Oca jump (5 -> 9) grants extra turn & increments ocasHit', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 1);
  const res = resolveMove([p1], 'p1', 4, 'classic');
  assert.equal(p1.position, 9);
  assert.equal(res.extraTurn, true);
  assert.equal(p1.stats.ocasHit, 1);
});

test('Last Oca (59) keeps player on 59 and grants extra turn', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 56);
  const res = resolveMove([p1], 'p1', 3, 'classic');
  assert.equal(p1.position, 59);
  assert.equal(res.extraTurn, true);
});

test('Puentes (6 <-> 12) jump and grant extra turn', () => {
  const p1 = makePlayer('p1', 'Ana', 'gallo', 4);
  const r1 = resolveMove([p1], 'p1', 2, 'classic');
  assert.equal(p1.position, 12);
  assert.equal(r1.extraTurn, true);

  const p2 = makePlayer('p2', 'Luis', 'xolo', 10);
  const r2 = resolveMove([p2], 'p2', 2, 'classic');
  assert.equal(p2.position, 6);
  assert.equal(r2.extraTurn, true);
});

test('Dados (26 <-> 53) jump and grant extra turn', () => {
  const p1 = makePlayer('p1', 'Ana', 'nopal', 24);
  const r1 = resolveMove([p1], 'p1', 2, 'classic');
  assert.equal(p1.position, 53);
  assert.equal(r1.extraTurn, true);

  const p2 = makePlayer('p2', 'Luis', 'jaguar', 50);
  const r2 = resolveMove([p2], 'p2', 3, 'classic');
  assert.equal(p2.position, 26);
  assert.equal(r2.extraTurn, true);
});

test('Posada (19) skips 1 turn', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 16);
  resolveMove([p1], 'p1', 3, 'classic');
  assert.equal(p1.position, 19);
  assert.equal(p1.skipTurns, 1);
  const pen = checkTurnPenalty(p1);
  assert.equal(pen.skipped, true);
  assert.equal(checkTurnPenalty(p1), null);
});

test('El Pozo (31) traps player until another passes or 2 turns', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 29);
  const p2 = makePlayer('p2', 'Luis', 'gallo', 28);
  resolveMove([p1], 'p1', 2, 'classic');
  assert.equal(p1.trappedInWell, true);
  assert.equal(p1.wellTurnsLeft, 2);

  // p2 passes 31 -> frees p1
  const r2 = resolveMove([p1, p2], 'p2', 5, 'classic');
  assert.equal(p1.trappedInWell, false);
  assert.ok(r2.events.some((e) => e.type === 'freed_well'));
});

test('El Laberinto (42 -> 39)', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 40);
  resolveMove([p1], 'p1', 2, 'classic');
  assert.equal(p1.position, 39);
  assert.equal(p1.stats.badLuckCount, 1);
});

test('La Cárcel (52) skips 2 turns and frees previous prisoner', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 49);
  const p2 = makePlayer('p2', 'Luis', 'gallo', 48);
  resolveMove([p1, p2], 'p1', 3, 'party');
  assert.equal(p1.jailTurnsLeft, 2);

  // p2 lands on 52 in Party -> frees p1, traps p2, AND swaps p1 back to 48
  const r2 = resolveMove([p1, p2], 'p2', 4, 'party');
  assert.equal(p1.jailTurnsLeft, 0);
  assert.equal(p2.jailTurnsLeft, 2);
  assert.equal(p1.position, 48);
  assert.ok(r2.events.some((e) => e.type === 'freed_jail'));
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

test('Bounce back from 63 and resolve landed rule (63 + 5 -> 58 -> 1)', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 60);
  const r1 = resolveMove([p1], 'p1', 8, 'classic'); // 60+8=68 -> bounce 63-5=58 -> muerte -> 1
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
  // Party mode swaps
  const p1 = makePlayer('p1', 'Ana', 'oca', 10);
  const p2 = makePlayer('p2', 'Luis', 'gallo', 13);
  const rParty = resolveMove([p1, p2], 'p1', 3, 'party');
  assert.equal(p1.position, 13);
  assert.equal(p2.position, 10);
  assert.equal(rParty.swaps.length, 1);

  // Classic mode allows sharing without swap
  const c1 = makePlayer('c1', 'Ana', 'oca', 10);
  const c2 = makePlayer('c2', 'Luis', 'gallo', 13);
  const rClassic = resolveMove([c1, c2], 'c1', 3, 'classic');
  assert.equal(c1.position, 13);
  assert.equal(c2.position, 13);
  assert.equal(rClassic.swaps.length, 0);
});

test('Special dice & Dado Trucado & Dado Doble in Party mode', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 1);
  const special = rollDice(p1, 'party', { diceType: 'special' }, () => 0.1);
  assert.ok([3, 4].includes(special.total));

  const classicSpecial = rollDice(p1, 'classic', { diceType: 'special' }, () => 0);
  assert.equal(classicSpecial.total, 1); // classic ignores special die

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

test('Start from position 0 (Salida outside board): 0+4 -> 4, 0+5 -> Oca 5 -> 9', () => {
  const p1 = makePlayer('p1', 'Ana', 'oca', 0);
  const r1 = resolveMove([p1], 'p1', 4, 'classic');
  assert.equal(p1.position, 4);
  assert.deepEqual(r1.steps, [1, 2, 3, 4]);
  assert.equal(r1.extraTurn, false);

  const p2 = makePlayer('p2', 'Luis', 'gallo', 0);
  const r2 = resolveMove([p2], 'p2', 5, 'classic');
  assert.equal(p2.position, 9);
  assert.equal(r2.extraTurn, true);
  assert.equal(p2.stats.ocasHit, 1);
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
  assert.equal(summary[0].roll, 6);
  assert.equal(summary[3].roll, 2);
  // Tied pair (4 and 4) must have unique tieBreak values and hadTie=true
  const tied = summary.filter((s) => s.roll === 4);
  assert.equal(tied.length, 2);
  assert.ok(tied[0].hadTie && tied[1].hadTie);
  assert.notEqual(tied[0].tieBreak, tied[1].tieBreak);
});

console.log(`\nTodas las pruebas pasaron (${passed}/${passed}).\n`);
