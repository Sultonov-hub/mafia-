// Three-player chess on a hexagonal board of 96 cells (Yalta layout).
// The hexagon is cut into 6 four-sided "kites" of 4x4 cells that meet in the centre; each player owns
// two kites (4 ranks x 8 files) whose back rank is one side of the hexagon. Moves are generated on the
// cell mesh itself: a rook crosses an edge and leaves by the opposite edge, a bishop passes a corner and
// leaves by the opposite corner — so lines bend naturally through the centre, as on a real board.
import * as THREE from 'three';
import { makePiece } from './pieces.js';

export const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
export const COLORS = ['Oq', 'Qizil', 'Qora'];
const VAL = { 1: 1, 2: 3, 3: 3, 4: 5, 5: 9, 6: 0 };

/* ---------------- topology ---------------- */
export function buildTopology() {
  const R = 8, ang = k => (240 + 60 * k) * Math.PI / 180;
  const H = [...Array(6)].map((_, k) => [R * Math.cos(ang(k)), R * Math.sin(ang(k))]);
  const M = [...Array(6)].map((_, k) => { const a = H[k], b = H[(k + 1) % 6]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; });
  const O = [0, 0];
  const verts = [], vkey = new Map();
  const vid = p => { const key = p[0].toFixed(3) + ',' + p[1].toFixed(3); let i = vkey.get(key); if (i === undefined) { i = verts.length; verts.push(p); vkey.set(key, i); } return i; };
  const cells = [];
  for (let k = 0; k < 6; k++) {
    const A = H[k], B = M[k], C = O, Dd = M[(k + 5) % 6];
    const P = (i, j) => { const u = i / 4, v = j / 4; return [0, 1].map(d => (1 - u) * (1 - v) * A[d] + u * (1 - v) * B[d] + u * v * C[d] + (1 - u) * v * Dd[d]); };
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const q = [vid(P(i, j)), vid(P(i + 1, j)), vid(P(i + 1, j + 1)), vid(P(i, j + 1))];
      const even = k % 2 === 0, owner = k >> 1;
      const rank = even ? j : i, file = even ? i : 4 + (3 - j);
      const c = { id: cells.length, k, i, j, q, owner, rank, file, toward: even ? 0 : 3 };
      const pts = q.map(x => verts[x]); c.cx = pts.reduce((a, p) => a + p[0], 0) / 4; c.cy = pts.reduce((a, p) => a + p[1], 0) / 4;
      cells.push(c);
    }
  }
  // edges and corners shared between cells
  const edgeMap = new Map(), vCells = verts.map(() => []);
  const ek = (a, b) => a < b ? a + '_' + b : b + '_' + a;
  for (const c of cells) for (let n = 0; n < 4; n++) { const key = ek(c.q[n], c.q[(n + 1) % 4]); if (!edgeMap.has(key)) edgeMap.set(key, []); edgeMap.get(key).push([c.id, n]); vCells[c.q[n]].push(c.id); }
  for (const c of cells) {
    c.nb = [0, 1, 2, 3].map(n => { const l = edgeMap.get(ek(c.q[n], c.q[(n + 1) % 4])); const o = l.find(x => x[0] !== c.id); return o ? { cell: o[0], edge: o[1] } : null; });
  }
  for (const c of cells) c.edgeNb = new Set(c.nb.filter(Boolean).map(x => x.cell));
  // diagonal neighbours through each corner: cells that share only that corner
  for (const c of cells) c.diag = c.q.map(v => vCells[v].filter(id => id !== c.id && !c.edgeNb.has(id)));
  // 2-colouring of the squares
  const col = new Array(cells.length).fill(-1); col[0] = 0; const st = [0];
  while (st.length) { const a = st.pop(); for (const n of cells[a].edgeNb) if (col[n] < 0) { col[n] = 1 - col[a]; st.push(n); } }
  cells.forEach((c, i) => c.light = col[i] === 0);
  return { cells, verts, H, M, R };
}
export const TOPO = buildTopology();
const C = TOPO.cells;
// one orthogonal step: across edge n; returns { cell, exit } where exit is the straight-ahead edge in the new cell
function ostep(c, n) { const x = C[c].nb[n]; return x ? { cell: x.cell, exit: (x.edge + 2) % 4 } : null; }
// one diagonal step through corner index v of cell c; returns [{cell, next corner index}]
function dsteps(c, vi) {
  const v = C[c].q[vi];
  return C[c].diag[vi].map(d => { const idx = C[d].q.indexOf(v); return { cell: d, corner: (idx + 2) % 4 }; });
}

