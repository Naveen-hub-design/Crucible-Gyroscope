export class SoundEngine {
  constructor(settings = { volume: 0.7, muted: false }) {
    this.volume = settings.volume ?? 0.7;
    this.muted = Boolean(settings.muted);
    this.ctx = null;
    this.masterGain = null;
    this.unlocked = false;
  }

  unlock() {
    if (typeof window === 'undefined') return false;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
      this._syncGain();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    return true;
  }

  setVolume(vol) {
    this.volume = Math.min(1, Math.max(0, Number(vol) || 0));
    this._syncGain();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this._syncGain();
  }

  _syncGain() {
    if (!this.masterGain || !this.ctx) return;
    const target = this.muted ? 0 : this.volume * 0.45;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.02);
  }

  _ready() {
    if (this.muted || this.volume <= 0.001) return false;
    if (!this.ctx || !this.masterGain) return false;
    if (this.ctx.state === 'suspended') return false;
    return true;
  }

  _playTone({ type = 'sine', freqStart = 220, freqEnd = 220, duration = 0.2, gain = 0.25, delay = 0 }) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _playNoise({ duration = 0.2, filterFreq = 800, filterType = 'bandpass', gain = 0.18, delay = 0 }) {
    if (!this._ready()) return;
    const sampleRate = this.ctx.sampleRate;
    const frameCount = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playJump() {
    this._playTone({ type: 'triangle', freqStart: 190, freqEnd: 390, duration: 0.13, gain: 0.22 });
  }

  playLand(impactVy = 300) {
    const strength = Math.min(1, Math.max(0.3, impactVy / 650));
    this._playTone({ type: 'sine', freqStart: 120, freqEnd: 52, duration: 0.1, gain: 0.24 * strength });
    this._playNoise({ duration: 0.06, filterFreq: 350, filterType: 'lowpass', gain: 0.1 * strength });
  }

  playGyroActivate() {
    this._playTone({ type: 'sawtooth', freqStart: 130, freqEnd: 320, duration: 0.28, gain: 0.16 });
    this._playTone({ type: 'sine', freqStart: 440, freqEnd: 660, duration: 0.32, gain: 0.18, delay: 0.04 });
    this.playMetalRotate();
  }

  playMetalRotate() {
    this._playTone({ type: 'triangle', freqStart: 280, freqEnd: 180, duration: 0.14, gain: 0.12 });
    this._playNoise({ duration: 0.12, filterFreq: 1200, filterType: 'bandpass', gain: 0.08 });
  }

  playStabilize() {
    this._playTone({ type: 'sine', freqStart: 330, freqEnd: 440, duration: 0.22, gain: 0.15 });
    this._playTone({ type: 'sine', freqStart: 495, freqEnd: 660, duration: 0.26, gain: 0.14, delay: 0.08 });
  }

  playHarmonicLock() {
    this._playTone({ type: 'sine', freqStart: 587.33, freqEnd: 587.33, duration: 0.28, gain: 0.14 });
    this._playTone({ type: 'sine', freqStart: 880, freqEnd: 880, duration: 0.34, gain: 0.12, delay: 0.06 });
  }

  playWarningTick() {
    this._playTone({ type: 'square', freqStart: 520, freqEnd: 420, duration: 0.06, gain: 0.06 });
  }

  playConveyorReverse() {
    this._playTone({ type: 'square', freqStart: 160, freqEnd: 95, duration: 0.18, gain: 0.15 });
    this._playTone({ type: 'sawtooth', freqStart: 240, freqEnd: 480, duration: 0.25, gain: 0.14, delay: 0.1 });
  }

  playJolt() {
    this._playTone({ type: 'sawtooth', freqStart: 88, freqEnd: 34, duration: 0.38, gain: 0.3 });
    this._playNoise({ duration: 0.3, filterFreq: 260, filterType: 'lowpass', gain: 0.24 });
  }

  playMoltenBubble() {
    this._playTone({ type: 'sine', freqStart: 140, freqEnd: 290, duration: 0.09, gain: 0.06 });
  }

  playSplashErupt() {
    this._playNoise({ duration: 0.22, filterFreq: 680, filterType: 'bandpass', gain: 0.14 });
    this._playTone({ type: 'triangle', freqStart: 150, freqEnd: 340, duration: 0.16, gain: 0.11 });
  }

  playUiClick() {
    this._playTone({ type: 'triangle', freqStart: 460, freqEnd: 320, duration: 0.06, gain: 0.12 });
  }

  playCheckpoint() {
    this._playTone({ type: 'triangle', freqStart: 523.25, freqEnd: 523.25, duration: 0.18, gain: 0.2 });
    this._playTone({ type: 'triangle', freqStart: 659.25, freqEnd: 659.25, duration: 0.24, gain: 0.2, delay: 0.09 });
  }

  playRelicPickup() {
    this._playTone({ type: 'sine', freqStart: 659.25, freqEnd: 659.25, duration: 0.14, gain: 0.18 });
    this._playTone({ type: 'sine', freqStart: 987.77, freqEnd: 987.77, duration: 0.22, gain: 0.18, delay: 0.07 });
  }

  playDeath() {
    this._playNoise({ duration: 0.35, filterFreq: 900, filterType: 'bandpass', gain: 0.28 });
    this._playTone({ type: 'sawtooth', freqStart: 220, freqEnd: 58, duration: 0.4, gain: 0.25 });
  }

  playLevelComplete() {
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((freq, i) => {
      this._playTone({
        type: 'triangle',
        freqStart: freq,
        freqEnd: freq,
        duration: 0.32,
        gain: 0.22,
        delay: i * 0.11,
      });
    });
  }
}
