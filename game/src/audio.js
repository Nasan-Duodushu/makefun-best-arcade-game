// GALE RIDER — procedural WebAudio sounds. No audio files, no network: every
// effect is a small oscillator/noise burst synthesized on the fly.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  // Browsers only allow audio after a user gesture; call from the first
  // key/click handler and it stays warm for the rest of the session.
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, lowpass) {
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
    filter.frequency.value = lowpass || 1200;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  collect(combo) {
    // Pitch climbs with the combo: the streak sounds like it is going up.
    const step = Math.min(combo, 8);
    this.tone(520 + step * 55, 0.12, 'sine', 0.5, 760 + step * 60);
  }

  golden() {
    this.tone(880, 0.1, 'triangle', 0.5, 1320);
    setTimeout(() => this.tone(1174, 0.16, 'triangle', 0.45, 1568), 70);
  }

  dash() {
    this.noise(0.18, 0.35, 2600);
  }

  shatter() {
    this.noise(0.25, 0.5, 900);
    this.tone(220, 0.2, 'square', 0.25, 90);
  }

  hit() {
    this.tone(160, 0.3, 'sawtooth', 0.5, 60);
    this.noise(0.2, 0.4, 700);
  }

  gustClear() {
    [523, 659, 784, 1046].forEach((f, i) =>
      setTimeout(() => this.tone(f, 0.18, 'triangle', 0.4), i * 80),
    );
  }

  powerup() {
    this.tone(660, 0.12, 'sine', 0.45, 990);
    setTimeout(() => this.tone(990, 0.2, 'sine', 0.4, 1320), 90);
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) =>
      setTimeout(() => this.tone(f, 0.3, 'triangle', 0.4), i * 160),
    );
  }

  start() {
    [262, 392, 523].forEach((f, i) =>
      setTimeout(() => this.tone(f, 0.14, 'triangle', 0.4), i * 70),
    );
  }
}
