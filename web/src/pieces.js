// Fantasy chess figures built from code (no model files):
// pawn — hooded swordsman, knight — unicorn / dark steed, bishop — mage with a glowing staff,
// rook — banner tower, queen — sorceress with a magic orb, king — crowned king with a great sword.
import * as THREE from 'three';

const V = (x, y) => new THREE.Vector2(x, y);
export function makeMaterials() {
  const m = {};
  for (const side of ['w', 'b']) {
    const W = side === 'w';
    m[side] = {
      body: new THREE.MeshStandardMaterial({ color: W ? 0xf1ebdf : 0x1d1924, roughness: W ? 0.3 : 0.22, metalness: W ? 0.05 : 0.4, envMapIntensity: 1.1 }),
      cloth: new THREE.MeshStandardMaterial({ color: W ? 0xe4dccb : 0x15121b, roughness: 0.55, metalness: W ? 0.0 : 0.2 }),
      trim: new THREE.MeshStandardMaterial({ color: W ? 0xe0b24e : 0xc99436, roughness: 0.25, metalness: 1.0, envMapIntensity: 1.4 }),
      steel: new THREE.MeshStandardMaterial({ color: W ? 0xe8eef6 : 0x9aa0b4, roughness: 0.18, metalness: 1.0, envMapIntensity: 1.5 }),
      skin: new THREE.MeshStandardMaterial({ color: W ? 0xf4e6d8 : 0x2a2433, roughness: 0.5, metalness: W ? 0 : 0.2 }),
      fur: new THREE.MeshStandardMaterial({ color: W ? 0xfbf7ef : 0x4a4452, roughness: 0.9 }),
      glow: new THREE.MeshBasicMaterial({ color: W ? 0x86ecff : 0xc26bff }),
      glowHex: W ? 0x6fdcff : 0xb04dff
    };
  }
  return m;
}

function lathe(pts, mat, seg = 28) { const g = new THREE.LatheGeometry(pts, seg); const o = new THREE.Mesh(g, mat); return o; }
function mesh(geo, mat, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); return o; }

function pedestal(M) {
  const g = new THREE.Group();
  g.add(lathe([V(0, 0), V(0.4, 0), V(0.41, 0.03), V(0.39, 0.07), V(0.36, 0.08), V(0, 0.08)], M.cloth));
  g.add(lathe([V(0.355, 0.075), V(0.37, 0.09), V(0.35, 0.115), V(0.3, 0.12), V(0, 0.12)], M.trim));
  const gem = new THREE.OctahedronGeometry(0.032, 0);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; const s = mesh(gem, M.glow, Math.sin(a) * 0.372, 0.045, Math.cos(a) * 0.372); s.scale.set(1, 1.3, 0.6); s.lookAt(0, 0.045, 0); g.add(s); }
  return g;
}
function hood(M, r = 0.12, mat) {
  const g = new THREE.Group();
  const h = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14, Math.PI * 0.18, Math.PI * 1.64, 0, Math.PI * 0.62), mat || M.cloth);
  h.rotation.y = Math.PI / 2; g.add(h);
  const tip = mesh(new THREE.ConeGeometry(r * 0.55, r * 0.9, 12), mat || M.cloth, 0, r * 0.55, -r * 0.35); tip.rotation.x = -0.6; g.add(tip);
  return g;
}
function face(M, side, r = 0.075) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), M.skin));
  if (side === 'b') { // dark warriors: glowing eyes under the hood
    const e = new THREE.SphereGeometry(r * 0.16, 8, 6);
    g.add(mesh(e, M.glow, -r * 0.38, r * 0.12, r * 0.88)); g.add(mesh(e, M.glow, r * 0.38, r * 0.12, r * 0.88));
  }
  return g;
}
function sword(M, len = 0.46, w = 0.034) {
  const g = new THREE.Group();          // origin at the hilt (hands); blade points down (-y)
  const blade = mesh(new THREE.BoxGeometry(w, len, w * 0.25), M.steel, 0, -len / 2 - 0.03, 0); g.add(blade);
  const tip = mesh(new THREE.ConeGeometry(w * 0.72, w * 1.6, 4), M.steel, 0, -len - 0.03 - w * 0.8, 0); tip.rotation.x = Math.PI; tip.scale.z = 0.25; g.add(tip);
  const fuller = mesh(new THREE.BoxGeometry(w * 0.25, len * 0.8, w * 0.3), M.glow, 0, -len / 2 - 0.03, 0); g.add(fuller);
  g.add(mesh(new THREE.BoxGeometry(w * 4.2, w * 0.6, w * 0.8), M.trim, 0, -0.02, 0));
  g.add(mesh(new THREE.CylinderGeometry(w * 0.35, w * 0.35, 0.12, 8), M.cloth, 0, 0.04, 0));
  g.add(mesh(new THREE.SphereGeometry(w * 0.7, 10, 8), M.trim, 0, 0.11, 0));
  return g;
}
function staff(M, h = 1.2) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.014, 0.018, h, 8), M.trim, 0, h / 2, 0));
  const head = new THREE.Group(); head.position.y = h + 0.04;
  for (let i = 0; i < 3; i++) { const p = mesh(new THREE.TorusGeometry(0.055, 0.008, 6, 16, Math.PI), M.trim); p.rotation.y = i * Math.PI / 3; head.add(p); }
  const orb = mesh(new THREE.SphereGeometry(0.045, 16, 12), M.glow); head.add(orb);
  g.add(head); g.userData.orb = head;
  return g;
}

