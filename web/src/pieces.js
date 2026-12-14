// Shaxmat 3D v3 — full 3D fantasy figures built from code (no model files, no flat cut-outs).
// White = polished gold with blue magic, Black = obsidian with violet magic (like the concept art).
// pawn — armoured footman with sword & shield, knight — dragon head on a scaled neck,
// bishop — high mage with mitre and staff, rook — gothic fortress tower,
// queen — sorceress with spiked crown and orb, king — caped king with cross crown and great sword.
import * as THREE from 'three';

const V = (x, y) => new THREE.Vector2(x, y);
const GEO = new Map();
const geo = (key, make) => { let g = GEO.get(key); if (!g) { g = make(); GEO.set(key, g); } return g; };

export function makeMaterials() {
  const m = {};
  for (const side of ['w', 'b']) {
    const W = side === 'w';
    const glowHex = W ? 0x7fd8ff : 0xb44dff;
    m[side] = {
      body: new THREE.MeshStandardMaterial({ color: W ? 0xc79a3c : 0x17131d, roughness: W ? 0.3 : 0.18, metalness: W ? 1.0 : 0.55, envMapIntensity: W ? 1.0 : 1.3 }),
      cloth: new THREE.MeshStandardMaterial({ color: W ? 0x8c6422 : 0x221a2d, roughness: W ? 0.48 : 0.42, metalness: W ? 0.85 : 0.35, envMapIntensity: 0.9 }),
      trim: new THREE.MeshStandardMaterial({ color: W ? 0xffd479 : 0x8d7ab0, roughness: 0.16, metalness: 1.0, envMapIntensity: 1.4 }),
      steel: new THREE.MeshStandardMaterial({ color: W ? 0xe6edf5 : 0xa69fc2, roughness: 0.14, metalness: 1.0, envMapIntensity: 1.5 }),
      skin: new THREE.MeshStandardMaterial({ color: W ? 0xe0b562 : 0x2b2335, roughness: 0.35, metalness: W ? 0.9 : 0.4 }),
      dark: new THREE.MeshStandardMaterial({ color: W ? 0x3a2808 : 0x07060a, roughness: 0.6, metalness: 0.3 }),
      fur: new THREE.MeshStandardMaterial({ color: W ? 0xf3e7cf : 0x4b4256, roughness: 0.95, metalness: 0 }),
      glow: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: glowHex, emissiveIntensity: 2.2, roughness: 0.4 }),
      gem: new THREE.MeshStandardMaterial({ color: W ? 0x1a5d8a : 0x4a1470, emissive: glowHex, emissiveIntensity: 0.9, roughness: 0.05, metalness: 0.2 }),
      glowHex
    };
  }
  return m;
}

/* ---------------- geometry helpers ---------------- */
function mesh(g, mat, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); return o; }
function lathe(key, pts, mat, seg = 36) { return new THREE.Mesh(geo('L' + key + seg, () => { const g = new THREE.LatheGeometry(pts, seg); g.computeVertexNormals(); return g; }), mat); }
// tube whose radius changes along the curve (necks, horns, tails, staffs)
function vtube(key, points, rFn, tubular = 40, radial = 14) {
  return geo('T' + key, () => {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    const g = new THREE.TubeGeometry(curve, tubular, 1, radial, false);
    const pos = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= tubular; i++) {
      const t = i / tubular; curve.getPointAt(t, c); const r = rFn(t);
      for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j; v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c); pos.setXYZ(k, v.x, v.y, v.z); }
    }
    g.computeVertexNormals(); return g;
  });
}
const sphere = (r, ws = 20, hs = 14) => geo(`S${r}_${ws}`, () => new THREE.SphereGeometry(r, ws, hs));
const cone = (r, h, s = 12) => geo(`C${r}_${h}_${s}`, () => new THREE.ConeGeometry(r, h, s));
const cyl = (r1, r2, h, s = 20) => geo(`Y${r1}_${r2}_${h}_${s}`, () => new THREE.CylinderGeometry(r1, r2, h, s));
const box = (x, y, z) => geo(`B${x}_${y}_${z}`, () => new THREE.BoxGeometry(x, y, z));
const torus = (r, t, s = 40, ts = 10, arc = Math.PI * 2) => geo(`R${r}_${t}_${arc}`, () => new THREE.TorusGeometry(r, t, ts, s, arc));
const octa = r => geo('O' + r, () => new THREE.OctahedronGeometry(r, 0));

