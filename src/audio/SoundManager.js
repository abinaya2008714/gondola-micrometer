export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._windGain = null;
    this._ambienceStarted = false;
  }

  _ensureContext() {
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

  startAmbience() {
    if (this._ambienceStarted || this.muted) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.2;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;

    this._windGain = ctx.createGain();
    this._windGain.gain.value = 0.04;

    noise.connect(filter);
    filter.connect(this._windGain);
    this._windGain.connect(ctx.destination);
    noise.start();
    this._ambienceStarted = true;
  }

  setWindIntensity(windForce) {
    if (!this._windGain || !this.ctx || this.muted) return;
    const target = 0.02 + Math.min(1, Math.abs(windForce)) * 0.06;
    this._windGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.15);
  }

  _tone(freq, duration, type = 'sine', volume = 0.08) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  playDialTick() {
    this._tone(880, 0.025, 'triangle', 0.04);
  }

  playSwitchToggle() {
    this._tone(320, 0.05, 'square', 0.05);
  }

  playMarbleBounce() {
    this._tone(640, 0.04, 'sine', 0.035);
  }

  playCalibrationSuccess() {
    this._tone(523.25, 0.12, 'sine', 0.08);
    setTimeout(() => this._tone(659.25, 0.18, 'sine', 0.08), 80);
  }

  playLevelComplete() {
    this._tone(523.25, 0.12, 'sine', 0.08);
    setTimeout(() => this._tone(659.25, 0.12, 'sine', 0.08), 90);
    setTimeout(() => this._tone(783.99, 0.25, 'sine', 0.09), 180);
  }
}
