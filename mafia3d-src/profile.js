// Player profile: generated ID, name, avatar photo, points and 15 levels (Student -> Mafia Boss).
export const LEVELS = ['Student', 'Shogird', 'Kuzatuvchi', 'Tergovchi', 'Detektiv', 'Leytenant', 'Kapitan', 'Mayor', 'Polkovnik', 'Strateg', 'Ustoz', 'Afsona', 'Don', 'Choʻqintirgan ota', 'Mafia Boss'];
export const THRESH = [0, 2, 5, 9, 14, 20, 27, 35, 44, 54, 65, 77, 90, 104, 120];
const KEY = 'mafia3d_profile';
const r1 = x => Math.round(x * 10) / 10;

function newId() {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = '';
  for (let i = 0; i < 6; i++) s += a[Math.floor(Math.random() * a.length)];
  return 'QMG-' + s;
}
export function loadProfile() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { }
  if (!p || !p.id) p = { id: newId(), name: '', avatar: '', points: 0, wins: 0, losses: 0, games: 0, best: 0 };
  saveProfile(p);
  return p;
}
export function saveProfile(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { } }
export function levelOf(points) { let l = 0; for (let i = 0; i < THRESH.length; i++) if (points >= THRESH[i]) l = i; return l; }
export function progress(points) {
  const l = levelOf(points); if (l >= THRESH.length - 1) return { l, pct: 100, next: null };
  const a = THRESH[l], b = THRESH[l + 1];
  return { l, pct: Math.round((points - a) / (b - a) * 100), next: b };
}
// win: +1.0..+2.0, loss: -0.1..-0.5 (never below zero)
export function award(p, win, alive) {
  const before = levelOf(p.points);
  let d;
  if (win) d = r1(Math.min(2, 1 + (alive ? 0.5 : 0) + Math.random() * 0.5));
  else d = -r1(Math.min(0.5, Math.max(0.1, 0.1 + (alive ? 0 : 0.2) + Math.random() * 0.2)));
  p.points = r1(Math.max(0, p.points + d));
  p.games++; if (win) p.wins++; else p.losses++;
  p.best = Math.max(p.best || 0, levelOf(p.points));
  saveProfile(p);
  return { d, before, after: levelOf(p.points) };
}
export function resizeImage(file, cb) {
  const fr = new FileReader();
  fr.onload = () => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const x = c.getContext('2d'); const m = Math.min(img.width, img.height);
      x.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, 256, 256);
      cb(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => cb(null);
    img.src = fr.result;
  };
  fr.onerror = () => cb(null);
  fr.readAsDataURL(file);
}
