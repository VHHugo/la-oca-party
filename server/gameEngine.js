import {
  BOARD_SIZE,
  OCAS,
  DADOS_SQUARES,
  VENTA,
  POZO,
  LABERINTO,
  LABERINTO_TARGET,
  CARCEL,
  MUERTE,
  CHARACTER_MAP,
  ITEMS,
  ITEM_IDS,
  MAX_ITEMS,
} from './constants.js';

export function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function createPlayerStats() {
  return {
    ocasHit: 0,
    minigameWins: 0,
    badLuckCount: 0,
    totalCoinsEarned: 0,
    turnsTaken: 0,
  };
}

export function rollDice(player, mode, options = {}, rng = Math.random) {
  const pick = (max) => Math.floor(rng() * max);

  if (mode === 'party' && options.forcedValue >= 1 && options.forcedValue <= 6) {
    const val = Math.floor(options.forcedValue);
    return {
      diceType: 'dado_trucado',
      values: [val],
      total: val,
      label: `Dado Trucado: ${val}`,
    };
  }

  if (mode === 'party' && options.useDoubleDice) {
    const character = CHARACTER_MAP[player.characterId];
    if (options.diceType === 'special' && character) {
      const a = character.specialDice[pick(6)];
      const b = character.specialDice[pick(6)];
      return {
        diceType: 'doble_especial',
        values: [a, b],
        total: a + b,
        label: `Dado Doble Especial: ${a} + ${b} = ${a + b}`,
      };
    }
    const a = pick(6) + 1;
    const b = pick(6) + 1;
    return {
      diceType: 'doble',
      values: [a, b],
      total: a + b,
      label: `Dado Doble: ${a} + ${b} = ${a + b}`,
    };
  }

  if (mode === 'party' && options.diceType === 'special') {
    const character = CHARACTER_MAP[player.characterId];
    if (character) {
      const val = character.specialDice[pick(6)];
      return {
        diceType: 'special',
        values: [val],
        total: val,
        label: `Dado ${character.name}: ${val}`,
      };
    }
  }

  const val = pick(6) + 1;
  return {
    diceType: 'normal',
    values: [val],
    total: val,
    label: `Dado Normal: ${val}`,
  };
}

function consumeShield(player) {
  const idx = player.items.indexOf('escudo');
  if (idx !== -1) {
    player.items.splice(idx, 1);
    return true;
  }
  return false;
}

function walkFrom(start, count) {
  const segSteps = [];
  let cur = start;
  let dir = 1;
  for (let i = 0; i < count; i++) {
    if (cur === BOARD_SIZE) dir = -1;
    cur += dir;
    segSteps.push(cur);
  }
  return { end: cur, bounced: start + count > BOARD_SIZE, segSteps };
}

/**
 * Resolves a move with exact traditional Mexican board rules:
 * - Patos/Ocas (5,9,14,18,23,27,32,36,41,45,50,54,59): automatically advance
 *   the SAME rollValue again (chaining if another Pato is hit). No extra roll.
 * - Casilla 6 y 12: plain normal squares (no bridge jump).
 * - Casilla 19 (La Venta): loses 1 turn.
 * - Casillas 26 y 53 (Dados): roll again from that same square (no teleport).
 * - Casillas 31 (El Pozo) y 52 (La Cárcel): connected indefinite trap!
 *   Landing EXACTLY on 31 or 52 frees anyone trapped in EITHER 31 or 52,
 *   and the new player becomes trapped there (unless saved by Escudo in Party).
 * - Casilla 42 (El Laberinto): back to 39.
 * - Casilla 58 (La Muerte): back to 1 (unless saved by Escudo in Party).
 * - Party collision: swap with occupant. Classic: share squares freely.
 * - Meta 63: exact roll; overshoot bounces back and resolves landed rule.
 */
