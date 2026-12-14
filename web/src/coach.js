// Ustoz — a professional chess coach. He does not play: he shows the best move with an arrow,
// explains WHY (tactics and principles found on the board), and explains mistakes and the opponent's threats.
import { PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, BLACK, F_CASTLE, F_PROMO, F_CAPTURE, F_EP, typeOf, colorOf, sqName, isMate, mateIn } from './engine.js';
import { NAME, ACC } from './talk.js';

const VAL = { 1: 1, 2: 3, 3: 3, 4: 5, 5: 9, 6: 100 };
const MY = { 1: 'piyodangiz', 2: 'otingiz', 3: 'filingiz', 4: 'ruhingiz', 5: 'farziningiz', 6: 'shohingiz' };
const MYACC = { 1: 'piyodangizni', 2: 'otingizni', 3: 'filingizni', 4: 'ruhingizni', 5: 'farziningizni', 6: 'shohingizni' };
const THEIR = { 1: 'piyodasi', 2: 'oti', 3: 'fili', 4: 'ruhi', 5: 'farzini', 6: 'shohi' };
const THEIRACC = { 1: 'piyodasini', 2: 'otini', 3: 'filini', 4: 'ruhini', 5: 'farzinini', 6: 'shohini' };
const THEIRDAT = { 1: 'piyodasiga', 2: 'otiga', 3: 'filiga', 4: 'ruhiga', 5: 'farziniga', 6: 'shohiga' };
const B_DIR = [15, 17, -15, -17], R_DIR = [1, -1, 16, -16];
const pick = a => a[Math.floor(Math.random() * a.length)];
const cap1 = s => s[0].toUpperCase() + s.slice(1);
const tidy = t => t.replace(/\s+/g, ' ').replace(/\s([,.!?])/g, '$1').trim();

// remembered decks, so the coach does not repeat the same words
let D = {};
try { D = JSON.parse(localStorage.getItem('shaxmat.coach') || '{}'); } catch (e) { }
function draw(key, arr) {
  let d = D[key];
  if (!d || d.n !== arr.length || !d.left.length) { const idx = arr.map((_, i) => i).sort(() => Math.random() - 0.5); d = D[key] = { n: arr.length, left: idx }; }
  const i = d.left.pop(); try { localStorage.setItem('shaxmat.coach', JSON.stringify(D)); } catch (e) { }
  return arr[i];
}

/* ---------- board facts ---------- */
// all captures `color` could make right now (as if it were its turn)
function captures(c, color) {
  const t = c.turn; c.turn = color;
  const ms = c.pseudo(true).filter(m => (m.flags & F_CAPTURE) && !(m.flags & F_EP) && c.b[m.to]);
  c.turn = t; return ms;
}
const defended = (c, s, color) => { const p = c.b[s]; c.b[s] = 0; const r = c.attacked(s, color); c.b[s] = p; return r || false; };
// pieces of `color` that the enemy can win: undefended, or attacked by something cheaper
function hanging(c, color) {
  const out = [];
  for (const m of captures(c, color ^ BLACK)) {
    const tv = VAL[typeOf(m.cap)], av = VAL[typeOf(m.piece)];
    if (typeOf(m.cap) === KING) continue;
    if (!defended(c, m.to, color) || av < tv) out.push({ sq: m.to, type: typeOf(m.cap), by: typeOf(m.piece), from: m.from, gain: defended(c, m.to, color) ? tv - av : tv });
  }
  const best = {}; for (const h of out) if (!best[h.sq] || h.gain > best[h.sq].gain) best[h.sq] = h;
  return Object.values(best).sort((a, b) => b.gain - a.gain);
}
// pinned / skewered enemy piece along the line of a slider standing on s
function lineTactic(c, s) {
  const p = c.b[s], t = typeOf(p), me = colorOf(p);
  const dirs = t === BISHOP ? B_DIR : t === ROOK ? R_DIR : t === QUEEN ? B_DIR.concat(R_DIR) : [];
  for (const d of dirs) {
    let first = null;
    for (let x = s + d; !(x & 0x88); x += d) {
      const q = c.b[x]; if (!q) continue;
      if (colorOf(q) === me) break;
      if (!first) { first = x; continue; }
      const a = typeOf(c.b[first]), b = typeOf(q);
      if (VAL[b] > VAL[a] && VAL[b] > VAL[t] - 0.5) return { kind: 'pin', front: a, back: b };
      if (VAL[a] > VAL[b] && a !== PAWN && VAL[a] >= 5) return { kind: 'skewer', front: a, back: b };
      break;
    }
  }
  return null;
}
const isCenter = s => [0x33, 0x34, 0x43, 0x44].includes(s);
const fileOpen = (c, f) => { for (let r = 0; r < 8; r++) { const p = c.b[r * 16 + f]; if (p && typeOf(p) === PAWN) return false; } return true; };
function passed(c, s, color) {
  const f = s & 7, r = s >> 4, dir = color ? -1 : 1;
  for (let rr = r + dir; rr >= 0 && rr < 8; rr += dir) for (const ff of [f - 1, f, f + 1]) { if (ff < 0 || ff > 7) continue; const q = c.b[rr * 16 + ff]; if (q === (PAWN | (color ^ BLACK))) return false; }
  return true;
}
export function moveWords(c, m) {
  if (m.flags & F_CASTLE) return (m.to & 7) === 6 ? 'qisqa rokirovka' : 'uzun rokirovka';
  return `${NAME[typeOf(m.piece)]} ${sqName(m.to)} katagiga`;
}