function ring(g, M, r, y, t = 0.012, mat) { const o = mesh(torus(r, t), mat || M.trim, 0, y, 0); o.rotation.x = Math.PI / 2; g.add(o); return o; }
function studs(g, M, n, r, y, size = 0.022, mat, phase = 0) {
  for (let i = 0; i < n; i++) { const a = (i + phase) / n * Math.PI * 2; const s = mesh(octa(size), mat || M.gem, Math.sin(a) * r, y, Math.cos(a) * r); s.scale.set(1, 1.4, 0.7); s.lookAt(0, y, 0); g.add(s); }
}

/* ---------------- shared parts ---------------- */
// tiered ornate pedestal, the same family for every figure (like the art: carved bases with a magic ring)
function pedestal(M, side, r = 0.37) {
  const g = new THREE.Group(), k = r / 0.37;
  g.add(lathe('ped' + r, [V(0, 0), V(0.37 * k, 0), V(0.38 * k, 0.015), V(0.375 * k, 0.04), V(0.35 * k, 0.05), V(0.345 * k, 0.065), V(0.32 * k, 0.075), V(0.30 * k, 0.095), V(0.31 * k, 0.11), V(0.29 * k, 0.125), V(0.255 * k, 0.135), V(0, 0.14)], M.body, 44));
  ring(g, M, 0.372 * k, 0.03, 0.012);
  ring(g, M, 0.305 * k, 0.11, 0.01);
  const gl = mesh(torus(0.335 * k, 0.006, 48, 6), M.glow, 0, 0.068, 0); gl.rotation.x = Math.PI / 2; g.add(gl);
  studs(g, M, 8, 0.36 * k, 0.03, 0.016 * k);
  return g;
}
function head(M, side, r = 0.072, eyes = true) {
  const g = new THREE.Group();
  const s = mesh(sphere(r), M.skin); s.scale.set(0.9, 1.05, 0.95); g.add(s);
  if (eyes && side === 'b') {
    const e = sphere(r * 0.13, 8, 6);
    g.add(mesh(e, M.glow, -r * 0.36, r * 0.1, r * 0.84), mesh(e, M.glow, r * 0.36, r * 0.1, r * 0.84));
  } else if (eyes) {
    const e = sphere(r * 0.1, 8, 6);
    g.add(mesh(e, M.dark, -r * 0.34, r * 0.1, r * 0.86), mesh(e, M.dark, r * 0.34, r * 0.1, r * 0.86));
  }
  return g;
}
function arm(M, len, mat, r = 0.028) { // hangs from origin downwards
  const g = new THREE.Group();
  g.add(mesh(sphere(r * 1.5, 14, 10), mat || M.body));
  const a = mesh(cyl(r, r * 0.85, len, 12), mat || M.body, 0, -len / 2, 0); g.add(a);
  g.add(mesh(sphere(r * 1.05, 12, 8), M.trim, 0, -len, 0));
  return g;
}
function sword(M, len = 0.44, w = 0.03, glow = true) { // origin at the grip, blade points up (+y)
  const g = new THREE.Group();
  const blade = mesh(box(w, len, w * 0.22), M.steel, 0, len / 2 + 0.03, 0); g.add(blade);
  const edge = mesh(box(w * 1.35, len * 0.96, w * 0.08), M.steel, 0, len / 2 + 0.03, 0); g.add(edge);
  const tip = mesh(cone(w * 0.68, w * 1.8, 4), M.steel, 0, len + 0.03 + w * 0.9, 0); tip.rotation.y = Math.PI / 4; tip.scale.z = 0.3; g.add(tip);
  if (glow) g.add(mesh(box(w * 0.22, len * 0.8, w * 0.3), M.glow, 0, len / 2 + 0.03, 0));
  const guard = mesh(box(w * 4.4, w * 0.55, w * 0.9), M.trim, 0, 0.02, 0); g.add(guard);
  g.add(mesh(sphere(w * 0.5, 8, 6), M.gem, -w * 2.3, 0.02, 0), mesh(sphere(w * 0.5, 8, 6), M.gem, w * 2.3, 0.02, 0));
  g.add(mesh(cyl(w * 0.32, w * 0.32, 0.1, 8), M.dark, 0, -0.04, 0));
  g.add(mesh(sphere(w * 0.62, 10, 8), M.trim, 0, -0.1, 0));
  return g;
}