export function resolveMove(players, activePlayerId, rollValue, mode = 'classic') {
  const active = players.find((p) => p.id === activePlayerId);
  if (!active) throw new Error(`Jugador no encontrado: ${activePlayerId}`);

  const startPos = active.position;
  const steps = [];
  const walkSteps = [];
  const walkSegments = [];
  const events = [];
  const swaps = [];
  let extraTurn = false;
  let winnerId = null;
  let shieldUsed = false;
  let specialJump = null;

  active.stats.turnsTaken += 1;

  if (rollValue === 0) {
    events.push({
      type: 'zero_roll',
      playerId: active.id,
      message: `${active.name} sacó 0 y se quedó en la casilla ${startPos}.`,
      square: startPos,
    });
    return {
      startPos,
      steps: [],
      walkSteps: [],
      walkSegments: [],
      specialJump: null,
      finalPosition: startPos,
      extraTurn: false,
      events,
      winnerId: null,
      swaps: [],
      shieldUsed: false,
    };
  }

  // Initial walk segment
  const first = walkFrom(startPos, rollValue);
  let landed = first.end;
  steps.push(...first.segSteps);
  walkSteps.push(...first.segSteps);
  walkSegments.push({
    kind: 'walk',
    from: startPos,
    to: landed,
    steps: first.segSteps,
    message: null,
  });

  if (first.bounced) {
    events.push({
      type: 'bounce',
      playerId: active.id,
      square: landed,
      message: `${active.name} se pasó de la Meta (63) y rebotó a la casilla ${landed}.`,
    });
  }

  // Pato / Oca chain: repeat the SAME rollValue advance until landing on a non-Pato (or 63)
  let patoChains = 0;
  while (landed !== BOARD_SIZE && OCAS.includes(landed) && patoChains < 10) {
    patoChains += 1;
    active.stats.ocasHit += 1;
    const patoFrom = landed;
    const repeat = walkFrom(patoFrom, rollValue);
    landed = repeat.end;
    steps.push(...repeat.segSteps);
    walkSteps.push(...repeat.segSteps);

    const patoMsg = `¡Pato (${patoFrom})! ${active.name} avanza ${rollValue} casilla${rollValue === 1 ? '' : 's'} más → ${landed}.`;
    walkSegments.push({
      kind: 'pato',
      from: patoFrom,
      to: landed,
      steps: repeat.segSteps,
      message: patoMsg,
    });
    events.push({
      type: 'oca',
      playerId: active.id,
      from: patoFrom,
      to: landed,
      square: landed,
      message: patoMsg,
    });
    if (repeat.bounced) {
      events.push({
        type: 'bounce',
        playerId: active.id,
        square: landed,
        message: `${active.name} se pasó de la Meta (63) y rebotó a la casilla ${landed}.`,
      });
    }
  }

  active.position = landed;

  // Check exact win
  if (landed === BOARD_SIZE) {
    winnerId = active.id;
    events.push({
      type: 'win',
      playerId: active.id,
      square: BOARD_SIZE,
      message: `¡${active.name} llegó exacto a la Meta (63) y ganó!`,
    });
    return {
      startPos,
      steps,
      walkSteps,
      walkSegments,
      specialJump: null,
      finalPosition: BOARD_SIZE,
      extraTurn: false,
      events,
      winnerId,
      swaps,
      shieldUsed,
    };
  }

  // Final square rules (6 and 12 are normal squares!)
  if (DADOS_SQUARES.includes(landed)) {
    extraTurn = true;
    events.push({
      type: 'dados',
      playerId: active.id,
      square: landed,
      message: `¡Dados (${landed})! ${active.name} vuelve a tirar desde la casilla ${landed}.`,
    });
  } else if (landed === VENTA) {
    active.skipTurns += 1;
    active.stats.badLuckCount += 1;
    events.push({
      type: 'venta',
      playerId: active.id,
      square: VENTA,
      message: `${active.name} cayó en La Venta (19) y pierde 1 turno.`,
    });
  } else if (landed === POZO || landed === CARCEL) {
    const isWell = landed === POZO;
    const placeName = isWell ? 'El Pozo (31)' : 'La Cárcel (52)';

    // Connected rescue: landing on 31 OR 52 frees anyone trapped in EITHER 31 OR 52!
    for (const other of players) {
      if (other.id !== active.id && (other.trappedInWell || other.trappedInJail)) {
        const wasInWell = other.trappedInWell;
        other.trappedInWell = false;
        other.trappedInJail = false;
        other.wellTurnsLeft = 0;
        other.jailTurnsLeft = 0;
        const fromPlace = wasInWell ? 'El Pozo (31)' : 'La Cárcel (52)';
        events.push({
          type: wasInWell ? 'freed_well' : 'freed_jail',
          playerId: other.id,
          rescuerId: active.id,
          square: landed,
          message: `¡Rescate! ${active.name} cayó en ${placeName} y liberó a ${other.name} de ${fromPlace}.`,
        });
      }
    }

    if (mode === 'party' && consumeShield(active)) {
      shieldUsed = true;
      events.push({
        type: 'shield_saved',
        playerId: active.id,
        square: landed,
        message: `¡${active.name} usó su Escudo y se salvó de ${placeName}!`,
      });
    } else {
      if (isWell) {
        active.trappedInWell = true;
        active.trappedInJail = false;
      } else {
        active.trappedInJail = true;
        active.trappedInWell = false;
      }
      active.stats.badLuckCount += 1;
      events.push({
        type: isWell ? 'pozo' : 'carcel',
        playerId: active.id,
        square: landed,
        message: `${active.name} cayó en ${placeName}. ¡Atrapado hasta que alguien caiga en el Pozo (31) o La Cárcel (52)!`,
      });
    }
  } else if (landed === LABERINTO) {
    active.position = LABERINTO_TARGET;
    steps.push(LABERINTO_TARGET);
    active.stats.badLuckCount += 1;
    const msg = `${active.name} se perdió en El Laberinto (42) y retrocede a la ${LABERINTO_TARGET}.`;
    events.push({
      type: 'laberinto',
      playerId: active.id,
      from: LABERINTO,
      to: LABERINTO_TARGET,
      square: LABERINTO_TARGET,
      message: msg,
    });
    specialJump = {
      type: 'laberinto',
      from: LABERINTO,
      to: LABERINTO_TARGET,
      message: `¡El Laberinto! ${LABERINTO} → ${LABERINTO_TARGET}`,
    };
  } else if (landed === MUERTE) {
    if (mode === 'party' && consumeShield(active)) {
      shieldUsed = true;
      events.push({
        type: 'shield_saved',
        playerId: active.id,
        square: MUERTE,
        message: `¡${active.name} usó su Escudo y venció a La Muerte (58)!`,
      });
    } else {
      active.position = 1;
      steps.push(1);
      active.stats.badLuckCount += 1;
      events.push({
        type: 'muerte',
        playerId: active.id,
        from: MUERTE,
        to: 1,
        square: 1,
        message: `¡La Muerte (58)! ${active.name} regresa a la casilla 1.`,
      });
      specialJump = {
        type: 'muerte',
        from: MUERTE,
        to: 1,
        message: `¡La Muerte! ${MUERTE} → 1`,
      };
    }
  }

  // Collision / Swap rule: ONLY in Party mode! In Classic mode, players share squares.
  const finalPosition = active.position;
  if (mode === 'party' && finalPosition >= 1 && finalPosition < BOARD_SIZE) {
    const occupant = players.find(
      (p) => p.id !== active.id && p.position === finalPosition
    );
    if (occupant) {
      occupant.position = startPos;
      if (occupant.trappedInWell || occupant.trappedInJail) {
        occupant.trappedInWell = false;
        occupant.trappedInJail = false;
      }
      occupant.stats.badLuckCount += 1;
      swaps.push({
        occupantId: occupant.id,
        occupantFrom: finalPosition,
        occupantTo: startPos,
      });
      events.push({
        type: 'swap',
        playerId: active.id,
        targetId: occupant.id,
        square: finalPosition,
        message: `¡CHOQUE! ${active.name} mandó a ${occupant.name} de la casilla ${finalPosition} a la ${startPos}.`,
      });
    }
  }

  if (events.length === 0) {
    events.push({
      type: 'move',
      playerId: active.id,
      from: startPos,
      to: finalPosition,
      square: finalPosition,
      message: `${active.name} avanzó a la casilla ${finalPosition}.`,
    });
  }

  return {
    startPos,
    steps,
    walkSteps,
    walkSegments,
    specialJump,
    finalPosition,
    extraTurn,
    events,
    winnerId,
    swaps,
    shieldUsed,
  };
}

