// Chess rules and a playing engine (0x88 board, alpha-beta with quiescence, transposition table).
// Pieces: 1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king; +8 = black.
export const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6, BLACK = 8;
export const WHITE = 0;
const typeOf = p => p & 7, colorOf = p => p & 8;
export const sq = (file, rank) => rank * 16 + file;             // file 0..7 (a..h), rank 0..7 (1..8)
export const fileOf = s => s & 7, rankOf = s => s >> 4;
export const sqName = s => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
export const nameSq = n => sq(n.charCodeAt(0) - 97, +n[1] - 1);
const N_OFF = [33, 31, 18, 14, -33, -31, -18, -14], K_OFF = [1, -1, 16, -16, 17, 15, -17, -15];
const B_DIR = [17, 15, -17, -15], R_DIR = [1, -1, 16, -16];
const LETTER = { 1: 'p', 2: 'n', 3: 'b', 4: 'r', 5: 'q', 6: 'k' };
const FROM_LETTER = { p: 1, n: 2, b: 3, r: 4, q: 5, k: 6 };
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

// zobrist keys (two 32-bit halves)
let seed = 1070372;
const rnd32 = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed; };
const ZP = [], ZP2 = [];
for (let i = 0; i < 16 * 128; i++) { ZP.push(rnd32()); ZP2.push(rnd32()); }
const ZSIDE = rnd32(), ZSIDE2 = rnd32(), ZC = [], ZC2 = [], ZE = [], ZE2 = [];
for (let i = 0; i < 16; i++) { ZC.push(rnd32()); ZC2.push(rnd32()); }
for (let i = 0; i < 8; i++) { ZE.push(rnd32()); ZE2.push(rnd32()); }

// move flags
export const F_CAPTURE = 1, F_EP = 2, F_CASTLE = 4, F_PROMO = 8, F_DOUBLE = 16;

