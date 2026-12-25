const SFX_MUTE_KEY = 'la_oca_party_sfx_muted';
const MUSIC_MUTE_KEY = 'la_oca_party_music_muted';

// Festive Mexican marimba-inspired melodies (Hz, 0 = rest)
const BOARD_MELODY = [
  523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 523.25,
  440.0, 0, 523.25, 659.25, 587.33, 0, 0, 0,
  587.33, 0, 698.46, 880.0, 783.99, 0, 659.25, 587.33,
  523.25, 659.25, 587.33, 493.88, 523.25, 0, 0, 0,
];
const BOARD_BASS = [
  261.63, 0, 196.0, 0, 261.63, 0, 196.0, 0,
  220.0, 0, 164.81, 0, 220.0, 0, 196.0, 0,
  293.66, 0, 220.0, 0, 246.94, 0, 196.0, 0,
  261.63, 0, 196.0, 0, 261.63, 0, 0, 0,
];

const MINIGAME_MELODY = [
  523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 783.99, 0,
  698.46, 880.0, 1046.5, 880.0, 698.46, 587.33, 659.25, 0,
  587.33, 739.99, 880.0, 1174.66, 880.0, 739.99, 783.99, 0,
  1046.5, 880.0, 783.99, 659.25, 523.25, 659.25, 523.25, 0,
];
const MINIGAME_BASS = [
  261.63, 0, 261.63, 0, 329.63, 0, 261.63, 0,
  293.66, 0, 293.66, 0, 349.23, 0, 293.66, 0,
  293.66, 0, 293.66, 0, 392.0, 0, 293.66, 0,
  261.63, 0, 196.0, 0, 261.63, 0, 196.0, 0,
];

class RetroSoundEngine {
  constructor() {
    this.ctx = null;
    this.unlocked = false;
    this.sfxMuted = false;
    this.musicMuted = false;
    this.track = 'board';
    this.stepIdx = 0;
    this.musicTimer = null;

    try {
      this.sfxMuted = localStorage.getItem(SFX_MUTE_KEY) === '1';
      this.musicMuted = localStorage.getItem(MUSIC_MUTE_KEY) === '1';
    } catch {
      this.sfxMuted = false;
      this.musicMuted = false;
    }
  }

  ensureContext() {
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

  /** Must be triggered from first user pointer/key gesture on mobile browsers. */
  unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.unlocked = true;
    if (!this.musicMuted && !this.musicTimer) {
      this.startMusicLoop();
    }
  }

  isMuted() {
    return this.sfxMuted;
  }

  isSfxMuted() {
    return this.sfxMuted;
  }

  isMusicMuted() {
    return this.musicMuted;
  }

  toggleMute() {
    return this.toggleSfx();
  }

  toggleSfx() {
    this.sfxMuted = !this.sfxMuted;
    try {
      localStorage.setItem(SFX_MUTE_KEY, this.sfxMuted ? '1' : '0');
    } catch {
      // ignore
    }
    if (!this.sfxMuted) {
      this.unlock();
      this.playClick();
    }
    return this.sfxMuted;
  }

  toggleMusic() {
    this.musicMuted = !this.musicMuted;
    try {
      localStorage.setItem(MUSIC_MUTE_KEY, this.musicMuted ? '1' : '0');
    } catch {
      // ignore
    }
    if (this.musicMuted) {
      this.stopMusicLoop();
    } else {
      this.unlock();
      this.startMusicLoop();
    }
    return this.musicMuted;
  }

  setMusicTrack(track) {
    if (this.track === track) return;
    this.track = track === 'minigame' ? 'minigame' : 'board';
    this.stepIdx = 0;
    if (this.musicTimer) {
      this.stopMusicLoop();
      if (!this.musicMuted && this.unlocked) {
        this.startMusicLoop();
      }
    }
  }

  startMusicLoop() {
    if (this.musicTimer || this.musicMuted) return;
    const isMg = this.track === 'minigame';
    const intervalMs = isMg ? 175 : 270;

    const tick = () => {
      if (this.musicMuted || !this.ctx || this.ctx.state !== 'running') return;
      const mel = isMg ? MINIGAME_MELODY : BOARD_MELODY;
      const bass = isMg ? MINIGAME_BASS : BOARD_BASS;
      const i = this.stepIdx % mel.length;
      this.stepIdx = (this.stepIdx + 1) % mel.length;

      const mFreq = mel[i];
      if (mFreq > 0) {
        // Warm woody marimba-style tone
        this.rawTone(
          mFreq,
          isMg ? 0.14 : 0.21,
          isMg ? 'triangle' : 'sine',
          isMg ? 0.036 : 0.032
        );
        if (isMg) {
          this.rawTone(mFreq * 2, 0.06, 'square', 0.008);
        }
      }
      const bFreq = bass[i];
      if (bFreq > 0) {
        this.rawTone(bFreq, isMg ? 0.16 : 0.24, 'triangle', isMg ? 0.026 : 0.022);
      }
    };

    this.musicTimer = setInterval(tick, intervalMs);
  }

  stopMusicLoop() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  rawTone(freq, duration = 0.1, type = 'sine', gainVal = 0.03) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  tone(freq, duration = 0.09, type = 'square', gainVal = 0.08, delay = 0, endFreq = null) {
    if (this.sfxMuted) return;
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