// why is move m good? (c = position before m; score = engine score for the mover in pawns)
export function reasons(c, m, score, plies) {
  const R = [], me = c.turn, t = typeOf(m.piece);
  if (isMate(score * 100) && score > 0) { const n = mateIn(score * 100); R.push(n <= 1 ? "Bu yurish — mot!" : `Bu yurish bilan ${n} yurishda majburiy mot bor.`); }
  const hangBefore = hanging(c, me), myHang = hangBefore.find(h => h.sq === m.from);
  if (m.flags & F_CAPTURE) {
    const cv = VAL[typeOf(m.cap)], undefended = !defended(c, m.to, me ^ BLACK);
    if (undefended) R.push(`Raqibning ${THEIR[typeOf(m.cap)]} himoyasiz turibdi, uni tekin olamiz.`);
    else if (cv > VAL[t]) R.push(`Arzonroq dona bilan qimmatroq donani olamiz: ${NAME[t]} raqibning ${THEIRACC[typeOf(m.cap)]} oladi.`);
    else R.push(`Almashuv bizga foydali: raqibning faol ${THEIRACC[typeOf(m.cap)]} yo'qotamiz.`);
  }
  if (m.flags & F_CASTLE) R.push("Rokirovka: shoh xavfsiz joyga o'tadi, ruh esa o'yinga qo'shiladi.");
  if (m.flags & F_PROMO) R.push("Piyoda oxirgi qatorga yetib, farzinga aylanadi.");
  c.make(m);
  const check = c.inCheck();
  const att = captures(c, me).filter(x => x.from === m.to && typeOf(x.cap) !== PAWN && typeOf(x.cap) !== KING);
  const targets = att.filter(x => !defended(c, x.to, me ^ BLACK) || VAL[typeOf(x.cap)] > VAL[t]);
  const kingHitByMover = check && captures(c, me).some(x => x.from === m.to && typeOf(x.cap) === KING);
  if (targets.length + (kingHitByMover ? 1 : 0) >= 2) {
    const names = targets.map(x => THEIRDAT[typeOf(x.cap)]);
    R.push(`Vilka! ${cap1(NAME[t])} bir vaqtning o'zida ${kingHitByMover ? 'shohga va ' : ''}${names.slice(0, 2).join(' va ')} hujum qiladi. Raqib hammasini qutqara olmaydi.`);
  } else if (check) R.push("Shoh berib, tashabbusni qo'lga olamiz: raqib javob berishga majbur.");
  else if (targets.length === 1) R.push(`Raqibning ${THEIRACC[typeOf(targets[0].cap)]} hujum ostiga olamiz, u qochishga majbur bo'ladi.`);
  if (!R.some(r => r.startsWith('Vilka'))) { const lt = [BISHOP, ROOK, QUEEN].includes(t) ? lineTactic(c, m.to) : null; if (lt) R.push(lt.kind === 'pin' ? `Bog'lash! Raqibning ${THEIR[lt.front]} qimirlay olmaydi, chunki ortida ${THEIR[lt.back]} turibdi.` : `Teshib o'tish! Raqibning ${THEIR[lt.front]} qochsa, ortidagi ${THEIR[lt.back]} olinadi.`); }
  const hangAfter = hanging(c, me);
  c.unmake();
  if (myHang && !(m.flags & F_CAPTURE)) R.push(`${cap1(MY[t])} hujum ostida edi, uni xavfsiz joyga olib o'tamiz.`);
  else if (hangBefore.length && hangAfter.length < hangBefore.length && !R.length) R.push(`Bu yurish himoyasiz qolgan ${MYACC[hangBefore[0].type]} himoya qiladi.`);
  if (!R.length || (R.length === 1 && plies < 24)) {
    const back = me ? 7 : 0;
    if (plies < 20 && (t === KNIGHT || t === BISHOP) && (m.from >> 4) === back) R.push(`Yengil donani rivojlantiramiz: ${NAME[t]} o'yinga kiradi va markazni nazorat qiladi.`);
    else if (plies < 16 && t === PAWN && (isCenter(m.to) || [0x23, 0x24, 0x53, 0x54].includes(m.to))) R.push("Markazni egallaymiz: markaziy piyoda donalarimizga yo'l ochadi.");
    else if (t === ROOK && fileOpen(c, m.to & 7)) R.push("Ruhni ochiq vertikalga qo'yamiz, u yerda u eng kuchli.");
    else if (t === PAWN && passed(c, m.from, me)) R.push("O'tib ketgan piyodani olg'a suramiz, u farzin bo'lishga intiladi.");
    else if (t === KING && plies > 50) R.push("Endshpilda shoh faol dona: uni markazga olib boramiz.");
    else if (!R.length) R.push(pick([`${cap1(NAME[t])} faolroq joyga o'tadi va keyingi rejaga tayyorlanamiz.`, "Bu pozitsiyani yaxshilaydigan sokin, lekin kuchli yurish.", "Donalar orasidagi aloqani mustahkamlaymiz va raqibning rejasini oldindan to'xtatamiz."]));
  }
  return R.slice(0, 2);
}

