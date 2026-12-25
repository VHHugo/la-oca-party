import { MINIGAMES, MINIGAME_MAP } from './constants.js';
import { grantRandomItem, randomInt } from './gameEngine.js';

const FAST_TEST = process.env.FAST_TEST === '1';

function scaledMs(normalMs, fastMs = 35) {
  return FAST_TEST ? fastMs : normalMs;
}

function pickRandomMinigame(lastId) {
  const candidates = MINIGAMES.filter((m) => m.id !== lastId);
  return candidates[randomInt(0, candidates.length - 1)] || MINIGAMES[0];
}

function generatePayload(minigameId, players) {
  switch (minigameId) {
    case 'duelo_oeste': {
      return {
        goDelayMs: randomInt(2600, 5600),
        rounds: 1,
      };
    }
    case 'simon_bandera': {
      const prompts = [];
      for (let i = 0; i < 12; i++) {
        const isFake = i >= 2 && Math.random() < 0.34;
        const target = Math.random() < 0.5 ? 'red' : 'blue';
        prompts.push({
          id: i,
          color: target,
          isFake,
          displayMs: Math.max(700, 1250 - i * 40),
          label: isFake
            ? target === 'red'
              ? '¡NO ROJO!'
              : '¡NO AZUL!'
            : target === 'red'
              ? '¡ROJO!'
              : '¡AZUL!',
        });
      }
      return { prompts };
    }
    case 'salta_cuerda': {
      return {
        baseSpeed: 1.0,
        maxSpeed: 2.35,
      };
    }
    case 'infla_pinata': {
      return {
        targetTaps: 42,
      };
    }
    case 'lluvia_nopales': {
      const spawns = [];
      let t = 500;
      for (let i = 0; i < 70; i++) {
        spawns.push({
          t,
          x: 0.08 + Math.random() * 0.84,
          size: 0.08 + Math.random() * 0.045,
          speed: 0.36 + (i / 70) * 0.34 + Math.random() * 0.08,
        });
        t += Math.max(210, 470 - i * 4);
      }
      return { spawns };
    }
    case 'corta_figura': {
      const shape = Math.random() < 0.5 ? 'star' : 'oca';
      return { shape };
    }
    case 'bumper_arena': {
      const slots = players.map((p, i) => {
        const angle = (i / Math.max(1, players.length)) * Math.PI * 2 - Math.PI / 2;
        return {
          playerId: p.id,
          x: 0.5 + Math.cos(angle) * 0.24,
          y: 0.5 + Math.sin(angle) * 0.24,
        };
      });
      return { slots };
    }
    case 'memoria_loteria': {
      const sequence = Array.from({ length: 10 }, () => randomInt(0, 3));
      return { sequence };
    }
    case 'atrapa_oca': {
      const spawns = [];
      let t = 350;
      for (let i = 0; i < 28; i++) {
        const isSkull = i > 1 && Math.random() < 0.3;
        spawns.push({
          id: i,
          t,
          cell: randomInt(0, 8),
          kind: isSkull ? 'skull' : 'oca',
          lifeMs: Math.max(700, 1250 - i * 18),
        });
        t += Math.max(390, 620 - i * 7);
      }
      return { spawns };
    }
    case 'cuenta_exacta': {
      const ocaCount = randomInt(7, 15);
      const decoyCount = randomInt(8, 16);
      const sprites = [];
      for (let i = 0; i < ocaCount; i++) {
        sprites.push({
          id: `o-${i}`,
          kind: 'oca',
          x: 0.1 + Math.random() * 0.8,
          y: 0.14 + Math.random() * 0.72,
          vx: (Math.random() - 0.5) * 0.18,
          vy: (Math.random() - 0.5) * 0.14,
          delayMs: randomInt(0, 1600),
        });
      }
      const decoys = ['nopal', 'skull', 'star'];
      for (let i = 0; i < decoyCount; i++) {
        sprites.push({
          id: `d-${i}`,
          kind: decoys[randomInt(0, decoys.length - 1)],
          x: 0.1 + Math.random() * 0.8,
          y: 0.14 + Math.random() * 0.72,
          vx: (Math.random() - 0.5) * 0.22,
          vy: (Math.random() - 0.5) * 0.18,
          delayMs: randomInt(0, 1600),
        });
      }
      return {
        sprites,
        ocaCount,
        showMs: 7500,
      };
    }
    default:
      return {};
  }
}

