"""Regression tests for catalog search. Run with Python and Playwright, all traffic stubbed."""
from pathlib import Path
from urllib.parse import urlsplit
import os
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = 'https://www.orawinch.co.kr/'


def serve(route):
    req = route.request
    url = urlsplit(req.url)
    if req.method == 'GET':
        if url.path == '/api/public/homepage-config':
            return route.fulfill(json={'hiddenCodes': ['VM050'], 'deletedCodes': []})
        if url.hostname == 'www.orawinch.co.kr' and (url.path == '/' or url.path.endswith(('.js', '.json'))):
            file = (ROOT / (url.path.lstrip('/') or 'index.html')).resolve()
            if file.is_relative_to(ROOT) and file.is_file():
                return route.fulfill(path=str(file))
    return route.abort()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('ORA_TEST_CHROMIUM'))
    page = browser.new_page(service_workers='block')
    page.route('**/*', serve)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL, wait_until='domcontentloaded')
    page.wait_for_function('window.__oraCatalogRouteSettled && CATALOG_ITEMS.length > 400')
    count = page.evaluate("""() => {
        const check = (condition, label) => { if (!condition) throw new Error(label); };
        const search = (q, items = CATALOG_ITEMS) => window.oraSmartSearch(items, q);
        for (const item of CATALOG_ITEMS) {
            check(search(item.code)[0]?.code === item.code, 'code: ' + item.code);
        }
        for (const [q, code] of [
            ['LK호이스트1톤', 'LK-DA-1T'], ['lk 호이스트 1톤', 'LK-DA-1T'],
            ['수동윈치1톤', 'SY_SF'], ['1톤 수동 윈치 가격', 'SY_SF']
        ]) {
            const list = search(q);
            check(list.length === 1 && list[0].code === code, q);
            check(!search(q, []).length, 'filtered: ' + q);
            for (const flag of ['hidden', 'deleted', 'oraPendingVerification']) {
                check(!search(q, [{code, [flag]: true}]).length, flag + ': ' + q);
            }
        }
        for (const [q, synonym] of [
            ['LKHOIST', 'LK호이스트'], ['윈찌', '윈치'], ['체인블록', '체인블럭'],
            ['호이스트가격', '호이스트'], ['전선 포설 장비', '전선풀링기']
        ]) {
            const list = search(q);
            const expected = search(synonym).filter(it => !it.oraPendingVerification);
            check(list.length > 0 && list.length === expected.length &&
                  list.every((it, i) => it === expected[i]), q);
        }
        check(!search('VM050').length, 'hidden product');
        check(!search('수동윈치11톤', [{code: 'SY_SF'}]).length, 'partial query');
        check(!search('수동윈치1톤', CATALOG_ITEMS.filter(it => it.liftSafe)).length, 'lift filter');
        const assigned = {code: 'custom', searchAlias: '윈찌'};
        check(search('윈찌', [...CATALOG_ITEMS, assigned])[0] === assigned, 'admin alias');
        for (const [q, allowed] of [
            ['체인블럭 0.5톤', ['DS-DSN','V-TAL-CB','DZ-025-05']],
            ['공장용 체인 호이스트 5톤', ['LK-DA-5T','LK-DB-5T']]
        ]) {
            const list = search(q);
            check(list.length && list.every(it => allowed.includes(it.code)), q);
            check(!search(q, list.map(it => ({...it, oraPendingVerification:true}))).length, q + ' pending');
        }
        const forks = search('수동지게차');
        check(forks.length && forks.every(it => /수동/.test(it.oraName || it.name) && /포크리프트/.test(it.oraName || it.name)), 'manual only');
        const q = '사진으로 견적 문의';
        document.getElementById('catalogSearchInput').value = q;
        window.submitCatalogSearch();
        document.getElementById('catalogConsultBtn').click();
        check(document.getElementById('hqInqModel').value === q, 'consultation handoff');
        return CATALOG_ITEMS.length;
    }""")
    assert not errors, errors
    print('PASS: exact codes', count, 'and query aliases, filters and visibility')
    browser.close()
