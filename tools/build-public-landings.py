#!/usr/bin/env python3
"""Generate public product and category landings. No network I/O.

public-landings.json   hand-written copy (takes precedence)
catalog-landings.json  products whose own specs are already public (tools/export-catalog-landings.py)
"""
import argparse
import html
import json
from pathlib import Path
import re
from urllib.parse import parse_qs, quote, urlencode, urlsplit

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://www.orawinch.co.kr'
MANIFEST = ROOT / 'tools/public-landings.json'
CATALOG = ROOT / 'tools/catalog-landings.json'
# Reachable by direct URL but deliberately kept out of the sitemap and share links.
UNLISTED = {'DU-250', 'GG-200AC-W'}
# Older pages kept on purpose although the products are hidden.
KEEP = {'FJ-CB-05T', 'FJ-CB-10T', 'VM050'}
esc = lambda string: html.escape(string, quote=True)

CSS = """
:root{color:#132b44;background:#f4f7fb;font:16px/1.65 system-ui,sans-serif}
body{margin:0}main{max-width:52rem;margin:5vh auto;padding:2rem 1.5rem;background:white;border:1px solid #d6e1ec;border-radius:.75rem}
h1,h2{line-height:1.25}h1{font-size:clamp(1.8rem,5vw,2.6rem);margin:.3em 0}
.kicker{color:#365674;font-weight:650}a{color:#174570;text-underline-offset:.18em}
.primary{background:#174570;color:white;display:inline-block;border-radius:.4rem;padding:.65rem .9rem;text-decoration:none;font-weight:650}
figure{margin:1.2rem 0;text-align:center}figure img{max-width:100%;max-height:22rem;object-fit:contain}
.scroll{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:.95rem}th,td{border:1px solid #d6e1ec;padding:.5rem .65rem;text-align:left;vertical-align:top}
th{background:#f4f7fb}.specs th{width:34%}.call{display:inline-block;margin-left:.8rem;font-weight:650}li{margin:.3rem 0}
nav a{margin-right:1em}footer{border-top:1px solid #d6e1ec;margin-top:1.5rem;padding-top:1rem}
"""

def rel_page(kind, key):
    return f'{kind}/{quote(key, safe="")}/'

def spec_table(specs):
    rows = ''.join(f'<tr><th scope="row">{esc(k)}</th><td>{esc(v)}</td></tr>' for k, v in specs)
    return f'<h2>제원</h2>\n<div class="scroll"><table class="specs">{rows}</table></div>\n'

def model_table(records):
    rows = ''.join(f'<tr><td><a href="../../{esc(rel_page("product", r["code"]))}">{esc(r["title"])}</a></td>'
                   f'<td>{esc(r["cap"] or "상세 페이지 참고")}</td><td>{esc(r["maker"] or "-")}</td></tr>' for r in records)
    return ('<h2>모델별 비교</h2>\n<div class="scroll"><table><thead><tr><th>모델</th><th>용량·하중</th><th>제조사·공급</th></tr></thead>'
            f'<tbody>{rows}</tbody></table></div>\n')