/**
 * Checks whether a player must skip their turn due to La Venta, El Pozo or La Cárcel.
 * Pozo (31) and Cárcel (52) are INDEFINITE until another player lands on 31 or 52.
 */
export function checkTurnPenalty(player) {
  if (player.trappedInWell) {
    return {
      type: 'well_wait',
      skipped: true,
      message: `${player.name} sigue atrapado en El Pozo (31). Espera a que alguien caiga en 31 o 52.`,
    };
  }

  if (player.trappedInJail) {
    return {
      type: 'jail_wait',
      skipped: true,
      message: `${player.name} sigue atrapado en La Cárcel (52). Espera a que alguien caiga en 31 o 52.`,
    };
  }

  if (player.skipTurns > 0) {
    player.skipTurns -= 1;
    return {
      type: 'venta_wait',
      skipped: true,
      message: `${player.name} descansa este turno en La Venta (19).`,
    };
  }

  return null;
}

/**
 * Applies the Trampa item: moves the leading opponent back 3 squares (min 1).
 */
export function applyTrampa(players, activePlayerId) {
  const opponents = players.filter((p) => p.id !== activePlayerId);
  if (opponents.length === 0) return null;

  opponents.sort((a, b) => b.position - a.position);
  const leader = opponents[0];
  const from = leader.position;
  const to = Math.max(1, from - 3);
  leader.position = to;
  if (from === POZO && leader.trappedInWell) {
    leader.trappedInWell = false;
  }
  if (from === CARCEL && leader.trappedInJail) {
    leader.trappedInJail = false;
  }
  leader.stats.badLuckCount += 1;
  return {
    type: 'trampa',
    actorId: activePlayerId,
    targetId: leader.id,
    from,
    to,
    message: `¡TRAMPA AL LÍDER! ${leader.name} retrocede de la casilla ${from} a la ${to}.`,
  };
}

