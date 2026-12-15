// The 3D world: a marble board in a starlit hall, the fantasy figures, picking and the battle animations.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makePiece } from './pieces.js';
import { setMaterials, paintBoard, paintFrame } from './styles.js';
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

// procedural wood: base colour, long grain lines and a few darker streaks
function wood(x, X, Y, w, h, base, line, along) {
  x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip();
  x.fillStyle = base; x.fillRect(X, Y, w, h);
  const n = Math.round((along ? h : w) / 3.2);
  for (let i = 0; i < n; i++) {
    const o = Math.random() * (along ? h : w), a = 0.05 + Math.random() * 0.16, amp = 2 + Math.random() * 6, fr = 0.004 + Math.random() * 0.01, ph = Math.random() * 6;
    x.strokeStyle = line + a + ')'; x.lineWidth = 0.6 + Math.random() * 1.8; x.beginPath();
    for (let t = 0; t <= (along ? w : h); t += 8) { const d = Math.sin(t * fr + ph) * amp + Math.sin(t * fr * 3.1 + ph) * amp * 0.3; if (along) x.lineTo(X + t, Y + o + d); else x.lineTo(X + o + d, Y + t); }
    x.stroke();
  }
  const g = along ? x.createLinearGradient(X, Y, X, Y + h) : x.createLinearGradient(X, Y, X + w, Y);
  g.addColorStop(0, 'rgba(255,255,255,0.04)'); g.addColorStop(0.5, 'rgba(0,0,0,0.05)'); g.addColorStop(1, 'rgba(255,255,255,0.03)');
  x.fillStyle = g; x.fillRect(X, Y, w, h); x.restore();
}

