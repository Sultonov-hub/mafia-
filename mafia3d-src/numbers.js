// Reads numbers aloud in Uzbek: 3 -> uch, 2-kecha -> ikkinchi kecha, 15% -> o'n besh foiz, 5-10 -> beshdan o'ngacha
const UNITS = ['nol', 'bir', 'ikki', 'uch', "to'rt", 'besh', 'olti', 'yetti', 'sakkiz', "to'qqiz"];
const TENS = ['', "o'n", 'yigirma', "o'ttiz", 'qirq', 'ellik', 'oltmish', 'yetmish', 'sakson', "to'qson"];
function under1000(n) {
  const w = [], h = Math.floor(n / 100), t = Math.floor(n % 100 / 10), u = n % 10;
  if (h) w.push(h === 1 ? 'yuz' : UNITS[h] + ' yuz'); if (t) w.push(TENS[t]); if (u) w.push(UNITS[u]);
  return w.join(' ');
}
function intToUz(n) {
  if (n === 0) return 'nol';
  const parts = []; for (const [v, name] of [[1e9, 'milliard'], [1e6, 'million'], [1e3, 'ming']]) { const q = Math.floor(n / v); if (q) { parts.push((q === 1 && name === 'ming' ? '' : under1000(q) + ' ') + name); n %= v; } }
  if (n) parts.push(under1000(n)); return parts.join(' ').trim();
}
export function bigToUz(str) {
  str = String(str).replace(/^0+(?=\d)/, '');
  if (str.length > 12) return str.split('').map(d => UNITS[+d]).join(' ');
  return intToUz(parseInt(str, 10));
}
const ord = s => { const w = bigToUz(s); return /[aeiou]$/.test(w) ? w + 'nchi' : w + 'inchi'; };
function frac(a, f) { f = f.replace(/0+$/, ''); if (!f) return bigToUz(a); const den = ["o'ndan", 'yuzdan', 'mingdan'][f.length - 1]; return den ? bigToUz(a) + ' butun ' + den + ' ' + bigToUz(f) : bigToUz(a) + ' butun ' + f.split('').map(d => UNITS[+d]).join(' '); }
export function speakNumbers(s) {
  s = String(s);
  s = s.replace(/\b(\d{1,3})((?:[  ]\d{3})+)\b/g, m => m.replace(/[  ]/g, ''));
  s = s.replace(/\b(\d{1,2}):(\d{2})\b/g, (m, h, mi) => bigToUz(h) + (mi === '00' ? '' : ' ' + (mi[0] === '0' ? 'nol ' + bigToUz(mi[1]) : bigToUz(mi))));
  s = s.replace(/(\d+(?:[.,]\d+)?)\s?%/g, '$1 foiz');
  s = s.replace(/\b(\d+)\s?[–—-]\s?(\d+)\b(?!\s?-\s?[A-Za-z])/g, (m, a, b) => bigToUz(a) + 'dan ' + bigToUz(b) + 'gacha');
  s = s.replace(/\b(\d+)\s?-\s?(?:inchi|nchi|chi)\b/gi, (m, n) => ord(n));
  s = s.replace(/\b(\d+)\s?-\s?(?=[A-Za-zʻʼ'‘’])/g, (m, n) => ord(n) + ' ');
  s = s.replace(/(^|[^\d.,])(\d+)[.,](\d+)(?!\d)/g, (m, pre, a, b) => pre + frac(a, b));
  s = s.replace(/(^|[\s(])-(\d+)/g, (m, pre, n) => pre + 'minus ' + bigToUz(n));
  s = s.replace(/(\d)(ta|tadan|tasi|tani|taga)\b/g, '$1 $2');
  s = s.replace(/\d+/g, m => bigToUz(m));
  s = s.replace(/\s?[×]\s?/g, ' karra ').replace(/№/g, ' raqam ').replace(/\s?=\s?/g, ' teng ').replace(/\s+/g, ' ').trim();
  return s;
}
