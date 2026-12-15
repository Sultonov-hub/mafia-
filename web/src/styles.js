// Boards and piece sets: from a plain board to the royal QMG set. The first two of each are open,
// the rest open with a higher rating or with a one-time promo code.
import * as THREE from 'three';

export const BOARDS = [
  { id: 'b0', name: 'Oddiy', desc: "Klassik yog'och taxta", need: 0 },
  { id: 'b1', name: "Yong'oq daraxti", desc: "To'q yong'oq va och eman", need: 0 },
  { id: 'b2', name: 'Marmar saroy', desc: 'Oq va qora marmar', need: 1300 },
  { id: 'b3', name: 'Malaxit', desc: 'Yashil malaxit va oq oniks', need: 1450 },
  { id: 'b4', name: 'Samarqand koshinlari', desc: "Feruza va lojuvard naqshlar", need: 1600 },
  { id: 'b5', name: 'Buxoro oltini', desc: "Oltin va qirmizi lak, girih naqshi", need: 1750 },
  { id: 'b6', name: 'Temuriylar saroyi', desc: "Lojuvard, fil suyagi va oltin hoshiya", need: 1900 },
  { id: 'b7', name: 'QMG Shohona', desc: "Qora lak, sof oltin va qimmatbaho toshlar", need: 2100 }
];
export const SETS = [
  { id: 's0', name: 'Klassik', desc: "Fil suyagi va qora daraxt", need: 0 },
  { id: 's1', name: 'Turnir', desc: "Shamshod va qizil daraxt", need: 0 },
  { id: 's2', name: 'Kumush', desc: "Sayqallangan kumush va qoraytirilgan po'lat", need: 1350 },
  { id: 's3', name: 'Marmar', desc: 'Oq va qora marmar', need: 1500 },
  { id: 's4', name: 'Billur', desc: 'Tiniq va tutunli billur', need: 1650 },
  { id: 's5', name: 'Bronza', desc: 'Yaltiroq bronza va qadimiy patina', need: 1800 },
  { id: 's6', name: 'Oltin va obsidian', desc: "Sof oltin va qora obsidian", need: 1950 },
  { id: 's7', name: 'QMG Shohona', desc: "Oltin tojli, qimmatbaho toshli shohona to'plam", need: 2150 }
];

