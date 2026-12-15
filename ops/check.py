#!/usr/bin/env python3
"""Quality gate for the static page. No dependencies.

  python3 ops/check.py          # run all checks (exit 1 on failure)
  python3 ops/check.py --fix    # also re-stamp ?v=<hash> on styles.css / script.js

Checks: anchors, local asset references, image width/height/alt, EN translation
coverage, price + contact consistency, JSON-LD validity, FAQ/JSON-LD parity,
cache-busting stamps.
"""
import hashlib, json, os, re, sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
html = open('index.html', encoding='utf-8').read()
js = open('script.js', encoding='utf-8').read()
lang_en = open('lang-en.js', encoding='utf-8').read()
errors = []
def fail(msg): errors.append(msg)

# ---- cache-busting stamps ----
def stamp(name):
    return hashlib.sha1(open(name, 'rb').read()).hexdigest()[:8]
if '--fix' in sys.argv:
    js = re.sub(r'lang-en\.js\?v=\w+', f'lang-en.js?v={stamp("lang-en.js")}', js)
    open('script.js', 'w', encoding='utf-8').write(js)
    for name in ('styles.css', 'script.js'):
        html = re.sub(rf'{re.escape(name)}\?v=\w+', f'{name}?v={stamp(name)}', html)
    open('index.html', 'w', encoding='utf-8').write(html)
if not re.search(rf'lang-en\.js\?v={stamp("lang-en.js")}', js):
    fail('lang-en.js cache stamp is stale: run python3 ops/check.py --fix')
for name in ('styles.css', 'script.js'):
    m = re.search(rf'{re.escape(name)}\?v=(\w+)', html)
    if not m or m.group(1) != stamp(name):
        fail(f'{name} cache stamp is stale: run python3 ops/check.py --fix')

# ---- parse HTML ----
class P(HTMLParser):
    def __init__(s):
        super().__init__(); s.ids = []; s.hrefs = []; s.refs = []; s.imgs = []; s.text = []; s.skip = 0; s.details = 0
    def handle_starttag(s, tag, a):
        a = dict(a)
        if tag in ('script', 'style', 'svg', 'title'): s.skip += 1
        if tag == 'details': s.details += 1
        if 'id' in a: s.ids.append(a['id'])
        if tag == 'a' and a.get('href', '').startswith('#'): s.hrefs.append(a['href'][1:])
        for k in ('src', 'href'):
            if k in a and not re.match(r'(https?:|mailto:|#|data:)', a[k]): s.refs.append(a[k])
        for k in ('srcset', 'imagesrcset'):
            if k in a:
                for part in a[k].split(','):
                    u = part.strip().split(' ')[0]
                    if u: s.refs.append(u)
        if tag == 'img': s.imgs.append(a)
    def handle_endtag(s, tag):
        if tag in ('script', 'style', 'svg', 'title'): s.skip -= 1
    def handle_data(s, d):
        if not s.skip and d.strip(): s.text.append(d.strip())
p = P(); p.feed(html)

for h in set(p.hrefs):
    if h and h not in p.ids: fail(f'anchor #{h} has no matching id')
dups = {i for i in p.ids if p.ids.count(i) > 1}
if dups: fail(f'duplicate ids: {sorted(dups)}')
for r in p.refs:
    f = r.split('?')[0]
    if not os.path.exists(f): fail(f'missing file: {r}')
for img in p.imgs:
    if 'alt' not in img: fail(f'img without alt: {img.get("src")}')
    if not (img.get('width') and img.get('height')): fail(f'img without width/height: {img.get("src")}')

# ---- EN translation coverage ----
en_block = re.search(r'const englishText = \{(.*?)\n\};', lang_en, re.S).group(1)
en_keys = set(re.findall(r"^\s+'((?:[^'\\]|\\.)*)':", en_block, re.M))
en_keys = {k.replace("\\'", "'") for k in en_keys}
same_block = re.search(r'const sameInBothLanguages = new Set\(\[(.*?)\]\);', lang_en, re.S).group(1)
same = {s.replace("\\'", "'") for s in re.findall(r"'((?:[^'\\]|\\.)*)'", same_block)}
for t in dict.fromkeys(p.text):
    if t not in en_keys and t not in same and re.search(r'[A-Za-z]{3}', t):
        fail(f'no EN translation for text: {t[:70]!r}')

# ---- price / contact / structured data ----
if not re.search(r'<strong[^>]*>RM199</strong>', html): fail('Pro price RM199 missing from pricing card')
if 'Kurang daripada RM7 sehari' not in html: fail('per-day line missing')
blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, re.S)
if not blocks: fail('JSON-LD missing')
for b in blocks:
    try:
        ld = json.loads(b)
    except Exception as e:
        fail(f'JSON-LD invalid: {e}'); continue
    nodes = ld.get('@graph', [ld])
    app = next((n for n in nodes if n.get('@type') == 'SoftwareApplication'), None)
    if not app or not any(o.get('price') == '199' and o.get('priceCurrency') == 'MYR' for o in app.get('offers', [])):
        fail('SoftwareApplication offers must include price 199 MYR')
    faq = next((n for n in nodes if n.get('@type') == 'FAQPage'), None)
    if faq and len(faq['mainEntity']) != p.details: fail(f'FAQ JSON-LD has {len(faq["mainEntity"])} items but page has {p.details}')
    org = next((n for n in nodes if n.get('@type') == 'Organization'), None)
    if org:
        digits = re.sub(r'\D', '', org['contactPoint']['telephone'])
        if f'wa.me/{digits}' not in html: fail('footer WhatsApp number differs from JSON-LD telephone')
        if org['contactPoint']['email'] not in html: fail('footer email differs from JSON-LD email')

for need in ('rel="canonical"', 'property="og:image"', 'name="twitter:card"', 'name="description"'):
    if need not in html: fail(f'head is missing {need}')

if errors:
    print('FAILED:'); [print(' -', e) for e in errors]; sys.exit(1)
print('OK: all checks passed')