// a limb (cylinder) between two points
function limb(a, b, r, mat, r2) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r2 || r, r, len, 10), mat);
  m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}
function joint(p, r, mat) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat); m.position.set(...p); return m; }
// a standing humanoid; H = height of the figure above the pedestal
function figure(M, side, H, o = {}) {
  const g = new THREE.Group(), u = { h: H + 0.1 };
  const armor = o.armor || M.body, cloth = o.cloth || M.cloth;
  if (o.robe) {
    const R = o.robe;
    g.add(lathe([V(0, 0), V(R, 0), V(R * 0.97, 0.04 * H), V(R * 0.72, 0.2 * H), V(0.15 * H * 0.9, 0.46 * H), V(0.12 * H, 0.52 * H), V(0, 0.52 * H)], o.robeMat || armor, 30));
    g.add(lathe([V(R * 1.01, 0), V(R * 1.03, 0.02 * H), V(R * 0.99, 0.035 * H), V(0, 0.035 * H)], M.trim, 30));
    if (o.stripe) { const st = mesh(new THREE.BoxGeometry(0.06 * H, 0.42 * H, 0.012), M.trim, 0, 0.25 * H, 0); st.position.z = R * 0.62; st.rotation.x = -0.42; g.add(st); }
  } else {
    // armoured legs and boots
    for (const sx of [-1, 1]) {
      g.add(limb([sx * 0.055 * H, 0.04 * H, 0.01], [sx * 0.06 * H, 0.27 * H, 0], 0.042 * H, M.steel, 0.036 * H));
      g.add(limb([sx * 0.06 * H, 0.27 * H, 0], [sx * 0.065 * H, 0.46 * H, 0], 0.05 * H, cloth));
      const boot = mesh(new THREE.BoxGeometry(0.075 * H, 0.06 * H, 0.13 * H), M.trim, sx * 0.055 * H, 0.03 * H, 0.03 * H); g.add(boot);
      g.add(joint([sx * 0.06 * H, 0.28 * H, 0.02], 0.045 * H, M.trim));
    }
    // armoured skirt
    g.add(lathe([V(0.1 * H, 0.3 * H), V(0.135 * H, 0.32 * H), V(0.125 * H, 0.47 * H), V(0, 0.47 * H)], cloth, 20));
  }
  // torso and breastplate
  g.add(lathe([V(0, 0.45 * H), V(0.12 * H, 0.46 * H), V(0.135 * H, 0.56 * H), V(0.155 * H, 0.66 * H), V(0.13 * H, 0.73 * H), V(0.05 * H, 0.78 * H), V(0, 0.79 * H)], armor, 22));
  g.add(lathe([V(0.122 * H, 0.47 * H), V(0.13 * H, 0.49 * H), V(0.122 * H, 0.51 * H), V(0, 0.51 * H)], M.trim, 22));
  const gem = mesh(new THREE.OctahedronGeometry(0.022 * H), M.glow, 0, 0.64 * H, 0.15 * H); gem.scale.z = 0.5; g.add(gem);
  // shoulders
  for (const sx of [-1, 1]) { const p = mesh(new THREE.SphereGeometry(0.06 * H, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.trim, sx * 0.15 * H, 0.72 * H, 0); p.scale.set(1.2, 0.9, 1.1); g.add(p); }
  // cloak behind
  if (o.cloak !== false) {
    const ck = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * H, o.cloakR || 0.3 * H, 0.76 * H, 22, 1, true, Math.PI * 0.62, Math.PI * 0.76), o.cloakMat || cloth);
    ck.material.side = THREE.DoubleSide; ck.position.set(0, 0.38 * H, -0.02 * H); g.add(ck);
    g.add(lathe([V(0.155 * H, 0.73 * H), V(0.165 * H, 0.75 * H), V(0.1 * H, 0.79 * H), V(0, 0.79 * H)], o.collar || cloth, 20));
  }
  if (o.fur) { const f = mesh(new THREE.TorusGeometry(0.12 * H, 0.05 * H, 10, 22), M.fur, 0, 0.76 * H, 0); f.rotation.x = Math.PI / 2; g.add(f); }
  // head
  const head = new THREE.Group(); head.position.y = 0.86 * H; g.add(head); u.head = head;
  head.add(face(M, side, 0.075 * H));
  if (o.hood) { const hd = hood(M, 0.1 * H, o.hoodMat || cloth); hd.position.z = -0.005; head.add(hd); }
  if (o.beard) { const b = mesh(new THREE.ConeGeometry(0.055 * H, 0.16 * H, 12), M.fur, 0, -0.08 * H, 0.04 * H); b.rotation.x = Math.PI + 0.2; head.add(b); }
  if (o.hair) {
    head.add(mesh(new THREE.SphereGeometry(0.082 * H, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), o.hair, 0, 0.008 * H, -0.01 * H));
    const back = mesh(new THREE.CylinderGeometry(0.07 * H, 0.045 * H, 0.3 * H, 12, 1, true), o.hair, 0, -0.12 * H, -0.04 * H); back.material.side = THREE.DoubleSide; head.add(back);
  }
  g.userData = u; return g;
}
// hands together in front on a sword whose point rests on the ground
function swordFront(g, M, H, len, w) {
  const sw = sword(M, len, w); sw.position.set(0, 0.5 * H, 0.2 * H); g.add(sw);
  for (const sx of [-1, 1]) {
    g.add(limb([sx * 0.16 * H, 0.7 * H, 0], [sx * 0.13 * H, 0.55 * H, 0.1 * H], 0.033 * H, M.cloth));
    g.add(limb([sx * 0.13 * H, 0.55 * H, 0.1 * H], [sx * 0.03 * H, 0.52 * H, 0.19 * H], 0.03 * H, M.steel));
  }
  sw.add(joint([0, 0.02 * H, 0.005], 0.04 * H, M.trim));
  return sw;
}
function pawn(M, side) {
  const g = new THREE.Group(); g.add(pedestal(M));
  const H = 0.82, body = figure(M, side, H, { hood: true, cloakR: 0.24, armor: M.body, cloth: M.cloth });
  body.position.y = 0.1; g.add(body);
  const sw = swordFront(body, M, H, 0.36, 0.034);
  g.userData = { body, weapon: sw, h: H + 0.1, head: body.userData.head };
  return g;
}
function rook(M, side) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(pedestal(M)); g.add(body); body.position.y = 0.1;
  body.add(lathe([V(0, 0), V(0.3, 0), V(0.3, 0.06), V(0.25, 0.1), V(0.23, 0.2), V(0.21, 0.72), V(0.26, 0.78), V(0.28, 0.86), V(0, 0.86)], M.body, 8));
  for (const y of [0.1, 0.45, 0.76]) body.add(lathe([V(0.255 - y * 0.05, y - 0.02), V(0.27 - y * 0.05, y), V(0.255 - y * 0.05, y + 0.02), V(0, y + 0.02)], M.trim, 8));
  const cren = new THREE.BoxGeometry(0.11, 0.12, 0.08);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; const c = mesh(cren, M.body, Math.sin(a) * 0.235, 0.92, Math.cos(a) * 0.235); c.lookAt(0, 0.92, 0); body.add(c); }
  // brick lines
  for (let i = 0; i < 4; i++) body.add(lathe([V(0.218 - i * 0.003, 0.25 + i * 0.12), V(0.222 - i * 0.003, 0.255 + i * 0.12), V(0, 0.255 + i * 0.12)], M.cloth, 8));
  // glowing window and banner
  const win = mesh(new THREE.BoxGeometry(0.06, 0.12, 0.02), M.glow, 0, 0.62, 0.215); body.add(win);
  const ban = makeBanner(M, side); ban.position.set(0, 0.42, 0.232); body.add(ban);
  const fire = new THREE.Group(); fire.position.y = 0.95; body.add(fire);
  g.userData = { body, muzzle: fire, h: 1.06 };
  return g;
}
let bannerTex = {};
function makeBanner(M, side) {
  if (!bannerTex[side]) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = side === 'w' ? '#efe6d2' : '#2a1838'; x.fillRect(0, 0, 64, 128);
    x.fillStyle = '#d6a648'; x.fillRect(0, 0, 64, 8); x.fillRect(0, 0, 5, 128); x.fillRect(59, 0, 5, 128);
    x.beginPath(); x.moveTo(0, 104); x.lineTo(32, 128); x.lineTo(64, 104); x.lineTo(64, 128); x.lineTo(0, 128); x.fill();
    x.fillStyle = side === 'w' ? '#c9952f' : '#b45cff'; x.font = 'bold 46px serif'; x.textAlign = 'center'; x.fillText(side === 'w' ? '♔' : '♚', 32, 72);
    bannerTex[side] = new THREE.CanvasTexture(c); bannerTex[side].colorSpace = THREE.SRGBColorSpace;
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.32), new THREE.MeshStandardMaterial({ map: bannerTex[side], roughness: 0.7, side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 }));
  return m;
}
function knightShape() {
  const s = new THREE.Shape();
  // a horse head and arched neck, facing +x
  const p = [[-0.26, 0], [0.24, 0], [0.23, 0.1], [0.16, 0.24], [0.13, 0.36], [0.17, 0.46], [0.27, 0.52], [0.38, 0.57], [0.47, 0.6], [0.5, 0.66], [0.47, 0.72], [0.38, 0.76], [0.27, 0.83], [0.18, 0.9], [0.13, 0.97], [0.11, 1.09], [0.06, 1.0], [0.02, 1.04], [-0.01, 0.95], [-0.1, 0.92], [-0.18, 0.84], [-0.23, 0.7], [-0.27, 0.5], [-0.29, 0.3], [-0.28, 0.12]];
  s.moveTo(p[0][0], p[0][1]); s.splineThru(p.slice(1).map(q => V(q[0], q[1]))); s.lineTo(p[0][0], p[0][1]);
  return s;
}
let knightGeo = null;
function knight(M, side) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(pedestal(M)); g.add(body); body.position.y = 0.1;
  if (!knightGeo) { knightGeo = new THREE.ExtrudeGeometry(knightShape(), { depth: 0.13, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 5, curveSegments: 24 }); knightGeo.translate(0, 0, -0.065); knightGeo.computeVertexNormals(); }
  const head = new THREE.Group(); body.add(head); head.scale.setScalar(1.08);
  const h = new THREE.Mesh(knightGeo, M.body); h.rotation.y = -Math.PI / 2; head.add(h);  // faces +z
  // flowing mane along the crest
  const W = side === 'w', maneMat = W ? M.trim : M.cloth;
  for (let i = 0; i < 14; i++) {
    const t = i / 13, y = 0.2 + t * 0.78, z = -0.27 + t * 0.2 - Math.sin(t * 2.6) * 0.04;
    for (const sx of [-1, 1]) {
      const m = mesh(new THREE.ConeGeometry(0.03, 0.2 + Math.sin(t * 3) * 0.06, 5), maneMat, sx * 0.05, y, z - 0.03);
      m.rotation.set(-2.0 + t * 0.5, 0, sx * 0.5); head.add(m);
    }
    if (!W && i % 2 === 0) { const sp = mesh(new THREE.ConeGeometry(0.02, 0.1, 4), M.glow, 0, y + 0.02, z - 0.06); sp.rotation.x = -1.9 + t * 0.5; head.add(sp); }
  }
  // eyes, nostrils, ears
  const e = new THREE.SphereGeometry(0.026, 8, 6);
  head.add(mesh(e, M.glow, 0.11, 0.8, 0.17)); head.add(mesh(e, M.glow, -0.11, 0.8, 0.17));
  for (const sx of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(0.018, 6, 5), M.cloth, sx * 0.06, 0.64, 0.5));
  // bridle and chest armour
  const br = mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 20), M.trim, 0, 0.66, 0.32); br.rotation.x = 1.15; head.add(br);
  const reinL = limb([0.1, 0.62, 0.36], [0.16, 0.3, 0.12], 0.008, M.trim), reinR = limb([-0.1, 0.62, 0.36], [-0.16, 0.3, 0.12], 0.008, M.trim); head.add(reinL); head.add(reinR);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.26, 18, 1, true, -Math.PI * 0.45, Math.PI * 0.9), M.trim); plate.material.side = THREE.DoubleSide; plate.position.set(0, 0.14, 0.02); head.add(plate);
  head.add(mesh(new THREE.OctahedronGeometry(0.035), M.glow, 0, 0.18, 0.27));
  if (W) {   // unicorn horn with spiral rings
    const horn = new THREE.Group(); horn.position.set(0, 0.98, 0.22); horn.rotation.x = 0.7; head.add(horn);
    horn.add(mesh(new THREE.ConeGeometry(0.032, 0.34, 12), M.trim, 0, 0.17, 0));
    for (let i = 0; i < 4; i++) { const r = mesh(new THREE.TorusGeometry(0.026 - i * 0.005, 0.005, 5, 12), M.glow, 0, 0.04 + i * 0.07, 0); r.rotation.x = Math.PI / 2 + 0.3; horn.add(r); }
  } else {   // dark steed: curved horns
    for (const sx of [-1, 1]) { const horn = mesh(new THREE.TorusGeometry(0.1, 0.022, 6, 12, Math.PI * 0.85), M.trim, sx * 0.08, 0.94, 0.02); horn.rotation.set(0, Math.PI / 2, 0.5); head.add(horn); }
  }
  g.userData = { body, head, h: 1.25 };
  return g;
}
function bishop(M, side) {
  const g = new THREE.Group(); g.add(pedestal(M));
  const H = 1.18, body = figure(M, side, H, { robe: 0.27, hood: true, hoodMat: M.cloth, beard: true, cloakR: 0.3 });
  body.position.y = 0.1; g.add(body);
  const st = staff(M, 1.25); st.position.set(0.26, 0, 0.08); body.add(st);
  body.add(limb([0.16 * H, 0.7 * H, 0], [0.22 * H, 0.58 * H, 0.06], 0.033 * H, M.cloth));
  body.add(limb([0.22 * H, 0.58 * H, 0.06], [0.25, 0.7 * H, 0.08], 0.03 * H, M.cloth));
  body.add(joint([0.25, 0.7 * H, 0.08], 0.032 * H, M.skin));
  body.add(limb([-0.16 * H, 0.7 * H, 0], [-0.12 * H, 0.56 * H, 0.1], 0.033 * H, M.cloth));
  body.add(limb([-0.12 * H, 0.56 * H, 0.1], [-0.02, 0.62 * H, 0.17], 0.03 * H, M.cloth));
  body.add(joint([-0.02, 0.62 * H, 0.17], 0.03 * H, M.skin));
  g.userData = { body, orb: st.userData.orb, h: H + 0.3, head: body.userData.head, weapon: st };
  return g;
}
function queen(M, side) {
  const g = new THREE.Group(); g.add(pedestal(M));
  const H = 1.3, hair = side === 'w' ? M.trim : M.cloth;
  const body = figure(M, side, H, { robe: 0.3, hair, cloakR: 0.34, cloakMat: M.cloth, collar: M.trim });
  body.position.y = 0.1; g.add(body);
  const head = body.userData.head;
  const tiara = new THREE.Group(); tiara.position.y = 0.065 * H; head.add(tiara);
  const tr = mesh(new THREE.TorusGeometry(0.075 * H, 0.008 * H, 6, 24), M.trim); tr.rotation.x = Math.PI / 2; tiara.add(tr);
  for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * Math.PI * 1.2; const sp = mesh(new THREE.ConeGeometry(0.011 * H, (i === 4 ? 0.1 : i % 2 ? 0.05 : 0.07) * H, 5), M.trim, Math.sin(a) * 0.075 * H, 0.03 * H, Math.cos(a) * 0.075 * H); tiara.add(sp); }
  tiara.add(mesh(new THREE.OctahedronGeometry(0.018 * H), M.glow, 0, 0.05 * H, 0.08 * H));
  // right arm raised with the orb, left arm down
  body.add(limb([0.15 * H, 0.7 * H, 0], [0.24 * H, 0.62 * H, 0.08 * H], 0.03 * H, M.body));
  body.add(limb([0.24 * H, 0.62 * H, 0.08 * H], [0.26 * H, 0.76 * H, 0.16 * H], 0.026 * H, M.body));
  body.add(limb([-0.15 * H, 0.7 * H, 0], [-0.19 * H, 0.52 * H, 0.04 * H], 0.03 * H, M.body));
  body.add(limb([-0.19 * H, 0.52 * H, 0.04 * H], [-0.17 * H, 0.38 * H, 0.08 * H], 0.026 * H, M.body));
  const orb = new THREE.Group(); orb.position.set(0.27 * H, 0.86 * H, 0.18 * H); body.add(orb);
  orb.add(mesh(new THREE.SphereGeometry(0.05, 16, 12), M.glow));
  const ring = mesh(new THREE.TorusGeometry(0.08, 0.006, 6, 24), M.trim); orb.add(ring); orb.userData.ring = ring;
  g.userData = { body, orb, h: H + 0.12, head };
  return g;
}
function king(M, side) {
  const g = new THREE.Group(); g.add(pedestal(M));
  const H = 1.42, body = figure(M, side, H, { robe: 0.31, fur: true, beard: true, cloakR: 0.38, cloakMat: M.cloth, armor: M.body });
  body.position.y = 0.1; g.add(body);
  const head = body.userData.head;
  const crown = new THREE.Group(); crown.position.y = 0.06 * H; head.add(crown);
  crown.add(lathe([V(0.07 * H, 0), V(0.085 * H, 0.0), V(0.09 * H, 0.06 * H), V(0.075 * H, 0.06 * H), V(0.07 * H, 0.02 * H)], M.trim, 20));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; crown.add(mesh(new THREE.ConeGeometry(0.018 * H, 0.08 * H, 4), M.trim, Math.sin(a) * 0.085 * H, 0.09 * H, Math.cos(a) * 0.085 * H)); crown.add(mesh(new THREE.SphereGeometry(0.011 * H, 6, 5), M.glow, Math.sin(a) * 0.085 * H, 0.135 * H, Math.cos(a) * 0.085 * H)); }
  crown.add(mesh(new THREE.OctahedronGeometry(0.024 * H), M.glow, 0, 0.035 * H, 0.09 * H));
  const sw = swordFront(body, M, H, 0.56, 0.05);
  g.userData = { body, weapon: sw, h: H + 0.12, head };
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
    const gr = x.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.65)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    shadowTex = new THREE.CanvasTexture(c);
  }
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.005; g.add(sh); g.userData.shadow = sh;
  g.userData.type = type; g.userData.side = side;
  return g;
}
