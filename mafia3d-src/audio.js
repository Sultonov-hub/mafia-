// Offline sound engine: every sound is synthesized with Web Audio, no files needed.
export class Sound {
  constructor() { this.ctx = null; this.on = true; this.amb = []; this.timers = []; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { return; }
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = this.on ? 0.9 : 0; this.master.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.gain.value = 1; this.sfx.connect(this.master);
    this.music = c.createGain(); this.music.gain.value = 0.16; this.music.connect(this.master);
    this.ambG = c.createGain(); this.ambG.gain.value = 0.5; this.ambG.connect(this.master);
    const len = c.sampleRate * 2, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = b;
    // reverb-ish delay
    this.verb = c.createDelay(); this.verb.delayTime.value = 0.18;
    const fb = c.createGain(); fb.gain.value = 0.28; const vf = c.createBiquadFilter(); vf.type = 'lowpass'; vf.frequency.value = 1800;
    this.verb.connect(vf); vf.connect(fb); fb.connect(this.verb); vf.connect(this.sfx);
  }
  setOn(v) { this.on = v; if (this.master) this.master.gain.setTargetAtTime(v ? 0.9 : 0, this.ctx.currentTime, 0.05); }
  get t() { return this.ctx.currentTime; }
  env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  noise(t, dur, type, freq, q, peak, a = 0.005, dest, sweepTo) {
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    const g = c.createGain(); this.env(g, t, a, peak, dur);
    s.connect(f); f.connect(g); g.connect(dest || this.sfx); s.start(t, Math.random()); s.stop(t + a + dur + 0.05);
    return g;
  }
  tone(t, freq, dur, type, peak, a = 0.005, glide, dest) {
    const c = this.ctx, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
    const g = c.createGain(); this.env(g, t, a, peak, dur);
    o.connect(g); g.connect(dest || this.sfx); o.start(t); o.stop(t + a + dur + 0.05);
    return g;
  }
  ok() { return this.ctx && this.on; }
  shot(delay = 0) {
    if (!this.ok()) return; const t = this.t + delay;
    this.noise(t, 0.18, 'highpass', 900, 0.7, 1.2, 0.001);
    this.tone(t, 150, 0.35, 'sine', 1.1, 0.002, 35);
    const g = this.noise(t + 0.02, 1.1, 'lowpass', 600, 0.5, 0.35, 0.01); g.connect(this.verb);
  }
  bell() {
    if (!this.ok()) return; const t = this.t;
    for (const [f, p] of [[523, .35], [784, .2], [1046, .12], [1318, .06]]) { const g = this.tone(t, f, 3.2, 'sine', p, 0.01); g.connect(this.verb); }
    for (const [f, p] of [[659, .25], [988, .1]]) this.tone(t + 0.45, f, 2.6, 'sine', p, 0.01);
  }
  gavel() { if (!this.ok()) return; const t = this.t; for (const d of [0, 0.32]) { this.noise(t + d, 0.09, 'bandpass', 900, 2, 1, 0.001); this.tone(t + d, 190, 0.18, 'triangle', 0.8, 0.001, 90); } }
  tick() { if (!this.ok()) return; this.tone(this.t, 1500, 0.04, 'square', 0.08, 0.001); }
  heart() { if (!this.ok()) return; const t = this.t; this.tone(t, 62, 0.16, 'sine', 0.9, 0.005, 40); this.tone(t + 0.22, 58, 0.18, 'sine', 0.7, 0.005, 38); }
  whoosh() { if (!this.ok()) return; this.noise(this.t, 0.7, 'bandpass', 300, 1.2, 0.5, 0.15, null, 2400); }
  magic() { if (!this.ok()) return; const t = this.t; [880, 1108, 1318, 1760, 2217].forEach((f, i) => { const g = this.tone(t + i * 0.09, f, 0.9, 'sine', 0.22, 0.01); g.connect(this.verb); }); this.noise(t, 1.4, 'highpass', 5000, 0.5, 0.12, 0.3); }
  howl() {
    if (!this.ok()) return; const c = this.ctx, t = this.t;
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(330, t); o.frequency.linearRampToValueAtTime(620, t + 0.7); o.frequency.linearRampToValueAtTime(560, t + 2.2); o.frequency.linearRampToValueAtTime(380, t + 3);
    const l = c.createOscillator(); l.frequency.value = 6; const lg = c.createGain(); lg.gain.value = 12; l.connect(lg); lg.connect(o.frequency);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 3;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.4); g.gain.setValueAtTime(0.35, t + 2.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.1);
    o.connect(f); f.connect(g); g.connect(this.sfx); g.connect(this.verb); o.start(t); l.start(t); o.stop(t + 3.2); l.stop(t + 3.2);
  }
  gasp() { if (!this.ok()) return; const t = this.t; for (let i = 0; i < 6; i++) this.noise(t + Math.random() * 0.15, 0.35, 'bandpass', 1200 + Math.random() * 900, 3, 0.12, 0.04); }
  sigh() { if (!this.ok()) return; this.noise(this.t, 0.9, 'bandpass', 900, 1.5, 0.15, 0.15, null, 400); }
  click() { if (!this.ok()) return; this.tone(this.t, 700, 0.05, 'triangle', 0.15, 0.002, 500); }
  win() { if (!this.ok()) return; const t = this.t; [523, 659, 784, 1046].forEach((f, i) => this.tone(t + i * 0.14, f, 0.6 + i * 0.2, 'triangle', 0.25, 0.01)); }
  lose() { if (!this.ok()) return; const t = this.t; [392, 370, 311, 262].forEach((f, i) => this.tone(t + i * 0.3, f, 0.7, 'sawtooth', 0.08, 0.02)); }
  // gibberish voice with emotion
  speak(pitch, text, emo, rateMul = 1) {
    const syl = Math.max(3, Math.min(18, Math.round(text.length / 5)));
    let rate = 0.105 / rateMul, p = pitch, vol = 0.09;
    if (emo === 'angry') { rate *= 0.8; p *= 1.12; vol = 0.13; }
    if (emo === 'scared' || emo === 'cry') { rate *= 0.85; p *= 1.22; }
    if (emo === 'sad') { rate *= 1.35; p *= 0.85; vol = 0.07; }
    if (emo === 'happy') { p *= 1.15; }
    if (emo === 'shocked') { p *= 1.3; vol = 0.12; }
    const ms = syl * rate * 1000 + 250;
    if (!this.ok()) return ms;
    const c = this.ctx, t0 = this.t;
    for (let i = 0; i < syl; i++) {
      const t = t0 + i * rate + Math.random() * 0.02;
      const f = p * (1 + (Math.random() - 0.5) * 0.35) * (i === syl - 1 ? (text.endsWith('?') ? 1.25 : 0.85) : 1);
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * (0.92 + Math.random() * 0.16), t + rate * 0.8);
      if (emo === 'scared' || emo === 'cry') { const l = c.createOscillator(); l.frequency.value = 11; const lg = c.createGain(); lg.gain.value = f * 0.04; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + rate); }
      const fm = c.createBiquadFilter(); fm.type = 'bandpass'; fm.frequency.value = [700, 1100, 1700, 2300][Math.floor(Math.random() * 4)]; fm.Q.value = 1.2;
      const g = c.createGain(); this.env(g, t, 0.012, vol, rate * 0.75);
      o.connect(fm); fm.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + rate + 0.05);
    }
    return ms;
  }
  boom(t, f = 55, g = 1) { this.tone(t, f * 2, 0.9, 'sine', g, 0.004, f * 0.6); this.noise(t, 0.4, 'lowpass', 180, 0.7, g * 0.5, 0.003); }
  intro() {
    if (!this.ctx) return; this.stopAmb(); const t = this.t, c = this.ctx;
    // rising drone
    for (const [f, d] of [[55, 0], [82.4, 6], [110, -6]]) {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d;
      const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(120, t); fl.frequency.exponentialRampToValueAtTime(1400, t + 2.6); fl.frequency.exponentialRampToValueAtTime(300, t + 6);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 2.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 6.5);
      o.connect(fl); fl.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 6.6);
    }
    // three hits for Q, M, G
    [0.2, 0.38, 0.56].forEach((d, i) => { this.boom(t + d, 50 + i * 8, 0.9); this.noise(t + d, 0.12, 'bandpass', 2500, 2, 0.25, 0.002); });
    // shimmer on the light sweep
    [1.1, 1.18, 1.26, 1.34, 1.42].forEach((d, i) => { const g = this.tone(t + d, 1760 * Math.pow(1.122, i), 1.2, 'sine', 0.08, 0.01); g.connect(this.verb); });
    // big chord + bell when the title lands
    const T2 = t + 2.6;
    this.boom(T2, 41, 1.2);
    for (const f of [110, 130.8, 164.8, 220, 261.6]) { const g = this.tone(T2, f, 3.5, 'triangle', 0.08, 0.05); g.connect(this.verb); }
    for (const [f, p] of [[523, .25], [784, .15], [1046, .08]]) { const g = this.tone(T2 + 0.05, f, 4, 'sine', p, 0.01); g.connect(this.verb); }
    this.noise(T2, 2.5, 'highpass', 4000, 0.5, 0.08, 0.6);
    setTimeout(() => this.menu(), 6000);
  }
  menu() {
    if (!this.ctx) return; this.stopAmb();
    this.pad([[110, 130.8, 164.8], [87.3, 110, 130.8], [98, 123.5, 146.8], [82.4, 103.8, 123.5]], this.music);
    // slow heartbeat-like pulse and distant bell for tension
    this.timers.push(setInterval(() => { if (!this.ok()) return; const t = this.t; this.tone(t, 55, 0.25, 'sine', 0.25, 0.01, 40, this.ambG); this.tone(t + 0.3, 52, 0.25, 'sine', 0.18, 0.01, 38, this.ambG); }, 2200));
    this.timers.push(setInterval(() => { if (this.ok() && Math.random() < 0.4) { const g = this.tone(this.t, 659, 3, 'sine', 0.05, 0.01, null, this.ambG); g.connect(this.verb); } }, 5000));
  }
  start() { if (!this.ok()) return; const t = this.t; this.boom(t, 45, 1); [523, 659, 784, 1046].forEach((f, i) => { const g = this.tone(t + i * 0.08, f, 0.8, 'triangle', 0.12, 0.01); g.connect(this.verb); }); this.whoosh(); }
  stopAmb() { for (const n of this.amb) { try { n.stop(); } catch (e) { } } this.amb = []; for (const i of this.timers) clearInterval(i); this.timers = []; }
  pad(chords, dest) {
    let i = 0; const play = () => {
      if (!this.ctx) return; const t = this.t; const ch = chords[i++ % chords.length];
      for (const f of ch) for (const det of [-6, 6]) {
        const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
        const fl = this.ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 700;
        const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 2.5); g.gain.linearRampToValueAtTime(0.0001, t + 8.4);
        o.connect(fl); fl.connect(g); g.connect(dest); o.start(t); o.stop(t + 8.5);
      }
    };
    play(); this.timers.push(setInterval(play, 8000));
  }
  night() {
    if (!this.ctx) return; this.stopAmb(); const c = this.ctx;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
    const g = c.createGain(); g.gain.value = 0.18; const l = c.createOscillator(); l.frequency.value = 0.13; const lg = c.createGain(); lg.gain.value = 0.12; l.connect(lg); lg.connect(g.gain);
    s.connect(f); f.connect(g); g.connect(this.ambG); s.start(); l.start(); this.amb.push(s, l);
    this.timers.push(setInterval(() => { if (!this.ok()) return; const t = this.t; const base = 4200 + Math.random() * 600; for (let i = 0; i < 3; i++) this.tone(t + i * 0.07, base, 0.04, 'sine', 0.025, 0.003, null, this.ambG); }, 900));
    this.timers.push(setInterval(() => { if (this.ok() && Math.random() < 0.25) { const t = this.t; this.tone(t, 420, 0.3, 'sine', 0.05, 0.05, 380, this.ambG); this.tone(t + 0.5, 400, 0.4, 'sine', 0.05, 0.05, 360, this.ambG); } }, 6000));
    this.pad([[110, 130.8, 164.8], [98, 116.5, 146.8], [87.3, 110, 130.8], [82.4, 103.8, 123.5]], this.music);
  }
  day() {
    if (!this.ctx) return; this.stopAmb(); const c = this.ctx;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.6;
    const g = c.createGain(); g.gain.value = 0.05; s.connect(f); f.connect(g); g.connect(this.ambG); s.start(); this.amb.push(s);
    this.timers.push(setInterval(() => { if (this.ok() && Math.random() < 0.35) { const t = this.t, b = 2400 + Math.random() * 1200; this.tone(t, b, 0.12, 'sine', 0.03, 0.01, b * 1.3, this.ambG); this.tone(t + 0.16, b * 1.1, 0.1, 'sine', 0.025, 0.01, b * 0.9, this.ambG); } }, 2500));
    this.pad([[146.8, 185, 220], [130.8, 164.8, 196], [110, 138.6, 164.8], [123.5, 155.6, 185]], this.music);
  }
}
