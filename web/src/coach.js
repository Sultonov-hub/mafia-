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
export function hanging(c, color) {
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
// strict = "sen" and hard words; gentle = "siz", kind and motivating
const SEN = { 1: 'piyodang', 2: 'oting', 3: 'filing', 4: 'ruhing', 5: 'farzining', 6: 'shohing' };
export class Teacher {
  constructor(strict = true) { this.strict = strict; }
  hello() {
    return this.strict
      ? tidy(`${draw('sHello1', ["Xo'sh, keldingmi? Men sening ustozingman.", "Qani, o'tir. Men ustozingman, gapimga quloq sol.", "Salom. Bugun men senga shaxmat nimaligini ko'rsataman."])} ${draw('sHello2', ["O'zing yurasan, men kuzataman. Yaxshi yursang — indamayman, xato qilsang — ayamayman!", "Men senga yurishni ko'rsatmayman. O'ylaysan, o'zing topasan. Xato qilsang, baqiraman!", "Har bir yurishingni ko'rib turaman. Bo'sh-bayov yursang, o'zingdan ko'r!"])}`)
      : tidy(`${draw('gHello1', ["Assalomu alaykum! Men sizning ustozingizman.", "Xush kelibsiz! Bugun birga o'rganamiz.", "Salom! Darsni boshlaymiz."])} ${draw('gHello2', ["Siz o'zingiz yurasiz, men esa yoningizdaman. Xato bo'lsa, tushuntirib beraman.", "Qo'rqmang, xato qilish — o'rganishning bir qismi. Har bir yurishni o'ylab qiling.", "Ishonaman, siz yaxshi o'ynaysiz. Men faqat kerak bo'lganda yordam beraman."])}`);
  }
  // only when the student asks (the lamp button)
  hint(words, why) {
    return this.strict ? tidy(`${draw('sHint', ["Mayli, bir marta yordam beraman.", "Hmm, o'zing topolmadingmi? Mana.", "Oxirgi marta aytaman."])} ${cap1(words)}. ${why.join(' ')} ${draw('sHint2', ["Keyingi safar o'zing top!", "Esingda tut!", "Endi o'yla, nega shunday."])}`)
      : tidy(`${draw('gHint', ["Mana yordam:", "Maslahatim:", "Bir fikr:"])} ${words}. ${why.join(' ')} ${draw('gHint2', ["Siz buni o'zingiz ham topa olardingiz!", "Keyingi safar o'zingiz topasiz, ishonaman.", ""])}`);
  }
  advise(words, why) { return this.hint(words, why); }
  // after the student's move. r: {grade, best, bestWhy, threat, threatWhy, mate, hang:{type,sq}}
  react(r) {
    const S = this.strict;
    if (r.grade === 'best') return Math.random() < (S ? 0.45 : 0.6) ? { emo: S ? 'grateful' : 'friendly', undo: false, text: S
      ? draw('sBest', ["Ana! O'ylasang bo'larkan-ku.", "Mana bu boshqa gap. Lekin maqtanma!", "To'g'ri. Shunday davom et, dangasalik qilma.", "Hmm... yaxshi. Kutmagan edim.", "Ha, mana shunday yuradi odam!", "Barakalla. Faqat burningni ko'tarma."])
      : draw('gBest', ["Barakalla! Ajoyib yurish!", "Zo'r! Sizdan faxrlanaman.", "Aynan shunday! Siz to'g'ri o'ylayapsiz.", "Juda yaxshi, xuddi chempionlardek!", "Ajoyib! Shu ruhda davom eting.", "Mana ko'rdingizmi, siz uddalaysiz!"]) } : null;
    if (r.grade === 'ok') return null;
    const hang = r.hang ? (S ? `${cap1(SEN[r.hang.type])} ${sqName(r.hang.sq)} da ochiq qolyapti-ku!` : `${cap1(MY[r.hang.type])} ${sqName(r.hang.sq)} katagida himoyasiz qolyapti.`) : '';
    const SENACC = { 1: 'piyodangni', 2: 'otingni', 3: 'filingni', 4: 'ruhingni', 5: 'farziningni', 6: 'shohingni' };
    const what = r.threatCap ? (S ? `${SENACC[r.threatCap]} oladi` : `${MYACC[r.threatCap]} oladi`) : r.threatCheck ? 'shoh beradi' : '';
    const threat = r.mate ? (S ? `Endi senga mot keladi: ${r.threat}!` : `Endi raqibda mot tahdidi bor: ${r.threat}.`)
      : (r.threat && what && !r.hang) ? (S ? `Endi raqib ${r.threat} yurib, ${what}!` : `Endi raqib ${r.threat} yurib, ${what}.`) : '';
    const better = r.best ? (S ? `To'g'risi — ${r.best}. ${r.bestWhy || ''}` : `Yaxshiroq yo'l — ${r.best}. ${r.bestWhy || ''}`) : '';
    if (r.grade === 'inaccuracy') return { emo: S ? 'annoyed' : 'calm', undo: false, text: tidy(S
      ? `${draw('sInacc', ["Hmm, bo'lar-bo'lmas yurish.", "Yarim-yorti o'ylabsan.", "Bu nima, chala yurishmi?", "Bo'shang. Bundan yaxshisini bilasan-ku."])} ${hang} ${better}`
      : `${draw('gInacc', ["Yomon emas, lekin aniqroq yo'l bor edi.", "Bu ham o'tadi, lekin yanada yaxshisini topsa bo'lardi.", "Kichik noaniqlik, hechqisi yo'q."])} ${better}`) };
    const big = r.grade === 'blunder';
    const open = S
      ? (big ? draw('sBlunder', ["Sen ahmoqmisan?! Qanaqa yurish bu?!", "G'irt to'poysan-ku, bilasanmi shuni?!", "Voy, boshim! Buni senga kim o'rgatgan?!", "Ko'zing qayerda, a?! Taxtaga qara!", "Shunaqa ham yurasanmi?! Uyalmaysanmi?!", "Miyang bilan o'yla, qo'ling bilan emas!", "Yana o'sha xato! Necha marta aytaman senga?!", "Bu shaxmat emas, bu bozor-ku!", "Ey, tavba! Bunaqa yurishni hatto boshlovchi ham qilmaydi!", "Nima, uxlab o'tiribsanmi?!", "Kallavaram! Donangni tekinga berib yubording!", "Lapashang! Ko'zingni ochib o'yna!", "To'nka! Bunaqa yurishdan keyin shaxmatni tashlab ket!", "Dangasa miya! O'ylashga erinyapsanmi?!"])
             : draw('sMistake', ["Hoy, nima qilyapsan?!", "Yomon! Juda yomon!", "Bunaqa bo'shang yurishni ko'rmaganman!", "Shoshma deb aytdim-ku senga!", "Yo'q, bu yaramaydi!", "O'ylamay yurding, ko'rinib turibdi!"]))
      : (big ? draw('gBlunder', ["Voy, bu jiddiy xato bo'ldi. Lekin qo'rqmang, bundan o'rganamiz.", "Hechqisi yo'q, xato hammada bo'ladi. Keling, ko'rib chiqamiz.", "To'xtang, bir lahza. Bu yurish yaxshi emas, sababini tushuntiraman."])
             : draw('gMistake', ["Bu yurish unchalik yaxshi emas.", "Hmm, bu yerda yaxshiroq yo'l bor edi.", "Bir oz shoshildingiz."]));
    const tail = S
      ? (big || true ? draw('sUndo', ["Qaytar! O'ylab yur!", "Ortga qaytar va yana o'yla!", "Qaytar dedim! Bu safar boshing bilan o'yla!", "Qayta yur. Va diqqat bilan!"]) : '')
      : draw('gUndo', ["Keling, ortga qaytamiz va qaytadan o'ylaymiz. Siz uddalaysiz!", "Qaytaramiz. Siz bundan ham yaxshi o'ynay olasiz!", "Ortga qaytaramiz. Har bir chempion shunday xatolardan o'sgan."]);
    return { emo: S ? 'angry' : 'calm', undo: big || S, text: tidy(`${open} ${hang} ${threat} ${better} ${(big || S) ? tail : draw('gMotiv', ["Davom eting, keyingi yurishda e'tiborli bo'ling.", "Siz o'rganyapsiz, bu eng muhimi."])}`) };
  }
  // the student thinks too long
  idle(n) {
    if (!this.strict) return draw('gIdle', ["Shoshmang, lekin vaqt ham muhim. Qaysi dona eng yomon turibdi? Shundan boshlang.", "O'ylayapsizmi? Juda yaxshi. Faqat taxtadagi tahdidlarni ham tekshiring.", "Qiyin pozitsiya, bilaman. Markazga va shohingiz xavfsizligiga qarang.", "Siz uddalaysiz! Bir qarorga keling, xato bo'lsa — birga tuzatamiz.", "Agar qiynalsangiz, chiroqcha tugmasini bosing, yordam beraman."]);
    const L1 = ["Hoy! Qachongacha o'ylaysan?! Uxlab qoldingmi?!", "Nima, taxtaga qarab haykal bo'ldingmi?! Yur endi!", "Bir yurish uchun shuncha o'ylaydimi odam?! Tez bo'l!", "Ey, kallavaram! Soat ketyapti, sen esa qotib o'tiribsan!", "O'ylayapsanmi yoki tush ko'ryapsanmi?! Yur!", "Mening sabrim tugayapti! Yur dedim!"];
    const L2 = ["Hali ham o'tiribsanmi?! Seni kutib soqolim o'sib ketdi!", "Lapashang! Raqib allaqachon choy ichib bo'ldi, sen hali yurmading!", "Dangasa! Shaxmatda vaqt ham dona, uni bekorga yo'qotyapsan!", "To'nkadek o'tirma! Biror narsa qil!", "Bu darsmi yoki uyqu soatimi?! Yur deyapman!", "G'irt to'poysan-ku! Oddiy yurishni topolmayapsan!"];
    return draw(n < 1 ? 'sIdle1' : 'sIdle2', n < 1 ? L1 : L2);
  }
  // after the opponent's move: only when there is real danger
  oppMove(c, myColor, m) {
    const S = this.strict, h = hanging(c, myColor);
    if (c.inCheck()) return Math.random() < 0.6 ? (S ? draw('sChk', ["Shoh berdi! Uxlama, himoyalan!", "Ana, shohingga hujum! Endi nima qilasan?", "Shoh! Tez, lekin o'ylab javob ber!"]) : draw('gChk', ["Shohingizga shoh berildi. Xotirjam, yo'li bor.", "Shoh! Qochish, to'sish yoki olish — tanlang."])) : null;
    if (h.length && h[0].gain >= 3) { const x = h[0]; return S ? tidy(`${draw('sTh', ["Qara!", "Ko'ryapsanmi?", "Hoy, ehtiyot bo'l!"])} ${cap1(SEN[x.type])} ${sqName(x.sq)} da hujum ostida. ${draw('sTh2', ["Ko'rmay qolsang, o'zingdan ko'r!", "Bunga javob ber!", "Endi ko'zingni och!"])}`)
      : tidy(`${draw('gTh', ["Diqqat qiling:", "Bir narsaga e'tibor bering:"])} ${MY[x.type]} ${sqName(x.sq)} katagida hujum ostida.`); }
    return null;
  }
  end(won) {
    const S = this.strict;
    return won ? (S ? draw('sEndW', ["Hmm... Yutding. Yomon emas. Lekin hali o'rganadigan narsa ko'p!", "Ana, yutding! Ko'rdingmi, men senga bekorga baqirmagan ekanman.", "Yutding. Bugun xursandman, lekin buni hech kimga aytma!"]) : draw('gEndW', ["Tabriklayman! Siz ajoyib o'ynadingiz!", "Barakalla! Bu g'alaba — mehnatingiz samarasi.", "Zo'r! Men sizdan faxrlanaman. Shu ruhda davom eting!"]))
      : (S ? draw('sEndL', ["Yutqazding. Yig'lama! Xatolaringdan o'rgan, ertaga yana kelasan!", "Ana ko'rdingmi? Gapimga quloq solmading. Ertaga yana dars!", "Mag'lubiyat. Lekin chempionlar ham yutqazgan. Ertaga qaytib kel!"]) : draw('gEndL', ["Hechqisi yo'q! Har bir mag'lubiyat — yangi dars. Ertaga yana o'ynaymiz.", "Tushkunlikka tushmang. Javohir Sindarov ham yutqazgan partiyalaridan o'rganib chempion bo'lgan.", "Siz kundan kunga o'sib boryapsiz. Bu eng muhimi!"]));
  }
}
