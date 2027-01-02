#!/usr/bin/env python3
"""Export products that already show enough of their own specs on the public site.

Reads the rendered catalog (read-only) and writes tools/catalog-landings.json.
Skipped on purpose: products pending verification, products without an own photo,
"see drawing / ask us" specs, and spec tables that belong to another model.
Usage: python tools/export-catalog-landings.py [--local]   (needs playwright; ORA_TEST_CHROMIUM = Chromium/Edge path)
--local reads this checkout instead of the live site, so pages can be built in the same change as the catalog.
"""
import json
import mimetypes
import os
import re
import sys
import subprocess
from functools import cache
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'tools/catalog-landings.json'
REVIEWS = json.loads((ROOT / 'tools/public-landings.json').read_text(encoding='utf-8')).get('verifiedSpecs', {})
VAGUE = re.compile(r'참조|문의|확인 ?필요|사양 확인|맞춤 ?견적|원자료|사양별 확인|주문제작 사양|제조사 자료|자료 확인|하단|별도 확인|명판|(?:용량|구성별|모델별) 확인')
BOILERPLATE = re.compile(r'출고 전 검수')
SKIP_LABELS = {'모델 코드', '제품명', '시리즈 / 품명', '모델명', '모델', '사례 코드', '공개 자료', '설계 확인'}
JS = """()=>CATALOG_ITEMS.map(it=>{const tx=resolveItemTaxonomy(it),r=it.oraPdpReview||{};return {
 code:it.code,name:it.oraName||'',series:it.series||'',sub:tx.sub||'',maker:it.oraMaker||'',capLabel:displayOraCapacityLabel(it),
 cap:it.cap||'',rope:it.rope||'',spec:it.spec||'',img:it.img||'',pending:!!it.oraPendingVerification,tables:it.oraSpecTables||[],
 imageNotice:window.oraSharedPhotoNotice?.(it)||'',
 specs:r.specs||[],tips:r.safetyTips||[],tagline:r.tagline||''}})"""

# Names whose shared series heading does not fit this exact model.
NAMES = {'DU-300': 'DUKE(듀크) 미니윈치', 'DU-500': 'DUKE(듀크) 미니윈치',
         'PCH-1000': '엔진 캡스턴 호이스트 (견인·인양 겸용)', 'PCH-2000': '엔진 캡스턴 호이스트 (견인·인양 겸용)'}

norm = lambda s: re.sub(r'[^0-9A-Z가-힣]', '', str(s).upper())
clean = lambda s: re.sub(r'\s+', ' ', str(s or '')).strip(' ·')


def own_table_rows(code, tables):
    """Only the row/column of this exact model. A table for a sibling model is ignored."""
    keys = {norm(code)}
    prefix = re.match(r'^(?:LK|DS|SY|JH)[-_](.+)', code.upper())
    if prefix:
        keys.add(norm(prefix[1]))
    out = []
    for table in tables:
        rows = [[clean(c) for c in row] for row in table if len(row) > 1]
        if len(rows) < 2:
            continue
        width, head = len(rows[0]), [norm(c) for c in rows[0]]
        cols = [i for i, c in enumerate(head) if i and c in keys]
        same = [r for r in rows[1:] if len(r) == width and norm(r[0]) in keys]
        if cols:
            out += [(r[0], r[cols[0]]) for r in rows[1:] if len(r) == width]
        elif len(same) == 1:
            out += [(rows[0][i], same[0][i]) for i in range(1, width)]
        elif width == 2 and any('모델' in r[0] and norm(r[1]) in keys for r in rows):
            out += [tuple(r) for r in rows if '모델' not in r[0]]
    return out


@cache
def sparse_assets():
    """Return tracked, unmaterialized images from a sparse checkout, never ordinary missing files."""
    try:
        saved = subprocess.run(
            ['git', '-C', str(ROOT), 'ls-files', '-t', '-z', '--', 'ora_assets/'],
            check=True, capture_output=True,
        )
    except (OSError, subprocess.CalledProcessError):
        return set()
    return {'/' + os.fsdecode(entry[2:]) for entry in saved.stdout.split(b'\0') if entry.startswith(b'S ')}