/* ---------- one-time promo codes (only hashes are kept in the app) ---------- */
export function hashCode(str) {   // cyrb53
  let h1 = 0xdeadbeef ^ 77, h2 = 0x41c6ce57 ^ 77;
  for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
export const PROMO = /*PROMO_TABLE*/{"m3ojzkggki":"b2","1mocvjmadj5":"b2","xlqyfcfuhs":"b2","28omy7nsew5":"b2","djx9z6dyh5":"b2","iuuu2kjty4":"b2","259hw50niff":"b2","dxsgy61xax":"b2","1b16adzxeyr":"b2","1frnugln2u9":"b2","1eeqxquxqho":"b3","2agmkzenwgq":"b3","1surkqwtmza":"b3","1hi3zcjgtzh":"b3","1vggl7w0327":"b3","24jlle5rra6":"b3","1xb0lvc3x8y":"b3","9bho1f67v3":"b3","vgml0t6kew":"b3","c0u7q6oakl":"b3","1g6hspbjbhj":"b4","1v1v1amak9g":"b4","1eiy13jcymn":"b4","19mwmqkjshh":"b4","14i24kafkv6":"b4","29wtc68syp7":"b4","4663ah7qx0":"b4","1b721a0k4mu":"b4","8mex1r6vg5":"b4","3kfr2hgu0z":"b4","21tv7m01ear":"b5","27w4sqz6r9c":"b5","f87ea27gd4":"b5","2gimkrclunt":"b5","2dflczl6ruy":"b5","23lto42sklr":"b5","nokks8mkku":"b5","ivygf8egp7":"b5","jgxikj0ek1":"b5","2d4yj058cg9":"b5","1z23t398yxn":"b6","1m846g9cndg":"b6","1qvwfnhxxf4":"b6","2dzhlukgvza":"b6","2frn97facl2":"b6","1zkk7g7zimg":"b6","zv1u826qyv":"b6","1zprok5ikag":"b6","1cng1a67ieo":"b6","13j8o1jfle6":"b6","11qrysrw34r":"b7","whk4vekl9a":"b7","18bru3fcc1v":"b7","29cvtxx8tah":"b7","1meira8qatu":"b7","1z5aeikfzux":"b7","1vap6vrekdz":"b7","22v9nhe7sha":"b7","90loolx975":"b7","h0uumjvfm3":"b7","bwnpwtuv26":"s2","194bnlaynsv":"s2","21xyvvfk8eo":"s2","do7kmhojiu":"s2","13rvhr84vua":"s2","1fa1ctu9nxl":"s2","1hlfpu8p9xy":"s2","119afcalh74":"s2","r0kvcwde15":"s2","tgx6do27wk":"s2","1xid0tnddb2":"s3","vpqcrril4x":"s3","bxyaz0sn1j":"s3","1ixifjdgqbk":"s3","i7m16b2b6z":"s3","sa3mj517wx":"s3","1qcunwtuymq":"s3","1005bf61ts7":"s3","90i5kihspl":"s3","cp9ts09ssz":"s3","l29i7f8xly":"s4","2ea3223ph2e":"s4","2gcj33zh46h":"s4","7bm46hso1v":"s4","2apb0jzk0ih":"s4","1l0z3tvm3jm":"s4","2e8byprggul":"s4","cdmtkt71w8":"s4","1rebp8ctl0g":"s4","1rls608x63a":"s4","yva3hq3fih":"s5","2n6jhpn8e0":"s5","2bn3gnlnvho":"s5","k8gs7cddip":"s5","3eb5xhk1sb":"s5","843knbg0aq":"s5","1tga8x0to19":"s5","1f1minpejob":"s5","1879o83u3dv":"s5","jywhdggzac":"s5","1oobrx8w8fs":"s6","d2l3ik5olb":"s6","2gedl2xov6w":"s6","1xzwsy60c1s":"s6","ct18js11jm":"s6","nwu5zjw4l4":"s6","1kfixohhmiy":"s6","1hpjdl8zhw9":"s6","15p4q4dh0vk":"s6","11mxu32xf1l":"s6","2aplfo20erh":"s7","1uqm0orzfzc":"s7","sfencbpav8":"s7","2bikz9hvdt2":"s7","18wjwghm0zc":"s7","1e0xojmt2wa":"s7","g0gcz5mkc1":"s7","1dionin7vvo":"s7","3cpglrrmft":"s7","btmofbfmx6":"s7","gtviotarwm":"all","28fehpppizr":"all","i1z02kcqtv":"all","1mnewgybfi0":"all","1vz29wpbbt5":"all"}/*END*/;
export const normCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

/* ---------- textures ---------- */
const rnd = (a, b) => a + Math.random() * (b - a);
function grain(x, X, Y, w, h, base, line, along = true, n = 0) {
  x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.fillStyle = base; x.fillRect(X, Y, w, h);
  const cnt = n || Math.round((along ? h : w) / 3.2);
  for (let i = 0; i < cnt; i++) {
    const o = Math.random() * (along ? h : w), a = rnd(0.05, 0.2), amp = rnd(2, 7), fr = rnd(0.004, 0.014), ph = rnd(0, 6);
    x.strokeStyle = line + a + ')'; x.lineWidth = rnd(0.6, 2.2); x.beginPath();
    for (let t = 0; t <= (along ? w : h); t += 8) { const d = Math.sin(t * fr + ph) * amp + Math.sin(t * fr * 3.1 + ph) * amp * 0.3; if (along) x.lineTo(X + t, Y + o + d); else x.lineTo(X + o + d, Y + t); }
    x.stroke();
  }
  x.restore();
}
function marble(x, X, Y, w, h, base, vein, veins = 7) {
  x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.fillStyle = base; x.fillRect(X, Y, w, h);
  for (let i = 0; i < veins; i++) {
    let px = X + rnd(-0.2, 1.2) * w, py = Y + rnd(0, 1) * h, ang = rnd(0, Math.PI);
    x.strokeStyle = vein + rnd(0.15, 0.45) + ')'; x.lineWidth = rnd(0.8, 3); x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 40; k++) { ang += rnd(-0.35, 0.35); px += Math.cos(ang) * w * 0.05; py += Math.sin(ang) * h * 0.05; x.lineTo(px, py); }
    x.stroke();
  }
  x.restore();
}
function malachite(x, X, Y, w, h) {
  x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.fillStyle = '#0f5a3c'; x.fillRect(X, Y, w, h);
  const cx = X + rnd(-0.3, 1.3) * w, cy = Y + rnd(-0.3, 1.3) * h;
  for (let r = w * 1.6; r > 2; r -= rnd(3, 9)) { x.strokeStyle = Math.random() < 0.5 ? 'rgba(8,40,26,0.8)' : 'rgba(60,170,110,0.55)'; x.lineWidth = rnd(1, 4); x.beginPath(); x.ellipse(cx, cy, r, r * rnd(0.6, 0.9), 0.4, 0, Math.PI * 2); x.stroke(); }
  x.restore();
}
function star(x, cx, cy, r, n, col, lw = 2) { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, rr = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.stroke(); }
function girih(x, X, Y, q, col) { x.strokeStyle = col; x.lineWidth = 2; const c = q / 2; star(x, X + c, Y + c, q * 0.42, 8, col, 2); x.beginPath(); x.moveTo(X, Y + c); x.lineTo(X + c, Y); x.lineTo(X + q, Y + c); x.lineTo(X + c, Y + q); x.closePath(); x.stroke(); }