/* ---------------- PAWN: armoured footman ---------------- */
function pawn(M, side) {
  const g = new THREE.Group(); g.add(pedestal(M, side, 0.33));
  const body = new THREE.Group(); body.position.y = 0.1; g.add(body);
  // tunic skirt, belt, breastplate
  body.add(lathe('pskirt', [V(0, 0.03), V(0.2, 0.03), V(0.205, 0.05), V(0.17, 0.16), V(0.13, 0.3), V(0, 0.3)], M.cloth, 32));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const p = mesh(box(0.055, 0.15, 0.02), M.body, Math.sin(a) * 0.17, 0.12, Math.cos(a) * 0.17); p.rotation.y = a; p.rotation.x = Math.cos(0) * 0.0; p.lookAt(0, 0.4, 0); p.rotateX(Math.PI / 2); body.add(p); }
  ring(body, M, 0.132, 0.3, 0.016);
  body.add(lathe('pchest', [V(0, 0.3), V(0.13, 0.3), V(0.145, 0.36), V(0.15, 0.43), V(0.13, 0.5), V(0.07, 0.53), V(0, 0.535)], M.body, 32));
  const emb = mesh(octa(0.03), M.gem, 0, 0.42, 0.148); emb.scale.set(1, 1.3, 0.5); body.add(emb);
  ring(body, M, 0.078, 0.53, 0.01);
  // pauldrons
  for (const sx of [-1, 1]) { const p = mesh(sphere(0.062, 16, 10), M.body, sx * 0.13, 0.49, 0); p.scale.set(1.1, 0.75, 1.05); body.add(p); body.add(mesh(torus(0.05, 0.008, 20, 6), M.trim, sx * 0.13, 0.475, 0)).children.at(-1).rotation.x = Math.PI / 2; }
  // helmet with visor slit and crest
  const hd = new THREE.Group(); hd.position.y = 0.61; body.add(hd);
  hd.add(lathe('phelm', [V(0, -0.075), V(0.07, -0.075), V(0.078, -0.03), V(0.08, 0.02), V(0.065, 0.065), V(0.03, 0.088), V(0, 0.092)], M.body, 28));
  hd.add(mesh(box(0.11, 0.014, 0.03), side === 'b' ? M.glow : M.dark, 0, 0.0, 0.07));
  hd.add(mesh(box(0.012, 0.06, 0.02), M.trim, 0, -0.04, 0.078));
  for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; const c = mesh(box(0.016, 0.05 - Math.abs(i - 3) * 0.005, 0.03), side === 'w' ? M.trim : M.cloth, 0, 0.09 + Math.cos(a) * 0.012, Math.sin(a) * 0.075); c.rotation.x = a; hd.add(c); }
  ring(hd, M, 0.079, -0.03, 0.007);
  // sword arm (swings) and shield arm
  const sw = new THREE.Group(); sw.position.set(0.15, 0.48, 0.0); body.add(sw);
  const ra = arm(M, 0.17); ra.rotation.x = -0.5; sw.add(ra);
  const s = sword(M, 0.36, 0.026); s.position.set(0, -0.15, 0.09); s.rotation.x = 0.25; sw.add(s);
  sw.rotation.x = 0.1;
  const sh = new THREE.Group(); sh.position.set(-0.16, 0.36, 0.07); sh.rotation.y = -0.35; body.add(sh);
  const disc = mesh(cyl(0.1, 0.1, 0.022, 28), M.body); disc.rotation.x = Math.PI / 2; disc.scale.set(0.85, 1, 1.15); sh.add(disc);
  const rim = mesh(torus(0.1, 0.01, 30, 6), M.trim); rim.scale.set(0.85, 1.15, 1); sh.add(rim);
  const boss = mesh(sphere(0.03, 12, 8), M.trim, 0, 0, 0.015); boss.scale.z = 0.6; sh.add(boss);
  sh.add(mesh(octa(0.022), M.glow, 0, 0.055, 0.013), mesh(octa(0.022), M.glow, 0, -0.055, 0.013));
  g.userData = { body, weapon: sw, h: 0.85, head: hd };
  return g;
}