export class Chess {
  constructor(fen = START) { this.load(fen); }
  load(fen) {
    this.b = new Int8Array(128); this.hist = []; this.kings = [0, 0];
    const [pos, side, cast, ep, half, full] = fen.trim().split(/\s+/);
    let r = 7, f = 0;
    for (const c of pos) {
      if (c === '/') { r--; f = 0; continue; }
      if (/\d/.test(c)) { f += +c; continue; }
      const t = FROM_LETTER[c.toLowerCase()], col = c === c.toLowerCase() ? BLACK : 0;
      this.b[sq(f, r)] = t | col; if (t === KING) this.kings[col ? 1 : 0] = sq(f, r); f++;
    }
    this.turn = side === 'b' ? BLACK : WHITE;
    this.castle = (cast.includes('K') ? 1 : 0) | (cast.includes('Q') ? 2 : 0) | (cast.includes('k') ? 4 : 0) | (cast.includes('q') ? 8 : 0);
    this.ep = ep && ep !== '-' ? nameSq(ep) : -1;
    this.half = +(half || 0); this.full = +(full || 1);
    this.computeHash(); this.keys = [this.hashKey()];
  }
  computeHash() {
    let h = 0, h2 = 0;
    for (let s = 0; s < 128; s++) if (!(s & 0x88) && this.b[s]) { h ^= ZP[this.b[s] * 128 + s]; h2 ^= ZP2[this.b[s] * 128 + s]; }
    if (this.turn) { h ^= ZSIDE; h2 ^= ZSIDE2; }
    h ^= ZC[this.castle]; h2 ^= ZC2[this.castle];
    if (this.ep >= 0) { h ^= ZE[this.ep & 7]; h2 ^= ZE2[this.ep & 7]; }
    this.h = h >>> 0; this.h2 = h2 >>> 0;
  }
  hashKey() { return this.h * 4294967296 + this.h2; }
  fen() {
    let out = '';
    for (let r = 7; r >= 0; r--) {
      let e = 0;
      for (let f = 0; f < 8; f++) {
        const p = this.b[sq(f, r)];
        if (!p) { e++; continue; }
        if (e) { out += e; e = 0; }
        const l = LETTER[typeOf(p)]; out += colorOf(p) ? l : l.toUpperCase();
      }
      if (e) out += e; if (r) out += '/';
    }
    const c = (this.castle & 1 ? 'K' : '') + (this.castle & 2 ? 'Q' : '') + (this.castle & 4 ? 'k' : '') + (this.castle & 8 ? 'q' : '') || '-';
    return `${out} ${this.turn ? 'b' : 'w'} ${c} ${this.ep >= 0 ? sqName(this.ep) : '-'} ${this.half} ${this.full}`;
  }
  attacked(s, by) {             // is square s attacked by color `by`?
    const b = this.b;
    const pdir = by ? 16 : -16;  // a white pawn attacks from below
    for (const d of [pdir + 1, pdir - 1]) { const t = s + d; if (!(t & 0x88) && b[t] === (PAWN | by)) return true; }
    for (const d of N_OFF) { const t = s + d; if (!(t & 0x88) && b[t] === (KNIGHT | by)) return true; }
    for (const d of K_OFF) { const t = s + d; if (!(t & 0x88) && b[t] === (KING | by)) return true; }
    for (const d of B_DIR) for (let t = s + d; !(t & 0x88); t += d) { const p = b[t]; if (p) { if (colorOf(p) === by && (typeOf(p) === BISHOP || typeOf(p) === QUEEN)) return true; break; } }
    for (const d of R_DIR) for (let t = s + d; !(t & 0x88); t += d) { const p = b[t]; if (p) { if (colorOf(p) === by && (typeOf(p) === ROOK || typeOf(p) === QUEEN)) return true; break; } }
    return false;
  }
  inCheck(col = this.turn) { return this.attacked(this.kings[col ? 1 : 0], col ^ BLACK); }
  pseudo(capsOnly = false) {
    const b = this.b, us = this.turn, them = us ^ BLACK, out = [];
    const add = (from, to, flags, promo = 0) => out.push({ from, to, flags, promo, piece: b[from], cap: flags & F_EP ? (PAWN | them) : b[to] });
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s]; if (!p || colorOf(p) !== us) continue;
      const t = typeOf(p);
      if (t === PAWN) {
        const fwd = us ? -16 : 16, startR = us ? 6 : 1, lastR = us ? 0 : 7;
        const one = s + fwd;
        if (!capsOnly && !(one & 0x88) && !b[one]) {
          if (rankOf(one) === lastR) for (const pr of [QUEEN, ROOK, BISHOP, KNIGHT]) add(s, one, F_PROMO, pr);
          else { add(s, one, 0); const two = one + fwd; if (rankOf(s) === startR && !b[two]) add(s, two, F_DOUBLE); }
        } else if (capsOnly && !(one & 0x88) && !b[one] && rankOf(one) === lastR) add(s, one, F_PROMO, QUEEN);
        for (const d of [fwd + 1, fwd - 1]) {
          const to = s + d; if (to & 0x88) continue;
          if (b[to] && colorOf(b[to]) === them) {
            if (rankOf(to) === lastR) for (const pr of capsOnly ? [QUEEN] : [QUEEN, ROOK, BISHOP, KNIGHT]) add(s, to, F_CAPTURE | F_PROMO, pr);
            else add(s, to, F_CAPTURE);
          } else if (to === this.ep) add(s, to, F_CAPTURE | F_EP);
        }
      } else if (t === KNIGHT || t === KING) {
        for (const d of t === KNIGHT ? N_OFF : K_OFF) {
          const to = s + d; if (to & 0x88) continue;
          if (!b[to]) { if (!capsOnly) add(s, to, 0); } else if (colorOf(b[to]) === them) add(s, to, F_CAPTURE);
        }
        if (t === KING && !capsOnly) {
          const r0 = us ? 112 : 0, kR = us ? 4 : 1, qR = us ? 8 : 2;
          if (s === r0 + 4 && !this.attacked(s, them)) {
            if (this.castle & kR && !b[r0 + 5] && !b[r0 + 6] && b[r0 + 7] === (ROOK | us) && !this.attacked(r0 + 5, them) && !this.attacked(r0 + 6, them)) add(s, r0 + 6, F_CASTLE);
            if (this.castle & qR && !b[r0 + 3] && !b[r0 + 2] && !b[r0 + 1] && b[r0] === (ROOK | us) && !this.attacked(r0 + 3, them) && !this.attacked(r0 + 2, them)) add(s, r0 + 2, F_CASTLE);
          }
        }
      } else {
        const dirs = t === BISHOP ? B_DIR : t === ROOK ? R_DIR : K_OFF;
        for (const d of dirs) for (let to = s + d; !(to & 0x88); to += d) {
          if (!b[to]) { if (!capsOnly) add(s, to, 0); continue; }
          if (colorOf(b[to]) === them) add(s, to, F_CAPTURE);
          break;
        }
      }
    }
    return out;
  }
  make(m) {
    const b = this.b, us = this.turn, them = us ^ BLACK;
    this.hist.push({ m, castle: this.castle, ep: this.ep, half: this.half, h: this.h, h2: this.h2 });
    const zx = (p, s) => { this.h ^= ZP[p * 128 + s]; this.h2 ^= ZP2[p * 128 + s]; };
    this.h ^= ZC[this.castle]; this.h2 ^= ZC2[this.castle];
    if (this.ep >= 0) { this.h ^= ZE[this.ep & 7]; this.h2 ^= ZE2[this.ep & 7]; }
    const p = b[m.from];
    if (m.flags & F_EP) { const cs = m.to + (us ? 16 : -16); zx(b[cs], cs); b[cs] = 0; }
    else if (b[m.to]) zx(b[m.to], m.to);
    zx(p, m.from); b[m.from] = 0;
    const np = m.flags & F_PROMO ? (m.promo | us) : p;
    b[m.to] = np; zx(np, m.to);
    if (typeOf(p) === KING) {
      this.kings[us ? 1 : 0] = m.to;
      if (m.flags & F_CASTLE) {
        const r0 = us ? 112 : 0, kside = m.to === r0 + 6;
        const rf = kside ? r0 + 7 : r0, rt = kside ? r0 + 5 : r0 + 3;
        zx(b[rf], rf); b[rt] = b[rf]; b[rf] = 0; zx(b[rt], rt);
      }
      this.castle &= us ? ~12 : ~3;
    }
    const touch = s => { if (s === 0) this.castle &= ~2; else if (s === 7) this.castle &= ~1; else if (s === 112) this.castle &= ~8; else if (s === 119) this.castle &= ~4; };
    touch(m.from); touch(m.to);
    this.ep = m.flags & F_DOUBLE ? (m.from + m.to) >> 1 : -1;
    this.half = typeOf(p) === PAWN || m.cap ? 0 : this.half + 1;
    if (us) this.full++;
    this.turn = them;
    this.h ^= ZSIDE; this.h2 ^= ZSIDE2;
    this.h ^= ZC[this.castle]; this.h2 ^= ZC2[this.castle];
    if (this.ep >= 0) { this.h ^= ZE[this.ep & 7]; this.h2 ^= ZE2[this.ep & 7]; }
    this.h >>>= 0; this.h2 >>>= 0;
    this.keys.push(this.hashKey());
  }
  unmake() {
    const u = this.hist.pop(); if (!u) return;
    const m = u.m, b = this.b; this.turn ^= BLACK; const us = this.turn;
    b[m.from] = m.piece; b[m.to] = 0;
    if (m.flags & F_EP) b[m.to + (us ? 16 : -16)] = m.cap; else b[m.to] = m.cap || 0;
    if (typeOf(m.piece) === KING) {
      this.kings[us ? 1 : 0] = m.from;
      if (m.flags & F_CASTLE) {
        const r0 = us ? 112 : 0, kside = m.to === r0 + 6;
        const rf = kside ? r0 + 7 : r0, rt = kside ? r0 + 5 : r0 + 3;
        b[rf] = b[rt]; b[rt] = 0;
      }
    }
    if (us) this.full--;
    this.castle = u.castle; this.ep = u.ep; this.half = u.half; this.h = u.h; this.h2 = u.h2;
    this.keys.pop();
  }
  moves() {   // legal moves
    const out = [], us = this.turn;
    for (const m of this.pseudo()) { this.make(m); if (!this.attacked(this.kings[us ? 1 : 0], us ^ BLACK)) out.push(m); this.unmake(); }
    return out;
  }
  repetitions() { const k = this.keys[this.keys.length - 1]; let n = 0; for (let i = this.keys.length - 1, j = 0; i >= 0 && j <= this.half; i--, j++) if (this.keys[i] === k) n++; return n; }
  insufficient() {
    let minor = 0, other = 0, bishopsColors = new Set();
    for (let s = 0; s < 128; s++) { if (s & 0x88) continue; const p = this.b[s]; if (!p || typeOf(p) === KING) continue; const t = typeOf(p); if (t === KNIGHT || t === BISHOP) { minor++; if (t === BISHOP) bishopsColors.add((fileOf(s) + rankOf(s)) & 1); } else other++; }
    return other === 0 && (minor <= 1 || (minor === 2 && bishopsColors.size === 1 && this.countType(KNIGHT) === 0));
  }
  countType(t) { let n = 0; for (let s = 0; s < 128; s++) if (!(s & 0x88) && typeOf(this.b[s]) === t) n++; return n; }
  // game status: null while playing
  status() {
    const ms = this.moves();
    if (!ms.length) return this.inCheck() ? { over: true, result: this.turn ? '1-0' : '0-1', reason: 'mat' } : { over: true, result: '1/2', reason: 'pat' };
    if (this.half >= 100) return { over: true, result: '1/2', reason: '50' };
    if (this.repetitions() >= 3) return { over: true, result: '1/2', reason: 'takror' };
    if (this.insufficient()) return { over: true, result: '1/2', reason: 'kuch' };
    return null;
  }
  san(m, legal = this.moves()) {
    const t = typeOf(m.piece);
    let s;
    if (m.flags & F_CASTLE) s = fileOf(m.to) === 6 ? 'O-O' : 'O-O-O';
    else if (t === PAWN) s = (m.cap ? 'abcdefgh'[fileOf(m.from)] + 'x' : '') + sqName(m.to) + (m.flags & F_PROMO ? '=' + LETTER[m.promo].toUpperCase() : '');
    else {
      const same = legal.filter(o => o.to === m.to && o.piece === m.piece && o.from !== m.from);
      let dis = '';
      if (same.length) { if (same.every(o => fileOf(o.from) !== fileOf(m.from))) dis = 'abcdefgh'[fileOf(m.from)]; else if (same.every(o => rankOf(o.from) !== rankOf(m.from))) dis = String(rankOf(m.from) + 1); else dis = sqName(m.from); }
      s = LETTER[t].toUpperCase() + dis + (m.cap ? 'x' : '') + sqName(m.to);
    }
    this.make(m); const ck = this.inCheck(), mate = ck && !this.moves().length; this.unmake();
    return s + (mate ? '#' : ck ? '+' : '');
  }
  find(from, to, promo = QUEEN) { return this.moves().find(m => m.from === from && m.to === to && (!(m.flags & F_PROMO) || m.promo === promo)); }
  pieceAt(s) { return this.b[s]; }
}
export { typeOf, colorOf };