// paints the 8x8 squares; returns {canvas, rough, metal, frame:{base,line,text,kind}}
export function paintBoard(i, size = 2048) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), q = size / 8;
  const sq = (f, r) => [f * q, (7 - r) * q], L = (f, r) => (r + f) % 2 === 1;
  let rough = 0.55, metal = 0, frame = { base: '#c79a62', line: 'rgba(90,55,25,', text: '#2a170a', side: '#5a3520', kind: 'wood' };
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const [X, Y] = sq(f, r), l = L(f, r);
    switch (i) {
      case 0: grain(x, X, Y, q, q, l ? '#e8cf9f' : '#6e3f1f', l ? 'rgba(160,110,60,' : 'rgba(30,12,4,', (r + f) % 4 < 2); break;
      case 1: grain(x, X, Y, q, q, l ? '#d9b98a' : '#4a2c18', l ? 'rgba(140,95,50,' : 'rgba(15,6,2,', f % 2 === 0); break;
      case 2: marble(x, X, Y, q, q, l ? '#ece9e3' : '#26262a', l ? 'rgba(120,120,130,' : 'rgba(200,200,210,', 6); break;
      case 3: if (l) marble(x, X, Y, q, q, '#efeae0', 'rgba(170,150,120,', 4); else malachite(x, X, Y, q, q); break;
      case 4: x.fillStyle = l ? '#e9e1cc' : '#1d5f8f'; x.fillRect(X, Y, q, q); star(x, X + q / 2, Y + q / 2, q * 0.36, 8, l ? 'rgba(29,95,143,0.55)' : 'rgba(100,210,220,0.7)', 3); x.strokeStyle = l ? 'rgba(40,140,160,0.35)' : 'rgba(240,230,200,0.35)'; x.lineWidth = 2; x.strokeRect(X + 8, Y + 8, q - 16, q - 16); break;
      case 5: { const g = x.createLinearGradient(X, Y, X + q, Y + q); if (l) { g.addColorStop(0, '#f4d27a'); g.addColorStop(0.5, '#d8a943'); g.addColorStop(1, '#f6dc92'); } else { g.addColorStop(0, '#6d1219'); g.addColorStop(1, '#3e070c'); } x.fillStyle = g; x.fillRect(X, Y, q, q); girih(x, X, Y, q, l ? 'rgba(120,70,10,0.45)' : 'rgba(230,180,80,0.45)'); break; }
      case 6: if (l) marble(x, X, Y, q, q, '#f1e8d6', 'rgba(190,160,110,', 3); else { x.fillStyle = '#1a3f8c'; x.fillRect(X, Y, q, q); for (let k = 0; k < 30; k++) { x.fillStyle = `rgba(255,215,120,${rnd(0.3, 0.8)})`; x.fillRect(X + rnd(0, q), Y + rnd(0, q), rnd(1, 3), rnd(1, 3)); } } x.strokeStyle = 'rgba(212,170,80,0.9)'; x.lineWidth = 4; x.strokeRect(X + 3, Y + 3, q - 6, q - 6); break;
      case 7: { const g = x.createLinearGradient(X, Y, X + q, Y + q); if (l) { g.addColorStop(0, '#ffe08a'); g.addColorStop(0.45, '#d9a640'); g.addColorStop(1, '#fff0b8'); } else { g.addColorStop(0, '#101010'); g.addColorStop(1, '#2a2622'); } x.fillStyle = g; x.fillRect(X, Y, q, q); x.strokeStyle = l ? 'rgba(120,80,10,0.6)' : 'rgba(230,190,90,0.85)'; x.lineWidth = 3; x.strokeRect(X + 10, Y + 10, q - 20, q - 20); if (!l) star(x, X + q / 2, Y + q / 2, q * 0.12, 4, 'rgba(230,190,90,0.6)', 2); break; }
    }
  }
  if (i <= 1) { x.strokeStyle = 'rgba(30,15,5,0.35)'; x.lineWidth = 2; for (let k = 0; k <= 8; k++) { x.beginPath(); x.moveTo(k * q, 0); x.lineTo(k * q, size); x.stroke(); x.beginPath(); x.moveTo(0, k * q); x.lineTo(size, k * q); x.stroke(); } }
  if (i === 2 || i === 3) rough = 0.2; if (i === 5 || i === 7) { rough = 0.28; metal = 0.25; } if (i === 4) rough = 0.35; if (i === 6) rough = 0.3;
  frame = [frame,
    { base: '#7a4a2a', line: 'rgba(30,12,4,', text: '#f0dcb8', side: '#3b2213', kind: 'wood' },
    { base: '#3a3a40', line: 'rgba(200,200,210,', text: '#f2efe8', side: '#202024', kind: 'marble' },
    { base: '#0f4a32', line: 'rgba(60,170,110,', text: '#f3e6c2', side: '#0b3424', kind: 'marble' },
    { base: '#123f63', line: 'rgba(100,210,220,', text: '#f5e6b0', side: '#0c2c47', kind: 'tile' },
    { base: '#4b0a10', line: 'rgba(230,180,80,', text: '#f5d27a', side: '#2c0508', kind: 'gold' },
    { base: '#0f2a66', line: 'rgba(255,215,120,', text: '#f8d98a', side: '#0a1d48', kind: 'gold' },
    { base: '#0b0b0b', line: 'rgba(230,190,90,', text: '#ffd56a', side: '#050505', kind: 'royal' }][i];
  return { canvas: c, rough, metal, frame };
}
export function paintFrame(st, size = 1024) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
  if (st.kind === 'wood') grain(x, 0, 0, size, size, st.base, st.line, true); else marble(x, 0, 0, size, size, st.base, st.line, st.kind === 'marble' ? 14 : 6);
  const m = size * 0.5 / 9.0, cell = (size - 2 * m) / 8;
  if (st.kind === 'gold' || st.kind === 'royal' || st.kind === 'tile') {   // ornamental gold border lines
    x.strokeStyle = st.kind === 'tile' ? 'rgba(120,210,220,0.8)' : 'rgba(232,190,90,0.95)'; x.lineWidth = 6; x.strokeRect(m - 10, m - 10, size - 2 * m + 20, size - 2 * m + 20); x.lineWidth = 2; x.strokeRect(14, 14, size - 28, size - 28);
    for (let k = 0; k < 4; k++) star(x, [m / 2, size - m / 2][k % 2], [m / 2, size - m / 2][k >> 1], m * 0.32, 8, x.strokeStyle, 3);
  }
  x.fillStyle = st.text; x.font = 'bold 34px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let i = 0; i < 8; i++) {
    const Lt = 'ABCDEFGH'[i], N = String(8 - i);
    x.fillText(Lt, m + cell * (i + 0.5), size - m / 2); x.fillText(N, m / 2, m + cell * (i + 0.5));
    x.save(); x.translate(m + cell * (i + 0.5), m / 2); x.rotate(Math.PI); x.fillText(Lt, 0, 0); x.restore();
    x.save(); x.translate(size - m / 2, m + cell * (i + 0.5)); x.rotate(Math.PI); x.fillText(N, 0, 0); x.restore();
  }
  return c;
}