/* ---------------- ROOK: gothic fortress tower ---------------- */
function rook(M, side) {
  const g = new THREE.Group(); g.add(pedestal(M, side, 0.37));
  const body = new THREE.Group(); body.position.y = 0.1; g.add(body);
  body.add(lathe('rtower', [V(0, 0.03), V(0.27, 0.03), V(0.27, 0.08), V(0.24, 0.11), V(0.22, 0.2), V(0.205, 0.62), V(0.225, 0.66), V(0.27, 0.71), V(0.28, 0.76), V(0, 0.76)], M.body, 8));
  for (const y of [0.11, 0.36, 0.62]) { const r = mesh(torus(0.232 - y * 0.04, 0.013, 8, 6), M.trim, 0, y, 0); r.rotation.x = Math.PI / 2; r.rotation.z = Math.PI / 8; body.add(r); }
  // stone courses
  for (let i = 0; i < 4; i++) { const r = mesh(torus(0.214 - i * 0.003, 0.004, 8, 4), M.dark, 0, 0.2 + i * 0.1, 0); r.rotation.x = Math.PI / 2; r.rotation.z = Math.PI / 8; body.add(r); }
  // buttresses
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + Math.PI / 4, bg = new THREE.Group(); bg.rotation.y = a; body.add(bg);
    bg.add(mesh(box(0.05, 0.36, 0.07), M.body, 0, 0.26, 0.225));
    const cap = mesh(box(0.05, 0.11, 0.07), M.body, 0, 0.47, 0.205); cap.rotation.x = -0.45; bg.add(cap);
    bg.add(mesh(cone(0.026, 0.09, 4), M.trim, 0, 0.47, 0.245));
  }
  // arched windows that glow from inside, door
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2, wg = new THREE.Group(); wg.rotation.y = a; body.add(wg);
    for (const y of [0.28, 0.5]) {
      if (i === 0 && y === 0.28) continue;
      wg.add(mesh(box(0.045, 0.08, 0.02), M.glow, 0, y, 0.205));
      const arch = mesh(cyl(0.0225, 0.0225, 0.02, 12, 1), M.glow, 0, y + 0.04, 0.205); arch.rotation.x = Math.PI / 2; wg.add(arch);
      wg.add(mesh(box(0.065, 0.012, 0.03), M.trim, 0, y - 0.045, 0.21));
    }
  }
  const door = mesh(box(0.09, 0.14, 0.03), M.dark, 0, 0.18, 0.205); body.add(door);
  const darch = mesh(cyl(0.045, 0.045, 0.03, 16), M.dark, 0, 0.25, 0.205); darch.rotation.x = Math.PI / 2; body.add(darch);
  body.add(mesh(torus(0.05, 0.008, 16, 6, Math.PI), M.trim, 0, 0.25, 0.222));
  // crenellations
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; const mrl = mesh(box(0.085, 0.1, 0.05), M.body, Math.sin(a) * 0.25, 0.81, Math.cos(a) * 0.25); mrl.rotation.y = a; body.add(mrl); body.add(mesh(box(0.09, 0.012, 0.055), M.trim, Math.sin(a) * 0.25, 0.865, Math.cos(a) * 0.25)).children.at(-1).rotation.y = a; }
  // central keep with spire and a magic crystal
  body.add(lathe('rkeep', [V(0, 0.75), V(0.12, 0.75), V(0.12, 0.92), V(0.14, 0.95), V(0, 0.95)], M.cloth, 8));
  body.add(mesh(cone(0.13, 0.26, 8), M.body, 0, 1.08, 0));
  ring(body, M, 0.135, 0.95, 0.01);
  const crystal = mesh(octa(0.05), M.glow, 0, 1.26, 0); crystal.scale.y = 1.8; body.add(crystal);
  g.userData = { body, muzzle: crystal, h: 1.2 };
  return g;
}