function generateBotScore(minigameId, payload) {
  switch (minigameId) {
    case 'duelo_oeste': {
      // Slightly varied human-like reaction time (lower ms -> higher score)
      if (Math.random() < 0.1) return Math.round(100 + Math.random() * 80); // false start sim
      const reactionMs = randomInt(260, 720);
      return Math.max(200, Math.round(1200 - reactionMs));
    }
    case 'simon_bandera':
      return randomInt(30, 110);
    case 'salta_cuerda':
      return randomInt(25, 95);
    case 'infla_pinata':
      return Math.min(payload.targetTaps || 42, randomInt(24, 42));
    case 'lluvia_nopales':
      return randomInt(45, 190);
    case 'corta_figura':
      return randomInt(48, 86);
    case 'bumper_arena':
      return randomInt(25, 95);
    case 'memoria_loteria':
      return randomInt(25, 90);
    case 'atrapa_oca':
      return randomInt(40, 160);
    case 'cuenta_exacta': {
      const err = randomInt(0, 3);
      return Math.max(0, 100 - err * 25);
    }
    default:
      return randomInt(10, 100);
  }
}

export class MinigameManager {
  constructor(room, emitState, onComplete) {
    this.room = room;
    this.emitState = emitState;
    this.onComplete = onComplete;
    this.timers = [];
    this.state = null;
  }

  clearTimers() {
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
  }

  start(forcedMinigameId = null) {
    this.clearTimers();
    const minigame =
      (forcedMinigameId && MINIGAME_MAP[forcedMinigameId]) ||
      pickRandomMinigame(this.room.lastMinigameId);
    this.room.lastMinigameId = minigame.id;
    const payload = generatePayload(minigame.id, this.room.players);

    const scores = {};
    const submitted = {};
    for (const p of this.room.players) {
      scores[p.id] = 0;
      submitted[p.id] = false;
    }

    this.state = {
      phase: 'roulette',
      minigame,
      payload,
      startedAt: null,
      endsAt: null,
      scores,
      submitted,
      results: null,
      meta: {},
      rouletteOrder: MINIGAMES.map((m) => ({ id: m.id, name: m.name, category: m.category })),
    };

    this.room.phase = 'minigame';
    this.emitState();

    const rouletteMs = scaledMs(3200, 35);
    const introMs = scaledMs(2600, 35);
    const playMs = scaledMs(minigame.durationMs, 260);

    // Roulette -> Intro
    this.timers.push(
      setTimeout(() => {
        try {
          if (!this.state) return;
          this.state.phase = 'intro';
          this.state.introEndsAt = Date.now() + introMs;
          this.emitState();

          // Intro -> Playing
          this.timers.push(
            setTimeout(() => {
              try {
                if (!this.state) return;
                const now = Date.now();
                this.state.phase = 'playing';
                this.state.startedAt = now;
                this.state.endsAt = now + playMs;
                this.emitState();

                // Schedule Bot progress & submissions
                this.scheduleBots(minigame, payload, playMs);

                // Playing -> Results
                this.timers.push(
                  setTimeout(() => {
                    try {
                      this.finish();
                    } catch (err) {
                      console.error('[minigame:finish]', err);
                    }
                  }, playMs + scaledMs(400, 60))
                );
              } catch (err) {
                console.error('[minigame:startPlaying]', err);
              }
            }, introMs)
          );
        } catch (err) {
          console.error('[minigame:intro]', err);
        }
      }, rouletteMs)
    );
  }

  scheduleBots(minigame, payload, playMs = minigame.durationMs) {
    const bots = this.room.players.filter((p) => p.isBot);
    for (const bot of bots) {
      const targetScore = generateBotScore(minigame.id, payload);
      const midDelay = FAST_TEST
        ? 45
        : Math.max(2500, Math.floor(playMs * 0.45) + randomInt(-800, 800));
      const finalDelay = FAST_TEST
        ? 110 + randomInt(0, 60)
        : Math.max(
            midDelay + 600,
            Math.floor(playMs * 0.85) + randomInt(-1200, 800)
          );

      if (minigame.id !== 'duelo_oeste' && minigame.id !== 'cuenta_exacta') {
        this.timers.push(
          setTimeout(() => {
            try {
              if (!this.state || this.state.phase !== 'playing') return;
              this.state.scores[bot.id] = Math.round(targetScore * 0.48);
              this.emitState();
            } catch (err) {
              console.error('[minigame:botProgress]', err);
            }
          }, midDelay)
        );
      }

      this.timers.push(
        setTimeout(() => {
          try {
            if (!this.state || this.state.phase !== 'playing') return;
            this.submitScore(bot.id, targetScore);
          } catch (err) {
            console.error('[minigame:botSubmit]', err);
          }
        }, Math.min(Math.max(60, playMs - (FAST_TEST ? 30 : 400)), finalDelay))
      );
    }
  }

