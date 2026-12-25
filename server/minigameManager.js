import { MINIGAMES, MINIGAME_MAP } from './constants.js';
import { randomInt } from './gameEngine.js';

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
    case 'duelo_oeste':
      return { goDelayMs: randomInt(2600, 5600) };
    case 'simon_bandera': {
      const prompts = [];
      for (let i = 0; i < 12; i++) {
        const isFake = i >= 2 && Math.random() < 0.34;
        const target = Math.random() < 0.5 ? 'red' : 'blue';
        prompts.push({
          id: i,
          color: target,
          isFake,
          displayMs: Math.max(780, 1300 - i * 35),
          label: isFake
            ? target === 'red'
              ? '¡FINTA ROJO!'
              : '¡FINTA AZUL!'
            : target === 'red'
              ? '¡ROJO!'
              : '¡AZUL!',
        });
      }
      return { prompts };
    }
    case 'salta_cuerda':
      return { baseSpeed: 1.0, maxSpeed: 2.35 };
    case 'infla_pinata':
      return { targetTaps: 42 };
    case 'lluvia_nopales': {
      const spawns = [];
      let t = 500;
      for (let i = 0; i < 70; i++) {
        spawns.push({
          t,
          x: 0.08 + Math.random() * 0.84,
          size: 0.08 + Math.random() * 0.045,
          speed: 0.34 + (i / 70) * 0.32 + Math.random() * 0.08,
        });
        t += Math.max(240, 490 - i * 3.5);
      }
      return { spawns };
    }
    case 'corta_figura':
      return { shape: Math.random() < 0.5 ? 'star' : 'oca' };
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
    case 'memoria_loteria':
      return { sequence: Array.from({ length: 10 }, () => randomInt(0, 3)) };
    case 'atrapa_oca': {
      const spawns = [];
      let t = 350;
      for (let i = 0; i < 26; i++) {
        const isSkull = i > 1 && Math.random() < 0.3;
        spawns.push({
          id: i,
          t,
          cell: randomInt(0, 8),
          kind: isSkull ? 'skull' : 'oca',
          lifeMs: Math.max(780, 1300 - i * 16),
        });
        t += Math.max(430, 650 - i * 6);
      }
      return { spawns };
    }
    case 'cuenta_exacta': {
      const ocaCount = randomInt(6, 13);
      const decoyCount = randomInt(7, 14);
      const sprites = [];
      for (let i = 0; i < ocaCount; i++) {
        sprites.push({
          id: `o-${i}`,
          kind: 'oca',
          x: 0.1 + Math.random() * 0.8,
          y: 0.14 + Math.random() * 0.72,
          vx: (Math.random() - 0.5) * 0.16,
          vy: (Math.random() - 0.5) * 0.12,
        });
      }
      const decoys = ['nopal', 'skull', 'star'];
      for (let i = 0; i < decoyCount; i++) {
        sprites.push({
          id: `d-${i}`,
          kind: decoys[randomInt(0, decoys.length - 1)],
          x: 0.1 + Math.random() * 0.8,
          y: 0.14 + Math.random() * 0.72,
          vx: (Math.random() - 0.5) * 0.2,
          vy: (Math.random() - 0.5) * 0.16,
        });
      }
      return { sprites, ocaCount, showMs: 7500 };
    }
    default:
      return {};
  }
}

/**
 * Generates fair, humanized Bot outcomes with 350ms-750ms reaction delays
 * and realistic error probabilities so humans can beat them fairly.
 */