/* ---------- the coach's words ---------- */
export class Teacher {
  constructor(strict = true) { this.strict = strict; }
  hello(name) {
    return tidy(`${draw('hello1', ["Assalomu alaykum! Men sizning ustozingizman.", "Xush kelibsiz, shogirdim. Bugun birga ishlaymiz.", "Salom! Darsni boshlaymiz.", "Assalomu alaykum. Men bu partiyada sizning murabbiyingizman."])} ${draw('hello2', ["Men o'ynamayman, men o'rgataman. Har yurishda eng kuchli yo'lni ko'rsataman va nega shunday yurish kerakligini tushuntiraman.", "Har navbatingizda yashil strelka bilan eng yaxshi yurishni ko'rsataman. Sababini eshiting, keyin o'zingiz qaror qiling.", "Raqib qanday darajada bo'lishidan qat'i nazar, men sizga professional darajadagi maslahat beraman."])} ${this.strict ? "Diqqat bilan eshiting: xato qilsangiz, to'xtataman va qaytadan o'ylaysiz." : "Xato qilsangiz, tushuntirib beraman."}`);
  }
  // before the student's move: the best move and why
  advise(words, why, score) {
    const open = draw('adv', ["Endi {m} yurasiz.", "Bu pozitsiyada eng kuchli yurish — {m}.", "Mening tavsiyam: {m}.", "Qarang, {m} yurish kerak.", "Strelkaga qarang: {m}.", "Bu yerda {m} yurishni tavsiya qilaman."]).replace('{m}', words);
    const mid = why.length ? ` Sababi: ${why.join(' ')}` : '';
    let tail = '';
    if (score > 2.5) tail = ' ' + draw('advWin', ["Pozitsiyangiz g'alabaga yaqin, endi aniq o'ynash kerak.", "Ustunlik sizda. Shoshilmang, soddalashtiring."]);
    else if (score < -2.5) tail = ' ' + draw('advLose', ["Vaziyat og'ir, lekin taslim bo'lmang: eng qattiq qarshilikni ko'rsatamiz.", "Hozir eng muhimi — himoya va imkoniyatni kutish."]);
    return tidy(open + mid + tail);
  }
  // after the student's move. r: {grade, played, best, bestWhy, threat, threatWhy, mate}
  react(r) {
    if (r.grade === 'best') return { emo: 'grateful', undo: false, text: tidy(draw('best', ["To'g'ri! Aynan shu yurish.", "Barakalla, eng yaxshi yurishni o'ynadingiz.", "Ajoyib, aynan men ko'rsatgan yo'l.", "Yaxshi. Shunday davom eting.", "To'g'ri qaror."])) };
    if (r.grade === 'ok') return Math.random() < 0.35 ? { emo: 'calm', undo: false, text: tidy(`${draw('ok', ["Bu ham yaxshi yurish.", "Mayli, bu ham o'ynasa bo'ladi.", "Yomon emas, pozitsiya saqlanib qoldi."])} ${r.best ? `Lekin ${r.best} biroz aniqroq edi.` : ''}`) } : null;
    const threat = r.mate ? `Endi raqibda mot tahdidi bor: ${r.threat}.` : r.threat ? `Endi raqib ${r.threat} yuradi${r.threatWhy ? ': ' + r.threatWhy : '.'}` : '';
    if (r.grade === 'inaccuracy') return { emo: 'thinking', undo: false, text: tidy(`${draw('inacc', ["Bu unchalik aniq emas.", "Noaniqlik bo'ldi.", "Yaxshiroq yo'l bor edi."])} ${r.best ? `${cap1(r.best)} kuchliroq edi.` : ''} ${r.bestWhy || ''}`) };
    const S = this.strict;
    return { emo: r.grade === 'blunder' ? 'angry' : 'annoyed', undo: r.grade === 'blunder' || S, text: tidy(`${r.grade === 'blunder' ? draw('blunder', ["To'xtang! Bu jiddiy xato.", "Yo'q, bu qo'pol xato!", "Shoshildingiz, bu yurish material yo'qotadi.", "Diqqat! Bu yurish pozitsiyani buzadi."]) : draw('mistake', ["Bu xato.", "Bu yurish zaif.", "Yo'q, bu yerda yaxshiroq yo'l bor edi."])} ${threat} ${r.best ? `To'g'ri yurish — ${r.best}.` : ''} ${r.bestWhy || ''} ${S || r.grade === 'blunder' ? draw('undo', ["Yurishni qaytaramiz, qaytadan o'ylang.", "Ortga qaytaramiz. Strelkaga qarang va o'ylab yuring.", "Keling, bu yurishni bekor qilamiz va to'g'risini topamiz."]) : ''}`) };
  }
  // after the opponent's move: what does it threaten?
  oppMove(c, myColor, m) {
    const h = hanging(c, myColor), chk = c.inCheck();
    const what = moveWords(c, m);
    if (chk) return tidy(`${draw('oppChk', ["Raqib shoh berdi.", "Diqqat, shohingizga shoh berildi."])} ${draw('oppChk2', ["Shohni qochirish, to'sish yoki hujum qilgan donani olish mumkin. Qaysi biri yaxshi — hozir ko'ramiz.", "Uchta yo'l bor: qochish, to'sish yoki olish."])}`);
    if (h.length) { const x = h[0]; return tidy(`${draw('oppTh', ["Raqibning rejasini ko'ring:", "Diqqat qiling:", "Raqib tahdid qilyapti:"])} ${MY[x.type]} ${sqName(x.sq)} katagida hujum ostida${x.gain >= VAL[x.type] ? ' va himoyasiz' : ''}. ${draw('oppTh2', ["Avval xavfni bartaraf qilamiz.", "Bunga javob berish kerak.", "Har yurishdan oldin shunday tahdidlarni tekshiring."])}`); }
    if (m.flags & F_CAPTURE) return tidy(`${draw('oppCap', ["Raqib almashuvga bordi.", "Raqib donani oldi."])} ${draw('oppCap2', ["Endi qaytarib olishni o'ylaymiz.", "Javob qaytarish vaqti."])}`);
    return Math.random() < 0.3 ? tidy(`${cap1(what)}. ${draw('oppQ', ["Raqib pozitsiyasini mustahkamlayapti.", "Bu yurishning maqsadi — markazga ta'sir qilish.", "Raqib rivojlanishni davom ettiryapti.", "Raqib yangi rejaga tayyorlanyapti."])}`) : null;
  }
  hint(words, why) { return tidy(`Yordam: ${words}. ${why.join(' ')}`); }
  end(won) {
    return won ? draw('endW', ["Tabriklayman! Bugun yaxshi o'ynadingiz. Asosiysi — har yurishni sabab bilan qildingiz.", "Barakalla! G'alaba. Endi bu partiyani yana bir bor ko'rib chiqing, qaysi yurishlar hal qildi?", "Yaxshi natija. Lekin esingizda bo'lsin: chempionlar ham har kuni o'rganadi."])
      : draw('endL', ["Bugun yutqazdingiz, lekin har bir mag'lubiyat — dars. Xatolarimizni tahlil qilamiz.", "Tushkunlikka tushmang. Javohir Sindarov ham yutqazgan partiyalaridan o'rganib chempion bo'lgan.", "Natija emas, o'sish muhim. Keyingi partiyada shu xatolarni takrorlamaymiz."]);
  }
}
