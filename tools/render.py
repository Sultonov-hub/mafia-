#!/usr/bin/env python3
"""Ilovadagi barcha gaplarni oldindan ovozga aylantiradi: o'zbekcha Gapiring (m1), inglizcha Kokoro.
python3 render.py LINES.json OUT_DIR GAPIRING_EDGE_DIR KOKORO.onnx VOICES.bin [qism/jami]
O'zbekcha gap ichidagi {English} bo'laklar inglizcha ovozda o'qilib, bitta faylga ulanadi."""
import json, re, subprocess, sys, pathlib, numpy as np, onnxruntime as ort
src, out, gd, km, kv = sys.argv[1:6]; part, tot = map(int, (sys.argv[6] if len(sys.argv) > 6 else '0/1').split('/'))
from gapiring import Gapiring
from kokoro_onnx import Kokoro
SR = 24000; out = pathlib.Path(out); out.mkdir(exist_ok=True, parents=True)
g = Gapiring('edge', path=gd, threads=1)
o = ort.SessionOptions(); o.intra_op_num_threads = 1
from misaki import en as men
k = Kokoro.from_session(ort.InferenceSession(km, o, providers=['CPUExecutionProvider']), kv)

# Kokoro qo'shma unlilarni bitta belgi bilan kutadi (about = əbˈWt). Espeak belgilari (aʊ) ni bersak, "abott" bo'lib chiqadi,
# shuning uchun talaffuz misaki'dan olinadi; lug'atda yo'q so'zlar shu yerda.
OOV = {'plov': 'plˈOv', 'navruz': 'nɑvɹˈuz', 'sushi': 'sˈuʃi'}
def fb(t):
    w = t.text.lower()
    if w in OOV: return OOV[w], 4
    raise SystemExit('talaffuzi yo\'q so\'z: ' + t.text)
G2P = men.G2P(trf=False, british=False, fallback=fb)
SP = {'favourite': 'favorite', 'realise': 'realize', 'practise': 'practice', 'pyjamas': 'pajamas'}
def phon(t):
    t = re.sub(r'[A-Za-z]+', lambda m: SP.get(m[0].lower(), m[0]), t)
    p = {'use.': 'jˈuz.'}.get(t) or G2P(t)[0]; bad = [c for c in p if c not in k.tokenizer.vocab]
    if bad: raise SystemExit('notanish belgi %r: %s' % (bad, t))
    return p
def trim(a, pad=0.03):
    if not len(a): return a
    n = 240; e = np.sqrt(np.convolve(a * a, np.ones(n) / n, 'same')); i = np.where(e > 0.008)[0]
    return a[max(0, i[0] - int(pad * SR)):i[-1] + int((pad + 0.03) * SR)] if len(i) else a[:0]
def level(a, db=-19.0):
    if not len(a): return a
    v = a[np.abs(a) > 0.01]; r = np.sqrt(np.mean(v * v)) if len(v) else 1; a = a * (10 ** (db / 20) / r)
    return np.tanh(a / 0.95) * 0.95 if np.abs(a).max() > 0.95 else a
def eng(t, voice='af_heart', sp=0.95):
    t = t.strip(); t = t if t[-1] in '.!?' else t + '.'
    return level(trim(k.create(phon(t), voice=voice, speed=sp, is_phonemes=True)[0].astype(np.float32)))
def uzb(t, role, man):
    t = t.strip().replace('B2', 'bi ikki'); t = t if t[-1] in '.!?:,' else t + '.'
    if t[-1] == ':': t = t[:-1] + '.'
    lo, hi = 0.035 * len(t), 0.6 + 0.115 * len(t); best = None
    for s in range(5):
        a = trim(g.speak(t, voice='m1', role=role, manner=man, seed=s)); d = len(a) / SR; off = max(0, lo - d, d - hi)
        if best is None or off < best[0]: best = (off, a)
        if off == 0: break
    if best[0] > 0.15: print('?', round(best[0], 2), t, flush=True)
    return level(best[1])
PRAISE = ("Zo'r", 'Barakalla', 'Juda yaxshi', 'Mana', 'Aniq', 'Qoyil', "Ko'rdingizmi", 'Endi boshqa gap', 'Assalomu')
def line(x):
    if x['k'] == 'en': return eng(x['t'], 'am_michael' if x.get('v') == 'ex' else 'af_heart', 0.72 if x.get('s') else 0.95)
    if x['k'] == 'w': return eng(x['t'], sp=0.68 if x.get('s') else 0.88)
    sty = ('assistant', 'warm') if x['t'].startswith(PRAISE) else ('assistant', 'calm'); a = []
    for i, s in enumerate(re.split(r'[{}]', x['t'])):
        if not re.search(r'[A-Za-z]', s): continue
        if i % 2 == 0: s = re.sub(r'^[\s,.:;?!]+', '', s)
        a += [eng(s) if i % 2 else uzb(s[0].upper() + s[1:], *sty), np.zeros(int(0.11 * SR), np.float32)]
    return np.concatenate(a[:-1])
d = json.load(open(src))
for n, x in enumerate(d):
    f = out / (x['h'] + '.m4a')
    if n % tot != part or f.exists(): continue
    a = np.concatenate([np.zeros(int(0.04 * SR), np.float32), line(x), np.zeros(int(0.06 * SR), np.float32)])
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'aac', '-b:a', '40k' if x['k'] == 'uz' else '56k', '-movflags', '+faststart', str(f)], input=a.astype('<f4').tobytes(), check=True)
print('tayyor', flush=True)