function generateBotPlan(minigameId, payload) {
  switch (minigameId) {
    case 'duelo_oeste': {
      const early = Math.random() < 0.16;
      if (early) {
        return {
          score: 0,
          metricText: '¡Se adelantó!',
          early: true,
        };
      }
      const reactionMs = randomInt(380, 740);
      return {
        score: Math.max(100, 1500 - reactionMs),
        metricText: `${reactionMs} ms`,
        reactionMs,
      };
    }
    case 'simon_bandera': {
      const correct = randomInt(3, 8);
      return { score: correct, metricText: `${correct} aciertos`, progress: correct / 12 };
    }
    case 'salta_cuerda': {
      const jumps = randomInt(2, 7);
      return { score: jumps, metricText: `${jumps} saltos`, progress: jumps / 10 };
    }
    case 'infla_pinata': {
      const target = payload.targetTaps || 42;
      // Human-like 2.6 - 4.2 taps/sec -> ~26..42 taps in 15s (some bots finish, some don't)
      const taps = Math.min(target, randomInt(24, target));
      return { score: taps, metricText: `${taps} toques`, progress: taps / target };
    }
    case 'lluvia_nopales': {
      const hits = randomInt(1, 5);
      const survived = Number((randomInt(70, 175) / 10).toFixed(1));
      const score = Math.max(0, Math.round(survived * 10 - hits * 15));
      return { score, metricText: `${survived}s (${hits} golpes)`, progress: survived / 20 };
    }
    case 'corta_figura': {
      const acc = Number((randomInt(420, 790) / 10).toFixed(1));
      return { score: acc, metricText: `${acc}%`, progress: acc / 100 };
    }
    case 'bumper_arena': {
      const score = randomInt(20, 75);
      return { score, metricText: `${score} pts`, progress: score / 100 };
    }
    case 'memoria_loteria': {
      // Realistic human mistake around 3-6 steps
      const steps = randomInt(2, 6);
      return { score: steps, metricText: `${steps} pasos`, progress: steps / 10 };
    }
    case 'atrapa_oca': {
      const ocas = randomInt(5, 11);
      const skulls = Math.random() < 0.55 ? randomInt(1, 2) : 0;
      const score = Math.max(0, ocas * 10 - skulls * 15);
      return { score, metricText: `${score} pts (${ocas} ocas)`, progress: Math.min(1, score / 140) };
    }
    case 'cuenta_exacta': {
      const err = randomInt(0, 4);
      const score = Math.max(0, 100 - err * 25);
      return {
        score,
        metricText: err === 0 ? '¡Exacto! (100 pts)' : `Dif. ${err} (${score} pts)`,
        progress: score / 100,
      };
    }
    default:
      return { score: randomInt(10, 60), metricText: '0 pts', progress: 0.5 };
  }
}

function defaultMetric(score, unit) {
  return `${score} ${unit || 'pts'}`;
}

export class MinigameManager {
  constructor(room, emitState, onComplete) {
    this.room = room;
    this.emitState = emitState;
    this.onComplete = onComplete;
    this.timers = [];
    this.state = null;
    this.lastEmitAt = 0;
    this.emitPending = null;
  }

  clearTimers() {
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    if (this.emitPending) {
      clearTimeout(this.emitPending);
      this.emitPending = null;
    }
  }