def record(item):
    code, img = item['code'], item['img']
    if not re.fullmatch(r'[A-Z0-9가-힣][A-Z0-9가-힣_.~-]{0,70}', code):
        return None
    # A few existing URLs need an explicit nameplate-check page instead of another model's data.
    reviewed = REVIEWS.get(code, {})
    if reviewed.get('nameplateOnly'):
        return {'code': code, 'sub': item['sub'], 'maker': clean(item['maker']),
                'image': '', 'cap': '', 'tips': [], **reviewed}
    if item['pending'] or not img.startswith('/ora_assets/'):
        return None
    if not (ROOT / img.lstrip('/')).is_file() and img not in sparse_assets():
        return None
    rows = [(clean(a), clean(b)) for a, b in (r[:2] for r in item['specs'] if len(r) > 1)]
    if not rows:
        rows = [(item['capLabel'].replace('용량 표기', '용량'), clean(item['cap'])), ('세부 규격' if re.search('포크|상판|테이블|하중 중심|높이|양정|거리|상승', str(item['rope'])) else '로프·규격', clean(item['rope']).replace('제조사 제원서 ', ''))]
        if not BOILERPLATE.search(item['spec']):
            pairs = [p.split(' : ', 1) for p in clean(item['spec']).split(' / ')]
            rows += pairs if all(len(p) == 2 for p in pairs) else [('주요 사양', clean(item['spec']))]
    specs, seen = [], set()
    for label, value in rows + own_table_rows(code, item['tables']):
        key = re.sub(r'\(.*?\)|\s', '', label)
        if not label or value in ('', '-', '–') or label in SKIP_LABELS or key in seen:
            continue
        if VAGUE.search(value) or VAGUE.search(label) or len(label) > 30 or len(value) > 220 or value == item['name']:
            continue
        seen.add(key)
        specs.append([label, value])
    if not reviewed.get('specs') and sum(bool(re.search(r'\d', v)) for k, v in specs if k != '제조사') < 2:
        return None
    name = clean(item['name'] or re.sub(r'^\[[^\]]+\]\s*', '', item['series']))
    if '·' in name and len(name) > 34:  # a brand-family heading, not a product name
        name = clean(item['tagline'])
    name = NAMES.get(code, name)
    cap = clean(item['cap'])
    return {'code': code, 'name': name, 'sub': item['sub'], 'maker': clean(item['maker']).replace(' 공식공급', ''), 'image': img,
            **({'imageNotice': item['imageNotice']} if item.get('imageNotice') else {}),
            'cap': '' if VAGUE.search(cap) else cap, 'tagline': clean(item['tagline']), 'specs': specs[:16],
            'tips': [clean(t) for t in item['tips'][:2]], **reviewed}


def serve_checkout(route):
    path = unquote(urlsplit(route.request.url).path).lstrip('/')
    file = (ROOT / path).resolve()
    if file.is_dir():
        file /= 'index.html'
    if not file.is_relative_to(ROOT) or not file.is_file():
        return route.fulfill(status=404, body='')
    kind = mimetypes.guess_type(file.name)[0] or 'application/octet-stream'
    route.fulfill(status=200, content_type=kind + ('; charset=utf-8' if file.suffix in ('.html', '.js', '.json') else ''), body=file.read_bytes())


def main():
    from playwright.sync_api import sync_playwright
    url = 'https://www.orawinch.co.kr/'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('ORA_TEST_CHROMIUM') or None)
        ctx = browser.new_context(service_workers='block')
        ctx.route('**/api/public/analytics/**', lambda r: r.abort())
        ctx.route('**/wcs.naver.*/**', lambda r: r.abort())
        if '--local' in sys.argv:
            ctx.route(re.compile(r'^https://www\.orawinch\.co\.kr/'), serve_checkout)
            # Hidden products are marked in the catalog itself, so the admin server is not needed.
            ctx.route('**/api/public/homepage-config*', lambda r: r.fulfill(status=200, headers={'Access-Control-Allow-Origin': '*'}, json={'ok': True}))
        page = ctx.new_page()
        page.goto(url, wait_until='domcontentloaded')
        page.wait_for_function('window.__oraCatalogRouteSettled===true', timeout=45000)
        items = page.evaluate(JS)
        browser.close()
    records = [r for r in map(record, items) if r]
    kept, bodies = {}, set()
    for r in sorted(records, key=lambda r: -len(r['specs'])):
        body = json.dumps([r['name'], r['specs']], ensure_ascii=False)
        twin = r['code'][:-7] if r['code'].endswith('-SERIES') else r['code'] + '-SERIES'
        if not r['name'] or body in bodies or (twin in kept and kept[twin].get('sub') == r.get('sub')) or json.dumps(r['specs']) in bodies:
            continue
        bodies |= {body, json.dumps(r['specs'])}
        kept[r['code']] = r
    ordered = [kept[i['code']] for i in items if i['code'] in kept]
    before = len(json.loads(OUT.read_text(encoding='utf-8'))) if OUT.exists() else 0
    if len(ordered) < before * 0.8:
        raise SystemExit(f'Only {len(ordered)} products qualify (was {before}). Nothing written.')
    OUT.write_text('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in ordered) + '\n]\n', encoding='utf-8', newline='\n')
    print(f'{len(items)} products read, {len(ordered)} have enough own specs.')


if __name__ == '__main__':
    main()
