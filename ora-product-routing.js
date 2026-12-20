/* 오라테크 공개 상품 주소: 새 창, 새로고침, 뒤로 가기의 동일 모델 보장 (P2 canonical · 네이버/카카오 광고 파라미터 보존) */
(function (root, make) {
  const api = make();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (!root) return;
  root.OraProductRouting = api;
  function syncCanonical() {
    if (!/^\/(?:orawinch\/)?(?:index\.html)?$/.test(root.location.pathname)) return;
    const code = api.productKey(root.location.href);
    const canonical = (code && api.canonicalForCode(code, 'https://www.orawinch.co.kr/')) || 'https://www.orawinch.co.kr/';
    const canonicalEl = root.document.querySelector('link[rel="canonical"]');
    const ogUrl = root.document.querySelector('meta[property="og:url"]');
    if (canonicalEl && canonicalEl.href !== canonical) canonicalEl.href = canonical;
    if (ogUrl && ogUrl.content !== canonical) ogUrl.content = canonical;
  }
  root.document.addEventListener('DOMContentLoaded', function () {
    root.document.querySelectorAll('[data-ora-catalog-landing]').forEach(function (link) {
      const base = new URL(link.href);
      const current = new URL(root.location.href);
      current.searchParams.forEach(function (value, key) {
        if (!/^(?:product|model|cat)$/i.test(key) && !base.searchParams.has(key)) base.searchParams.append(key, value);
      });
      link.href = base.toString();
    });
    syncCanonical();
  });
  root.addEventListener('hashchange', syncCanonical);
  root.addEventListener('popstate', syncCanonical);
})(typeof window === 'undefined' ? null : window, function () {
  'use strict';
  // Synced by tools/build-public-landings.py from public-landings.json.
  const publishedCodes = new Set([
    /* PUBLISHED_CODES_BEGIN */ "CP-500", "DU-250", "DU-300A", "DU-500K", "DU-시리즈", "DV-15000", "DV-9000", "GG-200AC", "GG-200AC-W", "PCW-3000LI", "PCW-5000", "PCW-5000HS", "PU-200B", "Y2-SERIES" /* PUBLISHED_CODES_END */
  ]);
  const isRoutingKey = key => /^(?:product|model)$/i.test(key);
  const clean = value => {
    const code = String(value || '').trim();
    return code.length <= 100 && !/^\/|\/$|(?:^|\/)\.{1,2}(?:\/|$)|[\\?#&\x00-\x1f\x7f]/.test(code) ? code : '';
  };
  const value = params => {
    for (const [key, val] of params) if (/^product$/i.test(key) && clean(val)) return clean(val);
    for (const [key, val] of params) if (/^model$/i.test(key) && clean(val)) return clean(val);
    return '';
  };
  function hashParams(url) {
    return /^#(?:product|model)=/i.test(url.hash) ? new URLSearchParams(url.hash.slice(1)) : null;
  }
  function productKey(href) {
    const url = new URL(href);
    const pathMatch = url.pathname.match(/^\/(?:orawinch\/)?product\/([^/]+)\/?$/i);
    if (pathMatch) {
      try { return clean(decodeURIComponent(pathMatch[1])); } catch (_) { return ''; }
    }
    return value(hashParams(url) || new URLSearchParams()) || value(url.searchParams);
  }
  function savedHome(href) {
    const u = new URL(href);
    if (u.hostname === 'oratech-manager.onrender.com') return new URL('https://www.orawinch.co.kr/');
    const path = /^\/orawinch(?:\/|$)/i.test(u.pathname) && /\.github\.io$/i.test(u.hostname) ? '/orawinch/' : '/';
    return new URL(path, u.origin + '/');
  }
  function withoutProduct(href) {
    const u = new URL(href);
    for (const key of new Set(u.searchParams.keys())) if (isRoutingKey(key)) u.searchParams.delete(key);
    const frag = hashParams(u);
    if (frag) {
      for (const key of new Set(frag.keys())) if (isRoutingKey(key)) frag.delete(key);
      u.hash = frag.toString();
    }
    return u;
  }
  function withProduct(href, code) {
    const u = new URL(href);
    const c = clean(code);
    if (!c) return u;
    const frag = hashParams(u) || new URLSearchParams();
    for (const key of new Set(frag.keys())) if (isRoutingKey(key)) frag.delete(key);
    u.hash = new URLSearchParams([['product', c], ...frag]).toString();
    return u;
  }
  function canonicalForCode(code, siteHref) {
    const c = clean(code).toUpperCase();
    if (!publishedCodes.has(c)) return '';
    return new URL('product/' + encodeURIComponent(c) + '/', savedHome(siteHref)).toString();
  }
  function shareUrl(href, code) {
    const u = new URL(href);
    if (!/^https?:$/.test(u.protocol)) return withProduct(u.href, code).toString();
    return canonicalForCode(code, href) || withProduct(savedHome(href).href, code).toString();
  }
  return { productKey, withoutProduct, withProduct, canonicalForCode, shareUrl };
});