/* ---------------- KNIGHT: dragon head ---------------- */
function knight(M, side) {
  const g = new THREE.Group(); g.add(pedestal(M, side, 0.36));
  const body = new THREE.Group(); body.position.y = 0.1; g.add(body);
  // chest plinth
  body.add(lathe('kplinth', [V(0, 0.03), V(0.24, 0.03), V(0.25, 0.06), V(0.22, 0.09), V(0.2, 0.13), V(0, 0.13)], M.body, 32));
  ring(body, M, 0.205, 0.12, 0.012);
  // S-curved scaly neck
  const neckPts = [[0, 0.08, -0.06], [0, 0.26, -0.08], [0, 0.44, -0.03], [0, 0.6, 0.02], [0, 0.72, 0.0]];
  body.add(new THREE.Mesh(vtube('kneck', neckPts, t => 0.17 - t * 0.085 + Math.sin(t * Math.PI) * 0.015, 48, 18), M.body));
  // throat plates (scales) along the front
  for (let i = 0; i < 8; i++) { const t = i / 8; const y = 0.13 + t * 0.55, z = -0.02 + Math.sin(t * Math.PI) * 0.09 + 0.12 - t * 0.06; const p = mesh(cyl(0.085 - t * 0.04, 0.09 - t * 0.04, 0.05, 16, 1), M.trim, 0, y, z - 0.04); p.scale.z = 0.45; p.rotation.x = -0.35 + t * 0.4; body.add(p); }
  // dorsal spikes
  for (let i = 0; i < 9; i++) { const t = i / 9; const y = 0.14 + t * 0.62, z = -0.06 - Math.sin(t * Math.PI) * 0.03 - (1 - t) * 0.1 - 0.06 + t * 0.06; const c = mesh(cone(0.028 - t * 0.012, 0.11 - t * 0.04, 6), side === 'b' ? M.glow : M.trim, 0, y, z - 0.04); c.rotation.x = -1.9 + t * 0.4; body.add(c); }
  // head
  const hd = new THREE.Group(); hd.position.set(0, 0.78, 0.03); hd.scale.setScalar(1.25); body.add(hd);
  const skull = mesh(sphere(0.11, 24, 18), M.body); skull.scale.set(0.95, 0.85, 1.05); hd.add(skull);
  const snout = mesh(cyl(0.065, 0.085, 0.22, 18), M.body, 0, -0.025, 0.15); snout.rotation.x = Math.PI / 2; snout.scale.x = 0.95; hd.add(snout);
  const nose = mesh(sphere(0.066, 16, 12), M.body, 0, -0.02, 0.26); nose.scale.set(0.95, 0.8, 0.7); hd.add(nose);
  for (const sx of [-1, 1]) hd.add(mesh(sphere(0.013, 8, 6), M.dark, sx * 0.03, 0.005, 0.3));
  // open jaw with teeth
  const jaw = new THREE.Group(); jaw.position.set(0, -0.07, 0.02); jaw.rotation.x = 0.28; hd.add(jaw);
  const jb = mesh(cyl(0.05, 0.07, 0.24, 16), M.body, 0, -0.01, 0.12); jb.rotation.x = Math.PI / 2; jb.scale.set(1, 0.55, 1); jaw.add(jb);
  for (let i = 0; i < 5; i++) for (const sx of [-1, 1]) { const tth = mesh(cone(0.009, 0.035, 5), M.fur, sx * (0.04 - i * 0.003), 0.02, 0.07 + i * 0.04); jaw.add(tth); const up = mesh(cone(0.009, 0.035, 5), M.fur, sx * (0.045 - i * 0.003), -0.06, 0.1 + i * 0.035); up.rotation.x = Math.PI; hd.add(up); }
  const tongue = mesh(box(0.03, 0.01, 0.14), M.glow, 0, 0.012, 0.13); jaw.add(tongue);
  // brows, glowing eyes, cheek frills
  for (const sx of [-1, 1]) {
    const brow = mesh(sphere(0.045, 14, 10), M.body, sx * 0.06, 0.05, 0.06); brow.scale.set(0.8, 0.5, 1.4); hd.add(brow);
    const eye = mesh(sphere(0.022, 12, 10), M.glow, sx * 0.072, 0.03, 0.09); eye.scale.set(0.7, 0.9, 1.2); hd.add(eye);
    for (let i = 0; i < 3; i++) { const f = mesh(cone(0.018, 0.12 - i * 0.025, 5), side === 'b' ? M.cloth : M.trim, sx * 0.1, -0.03 - i * 0.035, -0.05 - i * 0.01); f.rotation.z = sx * (1.9 + i * 0.15); f.rotation.x = -0.6; hd.add(f); }
  }
  // swept-back horns (real tubes) and small horns
  for (const sx of [-1, 1]) {
    hd.add(new THREE.Mesh(vtube('khorn' + sx, [[sx * 0.05, 0.07, -0.02], [sx * 0.09, 0.15, -0.1], [sx * 0.1, 0.2, -0.22], [sx * 0.08, 0.2, -0.32]], t => 0.03 * (1 - t) + 0.002, 24, 10), M.trim));
    hd.add(new THREE.Mesh(vtube('khorn2' + sx, [[sx * 0.075, 0.03, -0.05], [sx * 0.13, 0.06, -0.13], [sx * 0.15, 0.04, -0.21]], t => 0.017 * (1 - t) + 0.002, 16, 8), M.trim));
  }
  const nhorn = mesh(cone(0.016, 0.06, 6), M.trim, 0, 0.025, 0.27); nhorn.rotation.x = -0.6; hd.add(nhorn);
  // little folded wings at the base of the neck
  for (const sx of [-1, 1]) {
    const wg = new THREE.Group(); wg.position.set(sx * 0.13, 0.32, -0.1); wg.rotation.set(-0.3, sx * 0.5, sx * 0.25); body.add(wg);
    wg.add(new THREE.Mesh(vtube('kwing' + sx, [[0, 0, 0], [sx * 0.06, 0.12, -0.04], [sx * 0.08, 0.25, -0.1]], t => 0.016 * (1 - t * 0.6), 16, 8), M.trim));
    for (let i = 0; i < 3; i++) { const fin = mesh(cone(0.04, 0.2 - i * 0.04, 3), side === 'b' ? M.cloth : M.body, sx * (0.04 + i * 0.01), 0.1 - i * 0.03, -0.06 - i * 0.02); fin.rotation.set(-0.6, 0, sx * -0.2); fin.scale.z = 0.18; wg.add(fin); }
  }
  g.userData = { body, head: hd, h: 1.15 };
  return g;
}

