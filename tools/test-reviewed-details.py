"""Exercise catalog details and field inquiries with all outbound traffic blocked."""
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
import re

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    b = pw.chromium.launch()
    p = b.new_page(service_workers='block')
    es = []
    p.on('pageerror', lambda e: es.append(str(e)[:160]))

    def route(r):
        req = r.request
        u = urlsplit(req.url)
        if req.method != 'GET':
            return r.abort()
        if u.path == '/api/public/homepage-config':
            return r.fulfill(json={'detailPageConfig': {'globalMode': 'detail_html'}})
        if u.hostname == 'www.orawinch.co.kr' and (u.path == '/' or u.path.endswith(('.js', '.json'))):
            file = (root / (u.path.lstrip('/') or 'index.html')).resolve()
            if file.is_relative_to(root) and file.is_file():
                return r.fulfill(path=str(file))
        return r.abort()
    p.route('**/*', route)
    p.goto('https://www.orawinch.co.kr/', wait_until='domcontentloaded')
    p.wait_for_function('window.__oraCatalogRouteSettled && CATALOG_ITEMS.length>400')
    qs = [
        '무전원 실내 수직 인양 200kg',
        '무전원 실내 수직 인양 1200kg',
        '무전원 수직 인양 1톤',
        '배낭 500kg 견인',
        '산림 35도 비탈길에서 1.2톤 통나무를 무전원으로 80m 끌어야 합니다',
        '220V 800kg 수직 인양',
        '공장 1300kg 수직 인양',
        '실내 5톤 수직 인양',
        '차량 5톤 수직 인양',
        '3.5톤 수직 인양',
    ]
    print('loaded', p.evaluate('[CATALOG_ITEMS.length,window.__ORA_DETAIL_PAGE_CONFIG.globalMode, window.__ORA_DETAIL_PAGE_MANIFEST.version]'), flush=True)
    setup = p.evaluate(r"""questions => {
        const out = {};
        // The browser has no access to third parties or analytics.
        window.trackOraEvent = window.openModalById = window.__oraWriteProductRoute = () => {};
        out.unsafe = questions.map(q => buildSmartFieldEngineerFallback(q).codes).filter(x => x.length);
        const byId = id => document.getElementById(id);
        out.calc = [[200,90,1], [5000,0,1], [10,0,1], [400,30,2]].map(([w, s, n]) => {
            byId('phyWeight').value = w;
            byId('phySlope').value = s;
            byId('phyPulley').value = n;
            calcFieldPhysics();
            return [byId('phyCatalogMatchBtn').disabled, byId('phyResultBox').textContent.slice(0,22)];
        });
        const all = {};
        const body = byId('pdpModalBody');
        const list = selector => [...body.querySelectorAll(selector)];
        const normalize = el => el.textContent.trim().replace(/\s+/g, ' ');
        for (const i of CATALOG_ITEMS) {
            try {
                body.replaceChildren();
                renderEnhancedProductDetailModal(i.code, {fromUrl: true});
                all[i.code] = {
                    cap: i.cap, rope: i.rope, lift: i.liftSafe, txt: normalize(body),
                    k: list('.pdp-ed-kpi-cell').map(normalize),
                    badges: list('.pdp-app-chip').map(normalize),
                    sub: i.oraSubModels?.length || 0,
                    frame: body.querySelector('#pdpRichDetailFrame')?.src || '',
                    links: list('a').map(a => a.href)
                };
            } catch (err) {
                all[i.code] = {error: String(err)};
            }
        }
        return {out, all};
    }""", qs)
    b.close()

x = setup['all']
stat = setup['out']
print(stat, len(x), 'errors', es[:4], flush=True)
errs = [(c, i['error']) for c, i in x.items() if 'error' in i]
assert not errs and (not es) and (len(x) > 700), errs[:5]
assert not stat['unsafe'] and [a[0] for a in stat['calc']] == [True, True, False, True]
for c, i in x.items():
    if c.startswith('GXR-'):
        assert not i['lift'] and '수직 인양 가능' not in i['txt'] and ('수평 견인' in i['txt']), c
    if c in ['KIO-80', 'KIO-160', 'KIO-200', 'KIO-230', 'KIO-300', 'KIO-500', 'NS-300M', 'JCPT-1008HD', 'SYC-516', 'EDYC-1530', 'DV-15000']:
        assert not i['frame'] and 'KIO-490' not in i['txt'], c
    assert not re.search('제조사 (I빔 / H빔|중량물 스내치|중량물 이설|DC 12V/24V 차량|산업·선박·특장차)', str(i['k'])), c
    assert not any(('detail048.html' in a and any(('product_no=' + str(n) + '&' in a for n in [1306, 1310, 1389, 1390, 1411, 1424, 1441])) for a in i['links'])), c
assert '고층 건축 자재 양중' not in str(x['CABLEPULLER']['badges'])
assert '2.5톤' not in x['JH-2.0TWO']['cap']
assert x['SYT-1-4']['sub'] == 19
assert x['SL']['lift'] is False and '50kg' not in x['SL']['cap']
assert '600·500·400·300' in x['TC-600']['cap']
assert '하중 중심 600 mm' in x['PS16L']['cap']
assert 'Ø6 mm × 60 m' in x['CWG-10077']['rope']
assert '주파수' in x['CWG-30375']['txt'] or '사양 확인' in x['CWG-30375']['txt']
assert all(('verified/' in x[c]['frame'] for c in ['HD-80A', 'DF-SERIES-SY', 'SY-SERIES', 'EPT-15Q', 'PRS-200', 'JH-PT-20H', 'JH-PT-20H-1390', 'PT-20H', 'T-60N', 'PPE-200']))
print('PASS', flush=True)
