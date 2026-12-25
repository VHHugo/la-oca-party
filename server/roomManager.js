import {
  BOT_NAMES,
  CHARACTERS,
  ITEMS,
  MAX_ITEMS,
} from './constants.js';
import {
  applyTrampa,
  checkTurnPenalty,
  chooseBotTurnAction,
  computeMedals,
  createPlayerStats,
  grantRandomItem,
  resolveMove,
  resolveTurnOrder,
  rollDice,
} from './gameEngine.js';
import { MinigameManager } from './minigameManager.js';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const FAST_TEST = process.env.FAST_TEST === '1';

function scaledMs(normalMs, fastMs = 45) {
  return FAST_TEST ? fastMs : normalMs;
}

function generateCode(existing) {
  let code = '';
  do {
    code = '';
    for (let i = 0; i < 4; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
  } while (existing.has(code));
  return code;
}

function getAvailableCharacterId(room) {
  const taken = new Set(room.players.map((p) => p.characterId).filter(Boolean));
  const free = CHARACTERS.find((c) => !taken.has(c.id));
  return free ? free.id : null;
}

export class RoomManager {
  constructor(io) {
    this.io = io;
    this.rooms = new Map();
    this.socketToRoom = new Map();
  }

  getRoomCount() {
    return this.rooms.size;
  }

  createRoom(socket, { nickname }) {
    this.leaveCurrentRoom(socket);
    const code = generateCode(this.rooms);
    const cleanName = (nickname || 'Jugador 1').trim().slice(0, 14) || 'Jugador 1';

    const hostPlayer = {
      id: socket.id,
      socketId: socket.id,
      name: cleanName,
      isBot: false,
      connected: true,
      characterId: CHARACTERS[0].id,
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

    const room = {
      code,
      hostId: hostPlayer.id,
      mode: 'party', // 'classic' | 'party'
      maxPlayers: 4,
      phase: 'lobby', // 'lobby' | 'turn_order' | 'playing' | 'minigame' | 'finished'
      round: 1,
      turnIndex: 0,
      players: [hostPlayer],
      turnOrder: null,
      busy: false,
      itemUsedThisTurn: false,
      lastRoll: null,
      lastEvent: null,
      winnerId: null,
      medals: null,
      lastMinigameId: null,
      minigameManager: null,
      botTimer: null,
      turnTimer: null,
      watchdogTimer: null,
      turnStartedAt: 0,
      busyStartedAt: 0,
      busyExpectedUntil: 0,
      waitingForBoard: false,
      boardReadyPlayers: new Set(),
      auxTimers: [],
    };

    this.rooms.set(code, room);
    this.socketToRoom.set(socket.id, code);
    socket.join(code);
    this.emitRoomState(room);
    return { ok: true, code, playerId: hostPlayer.id };
  }

  joinRoom(socket, { code, nickname }) {
    const cleanCode = (code || '').trim().toUpperCase();
    const room = this.rooms.get(cleanCode);
    if (!room) return { ok: false, error: 'Sala no encontrada.' };
    if (room.phase !== 'lobby') return { ok: false, error: 'La partida ya comenzó.' };
    if (room.players.length >= room.maxPlayers) {
      return { ok: false, error: 'La sala está llena.' };
    }

    this.leaveCurrentRoom(socket);
    const cleanName =
      (nickname || `Jugador ${room.players.length + 1}`).trim().slice(0, 14) ||
      `Jugador ${room.players.length + 1}`;

    const player = {
      id: socket.id,
      socketId: socket.id,
      name: cleanName,
      isBot: false,
      connected: true,
      characterId: getAvailableCharacterId(room),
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

    room.players.push(player);
    this.socketToRoom.set(socket.id, cleanCode);
    socket.join(cleanCode);
    this.emitRoomState(room);
    return { ok: true, code: cleanCode, playerId: player.id };
  }

  rejoinRoom(socket, { code, previousPlayerId }) {
    const cleanCode = (code || '').trim().toUpperCase();
    const room = this.rooms.get(cleanCode);
    if (!room) return { ok: false, error: 'La sala ya no existe.' };

    const target = room.players.find((p) => p.id === previousPlayerId);
    if (!target) return { ok: false, error: 'Tu lugar ya no está disponible.' };

    const oldId = target.id;
    target.id = socket.id;
    target.socketId = socket.id;
    target.connected = true;
    target.isBot = false;
    target.name = target.name.replace(/\s*\(IA\)$/i, '').trim() || target.name;

    if (room.hostId === oldId) {
      room.hostId = socket.id;
    }
    if (room.winnerId === oldId) {
      room.winnerId = socket.id;
    }
    if (room.turnOrder?.rolls && room.turnOrder.rolls[oldId] !== undefined) {
      room.turnOrder.rolls[socket.id] = room.turnOrder.rolls[oldId];
      delete room.turnOrder.rolls[oldId];
    }
    if (Array.isArray(room.turnOrder?.resolvedOrder)) {
      for (const entry of room.turnOrder.resolvedOrder) {
        if (entry.playerId === oldId) entry.playerId = socket.id;
      }
    }
    if (room.minigameManager) {
      room.minigameManager.handlePlayerRejoin(oldId, socket.id);
    }

    this.socketToRoom.set(socket.id, cleanCode);
    socket.join(cleanCode);
    this.emitRoomState(room);
    return { ok: true, code: cleanCode, playerId: socket.id };
  }

  getRoomForSocket(socket) {
    const code = this.socketToRoom.get(socket.id);
    if (!code) return null;
    return this.rooms.get(code) || null;
  }

  updateConfig(socket, { mode, maxPlayers }) {
    const room = this.getRoomForSocket(socket);
    if (!room || room.phase !== 'lobby') return { ok: false, error: 'No permitido.' };
    if (room.hostId !== socket.id) return { ok: false, error: 'Solo el anfitrión puede configurar.' };

    if (mode === 'classic' || mode === 'party') {
      room.mode = mode;
    }
    if (typeof maxPlayers === 'number') {
      const clamped = Math.max(2, Math.min(4, Math.floor(maxPlayers)));
      if (clamped >= room.players.length) {
        room.maxPlayers = clamped;
      }
    }
    this.emitRoomState(room);
    return { ok: true };
  }

  selectCharacter(socket, { characterId }) {
    const room = this.getRoomForSocket(socket);
    if (!room || room.phase !== 'lobby') return { ok: false, error: 'No permitido.' };
    const player = room.players.find((p) => p.id === socket.id);
    if (!player) return { ok: false, error: 'Jugador no encontrado.' };
    if (!CHARACTERS.some((c) => c.id === characterId)) {
      return { ok: false, error: 'Personaje inválido.' };
    }

    const takenByOther = room.players.some(
      (p) => p.id !== player.id && p.characterId === characterId
    );
    if (takenByOther) {
      return { ok: false, error: 'Ese personaje ya está ocupado.' };
    }

    player.characterId = characterId;
    this.emitRoomState(room);
    return { ok: true };
  }

  addBot(socket) {
    const room = this.getRoomForSocket(socket);
    if (!room || room.phase !== 'lobby') return { ok: false, error: 'No permitido.' };
    if (room.hostId !== socket.id) return { ok: false, error: 'Solo el anfitrión puede agregar bots.' };
    if (room.players.length >= room.maxPlayers) {
      return { ok: false, error: 'La sala está llena.' };
    }

    const usedNames = new Set(
      room.players.map((p) => p.name.replace(/\s*\(IA\)$/i, '').trim())
    );
    const botName =
      BOT_NAMES.find((n) => !usedNames.has(n)) || `Bot ${room.players.length + 1}`;
    const charId = getAvailableCharacterId(room);
    if (!charId) return { ok: false, error: 'No hay personajes disponibles.' };

    room.players.push({
      id: `bot-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      socketId: null,
      name: `${botName} (IA)`,
      isBot: true,
      connected: true,
      characterId: charId,
      position: 0,
      coins: 0,
      items: [],
      skipTurns: 0,
      trappedInWell: false,
      trappedInJail: false,
      wellTurnsLeft: 0,
      jailTurnsLeft: 0,
      stats: createPlayerStats(),
    });

    this.emitRoomState(room);
    return { ok: true };
  }

  removeBot(socket, { botId }) {
    const room = this.getRoomForSocket(socket);
    if (!room || room.phase !== 'lobby') return { ok: false, error: 'No permitido.' };
    if (room.hostId !== socket.id) return { ok: false, error: 'Solo el anfitrión puede quitar bots.' };

    const idx = room.players.findIndex((p) => p.id === botId && p.isBot);
    if (idx === -1) return { ok: false, error: 'Bot no encontrado.' };
    room.players.splice(idx, 1);
    this.emitRoomState(room);
    return { ok: true };
  }

  startGame(socket) {
    const room = this.getRoomForSocket(socket);
    if (!room || room.phase !== 'lobby') return { ok: false, error: 'No se puede iniciar.' };
    if (room.hostId !== socket.id) return { ok: false, error: 'Solo el anfitrión puede iniciar.' };
    if (room.players.length < 2) {
      return { ok: false, error: 'Necesitas al menos 2 jugadores (o agrega un Bot).' };
    }

    // Ensure every player has a unique character and starts at position 0 (Salida)
    for (const p of room.players) {
      if (!p.characterId) {
        p.characterId = getAvailableCharacterId(room);
      }
      p.position = 0;
      p.coins = room.mode === 'party' ? 2 : 0;
      p.items = [];
      p.skipTurns = 0;
      p.trappedInWell = false;
      p.trappedInJail = false;
      p.wellTurnsLeft = 0;
      p.jailTurnsLeft = 0;
      p.stats = createPlayerStats();
    }

    this.clearRoomTimers(room);
    room.phase = 'turn_order';
    room.round = 1;
    room.turnIndex = 0;
    room.busy = false;
    room.winnerId = null;
    room.medals = null;
    room.lastRoll = null;
    room.turnOrder = {
      rolls: {},
      status: 'rolling',
      resolvedOrder: null,
    };
    room.lastEvent = {
      type: 'turn_order',
      message: '¡Tirada inicial! El número más alto empieza primero.',
    };
    this.emitRoomState(room);
    this.scheduleBotTurnOrderRolls(room);
    return { ok: true };
  }

  scheduleBotTurnOrderRolls(room) {
    if (room.phase !== 'turn_order' || !room.turnOrder) return;
    let delayIdx = 0;
    for (const p of room.players) {
      if (p.isBot && room.turnOrder.rolls[p.id] === undefined) {
        delayIdx += 1;
        const delay = scaledMs(450 + delayIdx * 360, 20 + delayIdx * 20);
        const t = setTimeout(() => {
          try {
            this.recordTurnOrderRoll(room, p.id);
          } catch (err) {
            console.error('[turnOrder:bot]', err);
          }
        }, delay);
        room.auxTimers.push(t);
      }
    }
  }

  handleTurnOrderRoll(socket) {
    const room = this.getRoomForSocket(socket);
    if (!room || room.phase !== 'turn_order' || !room.turnOrder) {
      return { ok: false, error: 'No estás en la fase de orden de turno.' };
    }
    if (room.turnOrder.status !== 'rolling') {
      return { ok: false, error: 'El orden ya fue definido.' };
    }
    const player = room.players.find((p) => p.id === socket.id);
    if (!player) return { ok: false, error: 'Jugador no encontrado.' };
    if (room.turnOrder.rolls[player.id] !== undefined) {
      return { ok: false, error: 'Ya realizaste tu tirada inicial.' };
    }
    const val = this.recordTurnOrderRoll(room, player.id);
    return { ok: true, value: val };
  }

  recordTurnOrderRoll(room, playerId) {
    if (room.phase !== 'turn_order' || !room.turnOrder) return null;
    if (room.turnOrder.status !== 'rolling') return null;
    if (room.turnOrder.rolls[playerId] !== undefined) {
      return room.turnOrder.rolls[playerId];
    }

    const player = room.players.find((p) => p.id === playerId);
    if (!player) return null;

    const value = Math.floor(Math.random() * 6) + 1;
    room.turnOrder.rolls[playerId] = value;
    room.lastEvent = {
      type: 'turn_order_roll',
      playerId,
      message: `${player.name} sacó ${value} en la tirada de orden.`,
    };
    this.emitRoomState(room);

    // Check if every player has rolled
    const allRolled = room.players.every((p) => room.turnOrder.rolls[p.id] !== undefined);
    if (allRolled) {
      const { orderedPlayers, summary } = resolveTurnOrder(
        room.players,
        room.turnOrder.rolls
      );
      room.players = orderedPlayers;
      room.turnOrder.status = 'resolved';
      room.turnOrder.resolvedOrder = summary;
      room.lastEvent = {
        type: 'turn_order_resolved',
        message: `Orden definido: ¡empieza ${room.players[0].name}!`,
      };
      this.emitRoomState(room);

      const t = setTimeout(() => {
        try {
          if (room.phase !== 'turn_order') return;
          room.phase = 'playing';
          room.round = 1;
          room.turnIndex = 0;
          room.busy = false;
          room.busyStartedAt = 0;
          room.busyExpectedUntil = 0;
          room.waitingForBoard = true;
          room.boardReadyPlayers = new Set();
          room.turnStartedAt = Date.now();
          room.lastEvent = {
            type: 'start',
            message: `Preparando tablero…`,
          };
          this.emitRoomState(room);

          // Safety fallback in case a client never sends game:boardReady
          const fallback = setTimeout(() => {
            if (room.phase === 'playing' && room.waitingForBoard) {
              this.beginPlayingAfterBoardReady(room);
            }
          }, scaledMs(2400, 30));
          room.auxTimers.push(fallback);
        } catch (err) {
          console.error('[turnOrder:startPlaying]', err);
          room.busy = false;
          room.waitingForBoard = false;
        }
      }, scaledMs(2200, 80));
      room.auxTimers.push(t);
    }

    return value;
  }

  handleBoardReady(socket) {
    const room = this.getRoomForSocket(socket);
    if (!room) return { ok: false, error: 'Sala no encontrada.' };
    if (room.phase !== 'playing' || !room.waitingForBoard) {
      return { ok: true, alreadyStarted: true };
    }
    if (!room.boardReadyPlayers) room.boardReadyPlayers = new Set();
    room.boardReadyPlayers.add(socket.id);

    const humans = room.players.filter((p) => !p.isBot && p.connected);
    const allReady = humans.every((p) => room.boardReadyPlayers.has(p.id));
    if (allReady) {
      this.beginPlayingAfterBoardReady(room);
    }
    return { ok: true };
  }

  beginPlayingAfterBoardReady(room) {
    if (room.phase !== 'playing' || !room.waitingForBoard) return;
    room.waitingForBoard = false;
    room.turnStartedAt = Date.now();
    room.lastEvent = {
      type: 'start',
      message: `¡Comienza la partida en modo ${room.mode === 'party' ? 'Party' : 'Clásico'}! Turno de ${room.players[0].name}.`,
    };
    this.startWatchdog(room);
    this.emitRoomState(room);
    this.prepareCurrentTurn(room);
  }

  playAgain(socket) {
    const room = this.getRoomForSocket(socket);
    if (!room) return { ok: false, error: 'Sala no encontrada.' };
    if (room.minigameManager) {
      room.minigameManager.clearTimers();
      room.minigameManager = null;
    }
    this.stopWatchdog(room);
    this.clearRoomTimers(room);
    room.phase = 'lobby';
    room.round = 1;
    room.turnIndex = 0;
    room.turnOrder = null;
    room.busy = false;
    room.busyStartedAt = 0;
    room.busyExpectedUntil = 0;
    room.waitingForBoard = false;
    room.boardReadyPlayers = new Set();
    room.winnerId = null;
    room.medals = null;
    room.lastRoll = null;
    room.lastEvent = null;
    for (const p of room.players) {
      p.position = 0;
      p.coins = 0;
      p.items = [];
      p.skipTurns = 0;
      p.trappedInWell = false;
      p.trappedInJail = false;
      p.wellTurnsLeft = 0;
      p.jailTurnsLeft = 0;
      p.stats = createPlayerStats();
    }
    this.emitRoomState(room);
    return { ok: true };
  }

  clearRoomTimers(room) {
    if (!room) return;
    if (room.botTimer) {
      clearTimeout(room.botTimer);
      room.botTimer = null;
    }
    if (room.turnTimer) {
      clearTimeout(room.turnTimer);
      room.turnTimer = null;
    }
    if (Array.isArray(room.auxTimers)) {
      for (const t of room.auxTimers) clearTimeout(t);
      room.auxTimers = [];
    }
  }

  startWatchdog(room) {
    this.stopWatchdog(room);
    const intervalMs = scaledMs(1000, 120);
    const botMaxWaitMs = scaledMs(4200, 500);
    const extraBusyGraceMs = scaledMs(4000, 600);

    room.watchdogTimer = setInterval(() => {
      try {
        if (room.phase !== 'playing' || room.waitingForBoard) return;
        const now = Date.now();
        const active = this.getActivePlayer(room);
        if (!active) return;

        // Recover if an animation/roll timer somehow left busy stuck beyond expected duration + grace
        if (
          room.busy &&
          room.busyExpectedUntil > 0 &&
          now > room.busyExpectedUntil + extraBusyGraceMs
        ) {
          console.warn(`[watchdog:${room.code}] room.busy stuck past expected end, forzando avance`);
          this.clearRoomTimers(room);
          room.busy = false;
          room.busyStartedAt = 0;
          room.busyExpectedUntil = 0;
          this.advanceTurn(room, false);
          return;
        }

        // Force bot roll if a bot turn stalled for >= 4.2s
        if (!room.busy && active.isBot && room.turnStartedAt > 0 && now - room.turnStartedAt >= botMaxWaitMs) {
          console.warn(`[watchdog:${room.code}] bot ${active.name} atascado > ${botMaxWaitMs}ms, forzando tirada`);
          this.executeBotTurn(room, active);
        }
      } catch (err) {
        console.error(`[watchdog:${room.code}]`, err);
        room.busy = false;
        room.busyExpectedUntil = 0;
      }
    }, intervalMs);
  }

  stopWatchdog(room) {
    if (room?.watchdogTimer) {
      clearInterval(room.watchdogTimer);
      room.watchdogTimer = null;
    }
  }

  getActivePlayer(room) {
    return room.players[room.turnIndex] || null;
  }

  prepareCurrentTurn(room) {
    if (room.phase !== 'playing' || room.waitingForBoard) return;
    this.clearRoomTimers(room);
    room.busy = false;
    room.busyStartedAt = 0;
    room.busyExpectedUntil = 0;
    room.itemUsedThisTurn = false;
    room.turnStartedAt = Date.now();

    const active = this.getActivePlayer(room);
    if (!active) return;

    const penalty = checkTurnPenalty(active);
    if (penalty && penalty.skipped) {
      room.busy = true;
      room.busyStartedAt = Date.now();
      room.lastEvent = {
        type: penalty.type,
        playerId: active.id,
        message: penalty.message,
      };
      this.emitRoomState(room);
      room.turnTimer = setTimeout(() => {
        try {
          room.busy = false;
          room.busyStartedAt = 0;
          this.advanceTurn(room, false);
        } catch (err) {
          console.error('[penalty:advance]', err);
          room.busy = false;
          room.busyStartedAt = 0;
        }
      }, scaledMs(1500, 40));
      return;
    } else if (penalty && !penalty.skipped) {
      room.lastEvent = {
        type: penalty.type,
        playerId: active.id,
        message: penalty.message,
      };
      this.emitRoomState(room);
    }

    if (active.isBot) {
      room.botTimer = setTimeout(() => {
        try {
          this.executeBotTurn(room, active);
        } catch (err) {
          console.error('[bot:turn]', err);
          room.busy = false;
          room.busyStartedAt = 0;
          if (room.phase === 'playing') {
            this.performRoll(room, active, { diceType: 'normal' });
          }
        }
      }, scaledMs(1000, 30));
    }
  }

  executeBotTurn(room, bot) {
    if (room.phase !== 'playing' || room.busy) return;
    const active = this.getActivePlayer(room);
    if (!active || active.id !== bot.id) return;

    const plan = chooseBotTurnAction(bot, room.players, room.mode);

    // Optional shop buy for bot using exact new item prices
    if (room.mode === 'party' && plan.buyItem && bot.items.length < MAX_ITEMS) {
      const def = ITEMS[plan.buyItem];
      if (def && bot.coins >= def.cost && !(plan.buyItem === 'escudo' && bot.items.includes('escudo'))) {
        bot.coins -= def.cost;
        bot.items.push(plan.buyItem);
        const ev = {
          type: 'shop',
          playerId: bot.id,
          item: plan.buyItem,
          message: `${bot.name} compró ${def.name} por ${def.cost} monedas.`,
        };
        room.lastEvent = ev;
        this.io.to(room.code).emit('game:event', ev);
        this.emitRoomState(room);
      }
    }

    if (plan.useItem === 'trampa') {
      room.itemUsedThisTurn = true;
      this.consumeItem(bot, 'trampa');
      const res = applyTrampa(room.players, bot.id);
      if (res) {
        room.lastEvent = res;
        this.io.to(room.code).emit('game:event', res);
        this.emitRoomState(room);
      }
      room.botTimer = setTimeout(() => {
        try {
          this.performRoll(room, bot, { diceType: plan.diceType });
        } catch (err) {
          console.error('[bot:afterTrampa]', err);
          room.busy = false;
          room.busyStartedAt = 0;
        }
      }, scaledMs(950, 35));
      return;
    }

    if (plan.useItem === 'dado_trucado') {
      room.itemUsedThisTurn = true;
      this.consumeItem(bot, 'dado_trucado');
      this.performRoll(room, bot, { forcedValue: plan.forcedValue });
      return;
    }

    if (plan.useItem === 'dado_doble') {
      room.itemUsedThisTurn = true;
      this.consumeItem(bot, 'dado_doble');
      this.performRoll(room, bot, { useDoubleDice: true, diceType: plan.diceType });
      return;
    }

    this.performRoll(room, bot, { diceType: plan.diceType });
  }

  consumeItem(player, itemId) {
    const idx = player.items.indexOf(itemId);
    if (idx === -1) return false;
    player.items.splice(idx, 1);
    return true;
  }

  buyItem(socket, { itemId } = {}) {
    const room = this.getRoomForSocket(socket);
    if (!room || room.phase !== 'playing' || room.busy || room.waitingForBoard) {
      return { ok: false, error: 'Espera tu turno.' };
    }
    if (room.mode !== 'party') return { ok: false, error: 'Solo disponible en modo Party.' };
    const active = this.getActivePlayer(room);
    if (!active || active.id !== socket.id) {
      return { ok: false, error: 'No es tu turno.' };
    }
    if (active.items.length >= MAX_ITEMS) {
      return { ok: false, error: `Ya tienes el máximo de ${MAX_ITEMS} comodines.` };
    }

    const chosenId = itemId && ITEMS[itemId] ? itemId : null;
    if (!chosenId) {
      return { ok: false, error: 'Elige un comodín de la tienda.' };
    }
    const def = ITEMS[chosenId];
    if (chosenId === 'escudo' && active.items.includes('escudo')) {
      return { ok: false, error: 'Ya llevas un Escudo.' };
    }
    if (active.coins < def.cost) {
      return { ok: false, error: `Necesitas ${def.cost} monedas para ${def.name}.` };
    }

    active.coins -= def.cost;
    active.items.push(chosenId);
    const ev = {
      type: 'shop',
      playerId: active.id,
      item: chosenId,
      message: `${active.name} compró ${def.name} por ${def.cost} monedas.`,
    };
    room.lastEvent = ev;
    this.io.to(room.code).emit('game:event', ev);
    this.emitRoomState(room);
    return { ok: true, item: chosenId };
  }

  useItem(socket, { itemId, forcedValue, diceType }) {
    const room = this.getRoomForSocket(socket);
    if (!room || room.phase !== 'playing' || room.busy || room.waitingForBoard) {
      return { ok: false, error: 'Espera a tu turno.' };
    }
    if (room.mode !== 'party') return { ok: false, error: 'Solo en modo Party.' };
    const active = this.getActivePlayer(room);
    if (!active || active.id !== socket.id) {
      return { ok: false, error: 'No es tu turno.' };
    }
    if (room.itemUsedThisTurn) {
      return { ok: false, error: 'Solo puedes usar máximo 1 comodín por turno.' };
    }
    if (!active.items.includes(itemId)) {
      return { ok: false, error: 'No tienes ese comodín.' };
    }

    if (itemId === 'escudo') {
      return { ok: false, error: 'El Escudo se activa automáticamente al caer en peligro.' };
    }

    if (itemId === 'trampa') {
      room.itemUsedThisTurn = true;
      this.consumeItem(active, 'trampa');
      const res = applyTrampa(room.players, active.id);
      if (res) {
        room.lastEvent = res;
        this.io.to(room.code).emit('game:event', res);
      }
      this.emitRoomState(room);
      return { ok: true };
    }

    if (itemId === 'dado_doble') {
      room.itemUsedThisTurn = true;
      this.consumeItem(active, 'dado_doble');
      const ev = {
        type: 'dado_doble',
        playerId: active.id,
        itemId: 'dado_doble',
        message: `¡DADO DOBLE! ${active.name} tira 2 dados este turno.`,
      };
      this.io.to(room.code).emit('game:event', ev);
      this.performRoll(room, active, { useDoubleDice: true, diceType: diceType || 'normal' });
      return { ok: true };
    }

    if (itemId === 'dado_trucado') {
      const val = Number(forcedValue);
      if (!Number.isInteger(val) || val < 1 || val > 6) {
        return { ok: false, error: 'Elige un número del 1 al 6.' };
      }
      room.itemUsedThisTurn = true;
      this.consumeItem(active, 'dado_trucado');
      const ev = {
        type: 'dado_trucado',
        playerId: active.id,
        itemId: 'dado_trucado',
        value: val,
        message: `¡DADO TRUCADO! ${active.name} eligió avanzar ${val}.`,
      };
      this.io.to(room.code).emit('game:event', ev);
      this.performRoll(room, active, { forcedValue: val });
      return { ok: true };
    }

    return { ok: false, error: 'Comodín desconocido.' };
  }

  handleRoll(socket, { diceType } = {}) {
    const room = this.getRoomForSocket(socket);
    if (!room || room.phase !== 'playing' || room.busy || room.waitingForBoard) {
      return { ok: false, error: 'No puedes tirar ahora.' };
    }
    const active = this.getActivePlayer(room);
    if (!active || active.id !== socket.id) {
      return { ok: false, error: 'No es tu turno.' };
    }
    this.performRoll(room, active, { diceType: diceType || 'normal' });
    return { ok: true };
  }

  performRoll(room, player, options) {
    room.busy = true;
    room.busyStartedAt = Date.now();
    const roll = rollDice(player, room.mode, options);
    const resolution = resolveMove(room.players, player.id, roll.total, room.mode);

    room.lastRoll = {
      playerId: player.id,
      playerName: player.name,
      ...roll,
      timestamp: Date.now(),
    };
    room.lastEvent = resolution.events[resolution.events.length - 1] || null;

    this.io.to(room.code).emit('game:rolled', {
      roll: room.lastRoll,
      resolution,
    });
    this.emitRoomState(room);

    // Include pato chain pauses (600ms each) + 220ms/step + optional special jump (Laberinto/Muerte)
    const walkCount = resolution.walkSteps?.length ?? resolution.steps.length;
    const patoCount = (resolution.walkSegments || []).filter((s) => s.kind === 'pato').length;
    const hasSpecial = Boolean(resolution.specialJump);
    const normalAnimMs =
      1400 + walkCount * 220 + patoCount * 600 + (hasSpecial ? 950 : 0) + 500;
    const animMs = scaledMs(normalAnimMs, 25);
    room.busyExpectedUntil = Date.now() + animMs;

    room.turnTimer = setTimeout(() => {
      try {
        if (resolution.winnerId) {
          room.phase = 'finished';
          room.winnerId = resolution.winnerId;
          room.medals = computeMedals(room.players);
          room.busy = false;
          room.busyStartedAt = 0;
          room.busyExpectedUntil = 0;
          this.stopWatchdog(room);
          this.emitRoomState(room);
          return;
        }

        room.busy = false;
        room.busyStartedAt = 0;
        room.busyExpectedUntil = 0;
        this.advanceTurn(room, resolution.extraTurn);
      } catch (err) {
        console.error('[performRoll:afterAnim]', err);
        room.busy = false;
        room.busyStartedAt = 0;
        room.busyExpectedUntil = 0;
        this.advanceTurn(room, false);
      }
    }, animMs);
  }

  advanceTurn(room, extraTurn) {
    if (room.phase !== 'playing') return;

    if (extraTurn) {
      this.emitRoomState(room);
      this.prepareCurrentTurn(room);
      return;
    }

    const nextIndex = (room.turnIndex + 1) % room.players.length;
    const completedRound = nextIndex === 0;

    if (completedRound && room.mode === 'party') {
      this.launchMinigame(room, null);
      return;
    }

    if (completedRound) {
      room.round += 1;
    }
    room.turnIndex = nextIndex;
    this.emitRoomState(room);
    this.prepareCurrentTurn(room);
  }

  launchMinigame(room, forcedMinigameId = null) {
    this.clearRoomTimers(room);
    room.turnIndex = 0;
    room.busy = false;
    room.busyStartedAt = 0;
    room.busyExpectedUntil = 0;
    room.minigameManager = new MinigameManager(
      room,
      () => this.emitRoomState(room),
      (results) => {
        room.minigameManager = null;
        room.round += 1;
        room.phase = 'playing';
        const top = results?.[0];
        if (top) {
          const tiedWinners = (results || []).filter((r) => r.rank === 1);
          const winnerNames = tiedWinners.map((w) => w.name).join(' y ');
          const prizeEv = {
            type: 'minigame_prize',
            playerId: top.playerId,
            message:
              tiedWinners.length > 1
                ? `¡Empate! ${winnerNames} ganaron (+${top.coinsWon} monedas)`
                : `¡${top.name} ganó el minijuego! (+${top.coinsWon} monedas · ${top.metricText})`,
          };
          room.lastEvent = prizeEv;
          this.io.to(room.code).emit('game:event', prizeEv);
        } else {
          room.lastEvent = {
            type: 'round_start',
            message: `¡Ronda ${room.round}! Turno de ${room.players[0].name}.`,
          };
        }
        this.emitRoomState(room);
        this.prepareCurrentTurn(room);
      }
    );
    room.minigameManager.start(forcedMinigameId);
  }

  handleMinigameProgress(socket, payload = {}) {
    const room = this.getRoomForSocket(socket);
    if (!room || !room.minigameManager) return;
    room.minigameManager.updateProgress(socket.id, payload);
  }

  handleMinigameSubmit(socket, payload = {}) {
    const room = this.getRoomForSocket(socket);
    if (!room || !room.minigameManager) return;
    room.minigameManager.submitScore(socket.id, payload);
  }

  leaveCurrentRoom(socket) {
    const code = this.socketToRoom.get(socket.id);
    if (!code) return;
    this.socketToRoom.delete(socket.id);
    socket.leave(code);

    const room = this.rooms.get(code);
    if (!room) return;

    const idx = room.players.findIndex((p) => p.id === socket.id);
    if (idx === -1) return;

    if (room.phase === 'lobby') {
      room.players.splice(idx, 1);
    } else {
      // In active game, convert disconnected player to a Bot so game never deadlocks
      const player = room.players[idx];
      player.connected = false;
      player.isBot = true;
      if (!player.name.endsWith('(IA)')) {
        player.name = `${player.name} (IA)`;
      }
      const active = this.getActivePlayer(room);
      if (room.phase === 'turn_order' && room.turnOrder?.status === 'rolling') {
        this.scheduleBotTurnOrderRolls(room);
      } else if (active && active.id === player.id && room.phase === 'playing' && !room.busy) {
        this.prepareCurrentTurn(room);
      }
    }

    const humansLeft = room.players.filter((p) => !p.isBot && p.connected);
    if (humansLeft.length === 0) {
      this.stopWatchdog(room);
      this.clearRoomTimers(room);
      if (room.minigameManager) room.minigameManager.clearTimers();
      this.rooms.delete(code);
      return;
    }

    if (room.hostId === socket.id) {
      room.hostId = humansLeft[0].id;
    }

    this.emitRoomState(room);
  }

  serializeRoom(room) {
    return {
      code: room.code,
      hostId: room.hostId,
      mode: room.mode,
      maxPlayers: room.maxPlayers,
      phase: room.phase,
      round: room.round,
      turnIndex: room.turnIndex,
      turnOrder: room.turnOrder,
      activePlayerId: this.getActivePlayer(room)?.id || null,
      busy: room.busy,
      itemUsedThisTurn: Boolean(room.itemUsedThisTurn),
      waitingForBoard: Boolean(room.waitingForBoard),
      lastRoll: room.lastRoll,
      lastEvent: room.lastEvent,
      winnerId: room.winnerId,
      medals: room.medals,
      players: room.players.map((p) => ({
        id: p.id,
        name: p.name,
        isBot: p.isBot,
        connected: p.connected,
        characterId: p.characterId,
        position: p.position,
        coins: p.coins,
        items: p.items,
        skipTurns: p.skipTurns,
        trappedInWell: p.trappedInWell,
        trappedInJail: p.trappedInJail,
        wellTurnsLeft: p.wellTurnsLeft,
        jailTurnsLeft: p.jailTurnsLeft,
        stats: p.stats,
      })),
      minigame: room.minigameManager ? room.minigameManager.getPublicState() : null,
    };
  }

  emitRoomState(room) {
    this.io.to(room.code).emit('room:state', this.serializeRoom(room));
  }
}
