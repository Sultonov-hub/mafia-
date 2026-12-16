#!/usr/bin/env python3
"""Builds Orion's offline Uzbek encyclopedia from a uz.wikipedia dump.

Input : uzwiki-*-pages-articles.xml.bz2 (path in argv[1])
Output: argv[2] — a gzip file of lines "key\\tTitle\\tText", sorted by key (plain ASCII),
        so the app can binary-search it on disk without loading it into memory.
        Redirects are written as "key\\t>\\tTargetTitle".
The key is the title in lower-case Latin letters and digits only (same as Orion's Brain.flat).
"""
import bz2, gzip, re, sys, xml.etree.ElementTree as ET

CYR = {'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'yo','ж':'j','з':'z','и':'i','й':'y','к':'k','л':'l','м':'m',
       'н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'x','ц':'s','ч':'ch','ш':'sh','щ':'sh','ъ':"'",
       'ы':'i','ь':'','э':'e','ю':'yu','я':'ya','ў':"o'",'қ':'q','ғ':"g'",'ҳ':'h'}
CYR_UP = {}

def to_latin(s):
    out = []
    for i, ch in enumerate(s):
        lo = ch.lower()
        if lo in CYR:
            t = CYR[lo]
            if lo == 'е' and (i == 0 or not s[i - 1].isalpha()):
                t = 'ye'
            if ch != lo and t:
                t = t[0].upper() + t[1:]
            out.append(t)
        else:
            out.append(ch)
    return ''.join(out)

def key(title):
    s = to_latin(title).lower()
    s = re.sub(r"[‘’ʻʼ`´']", '', s)
    s = re.sub(r'[^a-z0-9]+', ' ', s)
    return s.strip()

def strip_nested(s, op, cl):
    """removes every {{...}} (or other pair), nested ones included"""
    out, depth, i, n = [], 0, 0, len(s)
    lo, lc = len(op), len(cl)
    while i < n:
        if s.startswith(op, i):
            depth += 1; i += lo; continue
        if depth and s.startswith(cl, i):
            depth -= 1; i += lc; continue
        if not depth:
            out.append(s[i])
        i += 1
    return ''.join(out)

FILE_LINK = re.compile(r'\[\[(?:Fayl|File|Rasm|Tasvir|Image|Файл|Расм|Тасвир|Media)\s*:', re.I)
def strip_file_links(s):
    while True:
        m = FILE_LINK.search(s)
        if not m:
            return s
        i, depth = m.start(), 0
        j = i
        while j < len(s):
            if s.startswith('[[', j): depth += 1; j += 2; continue
            if s.startswith(']]', j):
                depth -= 1; j += 2
                if depth == 0: break
                continue
            j += 1
        s = s[:i] + s[j:]