  handlePlayerRejoin(oldId, newId) {
    if (!this.state) return;
    if (oldId in this.state.scores) {
      this.state.scores[newId] = this.state.scores[oldId];
      delete this.state.scores[oldId];
    }
    if (oldId in this.state.submitted) {
      this.state.submitted[newId] = this.state.submitted[oldId];
      delete this.state.submitted[oldId];
    }
    if (this.state.meta && oldId in this.state.meta) {
      this.state.meta[newId] = this.state.meta[oldId];
      delete this.state.meta[oldId];
    }
    if (Array.isArray(this.state.results)) {
      for (const r of this.state.results) {
        if (r.playerId === oldId) r.playerId = newId;
      }
    }
  }

  updateProgress(playerId, score) {
    if (!this.state || this.state.phase !== 'playing') return;
    if (!(playerId in this.state.scores)) return;
    if (this.state.submitted[playerId]) return;
    const numeric = Number(score);
    if (!Number.isFinite(numeric)) return;
    this.state.scores[playerId] = Math.max(0, Math.round(numeric * 10) / 10);
    this.emitState();
  }

  submitScore(playerId, score, meta = {}) {
    if (!this.state || this.state.phase !== 'playing') return;
    if (!(playerId in this.state.scores)) return;
    if (this.state.submitted[playerId]) return;
    const numeric = Number(score);
    this.state.scores[playerId] = Number.isFinite(numeric) ? Math.max(0, Math.round(numeric * 10) / 10) : 0;
    this.state.submitted[playerId] = true;
    if (meta && Object.keys(meta).length > 0) {
      this.state.meta = this.state.meta || {};
      this.state.meta[playerId] = meta;
    }
    this.emitState();

    // If everyone submitted early, finish promptly
    const allDone = this.room.players.every((p) => this.state.submitted[p.id]);
    if (allDone) {
      this.clearTimers();
      this.timers.push(
        setTimeout(() => {
          try {
            this.finish();
          } catch (err) {
            console.error('[minigame:earlyFinish]', err);
          }
        }, scaledMs(650, 30))
      );
    }
  }

  finish() {
    if (!this.state || this.state.phase === 'results') return;
    this.clearTimers();
    this.state.phase = 'results';

    const ranked = [...this.room.players]
      .map((p) => ({
        playerId: p.id,
        name: p.name,
        characterId: p.characterId,
        isBot: p.isBot,
        score: this.state.scores[p.id] ?? 0,
      }))
      .sort((a, b) => b.score - a.score);

    const coinTable = [10, 6, 3, 1];
    const results = ranked.map((entry, idx) => {
      const player = this.room.players.find((p) => p.id === entry.playerId);
      const coinsWon = coinTable[idx] ?? 1;
      let itemWon = null;
      if (player) {
        player.coins += coinsWon;
        player.stats.totalCoinsEarned += coinsWon;
        if (idx === 0) {
          player.stats.minigameWins += 1;
          itemWon = grantRandomItem(player);
        }
      }
      return {
        ...entry,
        rank: idx + 1,
        coinsWon,
        itemWon,
      };
    });

    this.state.results = results;
    this.emitState();

    // Return to board after showing results
    this.timers.push(
      setTimeout(() => {
        try {
          this.state = null;
          this.onComplete(results);
        } catch (err) {
          console.error('[minigame:onComplete]', err);
        }
      }, scaledMs(4600, 40))
    );
  }

  getPublicState() {
    if (!this.state) return null;
    return {
      phase: this.state.phase,
      minigame: this.state.minigame,
      payload: this.state.payload,
      startedAt: this.state.startedAt,
      endsAt: this.state.endsAt,
      introEndsAt: this.state.introEndsAt || null,
      scores: this.state.scores,
      submitted: this.state.submitted,
      results: this.state.results,
      rouletteOrder: this.state.rouletteOrder,
    };
  }
}