/* ================= evaluation ================= */
// piece-square tables (white's view, a1..h8 by rank), tapered middlegame/endgame (PeSTO-like, simplified)
const MG_VAL = [0, 82, 337, 365, 477, 1025, 0], EG_VAL = [0, 94, 281, 297, 512, 936, 0];
const PST_MG = {
  1: [0, 0, 0, 0, 0, 0, 0, 0, -35, -1, -20, -23, -15, 24, 38, -22, -26, -4, -4, -10, 3, 3, 33, -12, -27, -2, -5, 12, 17, 6, 10, -25, -14, 13, 6, 21, 23, 12, 17, -23, -6, 7, 26, 31, 65, 56, 25, -20, 98, 134, 61, 95, 68, 126, 34, -11, 0, 0, 0, 0, 0, 0, 0, 0],
  2: [-105, -21, -58, -33, -17, -28, -19, -23, -29, -53, -12, -3, -1, 18, -14, -19, -23, -9, 12, 10, 19, 17, 25, -16, -13, 4, 16, 13, 28, 19, 21, -8, -9, 17, 19, 53, 37, 69, 18, 22, -47, 60, 37, 65, 84, 129, 73, 44, -73, -41, 72, 36, 23, 62, 7, -17, -167, -89, -34, -49, 61, -97, -15, -107],
  3: [-33, -3, -14, -21, -13, -12, -39, -21, 4, 15, 16, 0, 7, 21, 33, 1, 0, 15, 15, 15, 14, 27, 18, 10, -6, 13, 13, 26, 34, 12, 10, 4, -4, 5, 19, 50, 37, 37, 7, -2, -16, 37, 43, 40, 35, 50, 37, -2, -26, 16, -18, -13, 30, 59, 18, -47, -29, 4, -82, -37, -25, -42, 7, -8],
  4: [-19, -13, 1, 17, 16, 7, -37, -26, -44, -16, -20, -9, -1, 11, -6, -71, -45, -25, -16, -17, 3, 0, -5, -33, -36, -26, -12, -1, 9, -7, 6, -23, -24, -11, 7, 26, 24, 35, -8, -20, -5, 19, 26, 36, 17, 45, 61, 16, 27, 32, 58, 62, 80, 67, 26, 44, 32, 42, 32, 51, 63, 9, 31, 43],
  5: [-1, -18, -9, 10, -15, -25, -31, -50, -35, -8, 11, 2, 8, 15, -3, 1, -14, 2, -11, -2, -5, 2, 14, 5, -9, -26, -9, -10, -2, -4, 3, -3, -27, -27, -16, -16, -1, 17, -2, 1, -13, -17, 7, 8, 29, 56, 47, 57, -24, -39, -5, 1, -16, 57, 28, 54, -28, 0, 29, 12, 59, 44, 43, 45],
  6: [-15, 36, 12, -54, 8, -28, 24, 14, 1, 7, -8, -64, -43, -16, 9, 8, -14, -14, -22, -46, -44, -30, -15, -27, -49, -1, -27, -39, -46, -44, -33, -51, -17, -20, -12, -27, -30, -25, -14, -36, -9, 24, 2, -16, -20, 6, 22, -22, 29, -1, -20, -7, -8, -4, -38, -29, -65, 23, 16, -15, -56, -34, 2, 13]
};
const PST_EG = {
  1: [0, 0, 0, 0, 0, 0, 0, 0, 13, 8, 8, 10, 13, 0, 2, -7, 4, 7, -6, 1, 0, -5, -1, -8, 13, 9, -3, -7, -7, -8, 3, -1, 32, 24, 13, 5, -2, 4, 17, 17, 94, 100, 85, 67, 56, 53, 82, 84, 178, 173, 158, 134, 147, 132, 165, 187, 0, 0, 0, 0, 0, 0, 0, 0],
  2: [-29, -51, -23, -15, -22, -18, -50, -64, -42, -20, -10, -5, -2, -20, -23, -44, -23, -3, -1, 15, 10, -3, -20, -22, -18, -6, 16, 25, 16, 17, 4, -18, -17, 3, 22, 22, 22, 11, 8, -18, -24, -20, 10, 9, -1, -9, -19, -41, -25, -8, -25, -2, -9, -25, -24, -52, -58, -38, -13, -28, -31, -27, -63, -99],
  3: [-23, -9, -23, -5, -9, -16, -5, -17, -14, -18, -7, -1, 4, -9, -15, -27, -12, -3, 8, 10, 13, 3, -7, -15, -6, 3, 13, 19, 7, 10, -3, -9, -3, 9, 12, 9, 14, 10, 3, 2, 2, -8, 0, -1, -2, 6, 0, 4, -8, -4, 7, -12, -3, -13, -4, -14, -14, -21, -11, -8, -7, -9, -17, -24],
  4: [-9, 2, 3, -1, -5, -13, 4, -20, -6, -6, 0, 2, -9, -9, -11, -3, -4, 0, -5, -1, -7, -12, -8, -16, 3, 5, 8, 4, -5, -6, -8, -11, 4, 3, 13, 1, 2, 1, -1, 2, 7, 7, 7, 5, 4, -3, -5, -3, 11, 13, 13, 11, -3, 3, 8, 3, 13, 10, 18, 15, 12, 12, 8, 5],
  5: [-33, -28, -22, -43, -5, -32, -20, -41, -22, -23, -30, -16, -16, -23, -36, -32, -16, -27, 15, 6, 9, 17, 10, 5, -18, 28, 19, 47, 31, 34, 39, 23, 3, 22, 24, 45, 57, 40, 57, 36, -20, 6, 9, 49, 47, 35, 19, 9, -17, 20, 32, 41, 58, 25, 30, 0, -9, 22, 22, 27, 27, 19, 10, 20],
  6: [-53, -34, -21, -11, -28, -14, -24, -43, -27, -11, 4, 13, 14, 4, -5, -17, -19, -3, 11, 21, 23, 16, 7, -9, -18, -4, 21, 24, 27, 23, 9, -11, -8, 22, 24, 27, 26, 33, 26, 3, 10, 17, 23, 15, 20, 45, 44, 13, -12, 17, 14, 17, 17, 38, 23, 11, -74, -35, -18, -18, -11, 15, 4, -17]
};
const PHASE = [0, 0, 1, 1, 2, 4, 0];
export function evaluate(c) {   // from the side to move, centipawns
  let mg = [0, 0], eg = [0, 0], phase = 0;
  const b = c.b;
  for (let s = 0; s < 128; s++) {
    if (s & 0x88) { s += 7; continue; }
    const p = b[s]; if (!p) continue;
    const t = p & 7, col = p & 8 ? 1 : 0;
    const idx = col ? (7 - (s >> 4)) * 8 + (s & 7) : (s >> 4) * 8 + (s & 7);
    mg[col] += MG_VAL[t] + PST_MG[t][idx]; eg[col] += EG_VAL[t] + PST_EG[t][idx]; phase += PHASE[t];
  }
  const ph = Math.min(phase, 24);
  const score = ((mg[0] - mg[1]) * ph + (eg[0] - eg[1]) * (24 - ph)) / 24;
  return c.turn ? -score : score;
}
// material balance in pawns from white's view (for commentary)
export function material(c) { let w = 0, bl = 0; const V = [0, 1, 3, 3, 5, 9, 0]; for (let s = 0; s < 128; s++) { if (s & 0x88) continue; const p = c.b[s]; if (!p) continue; if (p & 8) bl += V[p & 7]; else w += V[p & 7]; } return { w, b: bl }; }

