// Shaxmat 3D v4 — classic Staunton pieces, fully 3D (lathe-turned like real wooden pieces).
// White = light boxwood/ivory, Black = polished ebony. The knight is a carved horse head.
import * as THREE from 'three';

const V = (x, y) => new THREE.Vector2(x, y);
const GEO = new Map();
const geo = (key, make) => { let g = GEO.get(key); if (!g) { g = make(); GEO.set(key, g); } return g; };

export function makeMaterials() {
  const m = {};
  for (const side of ['w', 'b']) {
    const W = side === 'w';
    m[side] = {
      body: new THREE.MeshStandardMaterial({ color: W ? 0xf3ead6 : 0x232120, roughness: W ? 0.35 : 0.22, metalness: 0.05, envMapIntensity: W ? 0.7 : 1.2 }),
      eye: new THREE.MeshStandardMaterial({ color: W ? 0x3a2a1a : 0x050505, roughness: 0.3 }),
      glowHex: W ? 0xfff2c8 : 0xffd27a
    };
    m[side].trim = m[side].body;
  }
  return m;
}

function lathe(key, pts, mat, seg = 48) {
  const g = geo('L' + key, () => { const sp = new THREE.SplineCurve(pts); const p = sp.getPoints(pts.length * 6); p[0].x = Math.max(p[0].x, 0); p[p.length - 1].x = 0; const lg = new THREE.LatheGeometry(p, seg); lg.computeVertexNormals(); return lg; });
  return new THREE.Mesh(g, mat);
}
// the common turned foot: wide base, cove and bead
const foot = (r, h) => [V(0, 0), V(r, 0), V(r * 1.02, h * 0.25), V(r * 0.97, h * 0.5), V(r * 0.88, h * 0.62), V(r * 0.8, h * 0.8), V(r * 0.72, h)];