/* ---------------- position and rules ---------------- */
export class Tri {
  constructor() {
    this.b = new Array(C.length).fill(null);   // {t, p}
    this.turn = 0; this.out = [false, false, false]; this.hist = []; this.last = null;
    const back = [ROOK, KNIGHT, BISHOP, QUEEN, KING, BISHOP, KNIGHT, ROOK];
    for (const c of C) {
      if (c.rank === 0) this.b[c.id] = { t: back[c.file], p: c.owner };
      if (c.rank === 1) this.b[c.id] = { t: PAWN, p: c.owner };
    }
  }
  forward(cell, p) { const c = C[cell]; return c.owner === p ? (c.toward + 2) % 4 : c.toward; }
  // squares attacked/reached by the piece on `from` (captures included, own pieces excluded)
  targets(from, onlyAttacks = false) {
    const pc = this.b[from]; if (!pc) return [];
    const out = [], add = (to, cap = true, quiet = true) => { const o = this.b[to]; if (!o) { if (quiet) out.push(to); } else if (o.p !== pc.p && cap) out.push(to); };
    const slide = orth => {
      if (orth) for (let n = 0; n < 4; n++) { let s = ostep(from, n); const seen = new Set(); while (s && !seen.has(s.cell)) { seen.add(s.cell); add(s.cell); if (this.b[s.cell]) break; s = ostep(s.cell, s.exit); } }
      else for (let vi = 0; vi < 4; vi++) {
        const walk = (st, seen) => { for (const s of st) { if (seen.has(s.cell)) continue; seen.add(s.cell); add(s.cell); if (this.b[s.cell]) continue; walk(dsteps(s.cell, s.corner), seen); } };
        walk(dsteps(from, vi), new Set([from]));
      }
    };
    switch (pc.t) {
      case ROOK: slide(true); break;
      case BISHOP: slide(false); break;
      case QUEEN: slide(true); slide(false); break;
      case KING: { const s = new Set(); for (let n = 0; n < 4; n++) { const x = ostep(from, n); if (x) s.add(x.cell); } C[from].diag.forEach(l => l.forEach(d => s.add(d))); s.forEach(t => add(t)); break; }
      case KNIGHT: {
        const s = new Set();
        for (let n = 0; n < 4; n++) { const a = ostep(from, n); if (!a) continue; const b2 = ostep(a.cell, a.exit); if (!b2) continue; for (const side of [1, 3]) { const c3 = ostep(b2.cell, (b2.exit + side) % 4); if (c3) s.add(c3.cell); } }
        s.delete(from); s.forEach(t => add(t)); break;
      }
      case PAWN: {
        const f = this.forward(from, pc.p), c = C[from];
        if (!onlyAttacks) {
          const a = ostep(from, f);
          if (a && !this.b[a.cell]) { out.push(a.cell); if (c.owner === pc.p && c.rank === 1) { const b2 = ostep(a.cell, a.exit); if (b2 && !this.b[b2.cell]) out.push(b2.cell); } }
        }
        for (const vi of [f, (f + 1) % 4]) for (const d of C[from].diag[vi]) {
          const dc = C[d]; if (dc.owner === pc.p && c.owner === pc.p && dc.rank <= c.rank) continue;
          if (onlyAttacks) out.push(d); else { const o = this.b[d]; if (o && o.p !== pc.p) out.push(d); }
        }
        break;
      }
    }
    return [...new Set(out)];
  }
  kingOf(p) { return this.b.findIndex(x => x && x.t === KING && x.p === p); }
  attackedBy(cell, p) { for (let i = 0; i < C.length; i++) { const x = this.b[i]; if (x && x.p === p && this.targets(i, true).includes(cell)) return true; } return false; }
  inCheck(p) { const k = this.kingOf(p); if (k < 0) return true; return [0, 1, 2].some(q => q !== p && !this.out[q] && this.attackedBy(k, q)); }
  checkers(p) { const k = this.kingOf(p); return [0, 1, 2].filter(q => q !== p && !this.out[q] && this.attackedBy(k, q)); }
  make(m) {
    const pc = this.b[m.from], cap = this.b[m.to];
    this.hist.push({ m, pc, cap, last: this.last, turn: this.turn });
    let np = pc;
    if (pc.t === PAWN && C[m.to].owner !== pc.p && C[m.to].rank === 0) np = { t: QUEEN, p: pc.p };   // promotion on any enemy back rank
    this.b[m.to] = np; this.b[m.from] = null; this.last = m;
    this.turn = this.nextAlive(this.turn);
  }
  unmake() { const h = this.hist.pop(); if (!h) return; this.b[h.m.from] = h.pc; this.b[h.m.to] = h.cap; this.last = h.last; this.turn = h.turn; }
  nextAlive(t) { for (let k = 1; k <= 3; k++) { const n = (t + k) % 3; if (!this.out[n]) return n; } return t; }
  moves(p = this.turn) {
    const res = [];
    for (let i = 0; i < C.length; i++) {
      const x = this.b[i]; if (!x || x.p !== p) continue;
      for (const to of this.targets(i)) {
        const m = { from: i, to, piece: x.t, cap: this.b[to] ? this.b[to].t : 0, capP: this.b[to] ? this.b[to].p : -1 };
        if (m.cap === KING) { res.push(m); continue; }
        const save = this.turn; this.make(m); const bad = this.inCheck(p); this.unmake(); this.turn = save;
        if (!bad) res.push(m);
      }
    }
    return res;
  }
}

