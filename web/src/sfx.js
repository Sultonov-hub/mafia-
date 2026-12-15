// All sound is synthesized with WebAudio: battle effects, the epic intro theme, calm game music and the news jingle.
// six calm tracks (midi notes): chords [bass, ...pad], scale for the melody
export const TRACKS = [
  { name: 'Tong shabadasi', bar: 4.2, beats: 8, density: 0.55, pad: 'pad', lead: 'piano', chords: [[48, 60, 64, 67, 71], [45, 57, 60, 64, 67], [41, 57, 60, 65, 69], [43, 55, 59, 62, 67]], scale: [60, 62, 64, 67, 69, 72] },
  { name: "Sokin ko'l", bar: 5.2, beats: 6, density: 0.45, pad: 'pad', lead: 'bell', amb: 'water', chords: [[50, 62, 66, 69, 73], [47, 59, 62, 66, 69], [43, 59, 62, 67, 71], [45, 57, 61, 64, 69]], scale: [62, 64, 66, 69, 71, 74] },
  { name: "Bog'dagi kechqurun", bar: 4.6, beats: 8, density: 0.6, pad: 'pad', lead: 'kalimba', chords: [[45, 57, 60, 64, 67], [41, 57, 60, 65, 69], [48, 60, 64, 67, 72], [43, 59, 62, 67, 71]], scale: [57, 60, 62, 64, 67, 69] },
  { name: 'Yulduzli tun', bar: 6.4, beats: 6, density: 0.35, pad: 'strings', lead: 'bell', chords: [[51, 63, 67, 70, 74], [48, 63, 67, 70, 72], [44, 60, 63, 67, 70], [46, 62, 65, 70, 72]], scale: [63, 65, 67, 70, 72, 75] },
  { name: 'Registon oqshomi', bar: 5.4, beats: 4, density: 0.7, pad: 'pad', lead: 'flute', chords: [[50, 62, 65, 69, 72], [50, 60, 65, 69, 74], [48, 60, 64, 67, 72], [50, 62, 65, 69, 72]], scale: [62, 64, 65, 67, 69, 71, 72] },
  { name: "Tog' sukunati", bar: 6.8, beats: 6, density: 0.4, pad: 'strings', lead: 'harp', amb: 'wind', chords: [[43, 55, 60, 62, 67], [40, 55, 59, 62, 64], [36, 55, 60, 64, 67], [38, 57, 62, 66, 69]], scale: [55, 57, 59, 62, 64, 67] }
];
export class Sfx {
  constructor() { this.ctx = null; this.vol = 0.8; this.musicVol = 0.5; this.music = null; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = this.vol; this.master.connect(c.destination);
    this.mbus = c.createGain(); this.mbus.gain.value = this.musicVol; this.mbus.connect(c.destination);
    // a simple reverb for the big hall
    const len = c.sampleRate * 2.2, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.35; this.rev.connect(rg); rg.connect(c.destination);
    this.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const nd = this.noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }
  setVol(v) { this.vol = v; if (this.master) this.master.gain.value = v; }
  setMusic(v) { this.musicVol = v; if (this.mbus) this.mbus.gain.setTargetAtTime(v, this.ctx.currentTime, 0.3); }
  duck(on) { if (this.mbus) this.mbus.gain.setTargetAtTime(on ? this.musicVol * 0.35 : this.musicVol, this.ctx.currentTime, 0.4); }
  osc(type, f, t, dur, g, dest, f2) {
    const c = this.ctx, o = c.createOscillator(), a = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + Math.min(0.02, dur * 0.2)); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(a); a.connect(dest || this.master); if (!dest) a.connect(this.rev); o.start(t); o.stop(t + dur + 0.05); return o;
  }
  noise(t, dur, g, type = 'bandpass', f = 1000, f2, q = 1, dest) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), a = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q;
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.01); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(a); a.connect(dest || this.master); if (!dest) a.connect(this.rev); s.start(t); s.stop(t + dur + 0.05);
  }
  play(name) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    switch (name) {
      case 'place': {   // a wooden piece put down on a wooden board: sharp "taq" plus a short body knock
        const k = 0.9 + Math.random() * 0.2, m = this.master;
        this.noise(t, 0.03, 0.75, 'bandpass', 2600 * k, 1800 * k, 1.4, m);
        this.noise(t, 0.06, 0.35, 'highpass', 4500, null, 0.7, m);
        this.osc('sine', 520 * k, t, 0.09, 0.32, m, 420 * k);
        this.osc('triangle', 1180 * k, t, 0.045, 0.12, m, 900 * k);
        this.osc('sine', 150 * k, t, 0.13, 0.28, m, 95);
        break; }
      case 'click': this.osc('sine', 880, t, 0.06, 0.12); break;
      case 'select': this.osc('triangle', 660, t, 0.08, 0.12); this.osc('sine', 990, t + 0.03, 0.1, 0.08); break;
      case 'step': this.noise(t, 0.08, 0.22, 'lowpass', 300); this.osc('sine', 90, t, 0.08, 0.25); break;
      case 'land': this.osc('sine', 70, t, 0.3, 0.6, null, 40); this.noise(t, 0.25, 0.3, 'lowpass', 500); break;
      case 'neigh': { const o = this.osc('sawtooth', 700, t, 0.7, 0.12, null, 380); const l = this.ctx.createOscillator(), lg = this.ctx.createGain(); l.frequency.value = 22; lg.gain.value = 60; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + 0.75); this.noise(t, 0.6, 0.08, 'bandpass', 1400, 900, 3); break; }
      case 'draw': this.noise(t, 0.35, 0.25, 'bandpass', 2500, 7000, 6); break;
      case 'slash': this.noise(t, 0.22, 0.5, 'bandpass', 900, 4000, 1.5); this.osc('triangle', 2100, t + 0.08, 0.5, 0.12); this.osc('sine', 3170, t + 0.08, 0.6, 0.07); break;
      case 'shatter': for (let i = 0; i < 9; i++) this.osc('sine', 1800 + Math.random() * 3500, t + i * 0.025 + Math.random() * 0.03, 0.18, 0.07); this.noise(t, 0.4, 0.4, 'highpass', 2000); this.osc('sine', 120, t, 0.35, 0.4, null, 50); break;
      case 'clang': [1850, 2630, 3900, 5200].forEach((f, i) => this.osc('triangle', f, t, 0.5 - i * 0.08, 0.13 / (i + 1))); this.noise(t, 0.08, 0.4, 'highpass', 3000); break;
      case 'ice': for (let i = 0; i < 6; i++) this.osc('sine', 2600 + Math.random() * 2600, t + i * 0.04, 0.4, 0.07); this.noise(t, 0.5, 0.2, 'highpass', 5000); break;
      case 'burn': this.noise(t, 1.4, 0.35, 'lowpass', 1800, 400, 0.7); this.osc('sine', 90, t, 1.2, 0.3, null, 50); break;
      case 'coins': for (let i = 0; i < 14; i++) this.osc('triangle', 2200 + Math.random() * 1800, t + i * 0.05 + Math.random() * 0.04, 0.25, 0.06); break;
      case 'buy': [784, 988, 1319].forEach((f, i) => this.osc('triangle', f, t + i * 0.07, 0.4, 0.12)); break;
      case 'charge': this.osc('sine', 220, t, 0.5, 0.2, null, 880); this.osc('triangle', 330, t, 0.5, 0.1, null, 1320); break;
      case 'zap': this.noise(t, 0.15, 0.4, 'highpass', 3000); this.osc('square', 140, t, 0.12, 0.12, null, 60); break;
      case 'whoosh': this.noise(t, 0.45, 0.25, 'bandpass', 400, 2400, 2); break;
      case 'cannon': this.osc('sine', 110, t, 0.5, 0.7, null, 35); this.noise(t, 0.4, 0.5, 'lowpass', 900, 200); break;
      case 'boom': this.osc('sine', 80, t, 0.9, 0.9, null, 28); this.noise(t, 0.8, 0.6, 'lowpass', 1200, 120); break;
      case 'promote': [523, 659, 784, 1047, 1319].forEach((f, i) => this.osc('triangle', f, t + i * 0.08, 0.9, 0.12)); break;
      case 'fall': this.osc('sine', 60, t, 1.4, 0.6, null, 30); this.noise(t + 0.9, 0.6, 0.5, 'lowpass', 600); break;
      case 'check': this.gong(t, 196, 0.35); break;
      case 'castle': this.osc('sine', 150, t, 0.6, 0.4, null, 90); this.noise(t, 0.6, 0.2, 'lowpass', 400); break;
      case 'mate': this.gong(t, 98, 0.6); this.gong(t + 0.05, 147, 0.4); this.choir(t, [196, 247, 294, 392], 3.5, 0.06); break;
      case 'win': this.fanfare(t); break;
      case 'lose': [392, 349, 311, 262].forEach((f, i) => this.osc('triangle', f, t + i * 0.35, 0.7, 0.15)); break;
      case 'news': this.newsSting(t); break;
      case 'crowd': this.noise(t, 2.2, 0.25, 'bandpass', 900, 700, 0.6); this.noise(t + 0.2, 2, 0.15, 'bandpass', 1700, 1400, 0.8); break;
      case 'angry': this.osc('sawtooth', 120, t, 0.25, 0.15, null, 90); this.osc('sawtooth', 127, t, 0.25, 0.12, null, 95); break;
      case 'good': this.osc('sine', 784, t, 0.15, 0.12); this.osc('sine', 1175, t + 0.1, 0.25, 0.12); break;
    }
  }
  gong(t, f, g) { [1, 2.1, 2.9, 4.2].forEach((m, i) => this.osc('sine', f * m, t, 3.2 - i * 0.5, g / (i + 1))); }
  choir(t, notes, dur, g, dest) {
    for (const f of notes) for (const d of [-4, 0, 5]) {
      const c = this.ctx, o = c.createOscillator(), fl = c.createBiquadFilter(), a = c.createGain();
      o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; fl.type = 'lowpass'; fl.frequency.value = 1200; fl.Q.value = 2;
      a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + dur * 0.3); a.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.connect(fl); fl.connect(a); a.connect(dest || this.master); a.connect(this.rev); o.start(t); o.stop(t + dur + 0.1);
    }
  }
  fanfare(t) {
    const seq = [[392, 0, 0.18], [392, 0.2, 0.12], [392, 0.34, 0.12], [523, 0.5, 0.7], [466, 1.25, 0.25], [523, 1.5, 0.25], [587, 1.75, 0.25], [659, 2.0, 1.2]];
    for (const [f, d, l] of seq) { this.osc('sawtooth', f, t + d, l + 0.2, 0.09); this.osc('triangle', f * 2, t + d, l + 0.2, 0.05); }
    this.choir(t + 2.0, [262, 330, 392, 523], 2.5, 0.04);
    for (let i = 0; i < 8; i++) this.drum(t + i * 0.25, i % 4 === 0 ? 0.7 : 0.4);
  }
  newsSting(t) {
    const hits = [[0, [196, 247, 294]], [0.32, [196, 247, 294]], [0.64, [233, 294, 349]], [1.25, [262, 330, 392, 523]]];
    for (const [d, ch] of hits) { for (const f of ch) { this.osc('sawtooth', f, t + d, d > 1 ? 1.8 : 0.28, 0.07); this.osc('square', f / 2, t + d, d > 1 ? 1.5 : 0.25, 0.04); } this.drum(t + d, 0.8); }
    this.noise(t + 1.25, 1.2, 0.15, 'highpass', 5000);
  }
  drum(t, g, dest) { this.osc('sine', 120, t, 0.5, g, dest, 40); this.noise(t, 0.15, g * 0.4, 'lowpass', 1200, null, 1, dest); }
  // epic intro theme (~14 s); in the game one of six calm, relaxing tracks
  startMusic(kind) {
    if (!this.ctx) return; this.stopMusic();
    if (kind !== 'intro') return this.startTrack(this.track ?? 0);
    const c = this.ctx, bus = c.createGain(); bus.gain.value = 1; bus.connect(this.mbus);
    const st = { bus, stop: false, timer: null }; this.music = st;
    const chords = [[110, 220, 262, 330], [87, 175, 262, 349], [98, 196, 247, 294], [82, 165, 247, 330]];
    const bar = 1.8;
    let n = 0, next = c.currentTime + 0.1;
    const sched = () => {
      if (st.stop) return;
      while (next < c.currentTime + 1.5) {
        const ch = chords[n % chords.length];
        this.choir(next, ch.slice(1), bar * 1.05, 0.035, bus);
        this.osc('sine', ch[0], next, bar, 0.25, bus);
        for (let k = 0; k < 4; k++) this.drum(next + k * bar / 4, k === 0 ? 0.6 : 0.3, bus);
        if (n % 2 === 1) [ch[1] * 2, ch[2] * 2, ch[3] * 2].forEach((f, i) => this.osc('triangle', f, next + bar * 0.5 + i * 0.12, 0.6, 0.05, bus));
        next += bar; n++;
        if (n >= 8) { st.stop = true; break; }
      }
      st.timer = setTimeout(sched, 400);
    };
    sched();
  }
  /* ---------- calm music: soft instruments, long reverb, endless gentle variation ---------- */
  hallRev() {
    if (this.mrev) return this.mrev;
    const c = this.ctx, len = c.sampleRate * 4.5, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    const r = c.createConvolver(); r.buffer = ir; const g = c.createGain(); g.gain.value = 0.55; r.connect(g); g.connect(this.mbus);
    return (this.mrev = r);
  }
  env(t, a, hold, rel, g, dest) { const e = this.ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.setValueAtTime(g, t + a + hold); e.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel); e.connect(dest); e.connect(this.hallRev()); return e; }
  tone(type, f, t, dur, e, detune = 0) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; o.connect(e); o.start(t); o.stop(t + dur + 0.1); return o; }
  inst(name, f, t, dur, g, dest) {
    const c = this.ctx;
    switch (name) {
      case 'pad': { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; const e = this.env(t, dur * 0.35, dur * 0.3, dur * 0.5, g, dest); lp.connect(e); for (const d of [-6, 6]) this.tone('triangle', f, t, dur * 1.2, lp, d); break; }
      case 'strings': { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 650; const e = this.env(t, dur * 0.4, dur * 0.25, dur * 0.5, g * 0.6, dest); lp.connect(e); for (const d of [-8, 0, 7]) this.tone('sawtooth', f, t, dur * 1.2, lp, d); break; }
      case 'piano': { const e = this.env(t, 0.008, 0.05, 2.6, g, dest); this.tone('sine', f, t, 3, e); const e2 = this.env(t, 0.005, 0.02, 0.9, g * 0.35, dest); this.tone('sine', f * 2, t, 1.2, e2); const e3 = this.env(t, 0.003, 0.01, 0.4, g * 0.12, dest); this.tone('sine', f * 3, t, 0.6, e3); break; }
      case 'bell': { const e = this.env(t, 0.005, 0.02, 3.6, g, dest); this.tone('sine', f, t, 4, e); const e2 = this.env(t, 0.004, 0.01, 1.6, g * 0.25, dest); this.tone('sine', f * 2.76, t, 2, e2); break; }
      case 'kalimba': { const e = this.env(t, 0.004, 0.02, 1.1, g, dest); this.tone('sine', f, t, 1.3, e); const e2 = this.env(t, 0.002, 0.005, 0.12, g * 0.3, dest); this.tone('sine', f * 5.4, t, 0.2, e2); break; }
      case 'harp': { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; const e = this.env(t, 0.006, 0.03, 1.9, g, dest); lp.connect(e); this.tone('triangle', f, t, 2.2, lp); break; }
      case 'flute': {
        const e = this.env(t, 0.25, dur * 0.6, dur * 0.4, g, dest), o = this.tone('sine', f, t, dur * 1.1, e);
        const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5; lg.gain.value = f * 0.006; l.connect(lg); lg.connect(o.frequency); l.start(t + 0.3); l.stop(t + dur * 1.1);
        const b = this.env(t, 0.2, dur * 0.5, dur * 0.3, g * 0.08, dest), bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 4; bp.connect(b);
        const n = c.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true; n.connect(bp); n.start(t); n.stop(t + dur * 1.1); break; }
      case 'bass': { const e = this.env(t, 0.3, dur * 0.4, dur * 0.5, g, dest); this.tone('sine', f, t, dur * 1.1, e); break; }
    }
  }
  // gentle nature layer: 'water' or 'wind'
  ambience(kind, dest) {
    const c = this.ctx, n = c.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true;
    const f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
    if (kind === 'water') { f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0.035; l.frequency.value = 0.15; lg.gain.value = 250; }
    else { f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.8; g.gain.value = 0.03; l.frequency.value = 0.07; lg.gain.value = 300; }
    l.connect(lg); lg.connect(f.frequency); n.connect(f); f.connect(g); g.connect(dest); n.start(); l.start();
    return () => { try { n.stop(); l.stop(); } catch (e) { } };
  }
  startTrack(i) {
    const T = TRACKS[i % TRACKS.length], c = this.ctx;
    const bus = c.createGain(); bus.gain.setValueAtTime(0.0001, c.currentTime); bus.gain.linearRampToValueAtTime(1, c.currentTime + 3); bus.connect(this.mbus);
    const st = { bus, stop: false, timer: null, amb: T.amb ? this.ambience(T.amb, bus) : null }; this.music = st;
    const hz = m => 440 * Math.pow(2, (m - 69) / 12);
    let n = 0, next = c.currentTime + 0.3, last = null;
    const sched = () => {
      if (st.stop) return;
      while (next < c.currentTime + 2) {
        const ch = T.chords[n % T.chords.length], bar = T.bar;
        this.inst('bass', hz(ch[0] - 12), next, bar, 0.09, bus);
        for (const m of ch.slice(1)) this.inst(T.pad, hz(m), next, bar, T.pad === 'strings' ? 0.03 : 0.022, bus);
        // melody: a few notes per bar, chosen softly from the scale, never jumping far
        const beats = T.beats, step = bar / beats;
        for (let k = 0; k < beats; k++) {
          if (Math.random() > T.density) continue;
          const pool = Math.random() < 0.6 ? ch.slice(1).map(x => x + 12) : T.scale.map(x => x + 12);
          let note = pool[Math.floor(Math.random() * pool.length)];
          if (last !== null) while (Math.abs(note - last) > 7) note += note > last ? -12 : 12;
          last = note;
          const tt = next + k * step + (Math.random() - 0.5) * 0.04;
          this.inst(T.lead, hz(note), tt, step * (T.lead === 'flute' ? 1.8 : 1), T.lead === 'flute' ? 0.05 : 0.06, bus);
        }
        next += bar; n++;
      }
      st.timer = setTimeout(sched, 500);
    };
    sched();
  }
  stopMusic() { if (this.music) { const m = this.music; m.stop = true; clearTimeout(m.timer); if (m.amb) setTimeout(m.amb, 2500); try { m.bus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4); setTimeout(() => m.bus.disconnect(), 2000); } catch (e) { } this.music = null; } }
}