  emitThrottled(force = false) {
    if (force || FAST_TEST) {
      if (this.emitPending) {
        clearTimeout(this.emitPending);
        this.emitPending = null;
      }
      this.lastEmitAt = Date.now();
      this.emitState();
      return;
    }
    const now = Date.now();
    if (now - this.lastEmitAt >= 90) {
      this.lastEmitAt = now;
      this.emitState();
    } else if (!this.emitPending) {
      this.emitPending = setTimeout(() => {
        this.emitPending = null;
        this.lastEmitAt = Date.now();
        this.emitState();
      }, 95);
    }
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
    const live = {};
    this.room.players.forEach((p, idx) => {
      scores[p.id] = 0;
      submitted[p.id] = false;
      const angle = (idx / Math.max(1, this.room.players.length)) * Math.PI * 2 - Math.PI / 2;
      live[p.id] = {
        score: 0,
        metricText: defaultMetric(0, minigame.unit),
        progress: 0,
        x: minigame.id === 'bumper_arena' ? 0.5 + Math.cos(angle) * 0.24 : 0.2 + idx * 0.2,
        y: minigame.id === 'bumper_arena' ? 0.5 + Math.sin(angle) * 0.24 : 0.84,
        alive: true,
        done: false,
      };
    });

    this.state = {
      phase: 'roulette',
      minigame,
      payload,
      startedAt: null,
      endsAt: null,
      scores,
      submitted,
      live,
      results: null,
      meta: {},
      rouletteOrder: MINIGAMES.map((m) => ({
        id: m.id,
        name: m.name,
        category: m.category,
      })),
    };

    this.room.phase = 'minigame';
    this.emitThrottled(true);

    const rouletteMs = scaledMs(2800, 35);
    const introMs = scaledMs(4000, 35); // Clear 4s instructions + 3-2-1-YA!
    const playMs = scaledMs(minigame.durationMs, 260);

    this.timers.push(
      setTimeout(() => {
        try {
          if (!this.state) return;
          this.state.phase = 'intro';
          this.state.introEndsAt = Date.now() + introMs;
          this.emitThrottled(true);

          this.timers.push(
            setTimeout(() => {
              try {
                if (!this.state) return;
                const now = Date.now();
                this.state.phase = 'playing';
                this.state.startedAt = now;
                this.state.endsAt = now + playMs;
                this.emitThrottled(true);

                this.scheduleBots(minigame, payload, playMs);

                // Give a brief grace window after timer ends so clients submit final scores cleanly
                this.timers.push(
                  setTimeout(() => {
                    try {
                      this.finish();
                    } catch (err) {
                      console.error('[minigame:finish]', err);
                    }
                  }, playMs + scaledMs(900, 60))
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

  scheduleBots(minigame, payload, playMs) {
    const bots = this.room.players.filter((p) => p.isBot);
    for (const bot of bots) {
      const plan = generateBotPlan(minigame.id, payload);
      const ticks = FAST_TEST ? 1 : 5;

      if (minigame.id !== 'duelo_oeste' && minigame.id !== 'cuenta_exacta') {
        for (let t = 1; t <= ticks; t++) {
          const delay = Math.floor((playMs * 0.85 * t) / (ticks + 1));
          this.timers.push(
            setTimeout(() => {
              try {
                if (!this.state || this.state.phase !== 'playing') return;
                if (this.state.submitted[bot.id]) return;
                const frac = t / (ticks + 1);
                const partial = Math.round(plan.score * frac * 10) / 10;
                const angle = Date.now() / 600 + bot.id.length;
                this.updateProgress(bot.id, {
                  score: partial,
                  progress: Math.min(0.95, (plan.progress || 0.5) * frac),
                  metricText: `${partial} ${minigame.unit}`,
                  x:
                    minigame.id === 'lluvia_nopales'
                      ? Math.max(0.1, Math.min(0.9, 0.5 + Math.sin(angle) * 0.34))
                      : 0.5 + Math.cos(angle) * 0.24,
                  y:
                    minigame.id === 'bumper_arena'
                      ? 0.5 + Math.sin(angle) * 0.24
                      : 0.84,
                  alive: true,
                });
              } catch (err) {
                console.error('[minigame:botTick]', err);
              }
            }, delay)
          );
        }
      }

      const finalDelay =
        minigame.id === 'duelo_oeste'
          ? FAST_TEST
            ? 80
            : Math.min(playMs - 400, (payload.goDelayMs || 3500) + (plan.early ? -450 : plan.reactionMs))
          : FAST_TEST
            ? 120 + randomInt(0, 50)
            : Math.min(playMs - 450, Math.floor(playMs * 0.86) + randomInt(-900, 600));

      this.timers.push(
        setTimeout(() => {
          try {
            if (!this.state || this.state.phase !== 'playing') return;
            this.submitScore(bot.id, {
              score: plan.score,
              metricText: plan.metricText,
            });
          } catch (err) {
            console.error('[minigame:botSubmit]', err);
          }
        }, Math.max(50, finalDelay))
      );
    }
  }

  handlePlayerRejoin(oldId, newId) {
    if (!this.state) return;
    for (const mapName of ['scores', 'submitted', 'live', 'meta']) {
      if (this.state[mapName] && oldId in this.state[mapName]) {
        this.state[mapName][newId] = this.state[mapName][oldId];
        delete this.state[mapName][oldId];
      }
    }
    if (Array.isArray(this.state.results)) {
      for (const r of this.state.results) {
        if (r.playerId === oldId) r.playerId = newId;
      }
    }
  }

  updateProgress(playerId, data = {}) {
    if (!this.state || this.state.phase !== 'playing') return;
    if (!(playerId in this.state.scores)) return;
    if (this.state.submitted[playerId]) return;

    const numeric = Number(data.score);
    const val = Number.isFinite(numeric) ? Math.max(0, Math.round(numeric * 100) / 100) : this.state.scores[playerId];
    this.state.scores[playerId] = val;

    const prev = this.state.live[playerId] || {};
    this.state.live[playerId] = {
      score: val,
      metricText:
        typeof data.metricText === 'string' && data.metricText.trim()
          ? data.metricText.slice(0, 32)
          : defaultMetric(val, this.state.minigame.unit),
      progress: Number.isFinite(Number(data.progress))
        ? Math.max(0, Math.min(1, Number(data.progress)))
        : prev.progress || 0,
      x: Number.isFinite(Number(data.x)) ? Math.max(0, Math.min(1, Number(data.x))) : prev.x,
      y: Number.isFinite(Number(data.y)) ? Math.max(0, Math.min(1, Number(data.y))) : prev.y,
      alive: typeof data.alive === 'boolean' ? data.alive : prev.alive ?? true,
      done: false,
    };
    this.emitThrottled(false);
  }

  submitScore(playerId, data = {}) {
    if (!this.state || this.state.phase !== 'playing') return;
    if (!(playerId in this.state.scores)) return;
    if (this.state.submitted[playerId]) return;

    const numeric = Number(data.score);
    const val = Number.isFinite(numeric) ? Math.max(0, Math.round(numeric * 100) / 100) : 0;
    this.state.scores[playerId] = val;
    this.state.submitted[playerId] = true;

    const prev = this.state.live[playerId] || {};
    this.state.live[playerId] = {
      ...prev,
      score: val,
      metricText:
        typeof data.metricText === 'string' && data.metricText.trim()
          ? data.metricText.slice(0, 32)
          : defaultMetric(val, this.state.minigame.unit),
      progress: Math.max(prev.progress || 0, data.progress ?? 1),
      done: true,
    };
    if (data.meta && typeof data.meta === 'object') {
      this.state.meta[playerId] = data.meta;
    }

    this.emitThrottled(true);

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
        }, scaledMs(750, 30))
      );
    }
  }

  finish() {
    if (!this.state || this.state.phase === 'results') return;
    this.clearTimers();
    this.state.phase = 'results';

    const unit = this.state.minigame.unit;
    const ranked = [...this.room.players]
      .map((p) => {
        const sc = this.state.scores[p.id] ?? 0;
        const lv = this.state.live[p.id] || {};
        return {
          playerId: p.id,
          name: p.name,
          characterId: p.characterId,
          isBot: p.isBot,
          score: sc,
          metricText: lv.metricText || defaultMetric(sc, unit),
        };
      })
      .sort((a, b) => b.score - a.score);

    // Competition ranking with explicit tie detection (1°, 1°, 3°)
    const scoreCounts = {};
    for (const r of ranked) {
      scoreCounts[r.score] = (scoreCounts[r.score] || 0) + 1;
    }

    // Rebalanced coin rewards: 1st = +3, 2nd = +1, 3rd/4th = 0 (NO free random items!)
    const coinByRank = { 1: 3, 2: 1 };
    let prevScore = null;
    let prevRank = 0;

    const results = ranked.map((entry, idx) => {
      const rank = prevScore !== null && entry.score === prevScore ? prevRank : idx + 1;
      prevScore = entry.score;
      prevRank = rank;
      const tied = scoreCounts[entry.score] > 1;
      const coinsWon = coinByRank[rank] ?? 0;

      const player = this.room.players.find((p) => p.id === entry.playerId);
      if (player) {
        player.coins += coinsWon;
        player.stats.totalCoinsEarned += coinsWon;
        if (rank === 1) {
          player.stats.minigameWins += 1;
        }
      }

      return {
        ...entry,
        rank,
        tied,
        coinsWon,
        itemWon: null,
      };
    });

    this.state.results = results;
    this.emitThrottled(true);

    this.timers.push(
      setTimeout(() => {
        try {
          this.state = null;
          this.onComplete(results);
        } catch (err) {
          console.error('[minigame:onComplete]', err);
        }
      }, scaledMs(4800, 40))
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
      live: this.state.live,
      results: this.state.results,
      rouletteOrder: this.state.rouletteOrder,
    };
  }
}
