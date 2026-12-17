#!/usr/bin/env python3
"""Generate only reviewed public product and category landings. No network I/O."""
import argparse
import html
import json
from pathlib import Path
import re
from urllib.parse import parse_qs, quote, urlencode, urlsplit

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://www.orawinch.co.kr'
MANIFEST = ROOT / 'tools/public-landings.json'
esc = lambda string: html.escape(string, quote=True)

CSS = """
:root{color:#132b44;background:#f4f7fb;font:16px/1.65 system-ui,sans-serif}
body{margin:0}main{max-width:52rem;margin:5vh auto;padding:2rem 1.5rem;background:white;border:1px solid #d6e1ec;border-radius:.75rem}
h1,h2{line-height:1.25}h1{font-size:clamp(1.8rem,5vw,2.6rem);margin:.3em 0}
.kicker{color:#365674;font-weight:650}a{color:#174570;text-underline-offset:.18em}
.primary{background:#174570;color:white;display:inline-block;border-radius:.4rem;padding:.65rem .9rem;text-decoration:none;font-weight:650}
nav a{margin-right:1em}footer{border-top:1px solid #d6e1ec;margin-top:1.5rem;padding-top:1rem}
"""

def rel_page(kind, key):
    return f'{kind}/{quote(key, safe="")}/'

def markup(kind, key, title, tag, lead, note, params, links, action_title=None):
    canonical = f'{ORIGIN}/{rel_page(kind, key)}'
    description = f'{title}. {lead}'
    schema = {'@context': 'https://schema.org', '@type': 'Product' if kind == 'product' else 'CollectionPage',
              'name': title, 'description': lead, 'url': canonical}
    if kind == 'product':
        schema.update(sku=key, category=tag)
    ld = json.dumps(schema, ensure_ascii=False).replace('<', r'\u003c')
    action = '../../?' + urlencode(params)
    nav = ''.join(f'<a href="../../{esc(path)}">{esc(label)}</a>' for path, label in links)
    action_title = action_title or ('상세 제원·도면 보기' if kind == 'product' else '이 분류의 전체 제품 보기')
    return f'''<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)} | 오라테크</title>
<meta name="description" content="{esc(description)}">
<link rel="canonical" href="{esc(canonical)}">
<meta property="og:type" content="website">
<meta property="og:title" content="{esc(title)} | 오라테크">
<meta property="og:description" content="{esc(lead)}">
<meta property="og:url" content="{esc(canonical)}">
<meta property="og:locale" content="ko_KR">
<script type="application/ld+json">{ld}</script>
<script src="../../ora-product-routing.js?v=20261214-route1" defer></script>
<style>{CSS}</style>
</head>
<body>
<main>
<nav aria-label="제품 분류"><a href="../../">오라테크</a> {nav}</nav>
<p class="kicker">{esc(tag)}{' · ' + esc(key) if kind == 'product' else ''}</p>
<h1>{esc(title)}</h1>
<p>{esc(lead)}</p>
<h2>선정 전에 확인하세요</h2>
<p>{esc(note)}</p>
<p><a class="primary" data-ora-catalog-landing href="{esc(action)}">{action_title}</a></p>
<footer>제품·견적 상담 <a href="tel:16005157">1600-5157</a></footer>
</main>
</body>
</html>
'''

def sitemap(current, products, categories):
    product_codes = {row[0] for row in products}
    category_keys = {row[0] for row in categories}
    lines = []
    for line in current.splitlines():
        if line.strip() == '</urlset>':
            for kind, keys in (('product', product_codes), ('category', category_keys)):
                lines.extend(f'  <url><loc>{ORIGIN}/{rel_page(kind, key)}</loc></url>' for key in sorted(keys))
            lines.append(line)
            continue
        loc = re.search(r'<loc>([^<]*)</loc>', line)
        if loc:
            url = urlsplit(html.unescape(loc.group(1)))
            if url.netloc == urlsplit(ORIGIN).netloc:
                if parse_qs(url.query).get('product', [''])[0].upper() in product_codes and url.path == '/':
                    continue
                if any(url.path == '/' + rel_page(kind, key)
                       for kind, keys in (('product', product_codes), ('category', category_keys)) for key in keys):
                    continue
        lines.append(line)
    return '\n'.join(lines) + '\n'

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='require committed output to match recipes')
    args = parser.parse_args()
    manifest = json.loads(MANIFEST.read_text(encoding='utf-8'))
    products, categories = manifest['products'], manifest['categories']
    codes = {row[0] for row in products}
    if len(codes) != len(products) or any(not re.fullmatch(r'[A-Z0-9가-힣][A-Z0-9가-힣_.~-]{0,70}', code) for code in codes):
        raise ValueError('unsafe or duplicate product key')
    cat_keys = {row[0]: row[1] for row in categories}
    if len(cat_keys) != len(categories) or any(not re.fullmatch(r'[a-z][a-z0-9-]{0,70}', key) for key in cat_keys):
        raise ValueError('unsafe or duplicate category key')
    product_names = {row[0]: row[1] for row in products}
    outputs = {}
    for code, title, tag, lead, note, category, *detail_label in products:
        links = [(rel_page('category', category), cat_keys[category])] if category else []
        outputs[ROOT / 'product' / code / 'index.html'] = markup('product', code, title, tag, lead, note, {'product': code}, links, *(detail_label or [None]))
    for key, filter_name, title, lead, note, picks in categories:
        links = [(rel_page('product', code), product_names[code]) for code in picks]
        outputs[ROOT / 'category' / key / 'index.html'] = markup('category', key, title, filter_name, lead, note, {'cat': filter_name}, links)
    spath = ROOT / 'sitemap.xml'
    outputs[spath] = sitemap(spath.read_text(encoding='utf-8'), products, categories)
    jpath = ROOT / 'ora-product-routing.js'
    old = jpath.read_text(encoding='utf-8')
    expr = r'/\* PUBLISHED_CODES_BEGIN \*/.*?/\* PUBLISHED_CODES_END \*/'
    replacement = '/* PUBLISHED_CODES_BEGIN */ ' + ', '.join(json.dumps(c, ensure_ascii=False) for c in sorted(codes)) + ' /* PUBLISHED_CODES_END */'
    outputs[jpath], n = re.subn(expr, lambda _: replacement, old, flags=re.S)
    if n != 1:
        raise ValueError('missing or duplicate published code marker')

    stale = []
    for path, text in outputs.items():
        if path.exists() and path.read_bytes() == text.encode('utf-8'):
            continue
        if args.check:
            stale.append(str(path.relative_to(ROOT)))
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text, encoding='utf-8')
    if stale:
        raise SystemExit('Out of date: ' + ', '.join(stale))
    print(f'Checked {len(products)} model landings and {len(categories)} category landings.')

if __name__ == '__main__':
    main()
