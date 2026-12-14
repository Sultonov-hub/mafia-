// The 3D world: a marble board in a starlit hall, the fantasy figures, picking and the battle animations.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makeMaterials, makePiece } from './pieces.js';
import { makeDragon } from './dragon.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const lerp = (a, b, t) => a + (b - a) * t;
export const sqX = s => (s & 7) - 3.5, sqZ = s => 3.5 - (s >> 4);

function glowTexture(inner = 'rgba(255,255,255,1)') {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}
function marble(x, w, h, base, vein, gold) {
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    x.strokeStyle = vein; x.globalAlpha = 0.04 + Math.random() * 0.12; x.lineWidth = 0.6 + Math.random() * 2.2;
    x.beginPath(); let px = Math.random() * w, py = Math.random() * h; x.moveTo(px, py);
    for (let k = 0; k < 6; k++) { const nx = px + (Math.random() - 0.3) * w * 0.35, ny = py + (Math.random() - 0.5) * h * 0.35; x.quadraticCurveTo((px + nx) / 2 + (Math.random() - 0.5) * 40, (py + ny) / 2 + (Math.random() - 0.5) * 40, nx, ny); px = nx; py = ny; }
    x.stroke();
  }
  if (gold) for (let i = 0; i < 12; i++) {
    x.strokeStyle = gold; x.globalAlpha = 0.25 + Math.random() * 0.35; x.lineWidth = 0.6 + Math.random();
    x.beginPath(); let px = Math.random() * w, py = Math.random() * h; x.moveTo(px, py);
    for (let k = 0; k < 4; k++) { px += (Math.random() - 0.5) * w * 0.3; py += (Math.random() - 0.5) * h * 0.3; x.lineTo(px, py); } x.stroke();
  }
  x.globalAlpha = 1;
}