/* ---------------- BISHOP: high mage ---------------- */
function bishop(M, side) {
  const g = new THREE.Group(); g.add(pedestal(M, side, 0.35));
  const body = new THREE.Group(); body.position.y = 0.1; g.add(body);
  body.add(lathe('brobe', [V(0, 0.03), V(0.24, 0.03), V(0.245, 0.05), V(0.21, 0.14), V(0.17, 0.3), V(0.13, 0.48), V(0.115, 0.6), V(0.12, 0.66), V(0, 0.66)], M.cloth, 36));
  // over-robe split at the front, with hem trim
  body.add(lathe('bover', [V(0.215, 0.12), V(0.225, 0.13), V(0.19, 0.25), V(0.15, 0.42), V(0.13, 0.55), V(0.14, 0.62), V(0.12, 0.66)], M.body, 36));
  ring(body, M, 0.218, 0.125, 0.012); ring(body, M, 0.165, 0.34, 0.008);
  const stole = mesh(box(0.06, 0.48, 0.02), M.trim, 0, 0.36, 0); stole.position.z = 0.175; stole.rotation.x = 0.17; body.add(stole);
  for (let i = 0; i < 3; i++) body.add(mesh(octa(0.016), M.glow, 0, 0.22 + i * 0.13, 0.198 - i * 0.022));
  // cape collar, head, beard, tall mitre with slit and jewel
  body.add(lathe('bcollar', [V(0.12, 0.6), V(0.17, 0.62), V(0.16, 0.66), V(0.1, 0.7), V(0.06, 0.71)], M.trim, 28));
  const hd = new THREE.Group(); hd.position.y = 0.77; body.add(hd);
  hd.add(head(M, side, 0.07));
  const beard = mesh(cone(0.05, 0.13, 12), M.fur, 0, -0.08, 0.05); beard.rotation.x = Math.PI - 0.3; hd.add(beard);
  const mitre = lathe('bmitre', [V(0, 0.02), V(0.075, 0.02), V(0.085, 0.08), V(0.085, 0.16), V(0.07, 0.25), V(0.04, 0.32), V(0, 0.35)], M.body, 28); hd.add(mitre);
  hd.add(mesh(box(0.012, 0.26, 0.19), M.dark, 0, 0.21, 0));
  ring(hd, M, 0.077, 0.03, 0.012);
  const crossV = mesh(box(0.02, 0.14, 0.012), M.trim, 0, 0.17, 0.082); crossV.rotation.x = -0.12; hd.add(crossV);
  hd.add(mesh(box(0.08, 0.02, 0.012), M.trim, 0, 0.19, 0.08));
  const jewel = mesh(octa(0.028), M.glow, 0, 0.385, 0); jewel.scale.y = 1.6; hd.add(jewel);
  // staff with a crook holding the orb
  const st = new THREE.Group(); st.position.set(0.19, 0.42, 0.06); body.add(st);
  const ra = arm(M, 0.1, M.cloth, 0.03); ra.position.set(-0.05, 0.12, -0.04); ra.rotation.z = 0.6; st.add(ra);
  st.add(mesh(cyl(0.013, 0.016, 0.86, 10), M.trim, 0, 0.0, 0));
  for (const y of [-0.3, 0.05, 0.32]) st.add(mesh(torus(0.018, 0.006, 12, 6), M.trim, 0, y, 0)).children.at(-1).rotation.x = Math.PI / 2;
  st.add(new THREE.Mesh(vtube('bcrook', [[0, 0.42, 0], [0.04, 0.53, 0], [0.0, 0.62, 0], [-0.07, 0.56, 0]], t => 0.014 * (1 - t * 0.4), 20, 8), M.trim));
  const orb = new THREE.Group(); orb.position.set(-0.035, 0.5, 0); st.add(orb);
  orb.add(mesh(sphere(0.045, 18, 14), M.glow));
  const orbRing = mesh(torus(0.065, 0.005, 30, 6), M.trim); orb.add(orbRing); orb.userData.ring = orbRing;
  g.userData = { body, orb, weapon: st, h: 1.32, head: hd };
  return g;
}