def intro(text, limit=700):
    t = re.sub(r'<!--.*?-->', '', text, flags=re.S)
    t = re.sub(r'<ref[^>/]*/>', '', t)
    t = re.sub(r'<ref[^>]*>.*?</ref>', '', t, flags=re.S | re.I)
    t = strip_nested(t, '{{', '}}')
    t = strip_nested(t, '{|', '|}')
    t = strip_file_links(t)
    t = re.sub(r'\[\[(?:Turkum|Category|Туркум|Kategoriya)\s*:[^\]]*\]\]', '', t, flags=re.I)
    t = re.sub(r'\[\[[a-z\-]{2,12}:[^\]]*\]\]', '', t)                     # interwiki
    t = re.sub(r'\[\[([^\]|]*)\|([^\]]*)\]\]', r'\2', t)
    t = re.sub(r'\[\[([^\]]*)\]\]', r'\1', t)
    t = re.sub(r'\[https?://\S+\s+([^\]]*)\]', r'\1', t)
    t = re.sub(r'\[https?://\S+\]', '', t)
    t = re.sub(r"'{2,}", '', t)
    t = re.sub(r'<[^>]+>', '', t)
    t = t.replace('&nbsp;', ' ').replace('&ndash;', '–').replace('&mdash;', '—').replace('&amp;', '&')
    paras, cur = [], []
    for line in t.split('\n'):
        ls = line.strip()
        if ls.startswith('=='):
            break                                  # the first section heading ends the introduction
        if not ls:
            if cur: paras.append(' '.join(cur)); cur = []
            continue
        if ls[0] in '*#:;|!{}_' or ls.startswith('__'):
            if cur: paras.append(' '.join(cur)); cur = []
            continue
        cur.append(ls)
    if cur: paras.append(' '.join(cur))
    out = ''
    HAT = re.compile(r"(Bu maqola[^.]{0,200}?haqida(?:dir)?\.|[^.]{0,120}boshqa ma['ʻʼ‘’]?nolari(?: uchun)?[^.]{0,160}\.|[^.]{0,80}mana bu sahifaga o['ʻʼ‘’]?ting\.|Asosiy maqola:[^.]*\.)", re.I)
    for p in paras:
        p = HAT.sub('', p)
        p = re.sub(r'\(\s*[,;:\s\u00a0\u2009]*\)', '', p)
        p = re.sub(r'\(\s*[,;:][\s\u00a0\u2009]*', '(', p)
        p = re.sub(r'[\s\u00a0\u2009]*[,;][\s\u00a0\u2009]*\)', ')', p)
        p = re.sub(r'\s+([,.;:])', r'\1', p)
        p = re.sub(r'\s{2,}', ' ', p).strip()
        if len(p) < 25:
            continue
        out = (out + ' ' + p).strip()
        if len(out) >= limit:
            break
    if len(out) > limit:
        cut = out[:limit]
        dot = max(cut.rfind('. '), cut.rfind('! '), cut.rfind('? '))
        out = cut[:dot + 1] if dot > 120 else cut.rsplit(' ', 1)[0] + '…'
    return to_latin(out).replace('\t', ' ')

DISAMBIG = re.compile(r"\{\{\s*(?:ko['ʻ‘’]?p\s*ma['ʻ‘’]?noli|disambig|неоднозначность|многозначность)", re.I)

def main(src, dst):
    rows = {}
    redirects = []
    n = kept = 0
    ns_tag = None
    for ev, el in ET.iterparse(bz2.open(src, 'rb'), events=('end',)):
        tag = el.tag.rsplit('}', 1)[-1]
        if tag != 'page':
            continue
        n += 1
        g = lambda name: next((c for c in el.iter() if c.tag.rsplit('}', 1)[-1] == name), None)
        ns = g('ns'); title = g('title'); red = g('redirect'); text = g('text')
        if ns is not None and ns.text == '0' and title is not None and title.text:
            ttl = to_latin(title.text)
            k = key(ttl)
            if k:
                if red is not None and red.get('title'):
                    redirects.append((k, to_latin(red.get('title'))))
                elif text is not None and text.text and not DISAMBIG.search(text.text):
                    body = intro(text.text)
                    if len(body) >= 60 and (k not in rows or len(body) > len(rows[k][1])):
                        rows[k] = (ttl, body); kept += 1
        el.clear()
        if n % 50000 == 0:
            print(n, 'pages,', kept, 'articles', file=sys.stderr, flush=True)
    lines = [(k, v[0] + '\t' + v[1]) for k, v in rows.items()]
    for k, target in redirects:
        if k not in rows and key(target) in rows:
            lines.append((k, '>\t' + target))
    lines.sort(key=lambda x: x[0])
    seen = set()
    with gzip.open(dst, 'wt', encoding='utf-8', compresslevel=9) as f:
        for k, v in lines:
            if k in seen: continue
            seen.add(k)
            f.write(k + '\t' + v.replace('\n', ' ') + '\n')
    print('done:', len(rows), 'articles,', len(seen) - len(rows), 'redirects', file=sys.stderr)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
