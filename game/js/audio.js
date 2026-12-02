// audio.js — every sound in Sunny Acres, synthesised live with WebAudio.
// No audio files: short oscillator blips and a burst of filtered noise.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  /** Create the context on the first user gesture; browsers block it before then. */
  unlock() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, vol = 0.1, freq = 1800) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
  }

  plant() { this.tone(340, 0.09, 'triangle', 0.1, 0, 520); }
  water() { this.noise(0.28, 0.12, 1400); this.tone(520, 0.12, 'sine', 0.05, 0.05, 300); }
  harvest() { this.tone(660, 0.1, 'triangle', 0.11); this.tone(880, 0.12, 'triangle', 0.11, 0.08); this.tone(1320, 0.16, 'sine', 0.09, 0.16); }
  coin() { this.tone(988, 0.09, 'square', 0.05); this.tone(1319, 0.14, 'square', 0.05, 0.07); }
  error() { this.tone(160, 0.16, 'sawtooth', 0.07, 0, 110); }
  shovel() { this.noise(0.12, 0.1, 700); }
  pest() { this.tone(900, 0.07, 'square', 0.06, 0, 500); this.tone(700, 0.07, 'square', 0.06, 0.08, 400); }
  newDay() { this.tone(523, 0.12, 'triangle', 0.09); this.tone(659, 0.12, 'triangle', 0.09, 0.1); this.tone(784, 0.2, 'triangle', 0.09, 0.2); }
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.11, i * 0.13)); }
  lose() { [392, 330, 262].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.09, i * 0.16)); }
}
