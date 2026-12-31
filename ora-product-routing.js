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
  // 제품별 페이지로 들어온 손님의 검색 유입 경로를 홈 화면 집계(ora_ad_attribution)로 넘긴다.
  function keepFirstReferrer() {
    if (!root.document.querySelector('[data-ora-catalog-landing]')) return;
    try {
      const key = 'ora_ad_attribution';
      const saved = JSON.parse(root.sessionStorage.getItem(key) || '{}');
      const from = root.document.referrer;
      if (saved.landingUrl || (from && new URL(from).origin === root.location.origin)) return;
      saved.referrer = from || '';
      saved.landingUrl = root.location.href;
      root.sessionStorage.setItem(key, JSON.stringify(saved));
    } catch (_) {}
  }
  root.document.addEventListener('DOMContentLoaded', function () {
    keepFirstReferrer();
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
    /* PUBLISHED_CODES_BEGIN */ "1000_2000", "1XFE6", "AC20R-SERIES", "AH-SERIES", "AMWP-11.5-8100", "APW-6000", "AT-200", "AT-280", "AT-80", "AWP-SERIES", "BC-SERIES", "BH-SERIES", "BHW-1800", "BHW-2600", "BM40-BM50", "BS-SYD-2", "BS-SYP-1", "BX-SERIES", "CA-400", "CABLEPULLER", "CB-SERIES", "CBD-15JM", "CBD-SERIES", "CEP", "CK500", "CM-SERIES", "CP-200", "CP-250", "CP-300", "CP-500", "CP-500T", "CP-900T", "CP-HOOK", "CQE-12R", "CS-2P", "CSMT-4P", "CWG-10077", "CWG-30075", "DF-2.5FC", "DF-2.5SL", "DF-SERIES-SY", "DL", "DLB-1200", "DLB-1500", "DLB-2000", "DS-DL", "DS-DLM", "DS-DP-DG", "DS-DSA", "DS-DSDHA", "DS-DSHM", "DS-DSM", "DS-DSN", "DS-DSS", "DS-DSSM", "DS-DST", "DS-DSTF", "DS-DSTM", "DS-EXDP-EXDG", "DS-EXDSN", "DS-NDF", "DS-NDM", "DU-1000K", "DU-300", "DU-300A", "DU-500", "DU-500K", "DU-700", "DU-KS", "DU-시리즈", "DUTTON_DL-3500B", "DV-15000", "DV-6000S", "DV-9000", "DX15", "DYT2-2.7", "DZ", "DZ-025-05", "ECL-CDD-W", "ECLK-HD", "ECLK-SERIES", "ECLK-W", "EDGE12BSL", "EDYC-1025", "EDYC-1530", "EDYC-ZDYC", "EPT20-15ET2H", "EPTK-15", "EPTK-25", "EPTK-25RA", "EPTK-30L-35L", "ES-SERIES", "ES12-12CS", "ESE-20", "ETF-1", "ETF-D", "FU-1060~FU-10000", "FY-230", "FY-250", "GG-200AC", "GM23-SY", "GT-1", "GTWY-SERIES", "GXR-200", "GXR-202", "GXR-252", "GXR-300", "GXR-301", "H-2500", "HD-80A", "HDGD-500C", "HIW-SERIES", "HLC0.5S~3S", "HLC1HERF~3HERF", "HLC1HE~12WHE", "HLT-15", "HP-1000-SY", "HP-12R", "HS-476F-472P", "HSE-150A", "HT-1000", "HW-1200SR", "HW-2600SR", "JCPT-0607-DCS", "JCPT-0807", "JCPT-0807-AC", "JCPT-1008-AC", "JCPT-1008HD", "JCPT-1012-AC", "JCPT-1212-AC", "JCPT-1412-AC", "JCPT3025-3039", "JH-2.0", "JH-20R", "JH-EDGE12B", "JH-EDGE12N", "JHE-35D", "JHE-50", "K-300", "KG-SERIES", "KIO-160", "KIO-200", "KIO-230", "KIO-300", "KIO-500", "KIO-80", "KT-10", "KT-1000", "KT-1000T", "KT-200", "KT-300", "KT-450M", "KT-500", "KT-500M", "KT-500T", "KW-250", "KW-250-2", "LGA-SERIES", "LK-DA-0.5T", "LK-DA-1.5T", "LK-DA-1.9T-S", "LK-DA-1.9T-W", "LK-DA-10T", "LK-DA-10T-S", "LK-DA-15T", "LK-DA-1T", "LK-DA-2.5T", "LK-DA-2.8T", "LK-DA-20T", "LK-DA-2T-S", "LK-DA-2T-W", "LK-DA-3T", "LK-DA-5T", "LK-DA-7.5T", "LK-DB-0.5T", "LK-DB-1.5T", "LK-DB-1.9T-S", "LK-DB-1.9T-W", "LK-DB-10T", "LK-DB-10T-S", "LK-DB-1T", "LK-DB-2.5T", "LK-DB-2.8T", "LK-DB-2T-S", "LK-DB-2T-W", "LK-DB-3T", "LK-DB-5T", "LK-DB-7.5T", "LK-LT-0.5T", "LK-LT-1.9T-W", "LK-LT-1T", "LK-LT-2T-W", "LTCP-20L", "LTH-1S-2W", "LX-075", "LX-150", "LX-300", "LX-SERIES", "MAX-CB", "MINICRANE", "ML-1", "MT-1", "NS-250M", "NS-300M", "NS-A", "NS-W", "NT-250", "PAM-250", "PAT-SERIES", "PCA-1213M", "PCA-1215M", "PCA-1274", "PCH-1000", "PCH-2000", "PCW-3000", "PCW-3000LI", "PCW-4000", "PCW-4500", "PCW-5000", "PCW-5000HS", "PL-SERIES", "PML-1000", "PML-2000", "PML-300", "PML-600", "PS-CDDK-W", "PS05F", "PS12L", "PS12N", "PS12T", "PS16L", "PS16N", "PS16T", "PS18T", "PS20L", "PS20N", "PSE15C", "PSE20C", "PU-200B", "PU-250B", "PU-3003B", "PU-300B", "PU-5003B", "PU-500B", "PW1", "PW2", "QDD-10L", "RKEP-3500U", "RKEXC-10000F", "RYOUTA", "SB", "SB-MANUAL", "SB-SERIES", "SB-W-SERIES", "SED-3016", "SEF-1", "SEF-2", "SEF-4120", "SEF-4120-4150", "SEF-4150", "SK", "SK-SERIES", "SKY", "SN-1000H-SY", "SPN-1016", "SPN-W", "STD-80-SY", "SUPER", "SVC1HERF~3HERF", "SVC1HE~12WHE", "SW-181", "SWB-130", "SWB-130S", "SY-2.5LL", "SY-CK", "SY-LP", "SY-SERIES", "SY-YA", "SYC-1", "SYC-1016", "SYC-1025", "SYC-1025-04", "SYC-2", "SYC-2016", "SYC-W", "SYF-4120-4150", "SYG-1016BS", "SYG-1525", "SYG-Y", "SYLT-10-20", "SYP-500SS", "SYT-1-4", "SY_SF", "TC-1000", "TC-300", "TC-300-SY", "TC-600", "TC-600K-SY", "TG-50", "TIL-S15", "TIL-S30", "TOYO", "TOYOAS_TG", "TOYOAS_TY", "TS-20", "ULTRAMINI", "V-TAL-CB", "VF-150", "VF-155", "VF-80", "VF150_AUT", "VG-1", "VV-SERIES", "WNH-WNT", "X-WINCH", "Y2-SERIES", "YAMAMOTO", "YT-180", "YT-250", "YT-300", "YT-360", "YT-500" /* PUBLISHED_CODES_END */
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