/* ---------------- QUEEN: sorceress ---------------- */
function queen(M, side) {
  const g = new THREE.Group(); g.add(pedestal(M, side, 0.36));
  const body = new THREE.Group(); body.position.y = 0.1; g.add(body);
  body.add(lathe('qgown', [V(0, 0.03), V(0.26, 0.03), V(0.27, 0.05), V(0.24, 0.12), V(0.19, 0.28), V(0.13, 0.48), V(0.095, 0.62), V(0.1, 0.7), V(0.115, 0.78), V(0.09, 0.84), V(0, 0.85)], M.body, 40));
  // layered skirt with scalloped hems
  body.add(lathe('qover', [V(0.25, 0.1), V(0.26, 0.11), V(0.2, 0.26), V(0.15, 0.42), V(0.11, 0.56), V(0.1, 0.58)], M.cloth, 40));
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const s = mesh(sphere(0.028, 10, 8), M.trim, Math.sin(a) * 0.252, 0.105, Math.cos(a) * 0.252); s.scale.set(1, 0.6, 0.5); s.lookAt(0, 0.105, 0); body.add(s); }
  ring(body, M, 0.19, 0.27, 0.01); ring(body, M, 0.097, 0.6, 0.012);
  for (let i = 0; i < 5; i++) { const gm = mesh(octa(0.018), M.gem, 0, 0.2 + i * 0.09, 0.245 - i * 0.032); gm.scale.z = 0.5; body.add(gm); }
  // bodice, shoulders, standing fan collar
  for (const sx of [-1, 1]) { const p = mesh(sphere(0.05, 14, 10), M.trim, sx * 0.105, 0.78, 0); p.scale.set(1.1, 0.7, 1); body.add(p); }
  const fan = mesh(geo('qfan', () => new THREE.CylinderGeometry(0.16, 0.07, 0.2, 28, 1, true, Math.PI * 0.55, Math.PI * 0.9)), M.trim, 0, 0.9, 0); fan.material = M.trim; body.add(fan);
  fan.material.side = THREE.FrontSide;
  const fanIn = mesh(geo('qfanin', () => new THREE.CylinderGeometry(0.155, 0.065, 0.19, 28, 1, true, Math.PI * 0.55, Math.PI * 0.9)), M.cloth, 0, 0.9, 0); fanIn.scale.set(0.98, 1, 0.98); body.add(fanIn);
  // head, long hair, spiked crown
  const hd = new THREE.Group(); hd.position.y = 0.93; body.add(hd);
  hd.add(head(M, side, 0.066));
  const hair = lathe('qhair', [V(0, 0.07), V(0.06, 0.06), V(0.075, 0.0), V(0.08, -0.08), V(0.075, -0.16), V(0.05, -0.2), V(0, -0.2)], M.cloth, 20); hair.position.z = -0.02; hair.scale.z = 0.8; hd.add(hair);
  const crown = new THREE.Group(); crown.position.y = 0.065; hd.add(crown);
  crown.add(lathe('qcrownband', [V(0.06, 0), V(0.072, 0), V(0.078, 0.04), V(0.066, 0.04)], M.trim, 28));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, tall = i % 2 ? 0.07 : 0.13; const sp = mesh(cone(0.014, tall, 6), M.trim, Math.sin(a) * 0.074, 0.04 + tall / 2, Math.cos(a) * 0.074); crown.add(sp); crown.add(mesh(octa(0.012), i % 2 ? M.gem : M.glow, Math.sin(a) * 0.074, 0.04 + tall + 0.008, Math.cos(a) * 0.074)); }
  crown.add(mesh(cone(0.02, 0.18, 6), M.trim, 0, 0.12, 0));
  const top = mesh(octa(0.03), M.glow, 0, 0.23, 0); top.scale.y = 1.6; crown.add(top);
  // hands raising the orb
  const oa = new THREE.Group(); oa.position.set(0.11, 0.76, 0.02); body.add(oa);
  const ra = arm(M, 0.17, M.body, 0.024); ra.rotation.set(-1.9, 0, -0.3); oa.add(ra);
  const orb = new THREE.Group(); orb.position.set(0.05, 0.08, 0.17); oa.add(orb);
  orb.add(mesh(sphere(0.055, 20, 16), M.glow));
  const ring1 = mesh(torus(0.08, 0.005, 32, 6), M.trim); orb.add(ring1); orb.userData.ring = ring1;
  const ring2 = mesh(torus(0.075, 0.004, 32, 6), M.trim); ring2.rotation.y = Math.PI / 2; ring1.add(ring2);
  const la = arm(M, 0.2, M.body, 0.024); la.position.set(-0.11, 0.76, 0); la.rotation.set(-0.3, 0, 0.25); body.add(la);
  g.userData = { body, orb, h: 1.42, head: hd };
  return g;
}