/* ---------- piece-set materials ---------- */
let texCache = {};
function grainTex(base, line) { const k = base + line; if (texCache[k]) return texCache[k]; const c = document.createElement('canvas'); c.width = 256; c.height = 512; grain(c.getContext('2d'), 0, 0, 256, 512, base, line, false, 90); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (texCache[k] = t); }
function marbleTex(base, vein) { const k = base + vein; if (texCache[k]) return texCache[k]; const c = document.createElement('canvas'); c.width = 512; c.height = 512; marble(c.getContext('2d'), 0, 0, 512, 512, base, vein, 18); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (texCache[k] = t); }
export function setMaterials(i) {
  const S = (o) => new THREE.MeshStandardMaterial(o);
  const gold = S({ color: 0xf2c25a, metalness: 1, roughness: 0.22 }), gem = S({ color: 0x8a0f2a, emissive: 0x3a0010, metalness: 0.2, roughness: 0.05 });
  const pairs = [
    [S({ color: 0xf3ead6, roughness: 0.35, metalness: 0.05, envMapIntensity: 0.7 }), S({ color: 0x232120, roughness: 0.22, metalness: 0.05, envMapIntensity: 1.2 })],
    [S({ map: grainTex('#e9cf8e', 'rgba(150,100,40,'), roughness: 0.4 }), S({ map: grainTex('#6a2416', 'rgba(25,6,2,'), roughness: 0.32 })],
    [S({ color: 0xe8ecf2, metalness: 1, roughness: 0.18 }), S({ color: 0x3a3d44, metalness: 1, roughness: 0.3 })],
    [S({ map: marbleTex('#f1efe9', 'rgba(130,130,140,'), roughness: 0.18 }), S({ map: marbleTex('#1f1f23', 'rgba(210,210,220,'), roughness: 0.18 })],
    [new THREE.MeshPhysicalMaterial({ color: 0xe8f4ff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.62, envMapIntensity: 2, clearcoat: 1 }), new THREE.MeshPhysicalMaterial({ color: 0x2a2630, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.78, envMapIntensity: 2, clearcoat: 1 })],
    [S({ color: 0xd59a52, metalness: 1, roughness: 0.25 }), S({ color: 0x3f5a4a, metalness: 0.7, roughness: 0.45 })],
    [S({ color: 0xf0c050, metalness: 1, roughness: 0.2 }), S({ color: 0x101014, metalness: 0.4, roughness: 0.1, envMapIntensity: 1.6 })],
    [S({ color: 0xf5c955, metalness: 1, roughness: 0.15 }), S({ color: 0x0c0c0e, metalness: 0.5, roughness: 0.12, envMapIntensity: 1.8 })]
  ][i];
  const royal = i === 7, eyeW = S({ color: 0x3a2a1a, roughness: 0.3 }), eyeB = S({ color: i === 6 || i === 7 ? 0xf0c050 : 0x050505, roughness: 0.3, metalness: i >= 6 ? 1 : 0 });
  return {
    w: { body: pairs[0], trim: royal ? gold : pairs[0], eye: eyeW, gem, royal, glowHex: 0xfff2c8 },
    b: { body: pairs[1], trim: royal ? gold : pairs[1], eye: eyeB, gem: royal ? S({ color: 0x0d3a8a, emissive: 0x001240, metalness: 0.2, roughness: 0.05 }) : gem, royal, glowHex: 0xffd27a }
  };
}
export function unlocked(kind, i, P) {
  const L = kind === 'board' ? BOARDS : SETS, it = L[i];
  return i < 2 || (P.best || P.rating || 0) >= it.need || (P.owned || []).includes(it.id) || (P.owned || []).includes('all');
}