/* ---------------- a simple, quick bot ---------------- */
export function botMove(g, level = 1) {
  const p = g.turn, ms = g.moves(p); if (!ms.length) return null;
  let best = null, bs = -1e9;
  for (const m of ms) {
    let s = (VAL[m.cap] || 0) * 10 + (m.cap === KING ? 1000 : 0);
    g.make(m);
    const opps = [0, 1, 2].filter(q => q !== p && !g.out[q]);
    if (opps.some(q => g.inCheck(q))) s += 2;
    // is the moved piece now hanging?
    const mine = g.b[m.to];
    if (opps.some(q => g.attackedBy(m.to, q)) && mine.t !== KING) s -= VAL[mine.t] * 10 * (level >= 1 ? 0.9 : 0.4);
    // move forward toward the centre
    const c = C[m.to]; s += (c.owner === p ? c.rank : 4) * 0.3 + (m.piece === PAWN ? 0.4 : 0);
    g.unmake(); g.turn = p;
    s += Math.random() * (level >= 2 ? 0.6 : 2.5);
    if (s > bs) { bs = s; best = m; }
  }
  return best;
}

/* ---------------- 3D board ---------------- */
export class Tri3D {
  constructor(board) {
    this.board = board; this.group = new THREE.Group(); this.pieces = new Map(); this.marks = [];
    const T = TOPO, g = this.group;
    // cells
    const light = new THREE.MeshStandardMaterial({ color: 0xe8cf9f, roughness: 0.5 }), dark = new THREE.MeshStandardMaterial({ color: 0x6e3f1f, roughness: 0.5 });
    this.cellMeshes = T.cells.map(c => {
      const pts = c.q.map(v => T.verts[v]);
      const geo = new THREE.BufferGeometry();
      const P = pts.map(p => [p[0], 0.002, -p[1]]);
      geo.setAttribute('position', new THREE.Float32BufferAttribute([...P[0], ...P[1], ...P[2], ...P[0], ...P[2], ...P[3]], 3));
      geo.computeVertexNormals();
      if (geo.attributes.normal.getY(0) < 0) { geo.setAttribute('position', new THREE.Float32BufferAttribute([...P[0], ...P[2], ...P[1], ...P[0], ...P[3], ...P[2]], 3)); geo.computeVertexNormals(); }
      const m = new THREE.Mesh(geo, c.light ? light : dark); m.userData.cell = c.id; g.add(m); return m;
    });
    // grid lines
    const lp = []; for (const c of T.cells) for (let n = 0; n < 4; n++) { const a = T.verts[c.q[n]], b = T.verts[c.q[(n + 1) % 4]]; lp.push(a[0], 0.006, -a[1], b[0], 0.006, -b[1]); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2a1608, transparent: true, opacity: 0.45 })));
    // hexagonal wooden frame with the three players' colour strips
    const shape = new THREE.Shape(); const RR = T.R + 0.75;
    for (let k = 0; k < 6; k++) { const a = (240 + 60 * k) * Math.PI / 180; const x = RR * Math.cos(a), y = RR * Math.sin(a); k ? shape.lineTo(x, y) : shape.moveTo(x, y); }
    const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: 0x5a3520, roughness: 0.4 }));
    frame.rotation.x = -Math.PI / 2; frame.position.y = -0.7; g.add(frame);
    const strip = [0xf3ead6, 0xa3271f, 0x1d1b19];
    for (let p = 0; p < 3; p++) {
      const a = T.H[2 * p], b = T.H[2 * p + 1], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, d = Math.hypot(mx, my), ux = mx / d, uy = my / d;
      const s = new THREE.Mesh(new THREE.BoxGeometry(T.R * 0.9, 0.05, 0.28), new THREE.MeshStandardMaterial({ color: strip[p], roughness: 0.3, metalness: 0.2 }));
      s.position.set(ux * (d + 0.42), 0.01, -uy * (d + 0.42)); s.rotation.y = Math.atan2(uy, ux) + Math.PI / 2; g.add(s);
    }
    // markers
    this.selMat = new THREE.MeshBasicMaterial({ color: 0x2e9e4f, transparent: true, opacity: 0.5, depthWrite: false });
    this.lastMat = new THREE.MeshBasicMaterial({ color: 0xf0d040, transparent: true, opacity: 0.38, depthWrite: false });
    this.checkMat = new THREE.MeshBasicMaterial({ color: 0xd02020, transparent: true, opacity: 0.55, depthWrite: false });
    this.dotGeo = new THREE.CircleGeometry(0.17, 20); this.dotMat = new THREE.MeshBasicMaterial({ color: 0x1d6b37, transparent: true, opacity: 0.65, depthWrite: false });
    this.ringGeo = new THREE.RingGeometry(0.3, 0.4, 28); this.ringMat = new THREE.MeshBasicMaterial({ color: 0xc02020, transparent: true, opacity: 0.7, depthWrite: false });
  }
  mats() {
    const base = this.board.mats;
    if (!this.red) { const r = base.w.body.clone(); r.map = null; r.color = new THREE.Color(0xa3271f); r.needsUpdate = true; this.red = r; }
    return { w: base.w, r: { ...base.w, body: this.red, trim: base.w.royal ? base.w.trim : this.red }, b: base.b };
  }
  show(on) {
    const B = this.board;
    if (on) { B.scene.add(this.group); B.picker = ray => this.pick(ray); B.triMode = true; }
    else { B.scene.remove(this.group); B.picker = null; B.triMode = false; this.clearPieces(); }
    (B.boardMeshes || []).forEach(m => m.visible = !on);
    Object.values(B.rails || {}).forEach(r => r.group.visible = !on);
    B.pieces.forEach(o => o.visible = !on);
    [B.selM, B.lastA, B.lastB, B.checkM].forEach(m => m && (m.visible = false));
  }
  clearPieces() { this.pieces.forEach(o => this.group.remove(o)); this.pieces.clear(); }
  sideKey(p) { return ['w', 'r', 'b'][p]; }
  place(o, cell) { const c = C[cell]; o.position.set(c.cx, 0, -c.cy); o.rotation.y = Math.atan2(c.cx, -c.cy) + Math.PI; }
  setPosition(g) {
    this.clearPieces(); const M = this.mats();
    g.b.forEach((x, i) => { if (!x) return; const o = makePiece(x.t, this.sideKey(x.p), M); o.scale.setScalar(1.0); this.place(o, i); o.userData.cell = i; this.group.add(o); this.pieces.set(i, o); });
  }
  async animate(m, g) {
    const o = this.pieces.get(m.from), cap = this.pieces.get(m.to), B = this.board;
    if (!o) { this.setPosition(g); return; }
    const a = C[m.from], b = C[m.to], hop = m.piece === KNIGHT ? 0.6 : 0.18;
    if (cap) setTimeout(() => { const mats = []; cap.traverse(x => { if (x.isMesh) { x.material = x.material.clone(); x.material.transparent = true; mats.push(x.material); } }); B.tw(0.45, k => { cap.position.y = k * 0.8; mats.forEach(mm => mm.opacity = 1 - k); }).then(() => this.group.remove(cap)); }, 180);
    await B.tw(0.42, k => { const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; o.position.x = a.cx + (b.cx - a.cx) * e; o.position.z = -(a.cy + (b.cy - a.cy) * e); o.position.y = Math.sin(k * Math.PI) * hop; });
    o.position.y = 0; B.sfx.play('place');
    this.pieces.delete(m.from); this.pieces.set(m.to, o); o.userData.cell = m.to;
    const now = g.b[m.to]; if (now && now.t !== m.piece) { this.group.remove(o); const n = makePiece(now.t, this.sideKey(now.p), this.mats()); n.scale.setScalar(1.0); this.place(n, m.to); this.group.add(n); this.pieces.set(m.to, n); B.sfx.play('promote'); }
  }
  mark(cells, mat) { for (const id of cells) { const m = new THREE.Mesh(this.cellMeshes[id].geometry, mat); m.position.y = 0.004; this.group.add(m); this.marks.push(m); } }
  highlight({ sel = null, moves = [], last = null, check = [] } = {}) {
    this.marks.forEach(m => this.group.remove(m)); this.marks = [];
    if (last) this.mark([last.from, last.to], this.lastMat);
    if (sel !== null) this.mark([sel], this.selMat);
    this.mark(check, this.checkMat);
    for (const mv of moves) { const c = C[mv.to]; const d = new THREE.Mesh(mv.cap ? this.ringGeo : this.dotGeo, mv.cap ? this.ringMat : this.dotMat); d.rotation.x = -Math.PI / 2; d.position.set(c.cx, 0.02, -c.cy); this.group.add(d); this.marks.push(d); }
  }
  pick(ray) {
    const hit = ray.intersectObjects(this.cellMeshes)[0];
    let cell = hit ? hit.object.userData.cell : null;
    if (cell === null || !this.pieces.get(cell)) { const objs = [...this.pieces.values()]; const ph = ray.intersectObjects(objs, true)[0]; if (ph) { let o = ph.object; while (o && o.userData.cell === undefined) o = o.parent; if (o) cell = o.userData.cell; } }
    if (cell !== null && this.onCell) this.onCell(cell);
  }
}