/* ---------------- KING: caped king with great sword ---------------- */
function king(M, side) {
  const g = new THREE.Group(); g.add(pedestal(M, side, 0.38));
  const body = new THREE.Group(); body.position.y = 0.1; g.add(body);
  body.add(lathe('krobe', [V(0, 0.03), V(0.26, 0.03), V(0.265, 0.05), V(0.23, 0.14), V(0.19, 0.32), V(0.15, 0.55), V(0.14, 0.72), V(0.16, 0.85), V(0.13, 0.92), V(0, 0.93)], M.body, 40));
  // royal cape down the back
  const cape = mesh(geo('kcape', () => new THREE.CylinderGeometry(0.17, 0.285, 0.84, 30, 1, true, Math.PI * 0.62, Math.PI * 0.76)), M.cloth, 0, 0.47, -0.01); body.add(cape);
  cape.material = M.cloth;
  const capeIn = mesh(geo('kcapein', () => new THREE.CylinderGeometry(0.165, 0.28, 0.84, 30, 1, true, Math.PI * 0.62, Math.PI * 0.76)), M.dark, 0, 0.47, -0.01); capeIn.scale.set(0.98, 1, 0.98); body.add(capeIn);
  ring(body, M, 0.24, 0.1, 0.014); ring(body, M, 0.145, 0.58, 0.012);
  // belt with jewels, armoured chest with emblem
  for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.35; body.add(mesh(octa(0.014), M.gem, Math.sin(a) * 0.15, 0.58, Math.cos(a) * 0.15)); }
  const plate = lathe('kplate', [V(0.15, 0.62), V(0.165, 0.7), V(0.17, 0.8), V(0.15, 0.88), V(0.1, 0.92)], M.trim, 32); body.add(plate);
  const emb = mesh(octa(0.035), M.glow, 0, 0.77, 0.17); emb.scale.set(1, 1.4, 0.4); body.add(emb);
  // fur collar, shoulders
  const fur = mesh(torus(0.13, 0.04, 30, 12), M.fur, 0, 0.9, 0); fur.rotation.x = Math.PI / 2; body.add(fur);
  for (const sx of [-1, 1]) { const p = mesh(sphere(0.065, 16, 10), M.trim, sx * 0.16, 0.86, 0); p.scale.set(1.1, 0.7, 1.05); body.add(p); }
  // head, beard, crown with arches and cross
  const hd = new THREE.Group(); hd.position.y = 1.0; body.add(hd);
  hd.add(head(M, side, 0.072));
  const beard = mesh(cone(0.055, 0.12, 14), M.fur, 0, -0.075, 0.045); beard.rotation.x = Math.PI - 0.25; hd.add(beard);
  const crown = new THREE.Group(); crown.position.y = 0.055; hd.add(crown);
  crown.add(lathe('kband', [V(0.07, 0), V(0.082, 0), V(0.086, 0.05), V(0.074, 0.05)], M.trim, 30));
  studs(crown, M, 6, 0.085, 0.025, 0.012, M.glow);
  for (let i = 0; i < 4; i++) { const a = mesh(torus(0.078, 0.008, 20, 6, Math.PI), M.trim, 0, 0.05, 0); a.rotation.y = i * Math.PI / 4; a.scale.y = 1.2; crown.add(a); }
  crown.add(mesh(sphere(0.022, 12, 10), M.trim, 0, 0.145, 0));
  crown.add(mesh(box(0.018, 0.1, 0.018), M.trim, 0, 0.2, 0), mesh(box(0.065, 0.018, 0.018), M.trim, 0, 0.215, 0));
  crown.add(mesh(octa(0.016), M.glow, 0, 0.215, 0.012));
  const cap = mesh(sphere(0.074, 16, 10), M.cloth, 0, 0.05, 0); cap.scale.y = 0.9; crown.add(cap);
  // two-handed great sword held upright in front
  const sw = new THREE.Group(); sw.position.set(0.0, 0.84, 0.0); body.add(sw);
  const grip = [0, -0.2, 0.2];
  for (const sx of [-1, 1]) {
    sw.add(new THREE.Mesh(vtube('karm' + sx, [[sx * 0.165, 0.02, 0], [sx * 0.15, -0.12, 0.06], [sx * 0.04, -0.19, 0.18], [sx * 0.012, grip[1], grip[2]]], t => 0.032 - t * 0.008, 20, 10), M.body));
    sw.add(mesh(sphere(0.03, 12, 8), M.trim, sx * 0.015, grip[1] + sx * 0.03, grip[2]));
  }
  const s = sword(M, 0.52, 0.036); s.position.set(0, grip[1], grip[2] + 0.01); s.rotation.x = 0.12; sw.add(s);
  sw.rotation.x = 0.1;
  g.userData = { body, weapon: sw, h: 1.55, head: hd };
  return g;
}

const MAKERS = { 1: pawn, 2: knight, 3: bishop, 4: rook, 5: queen, 6: king };
let shadowTex = null;
export function makePiece(type, side, MATS) {
  const M = MATS[side];
  const g = MAKERS[type](M, side);
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  if (!shadowTex) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.7)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    shadowTex = new THREE.CanvasTexture(c);
  }
  const sh = new THREE.Mesh(geo('shadow', () => new THREE.PlaneGeometry(1.0, 1.0)), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.005; g.add(sh); g.userData.shadow = sh;
  g.userData.type = type; g.userData.side = side;
  return g;
}