/**
 * Grants a specific or random item if the player has room (< MAX_ITEMS).
 */
export function grantRandomItem(player, rng = Math.random) {
  if (player.items.length >= MAX_ITEMS) return null;
  const pool = ITEM_IDS.filter((id) => {
    if (id === 'escudo' && player.items.includes('escudo')) return false;
    return true;
  });
  const chosen = pool[Math.floor(rng() * pool.length)];
  player.items.push(chosen);
  return chosen;
}

/**
 * Fair Bot decision for board turn in Classic or Party mode (max 1 item per turn).
 */
export function chooseBotTurnAction(player, players, mode) {
  const action = {
    buyItem: null,
    useItem: null,
    forcedValue: null,
    useDoubleDice: false,
    diceType: 'normal',
  };

  if (mode !== 'party') return action;

  // Decide optional purchase based on new economy prices (5, 6, 7, 9)
  if (player.items.length < MAX_ITEMS && Math.random() < 0.35) {
    if (player.coins >= ITEMS.dado_trucado.cost && player.position >= 48) {
      action.buyItem = 'dado_trucado';
    } else if (player.coins >= ITEMS.escudo.cost && !player.items.includes('escudo') && player.position >= 25) {
      action.buyItem = 'escudo';
    } else if (player.coins >= ITEMS.trampa.cost) {
      action.buyItem = 'trampa';
    }
  }

  const leader = [...players].sort((a, b) => b.position - a.position)[0];

  if (
    player.items.includes('trampa') &&
    leader &&
    leader.id !== player.id &&
    leader.position >= player.position + 6
  ) {
    action.useItem = 'trampa';
    return action;
  }

  if (player.items.includes('dado_trucado')) {
    const winningRoll = BOARD_SIZE - player.position;
    if (winningRoll >= 1 && winningRoll <= 6) {
      action.useItem = 'dado_trucado';
      action.forcedValue = winningRoll;
      return action;
    }
    const goodTargets = [...DADOS_SQUARES, ...OCAS];
    for (let v = 6; v >= 1; v--) {
      if (goodTargets.includes(player.position + v)) {
        action.useItem = 'dado_trucado';
        action.forcedValue = v;
        return action;
      }
    }
  }

  if (player.items.includes('dado_doble') && player.position <= 40) {
    action.useItem = 'dado_doble';
    action.useDoubleDice = true;
    return action;
  }

  const character = CHARACTER_MAP[player.characterId];
  if (character && Math.random() < 0.4) {
    action.diceType = 'special';
  }

  return action;
}