function pawn(M) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  body.add(lathe('pawn', [...foot(0.27, 0.12), V(0.17, 0.17), V(0.12, 0.26), V(0.095, 0.36), V(0.14, 0.4), V(0.145, 0.42), V(0.09, 0.45), V(0.12, 0.5), V(0.13, 0.56), V(0.11, 0.62), V(0.06, 0.655), V(0, 0.665)], M.body));
  g.userData = { body, h: 0.68 };
  return g;
}
function rook(M) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  body.add(lathe('rook', [...foot(0.3, 0.13), V(0.2, 0.2), V(0.175, 0.3), V(0.165, 0.5), V(0.175, 0.6), V(0.21, 0.64), V(0.215, 0.66), V(0.2, 0.68), V(0.2, 0.8), V(0.15, 0.8), V(0.15, 0.74), V(0, 0.74)], M.body));
  // crenellations: six solid merlons around the top
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const mrl = new THREE.Mesh(geo('merlon', () => new THREE.BoxGeometry(0.11, 0.09, 0.06)), M.body);
    mrl.position.set(Math.sin(a) * 0.17, 0.845, Math.cos(a) * 0.17); mrl.rotation.y = a; body.add(mrl);
  }
  g.userData = { body, h: 0.9 };
  return g;
}
function bishop(M) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  body.add(lathe('bishop', [...foot(0.28, 0.12), V(0.17, 0.17), V(0.12, 0.3), V(0.095, 0.5), V(0.15, 0.55), V(0.155, 0.57), V(0.09, 0.6), V(0.13, 0.65), V(0.14, 0.72), V(0.12, 0.8), V(0.07, 0.87), V(0.04, 0.9), V(0.055, 0.93), V(0.04, 0.965), V(0, 0.975)], M.body));
  // the mitre slit
  const cut = new THREE.Mesh(geo('bcut', () => new THREE.BoxGeometry(0.02, 0.12, 0.29)), M.eye);
  cut.position.set(0.035, 0.77, 0); cut.rotation.z = -0.55; body.add(cut);
  g.userData = { body, h: 1.0 };
  return g;
}
function queen(M) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  body.add(lathe('queen', [...foot(0.3, 0.13), V(0.19, 0.18), V(0.135, 0.32), V(0.1, 0.55), V(0.095, 0.72), V(0.16, 0.77), V(0.165, 0.79), V(0.1, 0.82), V(0.13, 0.88), V(0.17, 0.98), V(0.15, 1.0), V(0.07, 1.0), V(0, 1.0)], M.body));
  // coronet points and the ball on top
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const s = new THREE.Mesh(geo('qball', () => new THREE.SphereGeometry(0.026, 12, 8)), M.body); s.position.set(Math.sin(a) * 0.15, 1.01, Math.cos(a) * 0.15); body.add(s); }
  body.add(lathe('qtop', [V(0, 0.99), V(0.06, 1.0), V(0.035, 1.04), V(0.05, 1.08), V(0.03, 1.115), V(0, 1.12)], M.body, 24));
  g.userData = { body, h: 1.15 };
  return g;
}
function king(M) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  body.add(lathe('king', [...foot(0.31, 0.13), V(0.2, 0.18), V(0.14, 0.32), V(0.105, 0.58), V(0.1, 0.78), V(0.17, 0.83), V(0.175, 0.85), V(0.11, 0.88), V(0.14, 0.95), V(0.16, 1.04), V(0.13, 1.08), V(0.06, 1.1), V(0, 1.1)], M.body));
  const cross = new THREE.Group(); cross.position.y = 1.1; body.add(cross);
  const v = new THREE.Mesh(geo('kcv', () => new THREE.BoxGeometry(0.06, 0.2, 0.06)), M.body); v.position.y = 0.1; cross.add(v);
  const h = new THREE.Mesh(geo('kch', () => new THREE.BoxGeometry(0.17, 0.06, 0.06)), M.body); h.position.y = 0.12; cross.add(h);
  g.userData = { body, h: 1.32 };
  return g;
}
// carved horse head: extruded profile with bevels, then thinned toward the muzzle and ears so it is round like a real carving
function knightGeo() {
  return geo('knight', () => {
    const s = new THREE.Shape();
    const P = [[-0.17, 0.0], [-0.19, 0.12], [-0.18, 0.26], [-0.14, 0.4], [-0.09, 0.5], [-0.05, 0.6], [-0.02, 0.68], [0.01, 0.72], [0.035, 0.67], [0.07, 0.62],
      [0.13, 0.56], [0.2, 0.47], [0.245, 0.39], [0.25, 0.34], [0.22, 0.31], [0.16, 0.315], [0.11, 0.3], [0.07, 0.26], [0.05, 0.2], [0.09, 0.12], [0.14, 0.05], [0.14, 0.0]];
    s.moveTo(P[0][0], P[0][1]);
    s.splineThru(P.slice(1).map(p => new THREE.Vector2(p[0], p[1])));
    s.lineTo(P[0][0], P[0][1]);
    const eg = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.055, bevelSize: 0.035, bevelSegments: 6, curveSegments: 64, steps: 2 });
    eg.translate(0, 0, -0.06);
    const pos = eg.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      let k = 1;                 // thinner toward the nose (+x) and the ears, fuller at the neck
      if (v.x > 0.05) k -= Math.min(0.38, (v.x - 0.05) * 1.9);
      if (v.y > 0.58) k -= Math.min(0.35, (v.y - 0.58) * 2.6);
      if (v.y < 0.25 && v.x < 0) k += 0.12 * (1 - v.y / 0.25);
      v.z *= k; pos.setXYZ(i, v.x, v.y, v.z);
    }
    eg.rotateY(-Math.PI / 2);   // nose points to +z
    eg.computeVertexNormals();
    return eg;
  });
}
function knight(M) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  body.add(lathe('kbase', [...foot(0.29, 0.12), V(0.21, 0.16), V(0.2, 0.2), V(0.16, 0.22), V(0, 0.22)], M.body));
  const head = new THREE.Mesh(knightGeo(), M.body); head.position.y = 0.2; body.add(head);
  const e = geo('keye', () => new THREE.SphereGeometry(0.018, 10, 8));
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(e, M.eye); eye.position.set(sx * 0.058, 0.73, 0.075); body.add(eye);
    const n = new THREE.Mesh(e, M.eye); n.scale.setScalar(0.7); n.position.set(sx * 0.035, 0.57, 0.235); body.add(n);
  }
  g.userData = { body, h: 0.95 };
  return g;
}

const MAKERS = { 1: pawn, 2: knight, 3: bishop, 4: rook, 5: queen, 6: king };
let shadowTex = null;
export function makePiece(type, side, MATS) {
  const M = MATS[side];
  const g = MAKERS[type](M, side);
  if (!shadowTex) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 6, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    shadowTex = new THREE.CanvasTexture(c);
  }
  const sh = new THREE.Mesh(geo('shadow', () => new THREE.PlaneGeometry(0.85, 0.85)), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.004; g.add(sh); g.userData.shadow = sh;
  if (M.royal) {   // QMG royal set: a gold band on every piece, jewels on the king and the queen
    const band = new THREE.Mesh(geo('rband', () => new THREE.TorusGeometry(0.205, 0.018, 8, 40)), M.trim); band.rotation.x = Math.PI / 2; band.position.y = 0.145; g.userData.body.add(band);
    if (type === 6 || type === 5) { const j = new THREE.Mesh(geo('rgem', () => new THREE.OctahedronGeometry(0.045, 0)), M.gem); j.position.y = type === 6 ? 1.22 : 1.16; j.scale.y = 1.4; g.userData.body.add(j); }
    if (type === 6) { const c = new THREE.Mesh(geo('rcrown', () => new THREE.TorusGeometry(0.16, 0.022, 8, 36)), M.trim); c.rotation.x = Math.PI / 2; c.position.y = 1.06; g.userData.body.add(c); }
  }
  g.scale.setScalar(1.22);   // classic tournament proportions: pieces are tall for the squares
  g.userData.type = type; g.userData.side = side;
  return g;
}