export class Board3D {
  constructor(canvas, opt = {}) {
    this.opt = opt; this.sfx = opt.sfx || { play() { } };
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.quality = opt.quality || 'mid';
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, { high: 1.75, mid: 1.35, low: 1 }[this.quality]));
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.fog = new THREE.FogExp2(0x070612, 0.028);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
    this.view = { az: 0, el: 0.62, dist: 12.2, side: 'w', targetAz: 0 };
    this.mats = makeMaterials();
    this.glowTex = glowTexture();
    this.tweens = []; this.fx = []; this.pieces = new Map(); this.speed = 1; this.t0 = performance.now();
    this.vnow = 0; this.timeScale = 1; this.cineMode = 'cine'; this.skill = { w: 'nur', b: 'nur' }; this.camOv = null; this.camW = 0;
    this.buildWorld(); this.buildBoard(); this.buildMarkers();
    this.ray = new THREE.Raycaster(); this.ptr = new THREE.Vector2();
    this.bindInput(canvas);
    this.setupComposer();
    window.addEventListener('resize', () => this.resize()); this.resize();
    const loop = () => { requestAnimationFrame(loop); this.frame(); }; loop();
  }
  // glow (bloom) makes the gems, orbs, magic and fire shine like in the concept art
  setupComposer() {
    this.composer = null;
    if (this.quality === 'low') return;
    try {
      const c = new EffectComposer(this.renderer); c.addPass(new RenderPass(this.scene, this.camera));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), this.quality === 'high' ? 0.55 : 0.45, 0.5, 0.94); c.addPass(this.bloom);
      c.addPass(new OutputPass()); this.composer = c;
    } catch (e) { this.composer = null; }
  }
  setQuality(q) { this.quality = q; this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, { high: 1.75, mid: 1.35, low: 1 }[q])); this.setupComposer(); this.resize(); }
  resize() {
    const w = this.renderer.domElement.clientWidth || innerWidth, h = this.renderer.domElement.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
    if (this.composer) { this.composer.setPixelRatio(this.renderer.getPixelRatio()); this.composer.setSize(w, h); if (this.bloom) this.bloom.resolution.set(w * (this.quality === 'high' ? 0.5 : 0.35), h * (this.quality === 'high' ? 0.5 : 0.35)); }
    // fit the board: wider screens can come closer
    this.view.dist = w / h > 1.5 ? 10.6 : w / h > 1 ? 12 : 16;
    this.camera.updateProjectionMatrix();
  }
  /* ---------- world ---------- */
  buildWorld() {
    const s = this.scene;
    s.add(new THREE.HemisphereLight(0xaac4ff, 0x281838, 0.55));
    const key = new THREE.DirectionalLight(0xffe6c4, 2.0); key.position.set(4, 10, 6); s.add(key);
    const rim = new THREE.DirectionalLight(0x8a7bff, 0.9); rim.position.set(-6, 5, -8); s.add(rim);
    // sky dome with stars and nebula
    const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, '#05040d'); g.addColorStop(0.5, '#0f0a26'); g.addColorStop(1, '#05040d'); x.fillStyle = g; x.fillRect(0, 0, 2048, 1024);
    for (let i = 0; i < 9; i++) { const nx = Math.random() * 2048, ny = 250 + Math.random() * 400, rr = 150 + Math.random() * 280; const ng = x.createRadialGradient(nx, ny, 0, nx, ny, rr); const hue = [260, 220, 290, 200][i % 4]; ng.addColorStop(0, `hsla(${hue},80%,45%,0.22)`); ng.addColorStop(1, 'hsla(0,0%,0%,0)'); x.fillStyle = ng; x.fillRect(nx - rr, ny - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 2600; i++) { const a = Math.random(); x.fillStyle = `rgba(${200 + a * 55},${200 + a * 55},255,${0.3 + Math.random() * 0.7})`; const r0 = Math.random() < 0.97 ? 0.8 : 1.8; x.fillRect(Math.random() * 2048, Math.random() * 1024, r0, r0); }
    const sky = new THREE.Mesh(new THREE.SphereGeometry(80, 32, 16), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.BackSide, fog: false }));
    sky.material.map.colorSpace = THREE.SRGBColorSpace; s.add(sky);
    // floor
    const fc = document.createElement('canvas'); fc.width = fc.height = 1024; marble(fc.getContext('2d'), 1024, 1024, '#14111c', '#6b5a8a', '#b08a3c');
    const ft = new THREE.CanvasTexture(fc); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(6, 6); ft.colorSpace = THREE.SRGBColorSpace;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.25, metalness: 0.2 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.62; s.add(floor);
    // pillars with braziers
    const pm = new THREE.MeshStandardMaterial({ color: 0xd9d2c4, roughness: 0.35 }), gm = this.mats.w.trim;
    this.flames = [];
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 + 0.31, R = 16;
      const px = Math.sin(a) * R, pz = Math.cos(a) * R;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 12, 16), pm); col.position.set(px, 5.4, pz); s.add(col);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.5, 0.5, 16), gm); cap.position.set(px, 11.4, pz); s.add(cap);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.5, 16), gm); base.position.set(px, -0.4, pz); s.add(base);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.2, 0.35, 14), gm); bowl.position.set(px * 0.93, 2.2, pz * 0.93); s.add(bowl);
      const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xffa040, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      fl.position.set(px * 0.93, 2.75, pz * 0.93); fl.scale.set(1.3, 1.8, 1); s.add(fl); this.flames.push(fl);
    }
    // two marble dragon guardians behind the black army
    // one obsidian (violet eyes) and one gold (blue eyes) guardian, matching the two armies
    const drM = [new THREE.MeshStandardMaterial({ color: 0x1a1522, roughness: 0.2, metalness: 0.6 }), new THREE.MeshStandardMaterial({ color: 0xb88a34, roughness: 0.3, metalness: 1.0 })];
    const eyeMs = [new THREE.MeshBasicMaterial({ color: 0xc070ff }), new THREE.MeshBasicMaterial({ color: 0x7fe8ff })];
    for (const sx of [-1, 1]) { const dr = makeDragon(drM[(sx + 1) / 2], gm, eyeMs[(sx + 1) / 2]); dr.position.set(sx * 6.4, -0.62, -4.6); dr.rotation.y = sx * -0.9; dr.scale.setScalar(0.62); s.add(dr); }
    // the armillary sphere floating over the black side
    const arm = this.armillary = new THREE.Group(); arm.position.set(0, 6.5, -14); s.add(arm);
    for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(2.6 - i * 0.35, 0.05, 8, 64), gm); t.rotation.set(i * 0.9, i * 0.6, 0); arm.add(t); }
    const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0x5aa8ff, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); core.scale.set(3.4, 3.4, 1); arm.add(core);
    arm.add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), new THREE.MeshBasicMaterial({ color: 0x9fd4ff, fog: false })));
    const al = new THREE.PointLight(0x6aa8ff, 25, 30, 1.6); arm.add(al);
  }
  buildBoard() {
    const s = this.scene, size = 1024;
    const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
    const q = size / 8;
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const light = (r + f) % 2 === 1;
      const tc = document.createElement('canvas'); tc.width = tc.height = q;
      marble(tc.getContext('2d'), q, q, light ? '#ece4d6' : '#1b1824', light ? '#9c8f7c' : '#8a76b0', light ? null : '#c49a42');
      x.drawImage(tc, f * q, (7 - r) * q);
    }
    x.strokeStyle = 'rgba(214,170,80,0.85)'; x.lineWidth = 2;
    for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * q, 0); x.lineTo(i * q, size); x.stroke(); x.beginPath(); x.moveTo(0, i * q); x.lineTo(size, i * q); x.stroke(); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0.05, envMapIntensity: 0.55 }));
    top.rotation.x = -Math.PI / 2; top.position.y = 0.001; s.add(top); this.boardTop = top;
    // frame with coordinates
    const fc = document.createElement('canvas'); fc.width = 1024; fc.height = 1024; const fx = fc.getContext('2d');
    marble(fx, 1024, 1024, '#231a12', '#7a5a2a', '#e0b04e');
    fx.fillStyle = '#e8c06a'; fx.font = 'bold 34px Georgia, serif'; fx.textAlign = 'center'; fx.textBaseline = 'middle';
    const m = 1024 * 0.5 / 9.2, cell = (1024 - 2 * m) / 8;
    for (let i = 0; i < 8; i++) {
      const L = 'abcdefgh'[i], N = String(8 - i);
      fx.fillText(L, m + cell * (i + 0.5), 1024 - m / 2); fx.fillText(N, m / 2, m + cell * (i + 0.5));
      fx.save(); fx.translate(m + cell * (i + 0.5), m / 2); fx.rotate(Math.PI); fx.fillText(L, 0, 0); fx.restore();
      fx.save(); fx.translate(1024 - m / 2, m + cell * (i + 0.5)); fx.rotate(Math.PI); fx.fillText(N, 0, 0); fx.restore();
    }
    const ftex = new THREE.CanvasTexture(fc); ftex.colorSpace = THREE.SRGBColorSpace;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.5, 9.2), [this.mats.w.trim, this.mats.w.trim, new THREE.MeshStandardMaterial({ map: ftex, roughness: 0.35, metalness: 0.5 }), this.mats.w.trim, this.mats.w.trim, this.mats.w.trim]);
    frame.position.y = -0.252; s.add(frame);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 7.4, 0.4, 8), new THREE.MeshStandardMaterial({ color: 0x15111c, roughness: 0.3, metalness: 0.4 }));
    plinth.rotation.y = Math.PI / 8; plinth.position.y = -0.62 + 0.2; s.add(plinth);
  }
  buildMarkers() {
    const s = this.scene;
    const plane = (color, op, size = 0.98) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.visible = false; s.add(m); return m; };
    this.selM = plane(0xffc84a, 0.45); this.lastA = plane(0xd8b048, 0.22); this.lastB = plane(0xd8b048, 0.3);
    this.checkM = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xff2020, blending: THREE.AdditiveBlending, depthWrite: false })); this.checkM.scale.set(1.8, 1.8, 1); this.checkM.visible = false; s.add(this.checkM);
    this.dots = []; this.dotGeo = new THREE.CircleGeometry(0.14, 20); this.ringGeo = new THREE.RingGeometry(0.36, 0.46, 32);
    this.dotMat = new THREE.MeshBasicMaterial({ color: 0x8fffe0, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
    this.ringMat = new THREE.MeshBasicMaterial({ color: 0xff5050, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
    this.arrows = [];
  }
  /* ---------- input ---------- */
  bindInput(cv) {
    let down = null;
    cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, az: this.view.targetAz, el: this.view.el, drag: false }; });
    cv.addEventListener('pointermove', e => {
      if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!down.drag && Math.hypot(dx, dy) > 12) down.drag = true;
      if (down.drag) { this.view.targetAz = down.az - dx * 0.006; this.view.az = this.view.targetAz; this.view.el = Math.max(0.45, Math.min(1.35, down.el + dy * 0.004)); }
    });
    cv.addEventListener('pointerup', e => {
      if (down && !down.drag) {
        const r = cv.getBoundingClientRect();
        this.ptr.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        this.ray.setFromCamera(this.ptr, this.camera);
        const hit = this.ray.intersectObject(this.boardTop)[0];
        let sq = null;
        if (hit) { const f = Math.floor(hit.point.x + 4), rk = Math.floor(4 - hit.point.z); if (f >= 0 && f < 8 && rk >= 0 && rk < 8) sq = rk * 16 + f; }
        // tapping a tall figure counts for its square too
        if (sq === null || !this.pieces.get(sq)) {
          const objs = []; this.pieces.forEach(o => objs.push(o));
          const ph = this.ray.intersectObjects(objs, true)[0];
          if (ph) { let o = ph.object; while (o && o.userData.sq === undefined) o = o.parent; if (o) sq = o.userData.sq; }
        }
        if (sq !== null && this.opt.onSquare) this.opt.onSquare(sq);
      }
      down = null;
    });
  }
  setSide(side, instant) { this.view.side = side; this.view.targetAz = side === 'w' ? 0 : Math.PI; if (instant) this.view.az = this.view.targetAz; }
  /* ---------- pieces ---------- */
  facing(o, s) {
    const side = o.userData.side, t = o.userData.type;
    let ry = side === 'w' ? Math.PI : 0;
    if (t === 2) ry += ((s & 7) < 4 ? -1 : 1) * (side === 'w' ? 0.85 : -0.85);   // knights show their profile
    o.rotation.y = ry;
  }
  setPosition(chess) {
    this.pieces.forEach(o => this.scene.remove(o)); this.pieces.clear();
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) continue; const p = chess.b[s]; if (!p) continue;
      this.spawn(p & 7, p & 8 ? 'b' : 'w', s);
    }
  }
  spawn(type, side, s) {
    const o = makePiece(type, side, this.mats); o.position.set(sqX(s), 0, sqZ(s)); o.userData.sq = s; o.userData.phase = Math.random() * 6;
    this.facing(o, s); this.scene.add(o); this.pieces.set(s, o); return o;
  }
  highlight({ sel = null, moves = [], last = null, check = null } = {}) {
    const put = (m, s) => { if (s === null || s === undefined) { m.visible = false; return; } m.visible = true; m.position.x = sqX(s); m.position.z = sqZ(s); };
    put(this.selM, sel); put(this.lastA, last ? last.from : null); put(this.lastB, last ? last.to : null);
    if (check !== null) { this.checkM.visible = true; this.checkM.position.set(sqX(check), 0.4, sqZ(check)); } else this.checkM.visible = false;
    this.dots.forEach(d => this.scene.remove(d)); this.dots = [];
    for (const m of moves) {
      const d = new THREE.Mesh(m.cap ? this.ringGeo : this.dotGeo, m.cap ? this.ringMat : this.dotMat);
      d.rotation.x = -Math.PI / 2; d.position.set(sqX(m.to), 0.02, sqZ(m.to)); this.scene.add(d); this.dots.push(d);
    }
  }
  arrow(from, to, color = 0x40ff90) {
    const a = new THREE.Vector3(sqX(from), 0.08, sqZ(from)), b = new THREE.Vector3(sqX(to), 0.08, sqZ(to));
    const dir = b.clone().sub(a), len = dir.length(); dir.normalize();
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, len - 0.4), mat); shaft.position.z = (len - 0.4) / 2; g.add(shaft);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.45, 3), mat); head.rotation.x = Math.PI / 2; head.position.z = len - 0.2; head.scale.y = 0.25; g.add(head);
    g.position.copy(a); g.lookAt(b); this.scene.add(g); this.arrows.push(g);
  }
  clearArrows() { this.arrows.forEach(a => this.scene.remove(a)); this.arrows = []; }
  /* ---------- tween engine ---------- */
  tw(dur, fn) { return new Promise(res => this.tweens.push({ t0: this.vnow, dur: dur * 1000 / this.speed, fn, res })); }
  // slow motion for a moment of real time
  slowmo(scale, ms) { this.timeScale = scale; clearTimeout(this._smT); this._smT = setTimeout(() => { this.timeScale = 1; }, ms); }
  wait(s) { return this.tw(s, () => { }); }
  /* ---------- effects ---------- */
  sprite(color, x, y, z, size, life, grow = 1, vel = null) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    sp.position.set(x, y, z); sp.scale.set(size, size, 1); this.scene.add(sp);
    this.fx.push({ o: sp, life, age: 0, size, grow, vel, kind: 'sprite' }); return sp;
  }
  burst(x, y, z, color, n = 26, speed = 3, size = 0.25) {
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9, Math.random() - 0.5).normalize().multiplyScalar(speed * (0.4 + Math.random()));
      this.sprite(color, x, y, z, size * (0.5 + Math.random()), 0.5 + Math.random() * 0.5, 0.4, v);
    }
  }
  flash(x, y, z, color, intensity = 30, life = 0.35) {
    const l = new THREE.PointLight(color, intensity, 8, 1.5); l.position.set(x, y, z); this.scene.add(l);
    this.fx.push({ o: l, life, age: 0, kind: 'light', i0: intensity });
  }
  shockwave(x, z, color, r = 2.2) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.32, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.05, z); this.scene.add(m);
    this.fx.push({ o: m, life: 0.6, age: 0, kind: 'ring', r });
  }
  shatter(o) {
    const side = o.userData.side, mat = this.mats[side].body.clone(); mat.transparent = true;
    const p = o.position, h = o.userData.h || 1;
    const geo = new THREE.TetrahedronGeometry(0.09, 0);
    for (let i = 0; i < 36; i++) {
      const m = new THREE.Mesh(geo, mat); m.position.set(p.x + (Math.random() - 0.5) * 0.4, p.y + 0.15 + Math.random() * h, p.z + (Math.random() - 0.5) * 0.4);
      const sc = 0.5 + Math.random() * 1.3; m.scale.set(sc, sc, sc); this.scene.add(m);
      const v = new THREE.Vector3((Math.random() - 0.5) * 4, 2 + Math.random() * 4, (Math.random() - 0.5) * 4);
      this.fx.push({ o: m, life: 1.4 + Math.random() * 0.6, age: 0, kind: 'shard', vel: v, spin: new THREE.Vector3(Math.random() * 9, Math.random() * 9, Math.random() * 9), mat });
    }
    const col = this.mats[side].glowHex;
    this.burst(p.x, p.y + h * 0.5, p.z, col, 30, 3.2, 0.35);
    this.flash(p.x, p.y + 0.8, p.z, col, 40, 0.5);
    this.scene.remove(o);
    this.sfx.play('shatter');
    this.shake(0.12, 0.35);
  }
  shake(power, dur) { this.shakeP = power; this.shakeT = dur; }
  /* ---------- moving ---------- */
  async glide(o, to, dur, kind) {
    const x0 = o.position.x, z0 = o.position.z, x1 = sqX(to), z1 = sqZ(to);
    const dist = Math.hypot(x1 - x0, z1 - z0), body = o.userData.body;
    const steps = Math.max(1, Math.round(dist * 1.6));
    let lastStep = -1;
    await this.tw(dur, t => {
      const e = ease(t);
      o.position.x = lerp(x0, x1, e); o.position.z = lerp(z0, z1, e);
      if (kind === 'walk') {
        const ph = t * steps; o.position.y = Math.abs(Math.sin(ph * Math.PI)) * 0.12; if (body) body.rotation.z = Math.sin(ph * Math.PI) * 0.08;
        const st = Math.floor(ph); if (st !== lastStep) { lastStep = st; this.sfx.play('step'); }
      } else if (kind === 'leap') {
        o.position.y = Math.sin(t * Math.PI) * (1.2 + dist * 0.25); if (body) body.rotation.x = -Math.sin(t * Math.PI) * 0.5;
      } else if (kind === 'float') {
        o.position.y = Math.sin(t * Math.PI) * 0.35;
        if (Math.random() < 0.5) this.sprite(this.mats[o.userData.side].glowHex, o.position.x + (Math.random() - 0.5) * 0.3, 0.3 + Math.random() * 0.9, o.position.z + (Math.random() - 0.5) * 0.3, 0.18, 0.7, 0.2, new THREE.Vector3(0, 0.6, 0));
      } else if (kind === 'slide') {
        o.position.y = 0.02; if (body) body.rotation.z = Math.sin(t * 40) * 0.015;
        if (Math.random() < 0.3) this.sprite(0xb8a888, o.position.x, 0.08, o.position.z, 0.35, 0.6, 1.5, new THREE.Vector3(0, 0.25, 0));
      }
    });
    o.position.set(x1, 0, z1); if (body) { body.rotation.z = 0; body.rotation.x = 0; }
    if (kind === 'leap') { this.sfx.play('land'); this.burst(x1, 0.1, z1, 0xc8b89a, 14, 1.6, 0.3); }
  }
  kindOf(type) { return { 1: 'walk', 2: 'leap', 3: 'float', 4: 'slide', 5: 'float', 6: 'walk' }[type]; }
  durOf(type, from, to) { const d = Math.hypot(sqX(to) - sqX(from), sqZ(to) - sqZ(from)); return type === 2 ? 0.75 : type === 4 ? 0.35 + d * 0.14 : 0.4 + d * 0.17; }
  // the main entry: animate a chess move; info: { from, to, type, side, capSq, captured, castle: {from,to}, promo }
  async move(info) {
    const o = this.pieces.get(info.from); if (!o) return;
    this.pieces.delete(info.from); o.userData.sq = info.to;
    const target = info.capSq != null ? this.pieces.get(info.capSq) : null;
    if (target) this.pieces.delete(info.capSq);
    const kind = this.kindOf(info.type);
    if (target) await this.attack(o, target, info);
    else {
      const jobs = [this.glide(o, info.to, this.durOf(info.type, info.from, info.to), kind)];
      if (info.castle) { const r = this.pieces.get(info.castle.from); if (r) { this.pieces.delete(info.castle.from); r.userData.sq = info.castle.to; jobs.push(this.wait(0.15).then(() => this.glide(r, info.castle.to, 0.6, 'slide'))); this.pieces.set(info.castle.to, r); } }
      await Promise.all(jobs);
    }
    this.pieces.set(info.to, o);
    if (info.promo) await this.promote(o, info.promo, info.to);
  }
  skillColor(side) { const k = this.skill[side] || 'nur'; return { nur: this.mats[side].glowHex, olov: 0xff6a1a, muz: 0x8fe8ff, chaqmoq: 0xc4b4ff, soya: 0x9a40ff, oltin: 0xffd24a }[k]; }
  // move the camera to the side of the fight, then back
  async cineIn(a, b) {
    if (this.cineMode !== 'cine') return;
    const mid = a.clone().add(b).multiplyScalar(0.5), dir = b.clone().sub(a); dir.y = 0; const d = dir.length() || 1; dir.normalize();
    let perp = new THREE.Vector3(-dir.z, 0, dir.x);
    const camNow = this.camera.position.clone(); if (perp.dot(camNow.clone().sub(mid)) < 0) perp.negate();
    const back = camNow.clone().sub(mid); back.y = 0; back.normalize();
    const pos = mid.clone().addScaledVector(perp, 2.2 + d * 0.45).addScaledVector(back, 1.2).add(new THREE.Vector3(0, 1.25 + d * 0.12, 0));
    this.camOv = { pos, look: mid.clone().add(new THREE.Vector3(0, 0.55, 0)) };
    const w0 = this.camW; await this.tw(0.55, k => { this.camW = w0 + (1 - w0) * k; });
  }
  async cineOut() {
    if (!this.camOv) return;
    const w0 = this.camW; await this.tw(0.6, k => { this.camW = w0 * (1 - k); });
    this.camOv = null; this.camW = 0;
  }
  async attack(o, target, info) {
    const t = info.type, side = o.userData.side, col = this.skillColor(side), sk = this.skill[side] || 'nur';
    const tx = target.position.x, tz = target.position.z, th = target.userData.h || 1;
    const fx = o.position.x, fz = o.position.z;
    const dx = tx - fx, dz = tz - fz, d = Math.hypot(dx, dz);
    const face = () => { o.rotation.y = Math.atan2(dx, dz); };
    const fight = this.cineMode !== 'off';
    if (!fight) {          // quick capture: no duel
      face(); this.die(target, sk, o); await this.glide(o, info.capSq, 0.45, 'slide'); return;
    }
    await this.cineIn(new THREE.Vector3(fx, 0, fz), new THREE.Vector3(tx, 0, tz));
    // the defender turns to face the attacker
    const ry0 = target.rotation.y, ry1 = Math.atan2(-dx, -dz);
    this.tw(0.35, k => { target.rotation.y = ry0 + (((ry1 - ry0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k; });
    if (t === 2) {             // knight: rears up, leaps and tramples
      face(); this.sfx.play('neigh');
      const body = o.userData.body;
      await this.tw(0.35, k => { if (body) body.rotation.x = -0.45 * k; });
      this.brace(target);
      const x0 = o.position.x, z0 = o.position.z;
      await this.tw(0.5, k => { const e = ease(k); o.position.x = lerp(x0, tx, e * 0.85); o.position.z = lerp(z0, tz, e * 0.85); o.position.y = Math.sin(k * Math.PI) * 1.4; if (body) body.rotation.x = -0.45 + k * 0.75; });
      this.slowmo(0.22, 520); this.sfx.play('land');
      this.shockwave(tx, tz, col, 2.4); this.hitFx(tx, th * 0.5, tz, col, sk);
      this.die(target, sk, o);
      await this.tw(0.3, k => { o.position.y = 0; if (body) body.rotation.x = 0.3 * (1 - k); });
      await this.glide(o, info.capSq, 0.25, 'walk');
    } else if (t === 1 || t === 6) {   // pawn / king: a sword duel
      face();
      const stopAt = Math.max(0, d - 0.72), sx = fx + dx / d * stopAt, sz = fz + dz / d * stopAt;
      const x0 = o.position.x, z0 = o.position.z;
      await this.tw(0.35 + stopAt * 0.12, k => { const e = ease(k); o.position.x = lerp(x0, sx, e); o.position.z = lerp(z0, sz, e); o.position.y = Math.abs(Math.sin(k * Math.PI * 2)) * 0.1; });
      o.position.y = 0;
      const w = o.userData.weapon, body = o.userData.body, tw = target.userData.weapon;
      const cx = (sx + tx) / 2, cz = (sz + tz) / 2;
      // first blow is parried (if the defender has a weapon), the second one strikes
      this.sfx.play('draw');
      await this.tw(0.22, k => { if (w) w.rotation.x = -2.2 * easeOut(k); if (tw) tw.rotation.x = -1.4 * easeOut(k); });
      await this.tw(0.12, k => { if (w) w.rotation.x = lerp(-2.2, 0.2, k); });
      if (tw) { this.sfx.play('clang'); this.burst(cx, th * 0.6, cz, 0xfff2c0, 16, 2.6, 0.12); this.flash(cx, 1, cz, 0xffe0a0, 25, 0.15); }
      else this.brace(target);
      await this.tw(0.18, k => { if (w) w.rotation.x = lerp(0.2, -2.5, k); if (tw) tw.rotation.x = lerp(-1.4, -0.4, k); if (body) body.rotation.x = -0.15 * k; });
      this.sfx.play('slash'); this.slowmo(0.2, 560);
      await this.tw(0.14, k => { if (w) w.rotation.x = lerp(-2.5, 1.3, k); if (body) body.rotation.x = lerp(-0.15, 0.25, k); });
      this.slashArc(tx, th * 0.55, tz, o.rotation.y, t === 6 ? 0xffd070 : col);
      if (t === 6) this.shockwave(tx, tz, 0xffd070, 2.8);
      this.hitFx(tx, th * 0.55, tz, col, sk);
      this.die(target, sk, o);
      await this.tw(0.3, k => { if (w) w.rotation.x = lerp(1.3, 0.1, k); if (body) body.rotation.x = lerp(0.25, 0, k); });
      await this.glide(o, info.capSq, 0.32, 'walk');
    } else {                // bishop / queen / rook: magic from afar
      face(); const orb = o.userData.orb;
      this.sfx.play('charge');
      await this.tw(0.45, k => { if (orb) orb.scale.setScalar(1 + k * 1.6); if (t === 5) o.position.y = k * 0.25; if (Math.random() < 0.6) this.sprite(col, o.position.x + (Math.random() - 0.5), 1.0 + Math.random() * 0.5, o.position.z + (Math.random() - 0.5), 0.15, 0.3); });
      this.brace(target);
      const p0 = new THREE.Vector3(); (orb || o).getWorldPosition(p0); if (t === 4) p0.set(o.position.x, 1.15, o.position.z);
      const p1 = new THREE.Vector3(tx, th * 0.55, tz);
      if (t === 5) { for (let i = 0; i < 3; i++) { this.lightning(p0, p1, col); this.sfx.play('zap'); this.flash(tx, 1, tz, col, 30, 0.15); await this.wait(0.1); } }
      else { if (t === 4) { this.sfx.play('cannon'); this.shake(0.06, 0.2); this.burst(p0.x, p0.y, p0.z, col, 12, 1.5, 0.3); } await this.projectile(p0, p1, col, t === 4 ? 0.5 : 0.42, 0.55, t === 4); }
      if (orb) orb.scale.setScalar(1);
      this.slowmo(0.22, 520); if (t === 4) this.sfx.play('boom');
      this.hitFx(tx, th * 0.55, tz, col, sk);
      this.die(target, sk, o);
      await this.wait(0.35);
      await this.glide(o, info.capSq, this.durOf(t, info.from, info.capSq) * 0.7, t === 4 ? 'slide' : 'float');
    }
    await this.cineOut();
  }
  // the defender leans back before the blow
  brace(o) { const b = o.userData.body; if (!b) return; this.tw(0.25, k => { b.rotation.x = -0.18 * Math.sin(k * Math.PI / 2); }); }
  hitFx(x, y, z, col, sk) {
    this.burst(x, y, z, col, 24, 3, 0.3); this.flash(x, y + 0.3, z, col, 45, 0.4);
    if (sk === 'chaqmoq') for (let i = 0; i < 2; i++) this.lightning(new THREE.Vector3(x + (Math.random() - 0.5), 6, z + (Math.random() - 0.5)), new THREE.Vector3(x, y, z), col);
  }
  // the defeated figure falls and vanishes; how it vanishes depends on the attacker's effect
  die(o, sk, by) {
    this.pieces.forEach((v, k) => { if (v === o) this.pieces.delete(k); });
    const side = o.userData.side, p = o.position.clone(), h = o.userData.h || 1;
    const mats = [];
    const swap = make => o.traverse(m => { if (m.isMesh && m !== o.userData.shadow) { const nm = make(m.material); nm.transparent = true; m.material = nm; mats.push(nm); } });
    this.sfx.play(sk === 'muz' ? 'ice' : sk === 'olov' ? 'burn' : sk === 'oltin' ? 'coins' : 'shatter');
    this.shake(0.12, 0.35);
    const body = o.userData.body || o;
    const fade = (dur, after) => this.tw(dur, k => { mats.forEach(m => m.opacity = 1 - k); }).then(() => { this.scene.remove(o); after && after(); });
    if (sk === 'muz') {            // frozen, then shattered into ice
      swap(() => new THREE.MeshStandardMaterial({ color: 0xbfefff, emissive: 0x3a9cff, emissiveIntensity: 0.45, roughness: 0.1, metalness: 0.1, opacity: 0.9 }));
      this.burst(p.x, h * 0.5, p.z, 0xdff8ff, 20, 1.2, 0.25);
      this.wait(0.45).then(() => { this.shards(p, h, new THREE.MeshStandardMaterial({ color: 0xcff4ff, emissive: 0x2a80ff, emissiveIntensity: 0.4, roughness: 0.1, transparent: true }), 46); this.scene.remove(o); this.sfx.play('shatter'); });
      return;
    }
    if (sk === 'olov') {           // burns down into ash
      swap(m => { const n = m.clone(); if (n.isMeshStandardMaterial) { n.emissive = new THREE.Color(0xff4a00); n.emissiveIntensity = 0.0; } return n; });
      this.tw(1.1, k => { mats.forEach(m => { if (m.isMeshStandardMaterial) m.emissiveIntensity = k * 1.4; if (m.color) m.color.lerp(new THREE.Color(0x2a1408), 0.04); }); body.scale.y = 1 - k * 0.55; if (Math.random() < 0.8) this.sprite(Math.random() < 0.5 ? 0xff7a20 : 0xffc040, p.x + (Math.random() - 0.5) * 0.5, Math.random() * h, p.z + (Math.random() - 0.5) * 0.5, 0.3, 0.8, 0.6, new THREE.Vector3((Math.random() - 0.5) * 0.4, 1 + Math.random(), (Math.random() - 0.5) * 0.4)); });
      this.wait(0.7).then(() => fade(0.5, () => this.smoke(p, 0x332820, 10)));
      return;
    }
    if (sk === 'soya') {           // swallowed by shadow
      this.smoke(p, 0x1a0a2a, 22);
      this.tw(0.9, k => { o.position.y = -k * h * 0.9; });
      fade(0.9);
      return;
    }
    if (sk === 'oltin') {          // turns to gold and bursts into coins
      swap(() => new THREE.MeshStandardMaterial({ color: 0xffd24a, metalness: 1, roughness: 0.2, emissive: 0x804000, emissiveIntensity: 0.3 }));
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 8, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      pillar.position.set(p.x, 4, p.z); this.scene.add(pillar); this.fx.push({ o: pillar, life: 0.9, age: 0, kind: 'fade' });
      this.wait(0.4).then(() => { this.coins(p, h); this.scene.remove(o); });
      return;
    }
    // default and lightning: fall back, then shatter
    const dir = by ? Math.atan2(p.x - by.position.x, p.z - by.position.z) : 0;
    this.tw(0.35, k => { body.rotation.x = -k * 0.9; o.position.x = p.x + Math.sin(dir) * k * 0.15; o.position.z = p.z + Math.cos(dir) * k * 0.15; }).then(() => {
      this.shards(p, h, (() => { const m = this.mats[side].body.clone(); m.transparent = true; return m; })(), 36);
      this.burst(p.x, h * 0.5, p.z, this.skillColor(by ? by.userData.side : side), 30, 3.2, 0.35);
      this.scene.remove(o);
    });
  }
  shards(p, h, mat, n) {
    const geo = new THREE.TetrahedronGeometry(0.09, 0);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geo, mat); m.position.set(p.x + (Math.random() - 0.5) * 0.4, 0.15 + Math.random() * h, p.z + (Math.random() - 0.5) * 0.4);
      const sc = 0.5 + Math.random() * 1.3; m.scale.set(sc, sc, sc); this.scene.add(m);
      this.fx.push({ o: m, life: 1.4 + Math.random() * 0.6, age: 0, kind: 'shard', vel: new THREE.Vector3((Math.random() - 0.5) * 4, 2 + Math.random() * 4, (Math.random() - 0.5) * 4), spin: new THREE.Vector3(Math.random() * 9, Math.random() * 9, Math.random() * 9), mat });
    }
  }
  smoke(p, color, n) {
    for (let i = 0; i < n; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color, transparent: true, depthWrite: false, opacity: 0.75 }));
      sp.position.set(p.x + (Math.random() - 0.5) * 0.6, 0.1 + Math.random() * 0.8, p.z + (Math.random() - 0.5) * 0.6); this.scene.add(sp);
      this.fx.push({ o: sp, life: 1.2 + Math.random(), age: 0, kind: 'smoke', size: 0.6 + Math.random() * 0.4, vel: new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.4 + Math.random() * 0.6, (Math.random() - 0.5) * 0.5) });
    }
  }
  coins(p, h) {
    const g = new THREE.CylinderGeometry(0.07, 0.07, 0.015, 12);
    for (let i = 0; i < 26; i++) {
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xffd24a, metalness: 1, roughness: 0.25, transparent: true }));
      m.position.set(p.x, 0.3 + Math.random() * h, p.z); this.scene.add(m);
      this.fx.push({ o: m, life: 1.8, age: 0, kind: 'coin', vel: new THREE.Vector3((Math.random() - 0.5) * 3.5, 2 + Math.random() * 3, (Math.random() - 0.5) * 3.5) });
    }
    this.burst(p.x, h * 0.5, p.z, 0xffd24a, 30, 3, 0.3); this.flash(p.x, 1, p.z, 0xffd24a, 50, 0.5);
  }
  slashArc(x, y, z, rotY, color) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 6, 30, Math.PI * 0.9), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.set(x, y, z); m.rotation.set(0.3, rotY + Math.PI / 2, 2.2); this.scene.add(m);
    this.fx.push({ o: m, life: 0.4, age: 0, kind: 'arc' });
    this.burst(x, y, z, 0xffffff, 14, 2.5, 0.15);
  }
  async projectile(a, b, color, size, dur, arc) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.set(size, size, 1); this.scene.add(sp);
    const l = new THREE.PointLight(color, 15, 5, 1.6); sp.add(l);
    this.sfx.play('whoosh');
    await this.tw(dur, k => {
      sp.position.lerpVectors(a, b, k); if (arc) sp.position.y += Math.sin(k * Math.PI) * 1.6;
      this.sprite(color, sp.position.x, sp.position.y, sp.position.z, size * 0.6, 0.35, 0.3);
    });
    this.scene.remove(sp); this.flash(b.x, b.y, b.z, color, 45, 0.45); this.burst(b.x, b.y, b.z, color, 24, 3, 0.35);
  }
  lightning(a, b, color) {
    const pts = [a.clone()], n = 10;
    for (let i = 1; i < n; i++) { const p = a.clone().lerp(b, i / n); p.x += (Math.random() - 0.5) * 0.5; p.y += (Math.random() - 0.5) * 0.5; p.z += (Math.random() - 0.5) * 0.5; pts.push(p); }
    pts.push(b.clone());
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.022, 5, false);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
    const glow = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.08, 6, false), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.scene.add(m); this.scene.add(glow);
    this.fx.push({ o: m, life: 0.25, age: 0, kind: 'fade' }, { o: glow, life: 0.3, age: 0, kind: 'fade' });
  }
  async promote(o, type, s) {
    const side = o.userData.side, col = this.mats[side].glowHex;
    this.sfx.play('promote');
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 8, 24, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    pillar.position.set(sqX(s), 4, sqZ(s)); this.scene.add(pillar);
    await this.tw(0.5, k => { pillar.material.opacity = k * 0.7; o.scale.setScalar(1 - k * 0.9); });
    this.scene.remove(o);
    const n = this.spawn(type, side, s); n.scale.setScalar(0.1);
    this.burst(sqX(s), 0.8, sqZ(s), col, 40, 3, 0.35); this.flash(sqX(s), 1.2, sqZ(s), col, 60, 0.6);
    await this.tw(0.5, k => { pillar.material.opacity = 0.7 * (1 - k); n.scale.setScalar(0.1 + 0.9 * easeOut(k)); });
    this.scene.remove(pillar);
  }
  async kingFall(s) {
    const o = this.pieces.get(s); if (!o) return;
    this.sfx.play('fall');
    const body = o.userData.body || o;
    await this.tw(1.2, k => { body.rotation.x = easeOut(k) * 1.45; body.position.z = easeOut(k) * 0.05; });
    this.shake(0.15, 0.5); this.burst(o.position.x, 0.2, o.position.z, 0xb8a888, 30, 2, 0.4);
  }
  celebrate(side) {
    const col = this.mats[side].glowHex;
    this.pieces.forEach(o => { if (o.userData.side === side) { const p = o.position; for (let i = 0; i < 3; i++) setTimeout(() => this.burst(p.x, 1.2, p.z, i % 2 ? 0xffd070 : col, 10, 2.4, 0.25), i * 300 + Math.random() * 400); o.userData.cheer = 2.5; } });
  }
  /* ---------- frame ---------- */
  frame() {
    const real = performance.now(), t = (real - this.t0) / 1000, raw = Math.min(0.25, (real - (this.last || real)) / 1000); this.last = real;
    // animations follow real time even on slow phones; particles use a capped step for stable physics
    const rdt = Math.min(0.05, raw); this.vnow += raw * this.timeScale * 1000; const now = this.vnow;
    const dt = Math.min(0.06, raw * this.timeScale);
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const w = this.tweens[i], k = Math.min(1, (now - w.t0) / w.dur);
      w.fn(k); if (k >= 1) { this.tweens.splice(i, 1); w.res(); }
    }
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i]; f.age += dt; const k = f.age / f.life;
      if (k >= 1) { this.scene.remove(f.o); this.fx.splice(i, 1); continue; }
      if (f.kind === 'sprite') { if (f.vel) { f.o.position.addScaledVector(f.vel, dt); f.vel.y -= dt * 1.5; } const s = f.size * (1 + k * f.grow); f.o.scale.set(s, s, 1); f.o.material.opacity = 1 - k; }
      else if (f.kind === 'shard') { f.vel.y -= 9.8 * dt; f.o.position.addScaledVector(f.vel, dt); if (f.o.position.y < 0.05) { f.o.position.y = 0.05; f.vel.y *= -0.35; f.vel.x *= 0.7; f.vel.z *= 0.7; } f.o.rotation.x += f.spin.x * dt; f.o.rotation.y += f.spin.y * dt; f.mat.opacity = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4; }
      else if (f.kind === 'light') f.o.intensity = f.i0 * (1 - k);
      else if (f.kind === 'ring') { const s = 1 + k * f.r * 4; f.o.scale.set(s, s, s); f.o.material.opacity = 0.9 * (1 - k); }
      else if (f.kind === 'arc') { f.o.material.opacity = 1 - k; f.o.rotation.z += dt * 9; f.o.scale.setScalar(1 + k * 0.6); }
      else if (f.kind === 'fade') f.o.material.opacity = 1 - k;
      else if (f.kind === 'smoke') { f.o.position.addScaledVector(f.vel, dt); const s = f.size * (1 + k * 2.5); f.o.scale.set(s, s, 1); f.o.material.opacity = 0.75 * (1 - k); f.o.material.rotation += dt; }
      else if (f.kind === 'coin') { f.vel.y -= 9.8 * dt; f.o.position.addScaledVector(f.vel, dt); if (f.o.position.y < 0.03) { f.o.position.y = 0.03; f.vel.y *= -0.4; f.vel.x *= 0.6; f.vel.z *= 0.6; } f.o.rotation.x += 12 * dt; f.o.rotation.y += 7 * dt; f.o.material.opacity = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3; }
    }
    // idle life: breathing figures, floating orbs, flickering fire
    this.pieces.forEach(o => {
      const u = o.userData, b = u.body; if (!b) return;
      const ph = t * 1.6 + u.phase;
      if (u.cheer > 0) { u.cheer -= dt; b.position.y = 0.1 + Math.abs(Math.sin(t * 9 + u.phase)) * 0.25; }
      else b.position.y = 0.1 + Math.sin(ph) * 0.006;
      if (u.orb) { u.orb.rotation.y = t * 1.5; if (u.orb.userData.ring) u.orb.userData.ring.rotation.x = t * 2; }
      if (u.head) u.head.rotation.y = Math.sin(ph * 0.37) * 0.25;
    });
    this.flames.forEach((f, i) => { const s = 1.2 + Math.sin(t * 13 + i * 2) * 0.15 + Math.random() * 0.12; f.scale.set(s, s * 1.4, 1); });
    this.armillary.rotation.y = t * 0.2; this.armillary.children[0].rotation.x = t * 0.3; this.armillary.children[1].rotation.z = t * 0.25;
    if (this.checkM.visible) this.checkM.material.opacity = 0.6 + Math.sin(t * 8) * 0.4;
    // camera
    const v = this.view; if (this.menuSpin) v.targetAz += rdt * 0.12; v.az += (v.targetAz - v.az) * Math.min(1, rdt * 3);
    const cx = Math.sin(v.az) * Math.cos(v.el) * v.dist, cz = Math.cos(v.az) * Math.cos(v.el) * v.dist, cy = Math.sin(v.el) * v.dist;
    const pos = new THREE.Vector3(cx, cy, cz), look = new THREE.Vector3(Math.sin(v.az) * 0.2, -0.1, Math.cos(v.az) * 0.2);
    // cinematic camera: blend toward the fight
    if (this.camOv && this.camW > 0) { const w = ease(this.camW); pos.lerp(this.camOv.pos, w); look.lerp(this.camOv.look, w); }
    this.camera.position.copy(pos);
    if (this.shakeT > 0) { this.shakeT -= rdt; this.camera.position.x += (Math.random() - 0.5) * this.shakeP; this.camera.position.y += (Math.random() - 0.5) * this.shakeP; }
    this.camera.lookAt(look);
    if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
  }
}
