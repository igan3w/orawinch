#!/usr/bin/env python3
"""Exercise the real static entry points with outbound traffic blocked or stubbed."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]

class PublicPages(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)
    def log_message(self, *_):
        pass
    def send_error(self, code, message=None, explain=None):
        if code != 404:
            return super().send_error(code, message, explain)
        data = (ROOT / "404.html").read_bytes()
        self.send_response(404)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

with ThreadingHTTPServer(('127.0.0.1', 0), PublicPages) as server:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = 'http://127.0.0.1:' + str(server.server_port)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('ORA_TEST_CHROMIUM', '/usr/bin/chromium'))
        ctx = browser.new_context(service_workers='block')
        def gate(route):
            url = route.request.url
            method = route.request.method
            if method not in ('GET','HEAD') or not url.startswith(base + '/'):
                if method == 'GET' and '/api/public/homepage-config' in url:
                    route.fulfill(json={'hiddenCodes': [], 'deletedCodes': []})
                elif method == 'GET' and '/api/public/tracking-config' in url:
                    route.fulfill(json={})
                else:
                    route.abort()
            else:
                route.continue_()
        ctx.route('**/*', gate)
        page = ctx.new_page()
        page.goto(base + '/#product=PCW-5000', wait_until='domcontentloaded')
        page.wait_for_function("document.querySelector('#pdpModal')?.dataset.productCode === 'PCW-5000' && document.querySelector('#pdpModal').style.display === 'flex'")
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("document.querySelector('#pdpModal')?.dataset.productCode === 'PCW-5000' && document.querySelector('#pdpModal').style.display === 'flex'")
        assert page.url.endswith('#product=PCW-5000')
        page.goto(base + '/?product=PCW-5000HS&utm_source=mock#section', wait_until='domcontentloaded')
        page.wait_for_function("document.querySelector('#pdpModal')?.dataset.productCode === 'PCW-5000HS' && document.querySelector('#pdpModal').style.display === 'flex'")
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function("document.querySelector('#pdpModal')?.dataset.productCode === 'PCW-5000HS' && document.querySelector('#pdpModal').style.display === 'flex'")
        assert page.url.endswith('/?product=PCW-5000HS&utm_source=mock#section')
        # User closed a direct-entry modal: attribution and starting anchor are retained.
        page.evaluate("closeModalById('pdpModal')")
        assert page.url.endswith('/?utm_source=mock#section'), page.url

        page.goto(base + '/?model=PCW-5000', wait_until='domcontentloaded')
        page.wait_for_function("document.querySelector('#pdpModal')?.dataset.productCode === 'PCW-5000'")
        page.evaluate("location.hash = 'product=PCW-5000HS'")
        page.wait_for_function("document.querySelector('#pdpModal')?.dataset.productCode === 'PCW-5000HS'")
        page.go_back()
        page.wait_for_function("document.querySelector('#pdpModal')?.dataset.productCode === 'PCW-5000'")
        page.goto(base + '/?product=NONEXISTENT-QA-000', wait_until='domcontentloaded')
        page.wait_for_function("window.__oraCatalogRouteSettled")
        assert not page.locator('#pdpModal').is_visible()
        assert 'NONEXISTENT' in page.url

        # Reproduce the manual opening entry using an actual catalog control.
        page.goto(base + '/?utm_source=mock#sec-catalog', wait_until='domcontentloaded')
        page.wait_for_function("window.__oraCatalogRouteSettled")
        card = page.locator('#catalogContainer .prod-card').filter(has_text='PCW-5000').first
        button = card.get_by_role('button', name='상세·도면 보기')
        if not button.count():
            allp = page.locator('#catalogContainer').get_by_role('button', name='상세·도면 보기')
            allp.first.click()
        else:
            button.click()
        page.wait_for_function("document.querySelector('#pdpModal')?.style.display === 'flex'")
        assert 'utm_source=mock#product=' in page.url
        page.evaluate("closeModalById('pdpModal')")
        page.wait_for_url(base + '/?utm_source=mock#sec-catalog')

        # Static model identity is present in the raw HTTP response and in JS-off UX.
        raw = ctx.request.get(base + '/product/PU-200B/')
        assert raw.status == 200
        assert '<h1>종혁 PU-200B</h1>' in raw.text()
        assert 'https://www.orawinch.co.kr/product/PU-200B/' in raw.text()
        raw404 = ctx.request.get(base + '/product/NONEXISTENT-QA-000/')
        assert raw404.status == 404
        assert 'noindex, follow' in raw404.text() and 'http-equiv' not in raw404.text()
        page.goto(base + '/product/PU-200B/?utm_source=mock', wait_until='domcontentloaded')
        page.get_by_role('link', name='상세 제원·도면 보기').click()
        page.wait_for_function("document.querySelector('#pdpModal')?.dataset.productCode === 'PU-200B' && document.querySelector('#pdpModal').style.display === 'flex'")
        assert 'utm_source=mock' in page.url
        category = ctx.request.get(base + '/category/electric-winches/')
        assert category.status == 200 and '<h1>전동윈치 제품 분류</h1>' in category.text()
        browser.close()
    server.shutdown()

print(json.dumps({'hashOpenReload': True, 'queryOpenReload': True, 'dialogCloseReturn': True, 'historyBack': True, 'unknownModelNoSubstitute': True, 'staticProductAndCategory200': True, 'unknownPath404': True, 'attributionRelay': True, 'outboundTrafficBlocked': True}))