export class Board3D {
  constructor(canvas, opt = {}) {
    this.opt = opt; this.sfx = opt.sfx || { play() { } };
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.quality = opt.quality || 'mid';
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, { high: 2, mid: 2, low: 1.5 }[this.quality]));
    r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
    this.view = { az: 0, el: 1.0, dist: 17, side: 'w', targetAz: 0 };
    this.mats = setMaterials(opt.set || 0); this.boardIdx = opt.board || 0;
    this.glowTex = glowTexture();
    this.tweens = []; this.fx = []; this.pieces = new Map(); this.speed = 1; this.t0 = performance.now();
    this.vnow = 0; this.timeScale = 1; this.cineMode = 'off'; this.skill = { w: 'nur', b: 'nur' }; this.camOv = null; this.camW = 0;
    this.buildWorld(); this.buildBoard(this.boardIdx); this.buildRails(); this.buildMarkers();
    this.ray = new THREE.Raycaster(); this.ptr = new THREE.Vector2();
    this.bindInput(canvas);
    this.setupComposer();
    window.addEventListener('resize', () => this.resize()); this.resize();
    const loop = () => { requestAnimationFrame(loop); this.frame(); }; loop();
  }
  // glow (bloom) makes the gems, orbs, magic and fire shine like in the concept art
  setupComposer() {
    this.composer = null;
    return;   // classic look: no glow post-processing
    try {
      const c = new EffectComposer(this.renderer); c.addPass(new RenderPass(this.scene, this.camera));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), this.quality === 'high' ? 0.55 : 0.45, 0.5, 0.94); c.addPass(this.bloom);
      c.addPass(new OutputPass()); this.composer = c;
    } catch (e) { this.composer = null; }
  }
  setQuality(q) { this.quality = q; this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, { high: 2, mid: 2, low: 1.5 }[q])); this.setupComposer(); this.resize(); }
  resize() {
    const w = this.renderer.domElement.clientWidth || innerWidth, h = this.renderer.domElement.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
    if (this.composer) { this.composer.setPixelRatio(this.renderer.getPixelRatio()); this.composer.setSize(w, h); if (this.bloom) this.bloom.resolution.set(w * (this.quality === 'high' ? 0.5 : 0.35), h * (this.quality === 'high' ? 0.5 : 0.35)); }
    // fit the board: wider screens can come closer
    this.view.dist = w / h > 1.5 ? 18.6 : w / h > 1 ? 20 : 27;
    this.camera.updateProjectionMatrix();
  }
  /* ---------- world ---------- */
  buildWorld() {
    const s = this.scene;
    s.background = new THREE.Color(0x2a1d14);
    s.add(new THREE.HemisphereLight(0xffffff, 0x3a2a1c, 0.75));
    const key = this.key = new THREE.DirectionalLight(0xfff6ea, 2.4); key.position.set(-5, 10, 8); s.add(key); s.add(key.target);
    const fill = new THREE.DirectionalLight(0xffffff, 0.5); fill.position.set(-6, 6, -4); s.add(fill);
    // wooden table made of planks
    const tc = document.createElement('canvas'); tc.width = 1024; tc.height = 1024; const x = tc.getContext('2d');
    const planks = 6, ph = 1024 / planks;
    for (let i = 0; i < planks; i++) { const shade = [ '#4a3122', '#523626', '#45301f', '#4e3324', '#563a28', '#47301f'][i]; wood(x, 0, i * ph, 1024, ph, shade, 'rgba(20,10,4,', true); x.fillStyle = 'rgba(10,5,2,0.8)'; x.fillRect(0, i * ph, 1024, 3); }
    const tt = new THREE.CanvasTexture(tc); tt.colorSpace = THREE.SRGBColorSpace; tt.wrapS = tt.wrapT = THREE.RepeatWrapping; tt.repeat.set(3, 3); tt.anisotropy = 4;
    const table = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: tt, roughness: 0.75, metalness: 0 }));
    table.rotation.x = -Math.PI / 2; table.rotation.z = Math.PI / 2; table.position.y = -0.62; table.receiveShadow = true; s.add(table);
    this.flames = []; this.armillary = new THREE.Group(); this.armillary.add(new THREE.Group(), new THREE.Group());
  }
  buildBoard(i = 0) {
    const s = this.scene;
    if (this.boardMeshes) this.boardMeshes.forEach(m => { s.remove(m); m.geometry.dispose(); });
    const P = paintBoard(i);
    const tex = new THREE.CanvasTexture(P.canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshStandardMaterial({ map: tex, roughness: P.rough, metalness: P.metal, envMapIntensity: 0.5 }));
    top.rotation.x = -Math.PI / 2; top.position.y = 0.001; s.add(top); this.boardTop = top;
    const ftex = new THREE.CanvasTexture(paintFrame(P.frame)); ftex.colorSpace = THREE.SRGBColorSpace; ftex.anisotropy = 4;
    const royal = P.frame.kind === 'gold' || P.frame.kind === 'royal';
    const sideM = new THREE.MeshStandardMaterial({ color: P.frame.side, roughness: 0.35, metalness: royal ? 0.3 : 0 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.6, 9.0), [sideM, sideM, new THREE.MeshStandardMaterial({ map: ftex, roughness: 0.4 }), sideM, sideM, sideM]);
    frame.position.y = -0.302; s.add(frame);
    this.boardMeshes = [top, frame];
    if (royal) {   // gold edging around the frame
      const gold = new THREE.MeshStandardMaterial({ color: 0xe8b84f, metalness: 1, roughness: 0.22 });
      for (const [w, d, x, z] of [[9.1, 0.08, 0, 4.52], [9.1, 0.08, 0, -4.52], [0.08, 9.1, 4.52, 0], [0.08, 9.1, -4.52, 0]]) { const e = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), gold); e.position.set(x, -0.02, z); s.add(e); this.boardMeshes.push(e); }
      if (P.frame.kind === 'royal') for (const [x, z] of [[4.25, 4.25], [-4.25, 4.25], [4.25, -4.25], [-4.25, -4.25]]) { const g = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), new THREE.MeshStandardMaterial({ color: 0x9a1030, metalness: 0.2, roughness: 0.05, emissive: 0x300008 })); g.position.set(x, 0.05, z); g.scale.y = 0.6; s.add(g); this.boardMeshes.push(g); }
    }
  }
  setBoardStyle(i) { this.boardIdx = i; this.buildBoard(i); }
  setPieceSet(i, chess) { this.mats = setMaterials(i); if (chess) this.setPosition(chess); }
  /* ---------- the polished royal side tables where captured pieces are lined up ---------- */
  buildRails() {
    const s = this.scene;
    const lac = new THREE.MeshPhysicalMaterial({ color: 0x4a1410, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xe0b050, metalness: 1, roughness: 0.25 });
    const velvet = new THREE.MeshStandardMaterial({ color: 0x2a0f2e, roughness: 1 });
    this.rails = {};
    for (const [side, x] of [['w', 6.25], ['b', -6.25]]) {
      const g = new THREE.Group(); g.position.set(x, -0.42, 0); s.add(g);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.38, 8.6), lac); g.add(slab);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.02, 8.3), velvet); pad.position.y = 0.2; g.add(pad);
      for (const [w, d, px, pz] of [[1.95, 0.06, 0, 4.3], [1.95, 0.06, 0, -4.3], [0.06, 8.65, 0.95, 0], [0.06, 8.65, -0.95, 0]]) { const e = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), gold); e.position.set(px, 0.2, pz); g.add(e); }
      this.rails[side] = { group: g, x, items: [] };
    }
  }
  // where the n-th captured piece of a captor stands (two rows on its table)
  railSlot(side, n) { const r = this.rails[side], col = n % 2, row = Math.floor(n / 2); const dir = side === 'w' ? 1 : -1; return new THREE.Vector3(r.x + (col ? 0.42 : -0.42), -0.22, dir * (3.6 - row * 0.95)); }
  putOnRail(o, captor, animate = true) {
    const r = this.rails[captor], slot = this.railSlot(captor, r.items.length); r.items.push(o);
    if (!o.parent) this.scene.add(o);
    const p0 = o.position.clone(), s0 = o.scale.x, s1 = 0.78;
    if (!animate) { o.position.copy(slot); o.scale.setScalar(s1); return; }
    this.tw(0.7, k => { const e = ease(k); o.position.x = lerp(p0.x, slot.x, e); o.position.z = lerp(p0.z, slot.z, e); o.position.y = lerp(p0.y, slot.y, e) + Math.sin(k * Math.PI) * 1.2; o.scale.setScalar(lerp(s0, s1, e)); }).then(() => this.sfx.play('place'));
  }
  clearRails() { for (const k in this.rails) { this.rails[k].items.forEach(o => this.scene.remove(o)); this.rails[k].items = []; } }
  // rebuild the side tables from the material missing on the board (after undo or a new game)
  syncRails(chess) {
    this.clearRails();
    const start = { 1: 8, 2: 2, 3: 2, 4: 2, 5: 1 }, have = { w: {}, b: {} };
    for (let s = 0; s < 128; s++) { if (s & 0x88) continue; const p = chess.b[s]; if (!p) continue; const sd = p & 8 ? 'b' : 'w'; have[sd][p & 7] = (have[sd][p & 7] || 0) + 1; }
    for (const lost of ['w', 'b']) { const captor = lost === 'w' ? 'b' : 'w'; for (const t of [5, 4, 3, 2, 1]) { const n = Math.max(0, start[t] - (have[lost][t] || 0)); for (let k = 0; k < n; k++) { const o = makePiece(t, lost, this.mats); o.rotation.y = lost === 'w' ? Math.PI : 0; this.putOnRail(o, captor, false); } } }
  }
  buildMarkers() {
    const s = this.scene;
    const plane = (color, op, size = 0.98) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, })); m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.visible = false; s.add(m); return m; };
    this.selM = plane(0x2e9e4f, 0.5); this.lastA = plane(0xf0d040, 0.3); this.lastB = plane(0xf0d040, 0.42);
    this.checkM = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xff2020, blending: THREE.AdditiveBlending, depthWrite: false })); this.checkM.scale.set(1.8, 1.8, 1); this.checkM.visible = false; s.add(this.checkM);
    this.dots = []; this.dotGeo = new THREE.CircleGeometry(0.14, 20); this.ringGeo = new THREE.RingGeometry(0.36, 0.46, 32);
    this.dotMat = new THREE.MeshBasicMaterial({ color: 0x1d6b37, transparent: true, opacity: 0.6, depthWrite: false });
    this.ringMat = new THREE.MeshBasicMaterial({ color: 0xc02020, transparent: true, opacity: 0.7, depthWrite: false });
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
        if (this.picker) { this.picker(this.ray); down = null; return; }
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
    if (this.rails) this.syncRails(chess);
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
  // classic: the piece is lifted a little, carried and put down with a wooden click (the knight hops)
  async glide(o, to, dur, kind) {
    const x0 = o.position.x, z0 = o.position.z, x1 = sqX(to), z1 = sqZ(to);
    const dist = Math.hypot(x1 - x0, z1 - z0), hop = kind === 'leap' ? 0.55 : Math.min(0.22, 0.08 + dist * 0.03);
    await this.tw(dur, t => { const e = ease(t); o.position.x = lerp(x0, x1, e); o.position.z = lerp(z0, z1, e); o.position.y = Math.sin(t * Math.PI) * hop; });
    o.position.set(x1, 0, z1); this.sfx.play('place');
  }
  // a captured piece is taken off the board by an invisible hand
  takeOff(o) { this.putOnRail(o, o.userData.side === 'w' ? 'b' : 'w'); }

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
  kindOf(type) { return type === 2 ? 'leap' : 'lift'; }
  durOf(type, from, to) { const d = Math.hypot(sqX(to) - sqX(from), sqZ(to) - sqZ(from)); return type === 2 ? 0.55 : 0.3 + d * 0.08; }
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
    const dur = this.durOf(info.type, info.from, info.to), mv = this.glide(o, info.to, dur, this.kindOf(info.type));
    await this.wait(dur * 0.55); this.takeOff(target); this.sfx.play('place');
    await mv;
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
    this.sfx.play('promote');
    await this.tw(0.3, k => { o.position.y = k * 0.5; });
    this.scene.remove(o);
    const n = this.spawn(type, o.userData.side, s); n.position.y = 0.5;
    await this.tw(0.3, k => { n.position.y = 0.5 * (1 - k); }); this.sfx.play('place');
  }
  async kingFall(s) {
    const o = this.pieces.get(s); if (!o) return;
    this.sfx.play('fall');
    const body = o.userData.body || o;
    await this.tw(1.2, k => { body.rotation.x = easeOut(k) * 1.45; body.position.z = easeOut(k) * 0.05; });
  }
  celebrate(side) {
    const col = this.mats[side].glowHex;
    this.pieces.forEach(o => { if (o.userData.side === side) o.userData.cheer = 1.2; });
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
      if (u.cheer > 0) { u.cheer -= dt; b.position.y = Math.abs(Math.sin(t * 6 + u.phase)) * 0.06; }
      else b.position.y = 0;
      if (u.orb) { u.orb.rotation.y = t * 1.5; if (u.orb.userData.ring) u.orb.userData.ring.rotation.x = t * 2; }
      if (u.head) u.head.rotation.y = Math.sin(ph * 0.37) * 0.25;
    });
    this.flames.forEach((f, i) => { const s = 1.2 + Math.sin(t * 13 + i * 2) * 0.15 + Math.random() * 0.12; f.scale.set(s, s * 1.4, 1); });
    this.armillary.rotation.y = t * 0.2; this.armillary.children[0].rotation.x = t * 0.3; this.armillary.children[1].rotation.z = t * 0.25;
    if (this.checkM.visible) this.checkM.material.opacity = 0.6 + Math.sin(t * 8) * 0.4;
    // camera
    const v = this.view; if (this.menuSpin) v.targetAz += rdt * 0.12; v.az += (v.targetAz - v.az) * Math.min(1, rdt * 3);
    const dist = v.dist * (this.triMode ? 1.72 : 1), el = this.triMode ? Math.max(v.el, 1.12) : v.el;
    const cx = Math.sin(v.az) * Math.cos(el) * dist, cz = Math.cos(v.az) * Math.cos(el) * dist, cy = Math.sin(el) * dist;
    const pos = new THREE.Vector3(cx, cy, cz), look = new THREE.Vector3(Math.sin(v.az) * 0.2, -0.1, Math.cos(v.az) * 0.2);
    // cinematic camera: blend toward the fight
    if (this.camOv && this.camW > 0) { const w = ease(this.camW); pos.lerp(this.camOv.pos, w); look.lerp(this.camOv.look, w); }
    this.camera.position.copy(pos);
    if (this.shakeT > 0) { this.shakeT -= rdt; this.camera.position.x += (Math.random() - 0.5) * this.shakeP; this.camera.position.y += (Math.random() - 0.5) * this.shakeP; }
    this.camera.lookAt(look);
    if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
  }
}