export function computeMedals(players) {
  if (!players || players.length === 0) return {};

  const pickTop = (getter) => {
    const sorted = [...players].sort((a, b) => getter(b) - getter(a));
    const bestVal = getter(sorted[0]);
    if (bestVal <= 0) return null;
    const winners = sorted.filter((p) => getter(p) === bestVal);
    return {
      value: bestVal,
      playerIds: winners.map((w) => w.id),
      names: winners.map((w) => w.name),
    };
  };

  return {
    minigameKing: {
      title: 'Rey de Minijuegos',
      icon: 'crown',
      result: pickTop((p) => p.stats.minigameWins),
    },
    mostSalado: {
      title: 'El Más Salado',
      icon: 'skull',
      result: pickTop((p) => p.stats.badLuckCount),
    },
    mostOcas: {
      title: 'Más Patos',
      icon: 'goose',
      result: pickTop((p) => p.stats.ocasHit),
    },
  };
}

export function resolveTurnOrder(players, rollsMap, rng = Math.random) {
  const counts = {};
  for (const p of players) {
    const r = Number(rollsMap[p.id]) || 0;
    counts[r] = (counts[r] || 0) + 1;
  }

  const usedTieBreaksByRoll = {};
  const entries = players.map((p) => {
    const roll = Number(rollsMap[p.id]) || 0;
    const hadTie = counts[roll] > 1;
    let tieBreak = 0;
    if (hadTie) {
      if (!usedTieBreaksByRoll[roll]) usedTieBreaksByRoll[roll] = new Set();
      let candidate = Math.floor(rng() * 99) + 1;
      let guard = 0;
      while (usedTieBreaksByRoll[roll].has(candidate) && guard < 200) {
        candidate = ((candidate + 1) % 99) + 1;
        guard += 1;
      }
      usedTieBreaksByRoll[roll].add(candidate);
      tieBreak = candidate;
    }
    return { player: p, roll, tieBreak, hadTie };
  });

  entries.sort((a, b) => {
    if (b.roll !== a.roll) return b.roll - a.roll;
    return b.tieBreak - a.tieBreak;
  });

  return {
    orderedPlayers: entries.map((e) => e.player),
    summary: entries.map((e, idx) => ({
      rank: idx + 1,
      playerId: e.player.id,
      name: e.player.name,
      characterId: e.player.characterId,
      isBot: e.player.isBot,
      roll: e.roll,
      tieBreak: e.tieBreak,
      hadTie: e.hadTie,
    })),
  };
}
