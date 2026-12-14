import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const SKINS = ['#f1c9a5', '#e0ac83', '#c68e63', '#a8714a', '#f5d6bd', '#8d5a3b', '#eab991'];
const HAIR = ['#1d1612', '#3b2a1e', '#6a4a2c', '#121212', '#7d6a58', '#2a1f1a', '#4a3020'];
const GREY = new THREE.Color('#5a5a5a'), NIGHT_C = new THREE.Color('#8a3a3a'), EXEC_C = new THREE.Color('#a08a3a');
const HATS = ['#1a1a1a', '#2b2421', '#3a2f2a', '#1e2630', '#2d1f1f'];

/* ---------- face drawing ---------- */
function drawFace(cv, emo, open) {
  const x = cv.getContext('2d');
  x.setTransform(cv.width / 128, 0, 0, cv.width / 128, 0, 0);
  x.clearRect(0, 0, 128, 128);
  const ink = '#1a1210';
  x.lineCap = 'round'; x.lineJoin = 'round';
  const eye = (cx, cy) => {
    if (emo === 'sleep') { x.strokeStyle = ink; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy - 2, 9, 0.2 * Math.PI, 0.8 * Math.PI); x.stroke(); return; }
    if (emo === 'dead') { x.strokeStyle = ink; x.lineWidth = 5; x.beginPath(); x.moveTo(cx - 8, cy - 8); x.lineTo(cx + 8, cy + 8); x.moveTo(cx + 8, cy - 8); x.lineTo(cx - 8, cy + 8); x.stroke(); return; }
    let ry = 10, rx = 9;
    if (emo === 'shocked') { ry = 13; rx = 11; }
    if (emo === 'scared') { ry = 12; rx = 10; }
    if (emo === 'happy') ry = 5;
    if (emo === 'smug' || emo === 'angry') ry = 7;
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill();
    x.strokeStyle = ink; x.lineWidth = 2.5; x.stroke();
    const pr = emo === 'shocked' ? 4 : emo === 'scared' ? 3.5 : 5;
    x.fillStyle = ink; x.beginPath(); x.arc(cx + (emo === 'smug' ? 3 : 0), cy + 1, Math.min(pr, ry - 1), 0, Math.PI * 2); x.fill();
  };
  eye(44, 58); eye(84, 58);
  // brows
  x.strokeStyle = ink; x.lineWidth = 5;
  const brow = (x1, y1, x2, y2) => { x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke(); };
  switch (emo) {
    case 'angry': brow(32, 38, 54, 46); brow(96, 38, 74, 46); break;
    case 'sad': case 'cry': case 'scared': brow(32, 44, 54, 36); brow(96, 44, 74, 36); break;
    case 'shocked': brow(32, 34, 54, 32); brow(74, 32, 96, 34); break;
    case 'smug': brow(32, 44, 54, 42); brow(74, 36, 96, 40); break;
    case 'dead': case 'sleep': break;
    default: brow(33, 42, 54, 41); brow(74, 41, 95, 42);
  }
  // mouth
  x.lineWidth = 4.5; x.strokeStyle = ink; x.fillStyle = '#5a1f1f';
  const my = 94;
  if (emo === 'silenced') {
    x.fillStyle = '#d8d2c4'; x.fillRect(42, my - 9, 44, 16);
    x.strokeStyle = '#8a8170'; x.lineWidth = 2; x.strokeRect(42, my - 9, 44, 16);
    x.beginPath(); x.moveTo(46, my - 6); x.lineTo(82, my + 4); x.moveTo(82, my - 6); x.lineTo(46, my + 4); x.stroke();
  } else if (open) {
    const h = emo === 'shocked' || emo === 'scared' ? 16 : emo === 'angry' ? 13 : 10;
    x.beginPath(); x.ellipse(64, my, 13, h, 0, 0, Math.PI * 2); x.fill(); x.stroke();
    if (emo === 'angry') { x.fillStyle = '#fff'; x.fillRect(54, my - h + 2, 20, 5); }
  } else {
    x.beginPath();
    switch (emo) {
      case 'happy': x.arc(64, my - 10, 16, 0.15 * Math.PI, 0.85 * Math.PI); break;
      case 'sad': case 'cry': x.arc(64, my + 12, 14, 1.2 * Math.PI, 1.8 * Math.PI); break;
      case 'angry': x.moveTo(48, my + 4); x.lineTo(64, my - 2); x.lineTo(80, my + 4); break;
      case 'shocked': x.ellipse(64, my, 8, 11, 0, 0, Math.PI * 2); break;
      case 'scared': x.moveTo(48, my); x.quadraticCurveTo(54, my - 6, 60, my); x.quadraticCurveTo(66, my + 6, 72, my); x.quadraticCurveTo(76, my - 4, 80, my); break;
      case 'smug': x.moveTo(50, my + 2); x.quadraticCurveTo(66, my + 4, 80, my - 8); break;
      case 'dead': x.moveTo(52, my); x.lineTo(76, my); break;
      case 'sleep': x.ellipse(64, my, 5, 4, 0, 0, Math.PI * 2); break;
      default: x.moveTo(52, my); x.quadraticCurveTo(64, my + 4, 76, my);
    }
    x.stroke();
  }
  if (emo === 'cry' || emo === 'sad') { x.fillStyle = '#6fb4ff'; for (const cx of [40, 88]) { x.beginPath(); x.moveTo(cx, 70); x.quadraticCurveTo(cx - 5, 82, cx, 84); x.quadraticCurveTo(cx + 5, 82, cx, 70); x.fill(); } }
  if (emo === 'scared') { x.fillStyle = '#8fd0ff'; x.beginPath(); x.moveTo(106, 30); x.quadraticCurveTo(99, 44, 106, 46); x.quadraticCurveTo(113, 44, 106, 30); x.fill(); }
  if (emo === 'happy' || emo === 'smug') { x.fillStyle = 'rgba(230,90,90,.35)'; x.beginPath(); x.ellipse(30, 76, 9, 5, 0, 0, Math.PI * 2); x.ellipse(98, 76, 9, 5, 0, 0, Math.PI * 2); x.fill(); }
  if (emo === 'angry') { x.strokeStyle = '#c8102e'; x.lineWidth = 3; const ax = 104, ay = 24; x.beginPath(); x.moveTo(ax - 7, ay); x.lineTo(ax - 2, ay); x.moveTo(ax + 7, ay); x.lineTo(ax + 2, ay); x.moveTo(ax, ay - 7); x.lineTo(ax, ay - 2); x.moveTo(ax, ay + 7); x.lineTo(ax, ay + 2); x.stroke(); }
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------- stub (no WebGL) ---------- */
function stubScene() {
  const noop = () => {};
  return { ok: false, flagTarget: noop, pin: noop, setWin: noop, setQuality: noop, shake: noop, closeUp: noop, setCine: noop, clearSilence: noop, build: noop, setNight: noop, emote: noop, talk: noop, focus: noop, kill: noop, revive: noop, spotlight: noop, setPick: noop, setSel: noop, setTag: noop, bubble: noop, setSilenced: noop, flash: noop, setPreview: noop };
}

