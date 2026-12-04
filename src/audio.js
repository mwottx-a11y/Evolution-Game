// A few synthesised sounds. No samples, no downloads. Starts on first touch.

export class Sound {
  constructor() { this.ctx = null; this.on = true; this.master = null; }

  unlock() {
    if (this.ctx || !this.on) { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.drone();
    } catch (e) { this.ctx = null; }
  }

  setOn(on) {
    this.on = on;
    if (this.master) this.master.gain.setTargetAtTime(on ? 0.5 : 0, this.ctx.currentTime, 0.1);
    if (on) this.unlock();
  }

  drone() {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter();
    g.gain.value = 0.05; f.type = 'lowpass'; f.frequency.value = 320;
    for (const hz of [55, 82.6, 110.4]) {
      const o = c.createOscillator();
      o.type = 'sawtooth'; o.frequency.value = hz;
      const l = c.createOscillator(), lg = c.createGain();
      l.frequency.value = 0.05 + Math.random() * 0.08; lg.gain.value = hz * 0.006;
      l.connect(lg); lg.connect(o.frequency); l.start();
      o.connect(f); o.start();
    }
    f.connect(g); g.connect(this.master);
  }

  tone(hz, dur, type = 'sine', vol = 0.2, when = 0, slide = 0) {
    if (!this.ctx || !this.on) return;
    const c = this.ctx, t = c.currentTime + when;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(hz, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, hz * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  noise(dur, vol = 0.3, cutoff = 600) {
    if (!this.ctx || !this.on) return;
    const c = this.ctx, n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = 'lowpass'; f.frequency.value = cutoff; g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(this.master); s.start();
  }

  play(name) {
    switch (name) {
      case 'tap': this.tone(520, 0.12, 'sine', 0.12, 0, 1.4); break;
      case 'scatter': this.tone(300, 0.18, 'triangle', 0.14, 0, 0.6); break;
      case 'ready': this.tone(523, 0.25, 'sine', 0.14); this.tone(784, 0.4, 'sine', 0.14, 0.12); break;
      case 'pick': this.tone(392, 0.2, 'triangle', 0.16); this.tone(587, 0.2, 'triangle', 0.16, 0.08); this.tone(880, 0.5, 'sine', 0.14, 0.16); break;
      case 'warn': this.tone(110, 0.5, 'sawtooth', 0.12, 0, 0.7); this.tone(104, 0.5, 'sawtooth', 0.1, 0.25, 0.7); break;
      case 'good': this.tone(660, 0.3, 'sine', 0.1); this.tone(990, 0.4, 'sine', 0.08, 0.1); break;
      case 'impact': this.noise(1.6, 0.6, 400); this.tone(60, 1.2, 'sine', 0.4, 0, 0.4); break;
      case 'erupt': this.noise(1.2, 0.35, 250); break;
      case 'extinct': this.tone(220, 0.8, 'sine', 0.1, 0, 0.5); break;
      case 'speciate': this.tone(440, 0.3, 'sine', 0.1); this.tone(554, 0.3, 'sine', 0.1, 0.1); this.tone(659, 0.5, 'sine', 0.1, 0.2); break;
      case 'era': [130.8, 196, 261.6, 329.6, 392].forEach((hz, i) => this.tone(hz, 2.6, 'sine', 0.12, i * 0.14)); break;
      case 'over': [220, 207.6, 174.6, 130.8].forEach((hz, i) => this.tone(hz, 1.6, 'triangle', 0.12, i * 0.4)); break;
    }
  }
}