/* ================= search ================= */
const MATE = 30000;
export function search(c, opt = {}) {
  const maxDepth = opt.depth || 6, deadline = Date.now() + (opt.time || 1500);
  const tt = new Map(); const killers = []; const histT = new Int32Array(16 * 128);
  let nodes = 0, stop = false, best = null, bestScore = 0;
  const VV = [0, 100, 320, 330, 500, 900, 2000];
  const order = (ms, ttMove, ply) => {
    for (const m of ms) {
      let s = 0;
      if (ttMove && m.from === ttMove.from && m.to === ttMove.to && m.promo === ttMove.promo) s = 1e7;
      else if (m.cap) s = 1e6 + VV[m.cap & 7] * 10 - VV[m.piece & 7];
      else if (m.flags & F_PROMO) s = 9e5;
      else if (killers[ply] && killers[ply].some(k => k && k.from === m.from && k.to === m.to)) s = 8e5;
      else s = histT[m.piece * 128 + m.to];
      m.s = s;
    }
    ms.sort((a, b) => b.s - a.s); return ms;
  };
  function qs(alpha, beta, ply) {
    nodes++;
    const stand = evaluate(c);
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    const us = c.turn;
    for (const m of order(c.pseudo(true), null, ply)) {
      if (m.cap && stand + VV[m.cap & 7] + 200 < alpha && !(m.flags & F_PROMO)) continue;  // delta pruning
      c.make(m);
      if (c.attacked(c.kings[us ? 1 : 0], us ^ BLACK)) { c.unmake(); continue; }
      const sc = -qs(-beta, -alpha, ply + 1); c.unmake();
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  }
  function ab(depth, alpha, beta, ply, nullOk) {
    if ((++nodes & 2047) === 0 && Date.now() > deadline) stop = true;
    if (stop) return 0;
    if (ply && (c.half >= 100 || c.repetitions() >= 2)) return 0;
    const inCk = c.inCheck();
    if (inCk) depth++;
    if (depth <= 0) return qs(alpha, beta, ply);
    const key = c.hashKey(), e = tt.get(key);
    if (e && e.d >= depth && ply) {
      if (e.f === 0) return e.s; if (e.f === 1 && e.s >= beta) return e.s; if (e.f === 2 && e.s <= alpha) return e.s;
    }
    // null move pruning
    if (nullOk && !inCk && depth >= 3 && ply && evaluate(c) >= beta) {
      const save = { ep: c.ep, h: c.h, h2: c.h2 };
      c.turn ^= BLACK; c.h ^= ZSIDE; c.h2 ^= ZSIDE2; if (c.ep >= 0) { c.h ^= ZE[c.ep & 7]; c.h2 ^= ZE2[c.ep & 7]; } c.ep = -1; c.h >>>= 0; c.h2 >>>= 0; c.keys.push(c.hashKey());
      const sc = -ab(depth - 3, -beta, -beta + 1, ply + 1, false);
      c.keys.pop(); c.turn ^= BLACK; c.ep = save.ep; c.h = save.h; c.h2 = save.h2;
      if (stop) return 0;
      if (sc >= beta) return beta;
    }
    const us = c.turn; let legal = 0, bestM = null, a0 = alpha, i = 0;
    for (const m of order(c.pseudo(), e && e.m, ply)) {
      c.make(m);
      if (c.attacked(c.kings[us ? 1 : 0], us ^ BLACK)) { c.unmake(); continue; }
      legal++;
      let sc;
      if (i > 3 && depth >= 3 && !m.cap && !(m.flags & F_PROMO) && !inCk) {   // late move reduction
        sc = -ab(depth - 2, -alpha - 1, -alpha, ply + 1, true);
        if (sc > alpha) sc = -ab(depth - 1, -beta, -alpha, ply + 1, true);
      } else sc = -ab(depth - 1, -beta, -alpha, ply + 1, true);
      c.unmake(); i++;
      if (stop) return 0;
      if (sc > alpha) {
        alpha = sc; bestM = m;
        if (!ply) { best = m; bestScore = sc; }
        if (sc >= beta) {
          if (!m.cap) { (killers[ply] = killers[ply] || [null, null]); killers[ply][1] = killers[ply][0]; killers[ply][0] = m; histT[m.piece * 128 + m.to] += depth * depth; }
          tt.set(key, { d: depth, s: beta, f: 1, m });
          return beta;
        }
      }
    }
    if (!legal) return inCk ? -MATE + ply : 0;
    tt.set(key, { d: depth, s: alpha, f: alpha > a0 ? 0 : 2, m: bestM });
    if (tt.size > 400000) tt.clear();
    return alpha;
  }
  let reached = 0, result = null, resScore = 0, pv = [];
  const legal = c.moves();
  if (!legal.length) return { move: null, score: c.inCheck() ? -MATE : 0, depth: 0 };
  for (let d = 1; d <= maxDepth; d++) {
    best = null;
    ab(d, -MATE - 1, MATE + 1, 0, false);
    if (stop && !best) break;
    if (best) { result = best; resScore = bestScore; reached = d; }
    if (stop || Math.abs(resScore) > MATE - 100) break;
  }
  result = result || legal[0];
  // weaker levels: sometimes pick a reasonable but not the best move
  if (opt.noise && legal.length > 1) {
    const scored = legal.map(m => { c.make(m); const s = -qs(-MATE, MATE, 1); c.unmake(); return { m, s: s + (Math.random() - 0.5) * opt.noise }; });
    scored.sort((a, b) => b.s - a.s);
    if (Math.random() < (opt.blunder || 0)) result = scored[Math.min(scored.length - 1, 1 + Math.floor(Math.random() * 3))].m;
    else if (scored[0].s > resScore - opt.noise) result = scored[0].m;
  }
  return { move: result, score: resScore, depth: reached, nodes };
}
export const isMate = s => Math.abs(s) > MATE - 200;
export const mateIn = s => Math.ceil((MATE - Math.abs(s)) / 2);