const QUAL = { orta: { pr: 1, shadow: 1024, seg: 12, face: 128, aniso: 2 }, yuqori: { pr: 2, shadow: 2048, seg: 18, face: 256, aniso: 8 }, ultra: { pr: 3, shadow: 4096, seg: 24, face: 256, aniso: 16 } };
export function createScene(canvas, labelsEl, quality = 'yuqori') {
  let Q = QUAL[quality] || QUAL.yuqori;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { return stubScene(); }
  renderer.setPixelRatio(Math.min(Q.pr, window.devicePixelRatio || 1));
  const maxAniso = renderer.capabilities.getMaxAnisotropy(); Q = { ...Q, aniso: Math.min(Q.aniso, maxAniso) };
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const DAYBG = new THREE.Color('#2a2220'), NIGHTBG = new THREE.Color('#070a14');
  scene.background = DAYBG.clone();
  scene.fog = new THREE.Fog(DAYBG.clone(), 14, 46);
  const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 120);

  /* lights */
  const hemi = new THREE.HemisphereLight('#ffe9cf', '#3a2a20', 0.75); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffd9a8', 1.6);
  sun.position.set(6, 12, 4); sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow); sun.shadow.bias = -0.0005;
  sun.shadow.camera.left = -8; sun.shadow.camera.right = 8; sun.shadow.camera.top = 8; sun.shadow.camera.bottom = -8;
  scene.add(sun);
  const moon = new THREE.DirectionalLight('#7d96ff', 0); moon.position.set(-6, 10, -3); scene.add(moon);
  const lamp = new THREE.PointLight('#ffc27a', 22, 18, 1.5); lamp.position.set(0, 4.6, 0); scene.add(lamp);
  const candle = new THREE.PointLight('#ff9a40', 0, 6, 1.8); candle.position.set(0, 1.25, 0); scene.add(candle);
  const spot = new THREE.SpotLight('#ff2a3d', 0, 12, 0.32, 0.5, 1.2); spot.position.set(0, 6, 0); scene.add(spot); scene.add(spot.target);

  /* room */
  const floorTex = canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = '#3b271a'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#4a3020' : '#3f291b'; x.fillRect(0, i * 32, w, 31); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(((i * 137) % 400), i * 32, 2, 32); }
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(6, 6);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ color: '#5a1620', roughness: 1 }));
  rug.rotation.x = -Math.PI / 2; rug.position.y = 0.005; rug.receiveShadow = true; scene.add(rug);

  // pendant lamp
  const lampG = new THREE.Group();
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.5, 32, 1, true), new THREE.MeshStandardMaterial({ color: '#1d3b2c', side: THREE.DoubleSide, metalness: .3, roughness: .5 }));
  shade.position.y = 4.9; lampG.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffe2b0' }));
  bulb.position.y = 4.72; lampG.add(bulb);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 4), new THREE.MeshBasicMaterial({ color: '#111' }));
  cord.position.y = 7.1; lampG.add(cord); scene.add(lampG);

  // moon in sky (visible at night)
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32), new THREE.MeshBasicMaterial({ color: '#dfe6ff', fog: false, transparent: true, opacity: 0 }));
  moonDisc.position.set(-14, 13, -22); scene.add(moonDisc);
  // stars
  const starGeo = new THREE.BufferGeometry(); const sp = [];
  for (let i = 0; i < 500; i++) { const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 20, y = 6 + Math.random() * 25; sp.push(Math.cos(a) * r, y, Math.sin(a) * r); }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 0.12, fog: false, transparent: true, opacity: 0 }));
  scene.add(stars);

  let extras = [], lampBoost = 1, tableG = null, chars = [], seatR = 2, ghosts = [], particles = [];
  let night = false, nightK = 0, focusId = null, pickSet = null, pickCb = null, selSet = new Set();
  const center = new THREE.Vector3(0, 0.9, 0), camTarget = center.clone();
  let az = 0, pol = 0.95, dist = 9, distGoal = 9, preview = false, cineUntil = 0, userUntil = 0, cine = true, cineId = null, cut = false, cineT = 0;
  const camPos = new THREE.Vector3(0, 8, 8), camLook = new THREE.Vector3(0, 0.9, 0), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();

  function buildTable(n) {
    if (tableG) scene.remove(tableG);
    tableG = new THREE.Group();
    seatR = Math.max(1.9, n * 0.74 / (2 * Math.PI));
    const R = seatR - 0.5;
    const felt = canvasTex(512, 512, (x, w, h) => {
      const g = x.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w / 2);
      g.addColorStop(0, '#2c7a52'); g.addColorStop(1, '#123d27'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * .08})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      x.strokeStyle = 'rgba(230,210,150,.35)'; x.lineWidth = 3; x.beginPath(); x.arc(w / 2, h / 2, w * 0.36, 0, Math.PI * 2); x.stroke();
      x.fillStyle = 'rgba(240,225,190,.28)'; x.font = 'bold 54px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MAFIA', w / 2, h / 2);
    });
    const top = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.08, 72), [new THREE.MeshStandardMaterial({ color: '#4a2c18', roughness: .6 }), new THREE.MeshStandardMaterial({ map: felt, roughness: .95 }), new THREE.MeshStandardMaterial({ color: '#4a2c18' })]);
    top.position.y = 0.8; top.receiveShadow = true; top.castShadow = true; tableG.add(top);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.07, 12, 96), new THREE.MeshStandardMaterial({ color: '#5b3720', roughness: .45, metalness: .1 }));
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.84; rim.castShadow = true; tableG.add(rim);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.5, 0.78, 24), new THREE.MeshStandardMaterial({ color: '#3a2212' }));
    leg.position.y = 0.39; tableG.add(leg);
    // candles
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1, c = new THREE.Group();
      const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22 + i * 0.05, 12), new THREE.MeshStandardMaterial({ color: '#efe6d2' }));
      wax.position.y = 0.95 + i * 0.025; c.add(wax);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffb347' }));
      fl.scale.y = 1.8; fl.position.y = 1.09 + i * 0.05; fl.userData.flame = true; c.add(fl);
      c.position.set(Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18); tableG.add(c);
    }
    // card deck props
    for (let i = 0; i < n; i++) {
      const a = Math.PI / 2 + i * 2 * Math.PI / n;
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.005, 0.24), new THREE.MeshStandardMaterial({ color: '#7a0f1e' }));
      card.position.set(Math.cos(a) * (R - 0.35), 0.845, Math.sin(a) * (R - 0.35)); card.rotation.y = -a; tableG.add(card);
    }
    rug.scale.setScalar(seatR + 1.4);
    scene.add(tableG);
    distGoal = dist = Math.max(7.5, seatR * 2.5 + 3.5);
    lamp.distance = Math.max(18, seatR * 3.2); candle.distance = Math.max(6, seatR * 1.9); lampBoost = Math.max(1, seatR / 3);
    sun.shadow.camera.left = sun.shadow.camera.bottom = -(seatR + 2); sun.shadow.camera.right = sun.shadow.camera.top = seatR + 2; sun.shadow.camera.updateProjectionMatrix();
  }

  function part(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const g = geo.index ? geo : geo;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    g.applyMatrix4(m);
    const c = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
    return g.index ? g.toNonIndexed() : g;
  }
  const woodMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 });
  function makeChar(p, i, n) {
    const g = new THREE.Group();
    const a = Math.PI / 2 + i * 2 * Math.PI / n;
    g.position.set(Math.cos(a) * seatR, 0, Math.sin(a) * seatR);
    g.lookAt(0, 0, 0);
    const seg = Q.seg;
    // chair (1 mesh)
    const W = '#4b2d19', parts = [part(new THREE.BoxGeometry(0.56, 0.07, 0.52), W, 0, 0.47, -0.05), part(new THREE.BoxGeometry(0.56, 0.8, 0.06), W, 0, 0.88, -0.3), part(new THREE.BoxGeometry(0.4, 0.06, 0.03), '#6b4429', 0, 1.18, -0.33)];
    for (const [lx, lz] of [[-.24, .16], [.24, .16], [-.24, -.26], [.24, -.26]]) parts.push(part(new THREE.BoxGeometry(0.05, 0.47, 0.05), W, lx, 0.235, lz - 0.05));
    const chair = new THREE.Mesh(mergeGeometries(parts), woodMat); chair.castShadow = true; chair.receiveShadow = true; g.add(chair);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72 });
    // body (1 mesh)
    const body = new THREE.Group(); g.add(body);
    const coat = '#' + new THREE.Color(p.col).lerp(new THREE.Color('#1b1b1f'), 0.35).getHexString();
    const vid = p.host ? 2 : p.id;
    const skin = SKINS[(vid * 5 + 3) % SKINS.length];
    const bp = [
      part(new THREE.LatheGeometry([new THREE.Vector2(0.0, 0), new THREE.Vector2(0.27, 0.02), new THREE.Vector2(0.25, 0.35), new THREE.Vector2(0.22, 0.62), new THREE.Vector2(0.12, 0.72), new THREE.Vector2(0.0, 0.74)], seg), coat, 0, 0.5, 0),
      part(new THREE.BoxGeometry(0.06, 0.3, 0.02), p.female ? '#e8e0d0' : '#7a0f1e', 0, 0.98, 0.215, -0.12),
      part(new THREE.BoxGeometry(0.16, 0.06, 0.03), '#e8e0d0', 0, 1.15, 0.2, -0.3),
    ];
    for (const s of [-1, 1]) {
      bp.push(part(new THREE.CapsuleGeometry(0.075, 0.42, 4, Math.max(8, seg / 2)), coat, s * 0.25, 0.98, 0.2, -1.15, 0, s * 0.15));
      bp.push(part(new THREE.SphereGeometry(0.065, 10, 8), skin, s * 0.21, 0.86, 0.45));
    }
    const bodyM = new THREE.Mesh(mergeGeometries(bp), mat); bodyM.castShadow = true; body.add(bodyM);
    // head (1 mesh + face)
    const head = new THREE.Group(); head.position.y = 1.3; body.add(head);
    const hairC = HAIR[(vid * 3 + 1) % HAIR.length];
    const hp = [part(new THREE.SphereGeometry(0.19, seg + 4, seg), skin, 0, 0.12, 0), part(new THREE.CylinderGeometry(0.07, 0.08, 0.12, 10), skin, 0, -0.03, 0),
      part(new THREE.SphereGeometry(0.2, seg, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), hairC, 0, 0.14, 0, -0.25),
      part(new THREE.SphereGeometry(0.035, 8, 6), skin, -0.19, 0.11, 0), part(new THREE.SphereGeometry(0.035, 8, 6), skin, 0.19, 0.11, 0)];
    if (p.female) hp.push(part(new THREE.CapsuleGeometry(0.17, 0.25, 4, 10), hairC, 0, 0.02, -0.09, 0, 0, 0, 1, 1, 0.7));
    const hatType = p.host ? 'fedora' : p.female ? (vid % 3 === 0 ? 'beret' : 'none') : ['fedora', 'fedora', 'cap', 'none'][vid % 4];
    const HC = p.host ? '#0d0d0d' : HATS[vid % HATS.length];
    if (hatType === 'fedora') { hp.push(part(new THREE.CylinderGeometry(0.3, 0.3, 0.02, seg + 4), HC, 0, 0.27, 0), part(new THREE.CylinderGeometry(0.15, 0.18, 0.16, seg), HC, 0, 0.36, 0), part(new THREE.CylinderGeometry(0.182, 0.182, 0.035, seg), '#7a0f1e', 0, 0.3, 0)); }
    else if (hatType === 'cap') { hp.push(part(new THREE.SphereGeometry(0.205, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), HC, 0, 0.15, 0), part(new THREE.BoxGeometry(0.24, 0.015, 0.14), HC, 0, 0.2, 0.2)); }
    else if (hatType === 'beret') hp.push(part(new THREE.SphereGeometry(0.2, 16, 8), '#7a0f1e', 0.03, 0.3, 0, 0, 0, 0, 1.1, 0.35, 1.1));
    const headM = new THREE.Mesh(mergeGeometries(hp), mat); headM.castShadow = true; head.add(headM);
    const fc = document.createElement('canvas'); fc.width = fc.height = Q.face;
    const ftex = new THREE.CanvasTexture(fc); ftex.colorSpace = THREE.SRGBColorSpace; ftex.anisotropy = Q.aniso;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: ftex, transparent: true, depthWrite: false }));
    face.position.set(0, 0.11, 0.178); head.add(face);
    const ringM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 40), ringM); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.02, -0.05); g.add(ring);
    g.traverse(o => { if (o.isMesh && o !== ring) o.userData.charId = p.id; });
    scene.add(g);
    const lb = document.createElement('div'); lb.className = 'lb' + (p.human ? ' me' : '');
    lb.innerHTML = `<div class="bub"></div><b></b><span class="tg"></span>`;
    lb.querySelector('b').textContent = p.name;
    labelsEl.appendChild(lb);
    mat.userData.base = new THREE.Color('#ffffff');
    const c = { id: p.id, human: p.human, host: !!p.host, ringM, ringOp: 0, deadCol: GREY, g, body, head, face, fc, ftex, mats: [mat], emo: 'neutral', emoUntil: 0, speakUntil: 0, mouth: false, dead: false, silenced: false, lb, bub: lb.querySelector('.bub'), bubUntil: 0, yaw: 0, fall: 0, phase: Math.random() * 6, drawn: '' };
    redraw(c, true);
    return c;
  }

  function makeHost(n) {
    const c = makeChar({ id: -1, name: 'Boshlovchi', col: '#141414', host: true, female: false }, 0, 1);
    const a = -Math.PI / 2; const r = seatR + 1.25;
    c.g.position.set(Math.cos(a) * r, 0.45, Math.sin(a) * r); c.g.lookAt(0, 0.45, 0);
    // remove chair (first child) and add legs, podium, mic
    c.g.remove(c.g.children[0]);
    const dark = new THREE.MeshStandardMaterial({ color: '#16161a', roughness: .6 });
    for (const sx of [-0.1, 0.1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.95, 10), dark); l.position.set(sx, 0.02, 0); l.castShadow = true; c.g.add(l); }
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.45, 32), new THREE.MeshStandardMaterial({ color: '#3a0a12', roughness: .5 }));
    pod.position.set(Math.cos(a) * r, 0.225, Math.sin(a) * r); pod.receiveShadow = true; scene.add(pod); extras.push(pod);
    const mic = new THREE.Group();
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.2, 8), new THREE.MeshStandardMaterial({ color: '#222', metalness: .6 }));
    const headM = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), new THREE.MeshStandardMaterial({ color: '#bbb', metalness: .8, roughness: .3 }));
    headM.position.y = 0.12; mic.add(stick, headM); mic.position.set(0.2, 1.05, 0.38); mic.rotation.x = -0.6; c.body.add(mic);
    const spotH = new THREE.SpotLight('#ffe7c0', 18, 10, 0.4, 0.6, 1.2); spotH.position.set(Math.cos(a) * (r - 1.5), 4.5, Math.sin(a) * (r - 1.5)); spotH.target = c.g; scene.add(spotH); extras.push(spotH);
    c.lb.classList.add('host');
    return c;
  }
  function baseEmo(c) {
    if (c.host) return 'neutral'; return c.dead ? 'dead' : c.silenced ? 'silenced' : night ? 'sleep' : 'neutral'; }
  function curEmo(c, now) { if (c.dead) return 'dead'; if (now < c.emoUntil) return c.emo; return baseEmo(c); }
  function redraw(c, force) {
    const now = performance.now();
    const e = curEmo(c, now);
    const open = !c.dead && now < c.speakUntil && c.mouth && e !== 'silenced';
    const key = e + open;
    if (!force && key === c.drawn) return;
    c.drawn = key; drawFace(c.fc, e, open); c.ftex.needsUpdate = true;
  }

  function build(players, withHost) {
    for (const c of chars) { scene.remove(c.g); c.lb.remove(); }
    for (const e of extras) scene.remove(e); extras = [];
    chars = [];
    buildTable(players.length);
    players.forEach((p, i) => chars.push(makeChar(p, i, players.length)));
    if (withHost) chars.push(makeHost(players.length));
    az = Math.PI / 2; // human (index 0) at bottom -> camera behind them
  }
  const C = id => chars.find(c => c.id === id);

  /* ---------- camera controls ---------- */
  const pts = new Map(); let downXY = null, pinch0 = 0, dragging = false;
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); downXY = [e.clientX, e.clientY]; dragging = false; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  canvas.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    const prev = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch0) { distGoal = Math.min(seatR * 4 + 8, Math.max(3.5, distGoal * pinch0 / d)); } pinch0 = d; dragging = true; return; }
    const dx = e.clientX - prev[0], dy = e.clientY - prev[1];
    if (Math.hypot(e.clientX - downXY[0], e.clientY - downXY[1]) > 6) dragging = true;
    az += dx * 0.006; pol = Math.min(1.35, Math.max(0.35, pol - dy * 0.004)); userUntil = performance.now() + 4000; cineUntil = 0;
  });
  const up = e => {
    pts.delete(e.pointerId); if (pts.size < 2) pinch0 = 0;
    if (!dragging && downXY && pickSet) {
      const r = canvas.getBoundingClientRect();
      const v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      const ray = new THREE.Raycaster(); ray.setFromCamera(v, cam);
      const hit = ray.intersectObjects(chars.map(c => c.g), true).find(h => h.object.userData.charId != null);
      if (hit && pickSet.has(hit.object.userData.charId)) pickCb(hit.object.userData.charId);
    }
    downXY = null;
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); distGoal = Math.min(seatR * 4 + 8, Math.max(3.5, distGoal * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: false });

  /* ---------- effects ---------- */
  function ghost(c) {
    const gm = new THREE.MeshBasicMaterial({ color: '#dfe8ff', transparent: true, opacity: 0.6, depthWrite: false });
    const gg = new THREE.Group();
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), gm); h.position.y = 0.35; gg.add(h);
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.6, 16, 1, true), gm); b.rotation.x = Math.PI; b.position.y = 0.0; gg.add(b);
    const fcv = document.createElement('canvas'); fcv.width = fcv.height = 64; const fx = fcv.getContext('2d'); fx.fillStyle = '#20263a'; fx.beginPath(); fx.ellipse(22, 28, 5, 8, 0, 0, 7); fx.ellipse(42, 28, 5, 8, 0, 0, 7); fx.ellipse(32, 46, 6, 7, 0, 0, 7); fx.fill();
    const ft = new THREE.CanvasTexture(fcv); const fp = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false })); fp.position.set(0, 0.35, 0.2); gg.add(fp);
    gg.position.copy(c.g.position); gg.position.y = 1.3; gg.quaternion.copy(c.g.quaternion);
    scene.add(gg); ghosts.push({ g: gg, m: gm, fm: fp.material, t: 0 });
  }
  function burst(pos, color) {
    const n = 90, geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3), v = [];
    for (let i = 0; i < n; i++) { p[i * 3] = pos.x; p[i * 3 + 1] = pos.y; p[i * 3 + 2] = pos.z; v.push(new THREE.Vector3((Math.random() - .5) * 2.4, Math.random() * 2.6, (Math.random() - .5) * 2.4)); }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.PointsMaterial({ color, size: 0.07, transparent: true, opacity: 1, depthWrite: false });
    const pts = new THREE.Points(geo, m); scene.add(pts); particles.push({ pts, v, t: 0, m });
  }
  let flashT = 0, flashC = new THREE.Color('#fff'), shakeT = 0;

  /* ---------- loop ---------- */
  const tmp = new THREE.Vector3();
  let last = performance.now(), mouthT = 0;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) {
      renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    }
  }
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    resize();
    // night blend
    nightK += ((night ? 1 : 0) - nightK) * Math.min(1, dt * 1.5);
    const k = nightK;
    scene.background.copy(DAYBG).lerp(NIGHTBG, k); scene.fog.color.copy(scene.background);
    hemi.intensity = 0.75 - 0.5 * k; sun.intensity = 1.6 * (1 - k); moon.intensity = 1.5 * k;
    const flick = 1 + Math.sin(now * 0.013) * 0.06 + Math.sin(now * 0.031) * 0.05;
    lamp.intensity = (22 - 17 * k) * lampBoost; candle.intensity = (2.5 * k * flick + 0.3) * lampBoost;
    moonDisc.material.opacity = k; stars.material.opacity = k * 0.9;
    bulb.material.color.setRGB(1, 0.88 - 0.3 * k, 0.69 - 0.3 * k);
    if (tableG) tableG.traverse(o => { if (o.userData.flame) o.scale.set(1 + Math.sin(now * 0.02 + o.id) * 0.15, 1.8 + Math.sin(now * 0.017 + o.id) * 0.3, 1); });
    if (flashT > 0) { flashT -= dt; const f = Math.max(0, flashT / 0.25); hemi.color.copy(new THREE.Color('#ffe9cf')).lerp(flashC, f); hemi.intensity += f * 3; } else hemi.color.set('#ffe9cf');
    // camera
    if (preview) az += dt * 0.12;
    dist += (distGoal - dist) * Math.min(1, dt * 3);
    const fc = focusId != null && C(focusId) ? C(focusId) : null;
    if (cine && fc && now < cineUntil && now > userUntil) {
      // close-up: camera sits over the table, facing the speaker
      if (cineId !== fc.id) { cineId = fc.id; cut = true; cineT = 0; }
      cineT += dt;
      v2.copy(fc.g.position).setY(0); const dir = v3.copy(v2).normalize();
      const far = (cam.aspect < 1 ? 3.3 : 2.6) - Math.min(0.5, cineT * 0.12);
      const side = Math.sin(fc.id * 1.7) * 0.5;
      const goalPos = tmp.copy(v2).addScaledVector(dir, -far).add(v2.set(-dir.z * side, 1.9, dir.x * side));
      v2.copy(fc.g.position).setY(1.4);
      if (cut) { camPos.copy(goalPos); camLook.copy(v2); cut = false; }
      else { camPos.lerp(goalPos, Math.min(1, dt * 2)); camLook.lerp(v2, Math.min(1, dt * 3)); }
    } else {
      if (cineId != null) { cineId = null; }
      const goal = fc ? v2.copy(fc.g.position).multiplyScalar(0.3).setY(0.9) : center;
      camTarget.lerp(goal, Math.min(1, dt * 1.6));
      const op = tmp.set(camTarget.x + Math.cos(az) * Math.sin(pol) * dist, camTarget.y + Math.cos(pol) * dist, camTarget.z + Math.sin(az) * Math.sin(pol) * dist);
      camPos.lerp(op, Math.min(1, dt * 2)); camLook.lerp(camTarget, Math.min(1, dt * 2.5));
    }
    cam.position.copy(camPos); cam.lookAt(camLook);
    if (shakeT > 0) { shakeT -= dt; const a = shakeT * 0.12; cam.position.x += (Math.random() - .5) * a; cam.position.y += (Math.random() - .5) * a; cam.rotation.z += (Math.random() - .5) * a * 0.3; }
    // chars
    mouthT += dt;
    const mouthFlip = mouthT > 0.12; if (mouthFlip) mouthT = 0;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    for (const c of chars) {
      const t = now / 1000 + c.phase;
      if (mouthFlip && now < c.speakUntil) c.mouth = !c.mouth;
      redraw(c);
      // posture
      const speaking = now < c.speakUntil;
      let pitch = 0, yaw = 0;
      if (c.dead) { c.fall = Math.min(1, c.fall + dt * 1.5); }
      else { c.fall = Math.max(0, c.fall - dt * 2); }
      if (!c.dead) {
        if (night && curEmo(c, now) === 'sleep') pitch = 0.35 + Math.sin(t * 0.8) * 0.03;
        if (fc && fc !== c && !night) { // look at speaker
          const lp = c.g.worldToLocal(tmp.copy(fc.g.position).setY(1.4));
          yaw = Math.max(-0.9, Math.min(0.9, Math.atan2(lp.x, lp.z)));
        }
        if (speaking) pitch += Math.sin(t * 9) * 0.05;
        const e = curEmo(c, now);
        if (e === 'scared' || e === 'cry') c.body.position.x = Math.sin(t * 40) * 0.008; else c.body.position.x = 0;
        if (e === 'angry' && speaking) c.body.position.z = 0.06; else c.body.position.z *= 0.9;
        c.body.scale.y = 1 + Math.sin(t * 2) * 0.012;
      }
      c.yaw += (yaw - c.yaw) * Math.min(1, dt * 4);
      c.head.rotation.set(pitch + c.fall * 0.9, c.yaw, 0);
      c.body.rotation.x = c.fall * 0.55;
      c.body.position.y = -c.fall * 0.05;
      // highlight
      const sel = selSet.has(c.id), pick = pickSet && pickSet.has(c.id);
      for (const m of c.mats) {
        const target = c.dead ? c.deadCol : m.userData.base;
        m.color.lerp(target, Math.min(1, dt * 2));
        m.emissive.setHex(sel ? 0x661018 : pick ? 0x1a1206 : 0x000000);
      }
      c.ringM.opacity += ((c.ringOp || 0) - c.ringM.opacity) * Math.min(1, dt * 3);
      // label
      tmp.copy(c.g.position); tmp.y = c.dead ? 1.3 : 1.85; tmp.project(cam);
      if (tmp.z > 1 || w === 0) { c.lb.style.display = 'none'; continue; }
      if (c.bubUntil && now > c.bubUntil) { c.bub.classList.remove('on'); c.bubUntil = 0; }
      const spk = now < c.speakUntil + 500, tgt = now < (c.flagUntil || 0);
      const vis = (c.human && !c.dead) || (pick && !c.dead) || sel || spk || tgt || c.pin;
      if (!vis) { c.lb.style.display = 'none'; continue; }
      c.lb.classList.toggle('spk', spk); c.lb.classList.toggle('tgt', tgt && !spk);
      c.lb.style.display = '';
      c.lb.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * w}px,${(-tmp.y * 0.5 + 0.5) * h}px) translate(-50%,-100%)`;
      c.lb.style.zIndex = String(Math.round((1 - tmp.z) * 10000));
      c.lb.classList.toggle('dead', c.dead); c.lb.classList.toggle('sel', sel); c.lb.classList.toggle('pick', !!pick);
      if (c.bubUntil && now > c.bubUntil) { c.bub.classList.remove('on'); c.bubUntil = 0; }
    }
    for (let i = ghosts.length - 1; i >= 0; i--) { const gh = ghosts[i]; gh.t += dt; gh.g.position.y += dt * 0.5; gh.g.position.x += Math.sin(gh.t * 2) * dt * 0.1; const o = Math.max(0, 0.6 - gh.t * 0.18); gh.m.opacity = o; gh.fm.opacity = o / 0.6; if (gh.t > 3.4) { scene.remove(gh.g); ghosts.splice(i, 1); } }
    for (let i = particles.length - 1; i >= 0; i--) { const pa = particles[i]; pa.t += dt; const arr = pa.pts.geometry.attributes.position.array; pa.v.forEach((v, j) => { v.y -= dt * 1.6; arr[j * 3] += v.x * dt; arr[j * 3 + 1] += v.y * dt; arr[j * 3 + 2] += v.z * dt; }); pa.pts.geometry.attributes.position.needsUpdate = true; pa.m.opacity = Math.max(0, 1 - pa.t / 1.8); if (pa.t > 1.8) { scene.remove(pa.pts); particles.splice(i, 1); } }
    renderer.render(scene, cam);
  }
  requestAnimationFrame(loop);

  return {
    ok: true,
    build,
    setPreview(v) { preview = v; },
    setNight(v) { night = v; for (const c of chars) c.drawn = ''; },
    emote(id, emo, ms = 2500) { const c = C(id); if (!c || c.dead) return; c.emo = emo; c.emoUntil = performance.now() + ms; },
    talk(id, ms, close) { const c = C(id); if (!c || c.dead) return; c.speakUntil = performance.now() + ms; focusId = id; if (close) cineUntil = performance.now() + ms + 900; },
    closeUp(id, ms) { focusId = id; cineUntil = performance.now() + ms; },
    setCine(v) { cine = v; },
    focus(id) { focusId = id; },
    bubble(id, text, ms) { const c = C(id); if (!c) return; c.bub.textContent = text; c.bub.classList.add('on'); c.bubUntil = performance.now() + ms; },
    setTag(id, html, cls) { const c = C(id); if (!c) return; const t = c.lb.querySelector('.tg'); t.innerHTML = html; t.className = 'tg ' + (cls || ''); },
    kill(id, kind) {
      const c = C(id); if (!c || c.dead) return; c.dead = true; c.speakUntil = 0; c.drawn = '';
      const ex = kind === 'exec'; c.deadCol = ex ? EXEC_C : NIGHT_C; c.ringM.color.set(ex ? '#ffd23a' : '#ff2a3d'); c.ringOp = 0.85; c.lb.classList.add(ex ? 'de' : 'dn');
      if (kind === 'exec') flashC.set('#ff2a3d'); else if (kind === 'wolf') flashC.set('#9fb4ff'); else flashC.set('#fff3d0');
      flashT = 0.25; shakeT = 0.45; ghost(c);
      burst(tmp.copy(c.g.position).setY(1.3), kind === 'exec' ? '#ff2a3d' : '#b0101e');
    },
    revive(id) { const c = C(id); if (!c) return; c.dead = false; c.drawn = ''; c.ringOp = 0; c.lb.classList.remove('de', 'dn'); burst(tmp.copy(c.g.position).setY(1.2), '#ffd76a'); burst(tmp.copy(c.g.position).setY(0.6), '#fff1b8'); flashC.set('#ffe08a'); flashT = 0.3; },
    spotlight(id) { const c = id != null ? C(id) : null; if (!c) { spot.intensity = 0; return; } spot.position.set(c.g.position.x * 0.6, 6, c.g.position.z * 0.6); spot.target.position.copy(c.g.position); spot.intensity = 60; },
    setPick(ids, cb) { pickSet = ids ? new Set(ids) : null; pickCb = cb; },
    setSel(ids) { selSet = new Set(ids || []); },
    setSilenced(id, v) { const c = C(id); if (c) { c.silenced = v; c.drawn = ''; } },
    clearSilence() { for (const c of chars) { c.silenced = false; c.drawn = ''; } },
    flash(col) { flashC.set(col); flashT = 0.25; },
    flagTarget(id, ms) { const c = C(id); if (c) c.flagUntil = performance.now() + ms; },
    pin(id, v) { for (const c of chars) c.pin = false; const c = id != null && C(id); if (c) c.pin = v; },
    setQuality(q) { const N = QUAL[q]; if (!N) return; Q = { ...N, aniso: Math.min(N.aniso, maxAniso) }; renderer.setPixelRatio(Math.min(Q.pr, window.devicePixelRatio || 1)); sun.shadow.mapSize.set(Q.shadow, Q.shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } },
    shake(t = 0.4) { shakeT = t; },
    setWin(ids) { const w = new Set(ids); for (const c of chars) { if (c.host) continue; if (w.has(c.id)) { c.ringM.color.set('#2ee07a'); c.ringOp = 0.9; c.lb.classList.add('win'); } } },
  };
}