def markup(kind, key, title, tag, lead, note, params, links, action_title=None, image='', specs=(), maker='', body='', related=(), image_notice=''):
    canonical = f'{ORIGIN}/{rel_page(kind, key)}'
    description = f'{title}. {lead}'
    schema = {'@context': 'https://schema.org', '@type': 'Product' if kind == 'product' else 'CollectionPage',
              'name': title, 'description': lead, 'url': canonical}
    if kind == 'product':
        schema.update(sku=key, category=tag)
        if image:
            schema['image'] = ORIGIN + quote(image)
        if maker:
            schema['brand'] = {'@type': 'Brand', 'name': maker}
        if specs:
            schema['additionalProperty'] = [{'@type': 'PropertyValue', 'name': k, 'value': v} for k, v in specs]
    ld = json.dumps(schema, ensure_ascii=False).replace('<', r'\u003c')
    action = '../../?' + urlencode(params)
    og_image = f'<meta property="og:image" content="{esc(ORIGIN + quote(image))}">\n' if image else ''
    alt, caption, share_description = title, '', lead
    if image and image_notice:
        alt = f'{key} · {image_notice}'
        caption = f'<figcaption>{esc(image_notice)}</figcaption>'
        og_image += f'<meta property="og:image:alt" content="{esc(alt)}">\n'
        share_description = f'{image_notice}. {lead}'
    figure = f'<figure><img src="../..{esc(quote(image))}" alt="{esc(alt)}" decoding="async">{caption}</figure>\n' if image else ''
    table = spec_table(specs) if specs else ''
    others = ('<h2>같은 분류의 다른 제품</h2>\n<ul>' + ''.join(
        f'<li><a href="../../{esc(rel_page("product", r["code"]))}">{esc(r["title"])}</a></li>' for r in related) + '</ul>\n') if related else ''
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
<meta property="og:description" content="{esc(share_description)}">
<meta property="og:url" content="{esc(canonical)}">
<meta property="og:locale" content="ko_KR">
{og_image}<script type="application/ld+json">{ld}</script>
<script src="../../ora-product-routing.js?v=20261224-pages1" defer></script>
<style>{CSS}</style>
</head>
<body>
<main>
<nav aria-label="제품 분류"><a href="../../">오라테크</a> {nav}</nav>
<p class="kicker">{esc(tag)}{' · ' + esc(key) if kind == 'product' else ''}</p>
<h1>{esc(title)}</h1>
{figure}<p>{esc(lead)}</p>
{table}{body}<h2>선정 전에 확인하세요</h2>
<p>{esc(note)}</p>
<p><a class="primary" data-ora-catalog-landing href="{esc(action)}">{action_title}</a><a class="call" href="tel:16005157">전화 상담 1600-5157</a></p>
{others}<footer>제품·견적 상담 <a href="tel:16005157">1600-5157</a></footer>
</main>
</body>
</html>
'''

def sitemap(current, product_codes, category_keys):
    """Keep the home entry, list real pages only. /?product= URLs resolve to these pages or to home."""
    home = next(line for line in current.splitlines() if f'<loc>{ORIGIN}/</loc>' in line)
    lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', home,
             f'  <url><loc>{ORIGIN}/category/</loc></url>']
    for kind, keys in (('category', category_keys), ('product', product_codes)):
        lines.extend(f'  <url><loc>{ORIGIN}/{rel_page(kind, key)}</loc></url>' for key in sorted(keys))
    return '\n'.join(lines + ['</urlset>']) + '\n'

def display_title(record):
    """Model code first, unless the name already carries it or the code is only an internal id."""
    squash = lambda s: re.sub(r'[^0-9A-Z가-힣]', '', s.upper())
    code, name, cap = record['code'], record['name'], record['cap']
    bare = re.sub(r'^(?:LK|DS|SY)[-_]', '', code)
    own = squash(bare) in squash(name) or '_' in code or not re.search(r'\d', code)
    title = name if own else f'{code} {name}'
    size = re.sub(r'\s*\(.*?\)', '', cap)
    if re.search(r'\d', size) and len(size) <= 16 and squash(size) not in squash(title):
        title += ' ' + size
    return title

def lead_for(record, category):
    facts = [f'{k} {v}' for k, v in record['specs'] if re.search(r'\d', v) and len(v) <= 45 and len(k) > 1 and k != '주요 사양'][:4]
    head = f"{record['maker']} " if record['maker'] else ''
    intro = record['tagline'] or f'{head}{category} 제품입니다'
    return f"{intro.rstrip('.')}. {' · '.join(facts)}".strip()

def source_link(record):
    url = record.get('source')
    if not url:
        return ''
    if urlsplit(url).scheme != 'https':
        raise ValueError('expected HTTPS manufacturer reference')
    return f'<p><a href="{esc(url)}" target="_blank" rel="noopener noreferrer">제조사 자료 보기 ↗</a></p>\n'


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
    records = json.loads(CATALOG.read_text(encoding='utf-8'))
    # Use the same reviewed data for the page, related titles, categories and JSON-LD.
    reviews = manifest.get('verifiedSpecs', {})
    for record in records:
        record.update(reviews.get(record['code'], {}))
    groups = manifest['catalogCategories']  # key, menu name, heading, lead, note, catalog groups
    group_of = {sub: row for row in groups for sub in row[5]}
    by_code = {r['code']: r for r in records}
    for r in records:
        r['title'] = product_names.get(r['code']) or display_title(r)
    titles = [r['title'] for r in records]
    for r in records:
        if titles.count(r['title']) > 1 and r['code'] not in product_names:
            r['title'] += f" ({r['code']})"
    members = {row[0]: [r for r in records if r['sub'] in row[5]] for row in groups}
    outputs = {}
    for code, title, tag, lead, note, category, *detail_label in products:
        links = [(rel_page('category', category), group_of[cat_keys[category]][1] if cat_keys[category] in group_of else cat_keys[category])] if category else []
        r = by_code.get(code) or reviews.get(code, {})
        outputs[ROOT / 'product' / code / 'index.html'] = markup(
            'product', code, title, tag, lead, note, {'product': code}, links, *(detail_label or [None]),
            image=r.get('image', ''), specs=r.get('specs', ()), maker=r.get('maker', ''), body=source_link(r),
            image_notice=r.get('imageNotice', ''))
    for r in records:
        if r['code'] in codes:
            continue
        group = group_of.get(r['sub'])
        links = [(rel_page('category', group[0]), group[1])] if group else []
        peers = members[group[0]] if group else []
        at = next((i for i, p in enumerate(peers) if p is r), 0)
        related = [p for p in (peers[at + 1:] + peers[:at])[:6]]
        note = ' '.join(r['tips']) or (group[4] if group else manifest['defaultNote'])
        outputs[ROOT / 'product' / r['code'] / 'index.html'] = markup(
            'product', r['code'], r['title'], group[1] if group else r['sub'], lead_for(r, group[1] if group else r['sub']), note,
            {'product': r['code']}, links, image=r['image'], specs=r['specs'], maker=r['maker'], body=source_link(r), related=related,
            image_notice=r.get('imageNotice', ''))
    for key, filter_name, title, lead, note, picks in categories:
        links = [(rel_page('product', code), product_names[code]) for code in picks]
        outputs[ROOT / 'category' / key / 'index.html'] = markup('category', key, title, filter_name, lead, note, {'cat': filter_name}, links,
                                                               body=model_table(members[key]) if members.get(key) else '')
    for key, name, title, lead, note, subs in groups:
        if key not in cat_keys and members[key]:
            outputs[ROOT / 'category' / key / 'index.html'] = markup(
                'category', key, title, name, lead, note, {'cat': subs[0]}, [('category/', '전체 분류')], body=model_table(members[key]))
    all_keys = set(cat_keys) | {row[0] for row in groups if members[row[0]]}
    index = markup('category', '', '제품 분류별 안내', '전체 분류', '윈치·호이스트·수동 하역 제품·유압 장비를 분류별로 모았습니다. 모델별 용량과 제원을 비교할 수 있습니다.',
                   manifest['defaultNote'], {}, [], '전체 제품 검색하기',
                   body='<h2>분류</h2>\n<ul>' + ''.join(
                       f'<li><a href="{esc(row[0])}/">{esc(row[1])}</a> ({len(members[row[0]])}종)</li>' for row in groups if members[row[0]]) + '</ul>\n')
    outputs[ROOT / 'category' / 'index.html'] = index.replace('../../', '../').replace(f'{ORIGIN}/category//', f'{ORIGIN}/category/')
    codes = (codes | set(by_code)) - UNLISTED
    spath = ROOT / 'sitemap.xml'
    outputs[spath] = sitemap(spath.read_text(encoding='utf-8'), codes, all_keys)
    jpath = ROOT / 'ora-product-routing.js'
    old = jpath.read_text(encoding='utf-8')
    expr = r'/\* PUBLISHED_CODES_BEGIN \*/.*?/\* PUBLISHED_CODES_END \*/'
    replacement = '/* PUBLISHED_CODES_BEGIN */ ' + ', '.join(json.dumps(c, ensure_ascii=False) for c in sorted(codes)) + ' /* PUBLISHED_CODES_END */'
    outputs[jpath], n = re.subn(expr, lambda _: replacement, old, flags=re.S)
    if n != 1:
        raise ValueError('missing or duplicate published code marker')

    stale = []
    for path, text in outputs.items():
        if path.exists() and path.read_text(encoding='utf-8') == text:
            continue
        if args.check:
            stale.append(str(path.relative_to(ROOT)))
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text, encoding='utf-8', newline='\n')
    # Pages of products that were hidden, deleted or lost their specs.
    for path in (ROOT / 'product').glob('*/index.html'):
        if path in outputs or path.parent.name in KEEP or 'data-ora-catalog-landing' not in path.read_text(encoding='utf-8'):
            continue
        if args.check:
            stale.append(f'{path.relative_to(ROOT)} (no longer listed)')
        else:
            path.unlink()
            path.parent.rmdir()
            print('Removed', path.parent.name)
    if stale:
        raise SystemExit('Out of date: ' + ', '.join(stale))
    print(f'Checked {len(codes)} listed model landings and {len(all_keys)} category landings.')

if __name__ == '__main__':
    main()
