const MUTE_KEY = 'la_oca_party_muted';

class RetroSoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    if (!this.muted) {
      this.playClick();
    }
    return this.muted;
  }

  tone(freq, duration = 0.09, type = 'square', gainVal = 0.08, delay = 0, endFreq = null) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.tone(520, 0.05, 'square', 0.06, 0, 680);
  }

  playDiceRoll() {
    for (let i = 0; i < 6; i++) {
      this.tone(240 + (i % 3) * 90 + Math.random() * 60, 0.045, 'square', 0.05, i * 0.055);
    }
  }

  playStep() {
    this.tone(360, 0.055, 'triangle', 0.09, 0, 480);
  }

  playOca() {
    this.tone(523, 0.09, 'square', 0.07, 0);
    this.tone(659, 0.09, 'square', 0.07, 0.09);
    this.tone(784, 0.14, 'square', 0.08, 0.18);
  }

  playBridge() {
    this.tone(330, 0.1, 'triangle', 0.09, 0, 660);
    this.tone(440, 0.14, 'triangle', 0.09, 0.12, 880);
  }

  playBadSquare() {
    this.tone(320, 0.14, 'sawtooth', 0.07, 0, 210);
    this.tone(220, 0.22, 'sawtooth', 0.07, 0.13, 120);
  }

  playDeath() {
    const notes = [440, 392, 349, 261];
    notes.forEach((n, i) => {
      this.tone(n, 0.14, 'sawtooth', 0.07, i * 0.12, n * 0.85);
    });
  }

  playSwap() {
    this.tone(580, 0.08, 'square', 0.06, 0, 320);
    this.tone(320, 0.1, 'square', 0.06, 0.08, 620);
  }

  playShield() {
    this.tone(523, 0.08, 'triangle', 0.09, 0);
    this.tone(784, 0.08, 'triangle', 0.09, 0.08);
    this.tone(1046, 0.18, 'triangle', 0.09, 0.16);
  }

  playCoin() {
    this.tone(988, 0.07, 'square', 0.06, 0);
    this.tone(1319, 0.16, 'square', 0.07, 0.07);
  }

  playCountdownTick() {
    this.tone(440, 0.08, 'square', 0.06);
  }

  playGoSignal() {
    this.tone(880, 0.18, 'square', 0.09, 0, 1175);
  }

  playSuccess() {
    this.tone(523, 0.07, 'square', 0.06, 0);
    this.tone(784, 0.11, 'square', 0.07, 0.07);
  }

  playError() {
    this.tone(190, 0.16, 'sawtooth', 0.08, 0, 130);
  }

  playWinFanfare() {
    const seq = [
      [523, 0.12, 0],
      [659, 0.12, 0.12],
      [784, 0.12, 0.24],
      [1046, 0.35, 0.36],
      [784, 0.14, 0.56],
      [1046, 0.45, 0.72],
    ];
    for (const [f, d, delay] of seq) {
      this.tone(f, d, 'square', 0.07, delay);
    }
  }
}

export const sound = new RetroSoundEngine();
