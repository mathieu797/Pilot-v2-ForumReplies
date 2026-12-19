export class Audio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone({ freq = 440, to = null, dur = 0.12, type = 'square', gain = 0.05 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  noise(dur = 0.3, gain = 0.12, cutoff = 1200) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0);
  }

  shoot() { this.tone({ freq: 840, to: 260, dur: 0.07, type: 'square', gain: 0.032 }); }
  hit() { this.tone({ freq: 320, to: 180, dur: 0.05, type: 'triangle', gain: 0.028 }); }
  explode() {
    this.noise(0.34, 0.13, 1100);
    this.tone({ freq: 170, to: 50, dur: 0.3, type: 'sawtooth', gain: 0.045 });
  }
  hurt() { this.tone({ freq: 230, to: 65, dur: 0.36, type: 'sawtooth', gain: 0.085 }); }
  wave() { this.tone({ freq: 520, to: 900, dur: 0.2, type: 'sine', gain: 0.055 }); }
  enemyShoot() { this.tone({ freq: 200, to: 120, dur: 0.11, type: 'square', gain: 0.022 }); }
  gameOver() {
    this.tone({ freq: 420, to: 60, dur: 0.9, type: 'sawtooth', gain: 0.09 });
    this.noise(0.7, 0.08, 700);
  }
}
