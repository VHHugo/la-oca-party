import {
  BOARD_SIZE,
  OCAS,
  PUENTES,
  DADOS,
  POSADA,
  POZO,
  LABERINTO,
  LABERINTO_TARGET,
  CARCEL,
  MUERTE,
  CHARACTER_MAP,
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

  // Forced die (Dado Trucado) in Party mode
  if (mode === 'party' && options.forcedValue >= 1 && options.forcedValue <= 6) {
    const val = Math.floor(options.forcedValue);
    return {
      diceType: 'dado_trucado',
      values: [val],
      total: val,
      label: `Dado Trucado: ${val}`,
    };
  }

  // Double die (Dado Doble) in Party mode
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

  // Character special die in Party mode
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

  // Standard 1-6 die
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

/**
 * Resolves a move completely, mutating players in place (server is authoritative).
 * Returns structured steps and events so clients can animate smoothly.
 */
export function resolveMove(players, activePlayerId, rollValue, mode = 'classic') {
  const active = players.find((p) => p.id === activePlayerId);
  if (!active) throw new Error(`Jugador no encontrado: ${activePlayerId}`);

  const startPos = active.position;
  const steps = [];
  const walkSteps = [];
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
      specialJump: null,
      finalPosition: startPos,
      extraTurn: false,
      events,
      winnerId: null,
      swaps: [],
      shieldUsed: false,
    };
  }

  // Walk step-by-step with bounce-back at 63
  let cur = startPos;
  let dir = 1;
  for (let i = 0; i < rollValue; i++) {
    if (cur === BOARD_SIZE) dir = -1;
    cur += dir;
    steps.push(cur);
    walkSteps.push(cur);

    // Passing or landing on the Well frees anyone trapped inside
    if (cur === POZO && dir === 1) {
      for (const other of players) {
        if (other.id !== active.id && other.trappedInWell) {
          other.trappedInWell = false;
          other.wellTurnsLeft = 0;
          events.push({
            type: 'freed_well',
            playerId: other.id,
            rescuerId: active.id,
            square: POZO,
            message: `¡${active.name} pasó por el Pozo y liberó a ${other.name}!`,
          });
        }
      }
    }
  }

  const rawSum = startPos + rollValue;
  const bounced = rawSum > BOARD_SIZE;
  let landed = cur;

  if (bounced) {
    events.push({
      type: 'bounce',
      playerId: active.id,
      square: landed,
      message: `${active.name} se pasó de la Meta y rebotó a la casilla ${landed}.`,
    });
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
      specialJump: null,
      finalPosition: BOARD_SIZE,
      extraTurn: false,
      events,
      winnerId,
      swaps,
      shieldUsed,
    };
  }

  // Apply special square rules (single resolution of the landed square)
  if (OCAS.includes(landed)) {
    active.stats.ocasHit += 1;
    const ocaIdx = OCAS.indexOf(landed);
    extraTurn = true;
    if (ocaIdx < OCAS.length - 1) {
      const target = OCAS[ocaIdx + 1];
      active.position = target;
      steps.push(target);
      // Check if jumping over the Well frees someone (e.g. 27 -> 32 passes 31)
      if (landed < POZO && target > POZO) {
        for (const other of players) {
          if (other.id !== active.id && other.trappedInWell) {
            other.trappedInWell = false;
            other.wellTurnsLeft = 0;
            events.push({
              type: 'freed_well',
              playerId: other.id,
              rescuerId: active.id,
              square: POZO,
              message: `¡${active.name} sobrevoló el Pozo y liberó a ${other.name}!`,
            });
          }
        }
      }
      events.push({
        type: 'oca',
        playerId: active.id,
        from: landed,
        to: target,
        square: target,
        message: `¡De oca a oca y tiro porque me toca! ${active.name}: ${landed} → ${target}.`,
      });
      specialJump = {
        type: 'oca',
        from: landed,
        to: target,
        message: `¡De oca a oca! ${landed} → ${target}`,
      };
    } else {
      // Oca 59: stays on 59 and rolls again
      events.push({
        type: 'oca',
        playerId: active.id,
        from: landed,
        to: landed,
        square: landed,
        message: `¡Oca 59! ${active.name} vuelve a tirar.`,
      });
    }
  } else if (PUENTES[landed] !== undefined) {
    const target = PUENTES[landed];
    active.position = target;
    steps.push(target);
    extraTurn = true;
    events.push({
      type: 'puente',
      playerId: active.id,
      from: landed,
      to: target,
      square: target,
      message: `¡De puente a puente! ${active.name}: ${landed} → ${target} y vuelve a tirar.`,
    });
    specialJump = {
      type: 'puente',
      from: landed,
      to: target,
      message: `¡De puente a puente! ${landed} → ${target}`,
    };
  } else if (DADOS[landed] !== undefined) {
    const target = DADOS[landed];
    active.position = target;
    steps.push(target);
    extraTurn = true;
    events.push({
      type: 'dados',
      playerId: active.id,
      from: landed,
      to: target,
      square: target,
      message: `¡De dado a dado! ${active.name}: ${landed} → ${target} y vuelve a tirar.`,
    });
    specialJump = {
      type: 'dados',
      from: landed,
      to: target,
      message: `¡De dado a dado! ${landed} → ${target}`,
    };
  } else if (landed === POSADA) {
    active.skipTurns += 1;
    active.stats.badLuckCount += 1;
    events.push({
      type: 'posada',
      playerId: active.id,
      square: POSADA,
      message: `${active.name} cayó en La Posada (19) y pierde 1 turno.`,
    });
  } else if (landed === POZO) {
    if (mode === 'party' && consumeShield(active)) {
      shieldUsed = true;
      events.push({
        type: 'shield_saved',
        playerId: active.id,
        square: POZO,
        message: `¡${active.name} usó su Escudo y se salvó del Pozo (31)!`,
      });
    } else {
      active.trappedInWell = true;
      active.wellTurnsLeft = 2;
      active.stats.badLuckCount += 1;
      events.push({
        type: 'pozo',
        playerId: active.id,
        square: POZO,
        message: `${active.name} cayó en El Pozo (31). Atrapado hasta que alguien pase o 2 turnos.`,
      });
    }
  } else if (landed === LABERINTO) {
    active.position = LABERINTO_TARGET;
    steps.push(LABERINTO_TARGET);
    active.stats.badLuckCount += 1;
    events.push({
      type: 'laberinto',
      playerId: active.id,
      from: LABERINTO,
      to: LABERINTO_TARGET,
      square: LABERINTO_TARGET,
      message: `${active.name} se perdió en El Laberinto (42) y retrocede a la ${LABERINTO_TARGET}.`,
    });
    specialJump = {
      type: 'laberinto',
      from: LABERINTO,
      to: LABERINTO_TARGET,
      message: `¡El Laberinto! ${LABERINTO} → ${LABERINTO_TARGET}`,
    };
  } else if (landed === CARCEL) {
    // Free anyone already trapped in jail
    for (const other of players) {
      if (other.id !== active.id && other.jailTurnsLeft > 0) {
        other.jailTurnsLeft = 0;
        events.push({
          type: 'freed_jail',
          playerId: other.id,
          rescuerId: active.id,
          square: CARCEL,
          message: `¡${active.name} cayó en La Cárcel y liberó a ${other.name}!`,
        });
      }
    }
    if (mode === 'party' && consumeShield(active)) {
      shieldUsed = true;
      events.push({
        type: 'shield_saved',
        playerId: active.id,
        square: CARCEL,
        message: `¡${active.name} usó su Escudo y evitó La Cárcel (52)!`,
      });
    } else {
      active.jailTurnsLeft = 2;
      active.stats.badLuckCount += 1;
      events.push({
        type: 'carcel',
        playerId: active.id,
        square: CARCEL,
        message: `${active.name} cayó en La Cárcel (52) y pierde 2 turnos.`,
      });
    }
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

  // Collision / Swap rule: ONLY in Party mode! In Classic mode, multiple players share squares.
  const finalPosition = active.position;
  if (mode === 'party' && finalPosition >= 1 && finalPosition < BOARD_SIZE) {
    const occupant = players.find(
      (p) => p.id !== active.id && p.position === finalPosition
    );
    if (occupant) {
      occupant.position = startPos;
      // Moving someone off Pozo or Cárcel clears their trap state
      if (finalPosition === POZO && occupant.trappedInWell) {
        occupant.trappedInWell = false;
        occupant.wellTurnsLeft = 0;
      }
      if (finalPosition === CARCEL && occupant.jailTurnsLeft > 0) {
        occupant.jailTurnsLeft = 0;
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
 * Checks whether a player must skip their turn due to Posada, Pozo or Cárcel.
 * Returns null if they can play, or a skip event object if skipped.
 */
export function checkTurnPenalty(player) {
  if (player.trappedInWell) {
    player.wellTurnsLeft -= 1;
    if (player.wellTurnsLeft <= 0) {
      player.trappedInWell = false;
      player.wellTurnsLeft = 0;
      return {
        type: 'well_escaped',
        skipped: false,
        message: `${player.name} logró salir de El Pozo tras 2 turnos.`,
      };
    }
    return {
      type: 'well_wait',
      skipped: true,
      message: `${player.name} sigue atrapado en El Pozo (${player.wellTurnsLeft} turno restante).`,
    };
  }

  if (player.jailTurnsLeft > 0) {
    player.jailTurnsLeft -= 1;
    return {
      type: 'jail_wait',
      skipped: true,
      message: `${player.name} cumple condena en La Cárcel (${player.jailTurnsLeft} turno${player.jailTurnsLeft === 1 ? '' : 's'} restante).`,
    };
  }

  if (player.skipTurns > 0) {
    player.skipTurns -= 1;
    return {
      type: 'posada_wait',
      skipped: true,
      message: `${player.name} descansa un turno en La Posada.`,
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
    leader.wellTurnsLeft = 0;
  }
  if (from === CARCEL && leader.jailTurnsLeft > 0) {
    leader.jailTurnsLeft = 0;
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
 * Grants a random item if the player has room (< MAX_ITEMS).
 */
export function grantRandomItem(player, rng = Math.random) {
  if (player.items.length >= MAX_ITEMS) return null;
  const pool = ITEM_IDS.filter((id) => {
    // Avoid duplicating passive escudo if they already have one
    if (id === 'escudo' && player.items.includes('escudo')) return false;
    return true;
  });
  const chosen = pool[Math.floor(rng() * pool.length)];
  player.items.push(chosen);
  return chosen;
}

/**
 * Smart Bot decision for board turn in Classic or Party mode.
 */
export function chooseBotTurnAction(player, players, mode) {
  const action = {
    useItem: null,
    forcedValue: null,
    useDoubleDice: false,
    diceType: 'normal',
  };

  if (mode !== 'party') return action;

  const leader = [...players].sort((a, b) => b.position - a.position)[0];

  // Use Trampa if an opponent is leading far ahead
  if (player.items.includes('trampa') && leader && leader.id !== player.id && leader.position >= player.position + 4) {
    action.useItem = 'trampa';
    return action;
  }

  // Use Dado Trucado if 1..6 lands on 63, Oca, Puente, or Dado
  if (player.items.includes('dado_trucado')) {
    const winningRoll = BOARD_SIZE - player.position;
    if (winningRoll >= 1 && winningRoll <= 6) {
      action.useItem = 'dado_trucado';
      action.forcedValue = winningRoll;
      return action;
    }
    const goodTargets = [...OCAS, 6, 12, 26];
    for (let v = 6; v >= 1; v--) {
      if (goodTargets.includes(player.position + v)) {
        action.useItem = 'dado_trucado';
        action.forcedValue = v;
        return action;
      }
    }
  }

  // Use Dado Doble if far from finish line
  if (player.items.includes('dado_doble') && player.position <= 45) {
    action.useItem = 'dado_doble';
    action.useDoubleDice = true;
    return action;
  }

  // Pick normal vs special die
  const character = CHARACTER_MAP[player.characterId];
  if (character) {
    const avg = character.specialDice.reduce((s, x) => s + x, 0) / 6;
    if (player.position <= 55 && avg > 3.55) {
      action.diceType = 'special';
    } else if (player.position >= 57) {
      // Near finish, prefer special die if it has lots of small values, otherwise normal
      const maxSpecial = Math.max(...character.specialDice);
      action.diceType = maxSpecial <= 4 ? 'special' : 'normal';
    } else if (Math.random() < 0.45) {
      action.diceType = 'special';
    }
  }

  return action;
}

/**
 * Computes Party surprise medals at game end.
 */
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
      title: 'Más Ocas',
      icon: 'goose',
      result: pickTop((p) => p.stats.ocasHit),
    },
  };
}

/**
 * Resolves initial turn order from a map of { [playerId]: 1..6 }.
 * Sorted highest to lowest; ties are broken automatically with unique tieBreak rolls.
 */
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
    return {
      player: p,
      roll,
      tieBreak,
      hadTie,
    };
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
