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

function pawn(M, side) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(pedestal(M)); g.add(body); body.position.y = 0.1;
  body.add(lathe([V(0, 0), V(0.25, 0), V(0.24, 0.08), V(0.2, 0.25), V(0.16, 0.42), V(0.13, 0.5), V(0, 0.52)], M.cloth));
  body.add(lathe([V(0.252, 0.0), V(0.258, 0.03), V(0.245, 0.045), V(0, 0.045)], M.trim));
  const sh = mesh(new THREE.SphereGeometry(0.15, 16, 10), M.body, 0, 0.5, 0); sh.scale.set(1.05, 0.5, 0.75); body.add(sh);
  body.add(mesh(new THREE.BoxGeometry(0.2, 0.05, 0.13), M.trim, 0, 0.36, 0.02));    // belt
  const head = new THREE.Group(); head.position.set(0, 0.62, 0.0); body.add(head);
  head.add(face(M, side, 0.07)); const hd = hood(M, 0.1); hd.position.z = -0.01; head.add(hd);
  const sw = sword(M, 0.4, 0.036); sw.position.set(0, 0.44, 0.27); sw.rotation.x = 0.12; body.add(sw);
  const arms = mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.2, 8), M.cloth, 0, 0.46, 0.18); arms.rotation.x = 1.25; body.add(arms);
  const hand = new THREE.SphereGeometry(0.035, 10, 8); sw.add(mesh(hand, M.skin, -0.025, 0.04, 0.01)); sw.add(mesh(hand, M.skin, 0.025, 0.06, 0.01));
  g.userData = { body, weapon: sw, h: 0.86, head };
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
  const p = [[-0.27, 0], [0.24, 0], [0.22, 0.12], [0.13, 0.28], [0.14, 0.42], [0.27, 0.5], [0.39, 0.57], [0.43, 0.66], [0.4, 0.75], [0.3, 0.8], [0.19, 0.87], [0.12, 0.95], [0.07, 1.06], [0.01, 0.97], [-0.09, 0.93], [-0.18, 0.82], [-0.24, 0.62], [-0.29, 0.38], [-0.29, 0.15]];
  s.moveTo(p[0][0], p[0][1]); s.splineThru(p.slice(1).map(q => V(q[0], q[1]))); s.lineTo(p[0][0], p[0][1]);
  return s;
}
let knightGeo = null;
function knight(M, side) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(pedestal(M)); g.add(body); body.position.y = 0.1;
  if (!knightGeo) { knightGeo = new THREE.ExtrudeGeometry(knightShape(), { depth: 0.16, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.04, bevelSegments: 3, curveSegments: 18 }); knightGeo.translate(0, 0, -0.08); }
  const head = new THREE.Group(); body.add(head);
  const h = new THREE.Mesh(knightGeo, M.body); h.scale.set(0.95, 0.9, 1); h.rotation.y = -Math.PI / 2; head.add(h);  // faces +z
  // mane
  const maneG = new THREE.ConeGeometry(0.035, 0.16, 5);
  for (let i = 0; i < 8; i++) { const t = i / 7; const m = mesh(maneG, side === 'w' ? M.trim : M.glow, 0, 0.25 + t * 0.62, -0.25 + t * 0.12 - Math.sin(t * 3) * 0.03); m.rotation.x = -1.9 + t * 0.6; head.add(m); }
  // eyes
  const e = new THREE.SphereGeometry(0.025, 8, 6);
  head.add(mesh(e, M.glow, 0.1, 0.78, 0.2)); head.add(mesh(e, M.glow, -0.1, 0.78, 0.2));
  if (side === 'w') { // unicorn horn
    const horn = mesh(new THREE.ConeGeometry(0.03, 0.3, 10), M.trim, 0, 0.98, 0.21); horn.rotation.x = 0.75; head.add(horn);
  } else {           // dark steed: two curved horns
    for (const sx of [-1, 1]) { const horn = mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 10, Math.PI * 0.8), M.trim, sx * 0.07, 0.93, 0.0); horn.rotation.set(0, Math.PI / 2, 0.4); head.add(horn); }
  }
  // bridle
  const br = mesh(new THREE.TorusGeometry(0.105, 0.012, 6, 18), M.trim, 0, 0.62, 0.3); br.rotation.x = 1.25; head.add(br);
  g.userData = { body, head, h: 1.1 };
  return g;
}
function bishop(M, side) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(pedestal(M)); g.add(body); body.position.y = 0.1;
  body.add(lathe([V(0, 0), V(0.27, 0), V(0.25, 0.1), V(0.2, 0.35), V(0.15, 0.62), V(0.12, 0.75), V(0, 0.78)], M.body));
  body.add(lathe([V(0.272, 0), V(0.28, 0.03), V(0.262, 0.05), V(0, 0.05)], M.trim));
  // robe stripe and sash
  const stripe = mesh(new THREE.BoxGeometry(0.06, 0.6, 0.02), M.trim, 0, 0.36, 0.18); stripe.rotation.x = -0.18; body.add(stripe);
  const sh = mesh(new THREE.SphereGeometry(0.16, 16, 10), M.cloth, 0, 0.74, 0); sh.scale.set(1.05, 0.45, 0.8); body.add(sh);
  const head = new THREE.Group(); head.position.y = 0.88; body.add(head);
  head.add(face(M, side, 0.075)); const hd = hood(M, 0.105, M.body); head.add(hd);
  const beard = mesh(new THREE.ConeGeometry(0.05, 0.14, 10), M.fur, 0, -0.08, 0.05); beard.rotation.x = Math.PI + 0.25; head.add(beard);
  const st = staff(M, 1.15); st.position.set(0.24, 0, 0.06); body.add(st);
  const arm = mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.24, 8), M.cloth, 0.17, 0.66, 0.05); arm.rotation.z = 1.0; body.add(arm);
  body.add(mesh(new THREE.SphereGeometry(0.035, 8, 6), M.skin, 0.235, 0.6, 0.06));
  g.userData = { body, orb: st.userData.orb, h: 1.3, head };
  return g;
}
function queen(M, side) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(pedestal(M)); g.add(body); body.position.y = 0.1;
  body.add(lathe([V(0, 0), V(0.3, 0), V(0.29, 0.05), V(0.22, 0.25), V(0.14, 0.55), V(0.1, 0.72), V(0.12, 0.84), V(0.13, 0.92), V(0.09, 1.0), V(0.045, 1.04), V(0, 1.05)], M.body));
  body.add(lathe([V(0.302, 0), V(0.31, 0.03), V(0.29, 0.06), V(0, 0.06)], M.trim));
  body.add(lathe([V(0.103, 0.7), V(0.112, 0.73), V(0.1, 0.76), V(0, 0.76)], M.trim));
  // cape
  const cape = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.32, 0.95, 18, 1, true, Math.PI * 0.6, Math.PI * 0.8), M.cloth); cape.position.set(0, 0.5, -0.02); cape.material = M.cloth; body.add(cape);
  const head = new THREE.Group(); head.position.y = 1.12; body.add(head);
  head.add(face(M, side, 0.075));
  const hair = mesh(new THREE.SphereGeometry(0.085, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), M.trim === M.trim ? (side === 'w' ? M.trim : M.cloth) : M.cloth, 0, 0.01, -0.012); head.add(hair);
  const hairBack = mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.24, 12), side === 'w' ? M.trim : M.cloth, 0, -0.1, -0.05); head.add(hairBack);
  // tiara
  const tiara = new THREE.Group(); tiara.position.y = 0.06; head.add(tiara);
  tiara.add(mesh(new THREE.TorusGeometry(0.075, 0.01, 6, 20), M.trim)).rotation.x = Math.PI / 2;
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const sp = mesh(new THREE.ConeGeometry(0.014, i % 2 ? 0.05 : 0.08, 5), M.trim, Math.sin(a) * 0.075, 0.03, Math.cos(a) * 0.075); tiara.add(sp); }
  tiara.add(mesh(new THREE.OctahedronGeometry(0.018), M.glow, 0, 0.03, 0.08));
  // arm with floating orb
  const arm = mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.28, 8), M.body, 0.15, 0.86, 0.06); arm.rotation.z = 0.9; arm.rotation.x = -0.4; body.add(arm);
  const orb = new THREE.Group(); orb.position.set(0.3, 1.0, 0.14); body.add(orb);
  orb.add(mesh(new THREE.SphereGeometry(0.05, 16, 12), M.glow));
  const ring = mesh(new THREE.TorusGeometry(0.075, 0.006, 6, 24), M.trim); orb.add(ring); orb.userData.ring = ring;
  g.userData = { body, orb, h: 1.45, head };
  return g;
}
function king(M, side) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(pedestal(M)); g.add(body); body.position.y = 0.1;
  body.add(lathe([V(0, 0), V(0.32, 0), V(0.31, 0.06), V(0.26, 0.3), V(0.2, 0.7), V(0.17, 0.95), V(0, 0.98)], M.body));
  body.add(lathe([V(0.322, 0), V(0.33, 0.03), V(0.31, 0.06), V(0, 0.06)], M.trim));
  const cape = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.36, 1.0, 20, 1, true, Math.PI * 0.55, Math.PI * 0.9), M.cloth); cape.position.set(0, 0.5, -0.02); body.add(cape);
  const fur = mesh(new THREE.TorusGeometry(0.17, 0.065, 10, 22), M.fur, 0, 0.95, 0); fur.rotation.x = Math.PI / 2; body.add(fur);
  body.add(mesh(new THREE.BoxGeometry(0.34, 0.06, 0.24), M.trim, 0, 0.5, 0.0)).scale.set(0.9, 1, 1);
  const head = new THREE.Group(); head.position.y = 1.1; body.add(head);
  head.add(face(M, side, 0.085));
  const beard = mesh(new THREE.ConeGeometry(0.075, 0.18, 12), M.fur, 0, -0.1, 0.045); beard.rotation.x = Math.PI + 0.15; head.add(beard);
  const crown = new THREE.Group(); crown.position.y = 0.07; head.add(crown);
  crown.add(lathe([V(0.08, 0), V(0.095, 0.0), V(0.1, 0.06), V(0.085, 0.06), V(0.08, 0.02)], M.trim, 20));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const sp = mesh(new THREE.ConeGeometry(0.02, 0.08, 4), M.trim, Math.sin(a) * 0.095, 0.1, Math.cos(a) * 0.095); crown.add(sp); crown.add(mesh(new THREE.SphereGeometry(0.012, 6, 5), M.glow, Math.sin(a) * 0.095, 0.145, Math.cos(a) * 0.095)); }
  crown.add(mesh(new THREE.OctahedronGeometry(0.025), M.glow, 0, 0.04, 0.1));
  const sw = sword(M, 0.62, 0.05); sw.position.set(0, 0.74, 0.33); sw.rotation.x = 0.1; body.add(sw);
  for (const sx of [-1, 1]) { const arm = mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.26, 8), M.cloth, sx * 0.07, 0.76, 0.22); arm.rotation.x = 1.2; arm.rotation.z = -sx * 0.3; body.add(arm); }
  const hand = new THREE.SphereGeometry(0.042, 10, 8); sw.add(mesh(hand, M.skin, -0.035, 0.03, 0.02)); sw.add(mesh(hand, M.skin, 0.035, 0.05, 0.02));
  g.userData = { body, weapon: sw, h: 1.6, head };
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
