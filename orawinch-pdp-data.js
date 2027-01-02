/* ==================== 오라테크 전 제품 상세페이지(PDP) & 카탈로그 로더 ==================== */
/* orawinch.co.kr 100% 전수 데이터 · HTML 제원표/치수표(mm) · 원본 치수도면 확대 뷰어 · 제조사 공식 스펙 통합 */
/* 정책: 가격 전면 미공개(전화·상담 중심) · 큰 글씨 가독성 적용 */

(function () {
  const CAT_MAP_FROM_FULL = {
    '산업용 전동윈치': '전동윈치',
    '미니·특수윈치': '미니/특수윈치',
    '엔진·배터리윈치': '엔진윈치',
    'DC·유압·수동윈치': '수동/DC/유압윈치',
    '전동 호이스트': '호이스트',
    '수동하역·도르래': '수동하역제품',
    '운반·유압·리프트': '운반하역유압',
    '크레인 설비': '크레인/주문제작',
    '주문제작·특수납품': '제작윈치',
    '제작윈치': '제작윈치',
    '무대설치용장비': '무대설치용장비'
  };

  function getApiBase() {
    return typeof API_BASE !== 'undefined' ? API_BASE : '';
  }
  function getStaticRoot() {
    if (typeof STATIC_ROOT !== 'undefined') return STATIC_ROOT;
    if (typeof location !== 'undefined' && /github\.io$/i.test(location.hostname || '')) return '/orawinch';
    return '';
  }
  function getAssetBase() {
    return typeof ASSET_BASE !== 'undefined' ? ASSET_BASE : (getStaticRoot() + '/ora_assets/');
  }

  // orawinch.co.kr 원본 HTTP 이미지를 안전 HTTPS 프록시로 변환
  window.ORA_NO_IMG_SVG = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" fill="#F1F5F9"/><text x="200" y="148" text-anchor="middle" fill="#64748B" font-family="sans-serif" font-size="16" font-weight="700">오라테크 제품 이미지 준비중</text><text x="200" y="174" text-anchor="middle" fill="#94A3B8" font-family="sans-serif" font-size="13">문의 1600-5157</text></svg>');

  window.proxyOraImg = function (url) {
    if (!url) return '';
    const s = String(url).trim();
    if (s.startsWith('https://oratech-manager.onrender.com/ora_assets/')) {
      return `${getAssetBase()}${s.slice('https://oratech-manager.onrender.com/ora_assets/'.length)}`;
    }
    if (s.startsWith('ora_assets/')) {
      return `${getAssetBase()}${s.slice('ora_assets/'.length)}`;
    }
    if (/^https?:\/\/(www\.)?jhlift\.or\.kr\/web\/product\/big\//i.test(s)) {
      const api = getApiBase() || 'https://oratech-manager.onrender.com';
      return api + '/api/orawinch-img?u=' + encodeURIComponent(s);
    }
    if (/^https?:\/\/(www\.)?orawinch\.co\.kr\//i.test(s)) {
      return `${getApiBase()}/api/orawinch-img?u=${encodeURIComponent(s)}`;
    }
    if (!/^https?:\/\//i.test(s) && !s.startsWith('/') && !s.startsWith('./') && !s.startsWith('data:')) {
      return `${getAssetBase()}${s}`;
    }
    return s;
  };

  // ==================== 풀스크린 이미지 확대 / 원본 보기 라이트박스 ====================
  let ZOOM_STATE = { gallery: [], index: 0, scale: 1, isTall: false, tallFitAll: false, sliceIndex: 0, sliceCount: 1 };

  function updateTallSliceIndicator() {
    const stage = document.getElementById('oraZoomStage');
    const img = document.getElementById('oraZoomImg');
    const bar = document.getElementById('oraZoomSliceBar');
    const lbl = document.getElementById('oraZoomSliceLbl');
    const modeBtn = document.getElementById('oraZoomTallModeBtn');
    if (!bar) return;
    if (!ZOOM_STATE.isTall) {
      bar.style.display = 'none';
      return;
    }
    bar.style.display = 'flex';
    if (modeBtn) modeBtn.textContent = ZOOM_STATE.tallFitAll ? '크게 나눠보기' : '한눈에 보기';
    if (ZOOM_STATE.tallFitAll) {
      if (lbl) lbl.textContent = '전체 축소';
      return;
    }
    if (stage && img) {
      const stepPx = Math.max(260, Math.floor(stage.clientHeight * 0.82));
      const totalH = Math.max(img.offsetHeight || img.scrollHeight || 0, stage.scrollHeight - 96);
      const count = Math.max(2, Math.ceil(totalH / stepPx));
      const cur = Math.min(count - 1, Math.max(0, Math.round(stage.scrollTop / stepPx)));
      ZOOM_STATE.sliceCount = count;
      ZOOM_STATE.sliceIndex = cur;
      if (lbl) lbl.textContent = `${cur + 1} / ${count} 구간`;
    }
  }

  function applyZoomTransform() {
    const img = document.getElementById('oraZoomImg');
    const stage = document.getElementById('oraZoomStage');
    const lbl = document.getElementById('oraZoomScaleLbl');
    if (img) {
      if (ZOOM_STATE.isTall && !ZOOM_STATE.tallFitAll) {
        // 세로로 긴 상세페이지 이미지: 가독성 좋은 가로 폭으로 자동 맞춤 + 위에서부터 구간별 스크롤
        if (stage) stage.classList.add('tall-mode');
        const baseW = Math.min(Math.floor(window.innerWidth * 0.90), 920);
        img.style.maxWidth = 'none';
        img.style.maxHeight = 'none';
        img.style.height = 'auto';
        img.style.width = Math.round(baseW * ZOOM_STATE.scale) + 'px';
        img.style.cursor = ZOOM_STATE.scale > 1 ? 'zoom-out' : 'zoom-in';
      } else {
        if (stage) stage.classList.remove('tall-mode');
        if (ZOOM_STATE.scale === 1) {
          img.style.width = 'auto';
          img.style.height = 'auto';
          img.style.maxWidth = '100%';
          img.style.maxHeight = '76vh';
          img.style.cursor = 'zoom-in';
        } else {
          img.style.maxWidth = 'none';
          img.style.maxHeight = 'none';
          img.style.height = 'auto';
          img.style.width = Math.round(ZOOM_STATE.scale * 100) + '%';
          img.style.cursor = 'zoom-out';
        }
      }
    }
    if (lbl) {
      if (ZOOM_STATE.isTall && !ZOOM_STATE.tallFitAll) {
        lbl.textContent = ZOOM_STATE.scale === 1 ? '세로 읽기' : Math.round(ZOOM_STATE.scale * 100) + '%';
      } else {
        lbl.textContent = ZOOM_STATE.scale === 1 ? '화면 맞춤' : Math.round(ZOOM_STATE.scale * 100) + '%';
      }
    }
    setTimeout(updateTallSliceIndicator, 40);
  }

  window.stepOraZoomSlice = function (delta) {
    const stage = document.getElementById('oraZoomStage');
    if (!stage || !ZOOM_STATE.isTall) return;
    if (ZOOM_STATE.tallFitAll) {
      ZOOM_STATE.tallFitAll = false;
      applyZoomTransform();
    }
    const stepPx = Math.max(260, Math.floor(stage.clientHeight * 0.82));
    const nextIdx = Math.max(0, Math.min(ZOOM_STATE.sliceCount - 1, ZOOM_STATE.sliceIndex + delta));
    ZOOM_STATE.sliceIndex = nextIdx;
    stage.scrollTo({ top: nextIdx * stepPx, behavior: 'smooth' });
    setTimeout(updateTallSliceIndicator, 260);
  };

  window.toggleOraZoomTallMode = function () {
    if (!ZOOM_STATE.isTall) return;
    ZOOM_STATE.tallFitAll = !ZOOM_STATE.tallFitAll;
    ZOOM_STATE.scale = 1;
    applyZoomTransform();
    const stage = document.getElementById('oraZoomStage');
    if (stage) { stage.scrollTop = 0; stage.scrollLeft = 0; }
  };

  function renderZoomSlide() {
    const item = ZOOM_STATE.gallery[ZOOM_STATE.index];
    if (!item) return;
    const img = document.getElementById('oraZoomImg');
    const cap = document.getElementById('oraZoomCaption');
    const cnt = document.getElementById('oraZoomCounter');
    const openOrig = document.getElementById('oraZoomOrigLink');
    const prevBtn = document.getElementById('oraZoomPrevBtn');
    const nextBtn = document.getElementById('oraZoomNextBtn');
    const stage = document.getElementById('oraZoomStage');
    ZOOM_STATE.scale = 1;
    ZOOM_STATE.isTall = false;
    ZOOM_STATE.tallFitAll = false;
    ZOOM_STATE.sliceIndex = 0;
    ZOOM_STATE.sliceCount = 1;
    if (stage && !stage.__sliceScrollBound) {
      stage.__sliceScrollBound = true;
      stage.addEventListener('scroll', () => {
        if (ZOOM_STATE.isTall && !ZOOM_STATE.tallFitAll) updateTallSliceIndicator();
      }, { passive: true });
      // 모바일·태블릿 좌우 터치 스와이프로 이전/다음 상세 이미지 넘기기
      let sx = 0, sy = 0, st = 0;
      stage.addEventListener('touchstart', (e) => {
        if (!e.touches || e.touches.length !== 1) return;
        sx = e.touches[0].clientX;
        sy = e.touches[0].clientY;
        st = Date.now();
      }, { passive: true });
      stage.addEventListener('touchend', (e) => {
        if (!e.changedTouches || e.changedTouches.length !== 1) return;
        if (ZOOM_STATE.gallery.length <= 1 || ZOOM_STATE.scale > 1.05) return;
        const dx = e.changedTouches[0].clientX - sx;
        const dy = e.changedTouches[0].clientY - sy;
        const dt = Date.now() - st;
        if (dt < 650 && Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.35) {
          stepOraImgZoom(dx < 0 ? 1 : -1);
        }
      }, { passive: true });
    }
    if (img) {
      img.onload = function () {
        const w = img.naturalWidth || 0;
        const h = img.naturalHeight || 0;
        ZOOM_STATE.isTall = w > 0 && (h / w) > 1.65;
        applyZoomTransform();
        if (stage) { stage.scrollTop = 0; stage.scrollLeft = 0; }
      };
      img.src = item.src;
      img.alt = item.caption || '원본 이미지';
      if (img.complete && img.naturalWidth > 0) {
        ZOOM_STATE.isTall = (img.naturalHeight / img.naturalWidth) > 1.65;
      }
    }
    if (cap) cap.textContent = item.caption || '제품 상세 · 제원 도면 원본';
    if (cnt) cnt.textContent = ZOOM_STATE.gallery.length > 1 ? `${ZOOM_STATE.index + 1} / ${ZOOM_STATE.gallery.length}` : '1 / 1';
    if (openOrig) {
      const isInternalSrc = !/^https?:\/\//i.test(String(item.src || '')) || /(orawinch\.co\.kr|oratech-manager\.onrender\.com)/i.test(String(item.src || ''));
      openOrig.href = isInternalSrc ? item.src : '#';
      openOrig.style.display = isInternalSrc ? 'inline-flex' : 'none';
    }
    const hasMulti = ZOOM_STATE.gallery.length > 1;
    if (prevBtn) prevBtn.style.display = hasMulti ? 'inline-flex' : 'none';
    if (nextBtn) nextBtn.style.display = hasMulti ? 'inline-flex' : 'none';
    const sidePrev = document.getElementById('oraZoomSidePrev');
    const sideNext = document.getElementById('oraZoomSideNext');
    if (sidePrev) sidePrev.style.display = hasMulti ? 'flex' : 'none';
    if (sideNext) sideNext.style.display = hasMulti ? 'flex' : 'none';
    applyZoomTransform();
    if (stage) { stage.scrollTop = 0; stage.scrollLeft = 0; }
  }

  function normImgUrl(u) {
    try { return new URL(String(u || ''), location.href).href; } catch (_) { return String(u || ''); }
  }

  window.openOraImgZoom = function (src, caption, galleryList, forcedIdx) {
    const modal = document.getElementById('oraImgZoomModal');
    if (!modal) return;
    if (Array.isArray(galleryList) && galleryList.length) {
      ZOOM_STATE.gallery = galleryList.map(g => (typeof g === 'string' ? { src: g, caption: caption || '' } : g));
      if (typeof forcedIdx === 'number' && forcedIdx >= 0 && forcedIdx < ZOOM_STATE.gallery.length) {
        ZOOM_STATE.index = forcedIdx;
      } else if (src) {
        const targetNorm = normImgUrl(src);
        const foundIdx = ZOOM_STATE.gallery.findIndex(g => normImgUrl(g.src) === targetNorm || g.src === src);
        if (foundIdx >= 0) {
          ZOOM_STATE.index = foundIdx;
        } else {
          ZOOM_STATE.gallery.unshift({ src, caption: caption || '선택한 상세 이미지' });
          ZOOM_STATE.index = 0;
        }
      } else {
        ZOOM_STATE.index = 0;
      }
    } else if (src) {
      ZOOM_STATE.gallery = [{ src, caption: caption || '' }];
      ZOOM_STATE.index = 0;
    } else {
      return;
    }
    renderZoomSlide();
    if (typeof window.openModalById === 'function') window.openModalById('oraImgZoomModal');
    else modal.style.display = 'flex';
  };

  window.stepOraImgZoom = function (delta) {
    if (!ZOOM_STATE.gallery.length) return;
    ZOOM_STATE.index = (ZOOM_STATE.index + delta + ZOOM_STATE.gallery.length) % ZOOM_STATE.gallery.length;
    renderZoomSlide();
  };

  window.setOraImgZoomScale = function (scale) {
    ZOOM_STATE.scale = Math.max(1, Math.min(2.6, Number(scale) || 1));
    applyZoomTransform();
  };

  window.toggleOraImgZoomClick = function () {
    ZOOM_STATE.scale = ZOOM_STATE.scale === 1 ? 1.65 : (ZOOM_STATE.scale < 2.1 ? 2.2 : 1);
    applyZoomTransform();
  };

  window.closeOraImgZoom = function (fromPop) {
    if (typeof window.closeModalById === 'function') window.closeModalById('oraImgZoomModal', fromPop === true);
    else {
      const modal = document.getElementById('oraImgZoomModal');
      if (modal) modal.style.display = 'none';
    }
  };

  document.addEventListener('keydown', (e) => {
    const zm = document.getElementById('oraImgZoomModal');
    if (!zm || zm.style.display !== 'flex') return;
    if (e.key === 'Escape') { e.stopPropagation(); closeOraImgZoom(); }
    else if (e.key === 'ArrowLeft') stepOraImgZoom(-1);
    else if (e.key === 'ArrowRight') stepOraImgZoom(1);
    else if ((e.key === 'ArrowDown' || e.key === 'PageDown') && ZOOM_STATE.isTall) { e.preventDefault(); stepOraZoomSlice(1); }
    else if ((e.key === 'ArrowUp' || e.key === 'PageUp') && ZOOM_STATE.isTall) { e.preventDefault(); stepOraZoomSlice(-1); }
  });

  const PCW_ROPE = 'Ø10~13mm 저신율 더블브레이드 폴리에스터';
  const VERIFIED_PCW_DOCS = {
    'PCW-5000': [{ label: 'PCW5000 제조사 제원서', url: 'https://portablewinchindustrial.ca/cdn/shop/files/PCW5000_SPEC-EN-MET.pdf?v=4458389396023186913' }],
    'PCW-5000HS': [{ label: 'PCW5000-HS 제조사 제원서', url: 'https://portablewinchindustrial.ca/cdn/shop/files/PCW5000-HS_SPEC-EN-MET.pdf?v=16293205290856208366' }],
    'PCW-3000LI': [
      { label: 'PCW3000-Li 제조사 제원서', url: 'https://cdn.shopify.com/s/files/1/0518/0869/8558/files/Spec_sheets_EN_PCW3000-Li.pdf?v=1674833168' },
      { label: 'PCW3000-Li 호환 팩·충전기 제조사 목록 (2021, 일부 모델)', url: 'https://cdn.shopify.com/s/files/1/0518/0869/8558/files/PCW3000-Li_Compatible_Batteries_and_chargers.pdf?v=1628538753' }
    ]
  };
  function verifiedPcwProfile(tagline, specs, gallery, youtube = []) {
    return {
      maker: 'Portable Winch Co. (캐나다)', origin: 'Portable Winch 제조사 제원서 기준',
      tagline, specs: [...specs, ['작업 용도', '견인 전용 · 수직 인양 불가']],
      highlights: ['최대 견인력과 공표 속도는 별도 제원이며 같은 조건에서 동시에 보장되지 않습니다.'],
      safetyTips: ['수직 인양용으로 사용할 수 없습니다. 주문·사용 전 실물 명판과 적용 사양을 확인하세요.'],
      gallery, youtube
    };
  }

  const PDP_MODEL_OVERRIDES = {
    'PCW-5000': verifiedPcwProfile('혼다 GXH50 엔진을 사용하는 표준형 캡스턴 견인윈치', [
      ['기본 Ø57mm 드럼 최대 견인력', '단선 1,000 kg / 복선 2,000 kg'],
      ['옵션 Ø85mm 드럼 최대 견인력', '단선 700 kg / 복선 1,400 kg'],
      ['공표 속도', '기본 Ø57 mm 12 m/min · 옵션 Ø85 mm 18 m/min'],
      ['구동 엔진 / 감속비', 'Honda GXH50 4행정 · 1.6 kW / 110:1'],
      ['적용 로프', PCW_ROPE + ' (권장 Ø12 mm)'],
      ['엔진 작동 기울기', '±20° (작업 경사와 별도)'],
      ['자중 / 외형 치수', '16 kg / 371 × 366 × 366 mm']
    ], ['official/eng_pcw5000.jpg', 'PCW5000-Collection.jpg', 'pcw5000_all_angles.jpg']),
    'PCW-5000HS': verifiedPcwProfile('PCW5000 표준형과 드럼·감속비가 다른 고속형 캡스턴 견인윈치', [
      ['기본 Ø85mm 드럼 최대 견인력', '단선 350 kg / 복선 700 kg'],
      ['옵션 Ø57mm 드럼 최대 견인력', '단선 500 kg / 복선 1,000 kg'],
      ['공표 속도', '기본 Ø85 mm 36 m/min · 옵션 Ø57 mm 24 m/min'],
      ['구동 엔진 / 감속비', 'Honda GXH50 4행정 · 1.6 kW / 53:1'],
      ['적용 로프', PCW_ROPE + ' (권장 Ø12 mm)'],
      ['엔진 작동 기울기', '±20° (작업 경사와 별도)'],
      ['자중 / 외형 치수', '16 kg / 371 × 366 × 366 mm']
    ], [], [{ id: 'p4TPboSMhUg', title: 'Portable Winch PCW5000-HS / PCH1000 고객 산업 현장 사례' }]),
    'PCW-4000': {
      maker: 'Portable Winch Co. (캐나다)',
      origin: '캐나다 (엔진: 일본 Honda)',
      tagline: '360° 혼다 GX-50 + 원심클러치 + 자동 로프그립 브레이크 내장 1톤 포터블 윈치',
      specs: [
        ['구동 엔진', 'Honda GX-50 4행정 360° 전방위 경사엔진 (47.9cc)'],
        ['최대 직선 견인력', '단선 1,000 kg / 제조사 지정 복선 구성 2,000 kg'],
        ['견인 속도', '13.4 m/min (44 ft/min)'],
        ['기어박스 / 감속비', '고토크 200:1 알루미늄 합금 기어박스'],
        ['핵심 안전장치', '원심 클러치(무부하 시 드럼 정지) + 자동 로프그립(역주행 방지)'],
        ['적용 로프 규격', '제조사 제원서 Ø10~13 mm 저신율 이중편조 폴리에스터 · 로프 안전 조건은 적용 설명서 확인'],
        ['제품 자중 / 외형 치수', '12.0 kg / 420 × 300 × 285 mm (PCW-5000 대비 4kg 경량)']
      ],
      highlights: [
        '원심 클러치(Centrifugal Clutch) 탑재: 로프를 당기지 않을 때는 드럼이 회전하지 않아 로프 마모와 안전사고 위험을 줄입니다.',
        '자동 로프그립 브레이크(Quick-Release Rope Grab): 경사지 원목 견인이나 방향성 벌목 중 손을 놓아도 하중이 뒤로 밀리지 않고 붙잡아 줍니다.',
        '혼다 GX-50 360° 엔진: 어떤 각도로 기울이거나 세워 두어도 오일 순환이 유지되어 험한 산악 경사면 작업에 알맞습니다.',
        '12kg대 경량 바디로 1인 이동 및 협소 현장 투입이 수월합니다.'
      ],
      applications: ['경사지 방향성 벌목', '원목 견인 (역주행 방지 필수 현장)', '단독 1인 산림 관리', '수렵·험지 차량 구난'],
      safetyTips: [
        '자동 로프그립 해제 시 장력이 걸린 로프 반동에 주의하며 천천히 제어 해제하세요.',
        '로프 직경 및 최소 파단강도는 출고형 설명서를 함께 확인하세요.'
      ],
      accessories: ['설명서의 직경과 최소 파단강도를 충족하는 저신율 로프', 'PCA-1274 (스윙도르래)', 'PCA-1290 (스키딩 콘)', 'PCA-0104 (등짐 운반 프레임)'],
      youtube: [
        { id: 'Ga3i_zCDUcs', title: 'PCW-4000 소개 및 로프그립 시연' },
        { id: '12hSnHHZwBE', title: 'PCW-4000 산림 벌목 현장 테스트' },
        { id: 'w5pyUcJUp38', title: 'PCW-4000 원심클러치 작동 원리' }
      ],
      gallery: ['official/eng_pcw4000.jpg', 'PCW4000-Collection.jpg', 'feature_pcw4000_brake.jpg', 'spec_table_pcw4000.jpg', 'work_site_pcw4000.jpg'],
      links: [
        { label: 'Portable Winch PCW4000 제조사 페이지', url: 'https://www.portablewinch.com/' },
        { label: '오라테크 기존 카탈로그', url: 'http://www.orawinch.co.kr/products/winch/engine/portable/PCW4000/r01.htm' }
      ]
    },
    'PCW-3000': {
      maker: 'Portable Winch Co. (캐나다)',
      origin: '캐나다 (엔진: 일본 Honda)',
      tagline: '9.5kg 배낭 휴대형 · 혼다 GX-35 360° 엔진 캡스턴 윈치',
      specs: [
        ['구동 엔진', 'Honda GX-35 4행정 360° 전방위 엔진 (35.8cc)'],
        ['최대 직선 견인력', '단선 700 kg / 제조사 지정 복선 구성 1,400 kg'],
        ['견인 속도', '10 m/min (33 ft/min)'],
        ['기어박스 / 감속비', '200:1 알루미늄 합금 기어박스 · 직결 구동(클러치 없음)'],
        ['적용 로프 규격', '제조사 제원서 Ø10~13 mm 저신율 이중편조 폴리에스터 · 로프 안전 조건은 적용 설명서 확인'],
        ['제품 자중 / 외형 치수', '9.5 kg / 350 × 289 × 261 mm (배낭 수납 가능)']
      ],
      highlights: [
        '9.5kg 경량 설계로 전용 배낭 프레임에 메고 차량이 못 들어가는 깊은 산속·계곡·송전탑 진입로까지 혼자 운반할 수 있습니다.',
        '제조사 제원 기준 최대 단선 견인력은 700 kg입니다. 호환 부자재를 사용한 제조사 복선 사양과 구분하세요.'
      ],
      applications: ['차량 진입 불가 산악 작업', 'ATV·보트·소형 장비 견인', '경량 벌목·조경 작업', '산악 구조대 백팩 장비'],
      safetyTips: ['직결 구동 방식으로 공회전 중에도 드럼이 회전합니다. 견인 전용이며 인양용으로 사용하지 마세요.'],
      accessories: ['설명서의 직경과 최소 파단강도를 충족하는 저신율 로프', 'PCA-1274 (스윙도르래)', 'PCA-0104 (등짐 운반 프레임)'],
      youtube: [
        { id: 'xdWxAJzQAzk', title: 'PCW-3000 현장 시연' },
        { id: 'WWln_Z0RFj4', title: 'PCW-3000 9.5kg 배낭 휴대 및 작업' }
      ],
      gallery: ['official/eng_pcw3000.jpg', 'PCW3000-Collection.jpg', 'spec_table_pcw3000.jpg', 'work_site_pcw3000.jpg'],
      links: [
        { label: 'Portable Winch PCW3000 제조사 페이지', url: 'https://www.portablewinch.com/' },
        { label: '오라테크 기존 카탈로그', url: 'http://www.orawinch.co.kr/products/winch/engine/portable/PCW3000/r01.htm' }
      ]
    },
    'PCW-3000LI': verifiedPcwProfile('80/82V 리튬이온 배터리 구동 브러시리스 캡스턴 견인윈치', [
      ['구동 모터', '1.0 kW 브러시리스 전기 모터'],
      ['배터리 시스템', '80/82V 리튬이온 · 제조사 제원서 기준 2–6 Ah (팩과 충전기 품번 확인)'],
      ['기본 Ø76mm 드럼 최대 견인력', '단선 1,000 kg / 복선 2,000 kg'],
      ['공표 속도', '1단 8.1 m/min · 2단 10.0 m/min · 3단 11.6 m/min'],
      ['감속비 / 보호등급', '200:1 / IPX3'],
      ['적용 로프', PCW_ROPE + ' (권장 Ø10 mm)'],
      ['자중 / 외형 치수', '배터리 제외 9.4 kg / 302 × 318 × 310 mm']
    ], ['official/eng_pcw3000li.jpg', 'PCW3000Li-Collection.jpg'], [
      { id: 'kZb9gdurwpA', title: 'PCW3000-Li 배터리 무선 윈치 현장 시연' },
      { id: 'tQOPYnXXaBA', title: 'PCW3000-Li 3단 속도 및 현장 활용' }
    ]),
    'DU-250': {
      maker: 'DUKE (대만)', origin: 'DU-250 형식별 자료 확인', tagline: 'DU-250 전동 미니윈치',
      specs: [['모델 코드', 'DU-250'], ['형식별 제원', '명판과 DU-250 전용 제원서 확인']],
      highlights: ['다른 DU 시리즈의 사진·도면은 이 모델의 자료로 사용하지 않습니다.'],
      safetyTips: ['설치 전에 제조사 문서와 실물 명판에서 모델·전압·인양 한계를 확인하세요.'], gallery: []
    },
    'DU-500K': {
      maker: '명판 확인 필요', origin: '모델 확인 필요', tagline: '기존 카탈로그 코드 · 실물 모델 확인 필요',
      specs: [['카탈로그 코드', 'DU-500K'], ['정확한 형식', '명판 확인 필요']],
      highlights: ['비슷한 이름의 전동 호이스트 또는 미니윈치와 구분합니다.'],
      safetyTips: ['정확한 모델과 허용 작업이 확인되기 전에는 이 코드로 장비를 선정하지 마세요.'], gallery: []
    },
    'DU_SERIES': {
      maker: '종혁산업 (Power-UP)', origin: '종혁산업 공식 모델 목록', tagline: '종혁 Power-UP DU-900 / DU-901 단상 호이스트',
      specs: [['제조사 모델', 'DU-900 / DU-901'], ['정격하중·속도', '최신 제조사 제원 및 실물 명판 확인']],
      highlights: ['쌍용리프트 DU-900A / DU-901A와 별도의 제품 페이지입니다.'],
      safetyTips: ['견적과 장비 선정 전 제조사 및 모델 명판을 확인하세요.'], gallery: []
    },
    'DU-시리즈': {
      maker: '쌍용리프트', origin: '쌍용리프트 공식 모델별 사양', tagline: '쌍용리프트 DU-900A / DU-901A 단상 미니 호이스트',
      specs: [['DU-900A 용량', '250 kg'], ['DU-901A 용량', '490 kg'], ['기본 체인 길이', '4 m'], ['기본 스위치선', '3 m']],
      highlights: ['제조사가 표시하는 A 접미사를 포함하여 구분합니다.'],
      safetyTips: ['구형 모델과 혼용하지 말고 실제 명판을 확인하세요.'], gallery: []
    },
    'Y2-SERIES': {
      maker: 'ELEPHANT CHAIN BLOCK (일본)', origin: '제조사 및 해당 카탈로그 모델 기준', tagline: '엘레판트 YⅡ 수동 체인 레바블럭',
      specs: [['YⅡ-15 정격하중', '150 kg'], ['YⅡ-25 정격하중', '250 kg'], ['YⅡ-50 정격하중', '500 kg']],
      highlights: ['제원과 도면은 실제 레바블럭 모델 번호로 찾아보세요.'],
      safetyTips: ['실물 명판에서 모델과 정격하중을 확인하세요. 체인 소재의 파단응력은 제품 정격하중이 아닙니다.'], gallery: []
    },
    'PCW-4500': {
      maker: 'Portable Winch Co. (캐나다)',
      origin: '캐나다 (엔진: 일본 Maruyama)',
      tagline: '2행정 MARUYAMA 50cc 고출력 · 직선 1,200kg 산림 견인 윈치',
      specs: [
        ['구동 엔진', 'Maruyama CER500W 2행정 50 cc · 1.76 kW'],
        ['최대 직선 견인력', '1,200 kgf (PCW 시리즈 중 최고 단선 출력)'],
        ['견인 속도', '최대 12.2 m/min'],
        ['적용 로프 규격', 'Ø10~13 mm 저신율 이중편조 폴리에스터 · 최소 파단강도 25 kN'],
        ['핵심 특장점', '2행정 엔진 · 운전 조건은 엔진 설명서 참조']
      ],
      highlights: [
        '단선 1,200kg의 높은 견인력과 2행정 엔진의 강한 순간 토크로 대형 원목 집재 및 급경사 벌목 현장에 알맞습니다.',
        '작업 전 엔진 설명서의 연료 혼합비와 설치 조건을 확인하세요.'
      ],
      applications: ['대경목 산림 벌목', '급경사 임업 집재', '고하중 오프로드 견인'],
      safetyTips: ['2행정 전용 오일과 휘발유를 권장 비율(50:1)로 정확히 혼합해 사용하세요.'],
      accessories: ['PCA-1274 (스윙도르래)'],
      youtube: [{ id: 'oMYkLW_G-tQ', title: 'Portable Winch PCW-4500 공식 현장 시연' }],
      gallery: ['official/eng_pcw4500.jpg', 'PCW4500-Collection.jpg', 'work_site_pcw4500.jpg'],
      links: [{ label: '오라테크 기존 카탈로그', url: 'http://www.orawinch.co.kr/products/winch/engine/portable/PCW4500/r01.htm' }]
    },
    'PCH-1000': {
      maker: 'Portable Winch Co. (캐나다 산업용 호이스트 라인)',
      origin: '캐나다 (엔진: 일본 Honda)',
      tagline: '수직 인양 가능 · PCS 자동 로프그립 브레이크 내장 캡스턴 호이스트',
      specs: [
        ['구동 엔진', 'Honda GXH-50 4행정 (49.4cc)'],
        ['정격 수직 인양 하중', '250 kg (단선) / 500 kg (2:1 도르래 배력)'],
        ['최대 수평 견인력', '775 kgf (1,700 lb)'],
        ['권상 속도', '12 m/min (40 ft/min)'],
        ['핵심 안전장치', 'PCS (Progressive Capture System) 자동 로프 포착·하강 제어 브레이크'],
        ['제품 자중 / 용도', '19.0 kg / 수직 인양 및 수평 견인 겸용']
      ],
      highlights: [
        '일반 견인 윈치와 달리 수직 인양·정지·정밀 하강이 모두 가능한 PCS(Progressive Capture System) 브레이크를 기본 탑재했습니다.',
        '전기가 들어오지 않는 산악 송전탑·통신 철탑·전신주 변압기 인양 작업에 쓰입니다.'
      ],
      applications: ['통신철탑·안테나 수직 인양', '한전 송전탑 애자·자재 권상', '무전원 현장 수직 양중'],
      safetyTips: ['수직 인양 시 반드시 인양용 저신율 로프와 PCS 브레이크 작동 상태를 작업 전 테스트하세요.'],
      accessories: ['인양용 저신율 로프', '전용 스윙 도르래', '철탑 고정용 마운트 브라켓'],
      youtube: [{ id: 'QVz3yP8sFcI', title: 'Portable Winch PCH-1000 수직인양 호이스트 공식 시연' }],
      gallery: ['official/eng_pch1000.jpg', 'official/eng_pch1000_2.jpg'],
      links: []
    },
    'PCH-2000': {
      maker: 'Portable Winch Co. (캐나다 대형 산업용 호이스트)',
      origin: '캐나다 (엔진: 일본 Honda)',
      tagline: '혼다 GX-160 대형 엔진 · 수직 인양 450kg · 송전탑·대형 플랜트 중량 인양 전용',
      specs: [
        ['구동 엔진', 'Honda GX-160 4행정 상업용 엔진 (163cc)'],
        ['정격 수직 인양 하중', '450 kg (단선) / 900 kg (2:1 도르래 배력)'],
        ['최대 수평 견인력', '1,150 kgf (2,530 lb)'],
        ['권상 속도', '20 m/min (기본 Ø108mm 캡스턴 드럼)'],
        ['핵심 안전장치', '대형 PCS 자동 로프 포착 브레이크 시스템'],
        ['제품 자중', '34.5 kg']
      ],
      highlights: [
        '108mm 대형 캡스턴 드럼과 혼다 GX-160 고출력 엔진으로 단선 450kg 수직 인양과 공표 속도는 20 m/min입니다.',
        '초고압 송전선로·통신 타워·풍력발전소·교량 보수 등 대형 현장 수직 인양 작업에 적합합니다.'
      ],
      applications: ['초고압 송전탑 중량 자재 인양', '통신 타워 대형 장비 설치', '플랜트·교량 무전원 수직 양중'],
      safetyTips: ['중량물 인양 장비이므로 견고한 앵커 포인트 확보 후 작업하세요.'],
      accessories: ['제조사 인양용 권장 Ø12mm 저신율 이중편조 폴리에스터 로프 (아이 스플라이스·심블)', '대형 스내치 블록'],
      youtube: [{ id: '8bDLNndkw4k', title: 'Portable Winch PCH-2000 대형 호이스트 공식 시연' }],
      gallery: ['official/eng_pch2000.jpg', 'official/eng_pch2000_2.jpg'],
      links: []
    },
    'APW-6000': {
      maker: 'Portable Winch Co. (캐나다 · 독일 STIHL AP 배터리 협업)',
      origin: '캐나다 (독일 STIHL 36V AP 배터리 시스템)',
      tagline: '독일 STIHL 36V AP 프로 배터리 직결 · 단선 1,500kg 고출력 무매연 무선 캡스턴 윈치',
      specs: [
        ['구동 모터 / 전압', '3.0 kW 브러시리스 전동 모터 / 독일 STIHL 36V AP 시스템'],
        ['배터리 호환', 'STIHL AP 시리즈 (AP 300 S / AP 500 S 프로 배터리 호환)'],
        ['최대 수평 견인력', '단선 1,500 kg (3,300 LB · 2:1 도르래 배력 시 최대 3,000 kg)'],
        ['견인 속도 / 본체 중량', '3단 속도 제어 (최대 16 m/min) / 본체 13.3 kg (배터리 별도)'],
        ['적용 로프', '고강도 저신율 더블브레이드 합성로프 (길이 무제한)'],
        ['특장점', '기존 STIHL 임업 장비(체인톱·예초기) 보유 현장 배터리 100% 공유 가능 · 수평/경사 견인 전용']
      ],
      highlights: [
        '산림·조경 현장에서 널리 쓰이는 독일 STIHL AP 배터리 규격을 그대로 공유해 추가 충전기·배터리 중복 비용을 줄여줍니다.',
        '배터리 구동 방식으로, 제조사 공표 최대 단선 견인력은 1,500kg입니다.'
      ],
      applications: ['STIHL 배터리 보유 조경·산림조합', '친환경 저소음 공원 관리', '도심지 수목 제거·견인'],
      safetyTips: ['AP 300 S는 ECO 전용입니다. 3단 속도 작동은 AP 500 S 등 제조사 지원 목록을 확인하세요.'],
      accessories: ['STIHL AP 프로 배터리', '전용 합성로프 & 스윙활차'],
      youtube: [{ id: 'Og7ohQypHgw', title: 'APW-6000 공식 현장 시연 영상' }],
      gallery: ['official/eng_apw6000.jpg', 'apw6000_main_prod.jpg', 'feature_apw6000_mech.jpg', 'spec_table_apw6000.jpg'],
      links: [{ label: '오라테크 기존 공식 카탈로그', url: 'http://www.orawinch.co.kr/products/winch/engine/portable/APW6000/r01.htm' }]
    },
    'VF-150': {
      maker: 'DOCMA S.r.l. (이탈리아 산림장비 명가)',
      origin: '이탈리아 (100% Made in Italy)',
      tagline: '이탈리아 도크마 내장 드럼(수동 정렬형 · VF150 MANUAL) · 직선 1,420kg · 소나무재선충·대형 원목집재 최강자',
      specs: [
        ['구동 엔진', '이탈리아 DOCMA 50.8cc 2행정 고출력 산림 전용 엔진'],
        ['최대 직선 견인력', '1,420 kgf (도르래 2:1 배력 시 2,840 kgf)'],
        ['권취 속도', '20 m/min (고속 원목 회수)'],
        ['드럼 수납 용량', '스틸 와이어 Ø5mm × 80m 또는 Ø6mm × 60m 드럼 내장'],
        ['브레이크 시스템', '자동 브레이크(Auto-Stop) 기본 탑재 (손 놓으면 즉시 제동)'],
        ['제품 자중 / 외형 치수', '23.0 kg (수동가이드) ~ 28.0 kg (자동가이드) / 550~590 × 360 × 360 mm']
      ],
      highlights: [
        '본체 내장 드럼 방식: 와이어를 별도로 감아 다닐 필요 없이 본체 드럼에 80m 와이어가 일체 수납되어 1인 기동성과 정리가 매우 깔끔합니다.',
        '단선 1,420kg의 견인력과 분당 20m의 빠른 권취 속도로 산림청·임업후계자·재선충 방제 현장에서 널리 쓰이고 있습니다.',
        '이탈리아 도크마 특허 자동 브레이크가 경사지 하중을 안전하게 잡아줍니다.'
      ],
      applications: ['산림 벌목·소나무재선충 원목집재', '임업후계자·산림조합 전문 장비', '험지 중량물 장거리 견인'],
      safetyTips: ['와이어 풀림 시 장력을 살짝 유지하면서 풀어주면 드럼 내부 꼬임을 예방할 수 있습니다.'],
      accessories: ['예비 스틸 와이어 Ø5×80m', '스내치 블록 (2배 배력)', '원목 초커 체인'],
      youtube: [{ id: 'nK4ZDNODo70', title: 'DOCMA VF-150 이탈리아 공식 현장 시연' }],
      gallery: ['official/eng_vf150.jpg', 'docma_vf150_main.jpg', 'docma_vf150_detail.jpg'],
      links: [
        { label: 'DOCMA 이탈리아 공식 홈페이지', url: 'https://www.docma.it/en/forestwinch/' },
        { label: '오라테크 기존 공식 카탈로그', url: 'http://www.orawinch.co.kr/products/winch/engine/docma/VF150/r01.htm' }
      ]
    },
    'VF-155': {
      maker: 'DOCMA S.r.l. (이탈리아 산림장비 명가)',
      origin: '이탈리아 (100% Made in Italy · 4행정 Honda GX50 가솔린 엔진)',
      tagline: '도크마 특허 자동 정렬 가이드(AUTO) + 4행정 Honda GX50 47.9cc · 직선 1,260kg 초경량 섬유로프 플래그십',
      specs: [
        ['구동 엔진', '4행정 Honda GX50 47.9cc 가솔린 엔진 (FOREST WINCH AUTO-4 GX50 ULTRALIGHT)'],
        ['최대 직선 견인력', '1,260 kg (도르래 2:1 복선 배력 시 2,520 kg)'],
        ['권취 속도', '19 m/min (드럼 권취 속도)'],
        ['드럼 수납 용량', '고강도 합성 섬유로프(Textile rope) Ø5mm × 80m (와이어 대비 초경량)'],
        ['핵심 기술', '특허 자동 로프 정렬 가이드(Automatic) + 자동 제동 브레이크(Automatic)'],
        ['제품 자중 / 외형 치수', '25.35 kg / 595 × 385 × 360 mm']
      ],
      highlights: [
        '자동 로프 정렬 가이드가 드럼에 로프를 균일하게 감아주어 꼬임·끼임 없이 장시간 고속 작업이 가능합니다.',
        '철 와이어 대신 초고강도 다이니마 합성로프를 사용해 손 찔림 위험이 없고 산비탈 로프 끌고 올라가는 체력 소모를 70% 줄입니다.'
      ],
      applications: ['전문 임업 원목집재', '고강도 섬유로프 안전 중시 현장', '장시간 연속 벌목 작업'],
      safetyTips: ['합성로프가 날카로운 바위나 강철 모서리에 직접 닿지 않도록 보호 슬리브를 활용하세요.'],
      accessories: ['Dy-Forest Ø5×80m 교체 로프', '전용 스윙 도르래'],
      youtube: [{ id: 'GkfcErMgXTQ', title: 'DOCMA VF-155 자동가이드 현장 시연' }],
      gallery: ['official/eng_vf155.jpg', 'docma_vf150_detail.jpg'],
      links: [
        { label: 'DOCMA 공식 홈페이지', url: 'https://www.docma.it/en/forestwinch/' },
        { label: '오라테크 기존 공식 카탈로그', url: 'http://www.orawinch.co.kr/products/winch/engine/docma/VF155_aut/r01.htm' }
      ]
    },
    'VF-80': {
      maker: 'DOCMA S.r.l. (이탈리아)',
      origin: '이탈리아',
      tagline: '초경량 10.5kg · 직선 815kg · 기동성 극대화 콤팩트 산림·범용 윈치',
      specs: [
        ['구동 방식', '50.8cc 2행정 초경량 캡스턴 엔진 구동'],
        ['최대 직선 견인력', '815 kgf (도르래 2:1 배력 시 1,630 kgf)'],
        ['견인 속도', '최대 26 m/min'],
        ['적용 로프', 'Ø10~12mm 전용 섬유로프'],
        ['제품 자중 / 외형 치수', '10.5 kg / 336 × 346 × 253 mm'],
        ['브레이크', '자동 제동 브레이크 시스템']
      ],
      highlights: [
        '10.5kg의 초경량·콤팩트 사이즈로 차량 트렁크나 배낭에 간편하게 싣고 다녀 소규모 벌목·조경·보트·농장 작업에 만능으로 활용됩니다.'
      ],
      applications: ['소규모 벌목·조경', '보트·ATV·농기계 견인', '경량 이동식 견인 작업'],
      safetyTips: ['정격 견인력 초과 시 도르래 배력 시스템을 활용해 장비 부하를 줄이세요.'],
      accessories: ['전용 섬유로프', '스윙 활차'],
      youtube: [
        { id: 'gHo69G-EJhE', title: 'DOCMA VF-80 Bolt 공식 시연 1' },
        { id: '_G2g6wIAokE', title: 'DOCMA VF-80 현장 활용 2' },
        { id: 'RQv008kT8BM', title: 'DOCMA VF-80 상세 동작 3' }
      ],
      gallery: ['official/eng_vf80.jpg', 'docma_vf80_bolt.jpg'],
      links: [
        { label: 'DOCMA 공식 홈페이지', url: 'https://www.docma.it/en/forestwinch/' },
        { label: '오라테크 기존 공식 카탈로그', url: 'http://www.orawinch.co.kr/products/winch/engine/docma/VF80_bolt/r01.htm' }
      ]
    }
  };

  // ==================== 전 제품군(380종+) 자동 프로파일 빌더 ====================
  function reviewedPdpProfile(item) {
    const p = item.oraPdpReview && typeof item.oraPdpReview === 'object' ? item.oraPdpReview : null;
    const partKind = item.oraAccessoryKind || (item.oraAccessory && !/^GG-200AC(?:-W)?$/.test(item.code) ? 'part' : '');
    if (!p && !partKind) return null;
    const a = key => Array.isArray(p?.[key]) ? p[key] : [];
    const fallbackPart = partKind === 'remote' ? '장비 제어용 리모컨' : '장비에 맞춰 사용하는 부속품';
    const specs = a('specs').length ? a('specs') : [
      ['모델 코드', item.code],
      ['시리즈 / 품명', item.oraName || item.series],
      [p?.capLabel || (partKind ? '인양·견인 정격' : '규격'), item.cap],
      ...(partKind ? [['호환 확인', '장비 모델과 실제 부품 규격을 확인해 주세요.']] : (item.spec ? [['세부 사양', item.spec]] : []))
    ];
    const youtube = a('youtube').filter(v => v && /^[A-Za-z0-9_-]{11}$/.test(String(v.id || '')) && typeof v.title === 'string' && v.title.trim());
    const links = a('links').filter(l => l && typeof l.label === 'string' && /^https:\/\//i.test(String(l.url || '')));
    return {
      maker: p?.maker || item.oraMaker || '공급 사양 확인',
      origin: p?.origin || '세부 사양은 모델 자료 확인',
      makerLabel: p?.makerLabel === '브랜드' ? '브랜드' : '제조사',
      photoOnly: p?.photoOnly === true,
      mediaTitle: typeof p?.mediaTitle === 'string' ? p.mediaTitle : '',
      mediaNotice: typeof p?.mediaNotice === 'string' ? p.mediaNotice : '',
      specNotice: typeof p?.specNotice === 'string' ? p.specNotice : '',
      consultNote: typeof p?.consultNote === 'string' ? p.consultNote : '',
      tagline: p?.tagline || (partKind ? fallbackPart + '입니다.' : item.oraName || item.series || item.code),
      eyebrow: p?.eyebrow || (partKind ? fallbackPart : ''),
      capLabel: p?.capLabel || (partKind ? '인양·견인 정격' : ''),
      ropeLabel: p?.ropeLabel || (partKind ? '적용 사양' : ''),
      categoryLabel: p?.categoryLabel || (partKind ? fallbackPart : ''),
      reviewedContent: true,
      noAddons: partKind || (p && p.noAddons !== false),
      reviewedVideo: Boolean(p && Array.isArray(p.youtube)),
      specs,
      highlights: a('highlights').length ? a('highlights') : [partKind ? '장착 장비와 함께 사용할 때의 규격을 확인해 주세요.' : '아래 제품 제원과 모델별 자료를 확인해 주세요.'],
      safetyTips: a('safetyTips').length ? a('safetyTips') : [partKind ? '장비에 맞는 부속품인지 확인한 뒤 사용해 주세요.' : '사용 전 모델별 용도와 명판의 제한 사항을 확인해 주세요.'],
      applications: a('applications'),
      accessories: a('accessories'),
      youtube,
      youtubeSearchUrl: '',
      gallery: [],
      links,
      questions: a('questions')
    };
  }

  function buildRichProfileForItem(item) {
    const code = String(item.code || '');
    const slug = String(item.oraSlug || '');
    const baseAsset = getAssetBase();
    if (item.hand) {
      const h = item.hand;
      const min = (h.data || []).find(([k]) => k === '브레이크 작동 최소 하중');
      return {
        maker: h.maker,
        origin: h.maker === 'Dutton-Lainson' ? '미국 (Made in USA)' : '원산지 미확인 · 실물 표시 확인 필요',
        tagline: h.intro,
        specs: [
          ['판매 코드', code],
          ['시리즈 / 품명', h.series],
          ...(h.data || []),
          ['치수와 설치 공간', h.dimensions],
          ['자료 출처', h.source]
        ],
        highlights: [h.note, h.dimensions],
        safetyTips: [h.caution, ...(min ? [min.join(': ')] : [])],
        applications: [h.use],
        accessories: [],
        youtube: [],
        youtubeSearchUrl: '',
        gallery: [],
        links: Array.isArray(item.oraRefs) ? item.oraRefs : [],
        questions: Array.isArray(h.questions) ? h.questions : []
      };
    }
    if (item.oraPcaRope) {
      return {
        maker: 'Portable Winch Co.', origin: '캐나다',
        tagline: '저신율 더블브레이드 폴리에스터 견인 로프',
        specs: [['모델 코드', code], ['지름 × 길이', item.rope], ['재질과 파단강도', item.spec]],
        highlights: ['제조사 표기 규격입니다. 공급 여부와 실제 구성은 견적 시 확인하세요.'],
        safetyTips: ['최소 파단강도는 허용 작업하중이나 윈치의 견인력이 아닙니다. 사용 전 장비별 허용 로프 규격을 확인하세요.'],
        gallery: [], youtube: []
      };
    }
    const reviewedContent = reviewedPdpProfile(item);
    if (reviewedContent) return reviewedContent;
    if (item.oraAccessory) {
      const winch = code === 'GG-200AC-W';
      return {
        maker: '실물 제조사 표기 확인 필요', origin: '쌍용리프트 제품 자료 기준',
        tagline: '장비 제어용 무선리모컨 부속품 · 윈치·호이스트 본체가 아닙니다.',
        specs: [
          ['제품 자료의 규격명', winch ? 'GG-200AC(30X5)' : 'GG-200AC(30X7)'],
          ['전원 사양', winch ? '단상 AC 220V / 삼상 AC 380V (별도 형식)' : 'AC 220V · 2점식'],
          ['호환 확인', '장비 모델, 수신기·단자 및 전압 확인']
        ],
        highlights: ['리모컨 자체에는 인양·견인 정격하중이 적용되지 않습니다.'],
        safetyTips: ['본체와 수신기 명판을 확인한 뒤 호환 여부를 문의하세요.'],
        gallery: [], youtube: []
      };
    }
    const ov = PDP_MODEL_OVERRIDES[code];
    if (ov) {
      return {
        ...ov,
        ...(['PCW-5000', 'PCW-4500'].includes(code) ? {
          accessories: [
            ...CATALOG_ITEMS.filter(x => x.oraPcaRope).map(x => `${x.code} (${x.rope} 로프)`),
            ...(ov.accessories || [])
          ]
        } : {}),
        gallery: (ov.gallery || []).map(p => (p.startsWith('http') || p.startsWith('/') || p.startsWith('./') ? p : baseAsset + p)),
        youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(code + ' winch')}`
      };
    }

    const extraLink = item.oraDetailUrl
      ? [{ label: '오라테크 기존 공식 원문 페이지', url: item.oraDetailUrl }]
      : [];

    // 0. 엔진 · 무선 배터리 캡스턴/산림 윈치 폴백 (VF150_AUT, PCW/PCH/APW 등 비하이픈 코드 누락 방지)
    if (slug.startsWith('winch/engine/') || /^(PCW|PCH|APW|VF)/i.test(code)) {
      const isDocma = /^VF/i.test(code) || slug.includes('docma');
      const isApw = /^APW/i.test(code);
      return {
        maker: isDocma ? 'DOCMA (이탈리아)' : 'Portable Winch (캐나다)',
        origin: isDocma ? '이탈리아 (100% Made in Italy)' : (isApw ? '캐나다 (독일 STIHL 36V AP 배터리 협업)' : '캐나다 (Portable Winch 정품)'),
        tagline: isDocma
          ? '이탈리아 도크마 자동 권취·제동 산림 엔진윈치 — 벌목·재선충·험지 장거리 견인 특화'
          : (isApw ? '독일 STIHL 36V AP 프로 배터리 직결 · 단선 1,500kg 무매연 무선 캡스턴 윈치' : '캐나다 포터블 캡스턴 윈치 — 로프 길이 제한 없는 일정 견인력'),
        specs: [
          ['제조사 / 브랜드', isDocma ? 'DOCMA S.r.l. (이탈리아)' : 'Portable Winch Co. (캐나다)'],
          ['모델 코드', code],
          ['품명 / 시리즈', item.series],
          ['정격 견인력', item.cap],
          ['적용 로프 / 와이어', item.rope],
          ['핵심 기술 제원', item.spec]
        ],
        highlights: isDocma
          ? [
              '본체 일체형 드럼 및 특허 자동 로프 정렬 가이드(Automatic 모델)로 로프 꼬임 없이 신속한 원목 집재·회수가 가능합니다.',
              '손을 놓으면 즉시 작동하는 자동 제동 브레이크 시스템으로 경사지 하중 밀림을 안전하게 방지합니다.'
            ]
          : [
              '캡스턴 마찰 드럼 구조로 드럼 층수에 따른 힘 손실(감쇠) 없이 100m 이상 장거리에서도 정격 견인력을 끝까지 일정하게 유지합니다.'
            ],
        applications: ['산림 벌목·원목 집재', '송배전·통신 케이블 포설', '무전원 야외·산악 중량물 견인'],
        safetyTips: ['수평·경사 견인 전용 기종은 인명 및 공중 수직 인양에 사용할 수 없습니다(수직 인양은 PCH-1000/2000 선택).'],
        accessories: ['스윙 도르래 (2배 배력 활차)', '저신율 더블브레이드 로프', '앵커 슬링 벨트'],
        youtube: [],
        youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(code + ' winch')}`,
        gallery: [item.img],
        links: extraLink
      };
    }

    // 1. Power-UP PU / FU / GG / PW / SB / SL / CED / K-300 전동윈치 (PULLEY-* 수동 도르래 오매칭 원천 차단)
    if (!/^PULLEY/i.test(code) && item.oraSubCat !== '도르래/활차' && item.cat !== '수동하역제품' && (/^(PU-|PU$|FU-|FU$|FU-1P|FU-3P|GG|PW1|PW2|SB$|SL$|CED|CEP|K-300|TX-1000T|LM-500)/i.test(code) || slug.startsWith('winch/electric/'))) {
      const isHeavy = /^FU-|FU-3P|SB|TX-1000|LM-500/i.test(code);
      const isSinglePhaseFu = /1060S|1100S|1060-S|1100-S|FU-1P/i.test(code);
      const isDualPhaseFu = /1050B|3050B|300B|500B/i.test(code);
      const is3p = !isSinglePhaseFu && !isDualPhaseFu && /3B$|FU-3P|1060|1100|2000|3000|5000|10000|TX-1000T|LM-500/i.test(code);
      const isComeup = /^(GX|GXR|CP|CWG|CEP)/i.test(code);
      const isK300 = /^K-300/i.test(code);
      const isPowerUp = /^(PU|FU)/i.test(code);
      if (!isComeup && !/^KT/i.test(code)) {
        const resolvedMaker = isK300 ? '엘레판트 (ELEPHANT · 일본)' : (isPowerUp ? '종혁산업 (Power-UP)' : ((item.oraMaker && item.oraMaker !== '오라테크 공식공급') ? item.oraMaker : '오라테크 산업용 전동윈치'));
        return {
          maker: resolvedMaker,
          origin: isK300 ? '일본 (Japan 정품)' : '한국 / 대만 산업 표준 규격',
          tagline: isHeavy
            ? '플랜트·조선·토목·특수 현장 연속 작업용 고하중 산업용 전동윈치'
            : '건설·공장·화물 승강 표준형 고정식 전동윈치 (실측 제원·외형 치수표 제공)',
          specs: [
            ['모델 코드', code],
            ['품명 / 시리즈', item.series],
            ['정격 하중 (1단)', item.cap],
            ['기본 와이어 로프', item.rope],
            ['전원 사양', is3p ? '삼상 220V / 380V (60Hz 산업용)' : '단상 220V / 삼상 사양 확인 (하단 공식 제원표 참조)'],
            ['세부 제원 요약', item.spec],
            ['브레이크 시스템', '전자식 스프링 작동 페일세이프 브레이크 (정전 시 자동 제동)'],
            ['설치 / 제어', '강판 베이스 플레이트 고정식 · 유선 펜던트 기본 / 무선리모컨 확장 가능']
          ],
          highlights: [
            '정전 또는 전원 차단 시 즉시 하중을 잡아주는 페일세이프 전자 브레이크를 탑재해 수직 양중 안전성이 뛰어납니다.',
            '하단 [공식 제원표 & 외형 치수(mm)] 및 [원본 치수 도면]에서 베이스 볼트 간격, 드럼 폭, 전체 길이·높이를 바로 확인하실 수 있습니다.',
            '오라테크 A/S 센터에서 모터·브레이크 라이닝·마그네트 스위치·와이어 교체를 신속하게 지원합니다.'
          ],
          applications: ['건축·인테리어 자재 양중', '공장·플랜트 화물 승강', '농수산·토목 현장 권상'],
          safetyTips: [
            '수직 인양 시 와이어로프는 드럼에 최소 3~5바퀴 이상 항상 남아있어야 합니다.',
            '삼상 모델은 결선 시 상회전 방향(상승/하강)을 무부하 상태에서 반드시 사전 점검하세요.'
          ],
          accessories: ['산업용 무선 리모컨 (2채널/4채널)', '상·하한 리미트 스위치 킷', '고강도 6×19 아연도금 와이어로프 연장', '전용 베이스 프레임 제작'],
          youtube: [],
          youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent('전동윈치 ' + code)}`,
          gallery: [item.img],
          links: extraLink.length ? extraLink : [{ label: '오라테크 전동윈치 공식 목록', url: 'http://www.orawinch.co.kr/products/winch/electric/list-r1.htm' }]
        };
      }
    }

    // 2. COMEUP 대만 컴업 (GX/GXR, CP, CWG, DHC, DV, CEP, CABLEPULLER, CRT-2510)
    if (/^(GX|GXR|CP|CWG|DHC|DV|CEP|CABLEPULLER|CRT-2510)/i.test(code)) {
      const isDv = /^DV-/i.test(code);
      const isDhc = /^DHC/i.test(code);
      const isGx = /^GX/i.test(code);
      const isCwg = /^CWG-/i.test(code);
      return {
        maker: 'COMEUP Industries Inc. (대만)',
        origin: '대만 (Taiwan)',
        tagline: isDv
          ? '차량 구난·견인용 DC 윈치 — 특장차·레카·셀프로더'
          : isDhc
            ? '수직 인양용 브레이크 탑재 — 차량·크레인 탑재용 DC 12V/24V 호이스트 윈치'
            : isGx
              ? '16~21kg 경량 알루미늄 하우징 · 최고 37m/min 고속 건축용 전동윈치'
              : '대만 컴업 전자식 브레이크 · 산업용 정격 AC 전동윈치',
        specs: [
          ['제조사 / 모델', `COMEUP (컴업) · ${code}`],
          ['시리즈 / 구분', item.series],
          ['정격 하중', item.cap],
          ['와이어 로프', item.rope],
          ['핵심 기술 제원', item.spec],
          ['브레이크 시스템', isDv ? '외장형 콘 브레이크(CBS) · 모델별 제원 확인' : '전자식 스프링 브레이크 (IP44/IP54)'],
          ['기어 구조', '열처리 유성 감속 기어 (Planetary Gear Train)'],
          ['보호 등급 / 규격', isDv ? '본체와 리모컨의 방수 적용 범위는 모델별 제조사 제원 확인' : '산업용 정격 설계']
        ],
        highlights: isDv ? [
          '대표 DV 모델에는 드럼 외부에 배치된 콘 브레이크(CBS)가 적용됩니다.',
          '대표 DV 모델의 제조사 제원에는 DC 직권 모터와 3단 유성 감속기가 표기됩니다.',
          '일부 DV 모델의 제조사 제원에 방수 유선 리모컨과 밀폐형 접촉기가 명시됩니다. 본체 보호 등급과는 별개입니다.'
        ] : [
          '전 세계 60개국 이상에 수출되는 대만 COMEUP 정품으로 기어 가공 정밀도, 모터 수명, 브레이크 신뢰성이 뛰어납니다.',
          isGx ? '분당 최대 30~37m의 빠른 권상 속도로 고층 건축 현장 자재 인양 작업 시간을 크게 줄여줍니다.' : '긴 드럼·고토크 감속비 설계로 공장·플랜트·호이스트 연속 작업에 적합합니다.',
          '컴업 부품은 모델명과 명판을 기준으로 호환과 공급 여부를 안내합니다.'
        ],
        applications: isDv
          ? ['셀프로더·구난차·레카 특장차', '오프로드·산악 4×4 구조', '중장비 트레일러 상하차']
          : isCwg
            ? ['대형 플랜트·중공업 권상', '교량·터널 토목 공사', '선박·항만 화물 인양']
            : ['고층 건축 자재 양중', '공장 설비·크레인 장착'],
        safetyTips: [
          isDv ? '전압, 정격 견인력과 작동 조건은 해당 모델의 제조사 사용설명서를 기준으로 확인해 주세요.'
               : '정격 하중은 최상층(또는 1단) 기준이며, 전선 연장 시 전압강하 방지를 위해 굵은 규격(2.5~4SQ 이상) 케이블을 사용하세요.'
        ],
        accessories: isDv
          ? ['리모컨 (기본·별도 구성은 모델별 확인)', '스내치 블록 (2배 배력 활차)', '트리세이버 슬링 & 샤클', '전용 마운팅 플레이트']
          : ['산업용 무선 리모컨', '전용 스탠드/거치 브라켓', '고강도 아연도금 와이어로프'],
        youtube: [],
        youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent('COMEUP ' + code + ' winch')}`,
        gallery: [item.img],
        links: [
          { label: 'COMEUP 제조사 홈페이지', url: 'https://www.comeupwinch.com/' },
          ...extraLink
        ]
      };
    }

    // 3. Runva / NVT / Walrus 차량용 DC 12V·24V 윈치 & DC 호이스트
    if (/^(RKEP|RKEX|RKEXC|RKED|RKEN|NVT|WALRUS|EWH)/i.test(code) || slug.startsWith('winch/dc/') || slug.startsWith('winch/dc_hoist/')) {
      const isRunva = /^RK/i.test(code);
      const isNvt = /^NVT/i.test(code);
      const isWalrus = /^WALRUS/i.test(code);
      const isDcHoist = slug.startsWith('winch/dc_hoist/');
      return {
        maker: isRunva ? 'Runva (런바 글로벌 DC 12V/24V 특장·차량용 윈치 정품)'
          : isNvt ? 'NVT (초소형~고용량 12V/24V 배터리 DC 윈치)'
          : isWalrus ? 'COMEUP Walrus (군용·초중량 16.5톤급 특수 수평 윈치)'
          : 'DC 12V/24V 차량 탑재용 전동 호이스트·윈치 (오라테크 공급)',
        origin: isWalrus ? '대만 COMEUP' : '글로벌 전문 제조사 (오라테크 국내 검수·A/S)',
        tagline: isRunva
          ? '12V/24V 차량·셀프로더·구난차·트레일러 전용 고토크 방수 DC 전동윈치 (2속 스피드/대용량 라인업)'
          : isNvt
            ? 'ATV·보트·소형 트럭부터 4톤~8톤 특장차까지 폭넓은 배터리 직결 DC 윈치 시리즈'
            : isDcHoist
              ? '차량 배터리(12V/24V)로 수직 인양 가능 — 소형 트럭 크레인·유지보수 탑재 전용 DC 호이스트'
              : '군용·특수 중장비 구난 및 초대형 견인용 고내구성 DC 윈치',
        specs: [
          ['모델 코드', code],
          ['시리즈 / 구분', item.series],
          ['정격 견인/인양력', item.cap],
          ['전원 전압', 'DC 12V / DC 24V (차량 배터리·특장차 사양 선택 가능)'],
          ['로프 / 와이어', item.rope],
          ['세부 제원 요약', item.spec],
          ['제동 / 클러치', isDcHoist ? '수직 인양용 자동 기계식 브레이크 내장' : '자동 로드홀딩 브레이크 + 프리 스풀링 클러치 (와이어 빠른 인출)'],
          ['원본 치수·제원', '하단 [원본 제원표 · 외형 치수 도면] 이미지를 클릭해 크게 확인하세요']
        ],
        highlights: [
          '차량 배터리(12V 또는 24V)에 직접 연결하여 별도 발전기 없이도 강력한 견인력을 발휘합니다.',
          '하단 원본 실물 사진 및 제원표·외형 치수 도면(마운팅 볼트 패턴, 길이×폭×높이 mm)을 클릭하면 크게 확대해서 보실 수 있습니다.',
          '12V/24V 전압 선택, 와이어/합성로프 교체, 무선리모컨 추가 및 마운트 브라켓 상담을 전화(1600-5157)로 즉시 지원합니다.'
        ],
        applications: ['셀프로더·카캐리어·특장차', '보트·제트스키·농기계 트레일러', 'ATV·4×4 오프로드 구난', '트럭 미니크레인 탑재'],
        safetyTips: [
          'DC 윈치는 시동이 걸린 상태(배터리 충전 중)에서 사용하고, 장시간 연속 견인 시 모터 발열을 식혀가며 작업하세요.',
          '차량용 수평 견인 DC 윈치는 사람·중량물 수직 인양에 사용할 수 없습니다(수직 인양은 DC 호이스트 전용 기종 선택).'
        ],
        accessories: ['스내치 블록 (2배 배력 활차)', '무선 리모컨 세트', '마운팅 플레이트 / 롤러 페어리드', '배터리 전원 차단 킬스위치'],
        youtube: [],
        youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(code + ' winch')}`,
        gallery: [item.img],
        links: extraLink
      };
    }

    // 4. 유압윈치 (Hydraulic Winch — Runva RKH / HV / YAK / BISON / NVH 전체 포함)
    if (slug.startsWith('winch/oil/') || item.oraSubCat === '유압윈치' || /^(RKH|HV-\d|YAK-\d|BISON$|NVH$)/i.test(code)) {
      const hydMaker = /^RKH/i.test(code) ? 'Runva (런바)' : ((item.oraMaker && item.oraMaker !== '오라테크 공식공급') ? item.oraMaker : '산업·선박·특장차용 고토크 유압윈치');
      return {
        maker: hydMaker,
        origin: '글로벌 산업 유압 표준 규격 (오라테크 국내 검수·A/S)',
        tagline: '과열 부담 적음 · 장시간 연속 운전 가능! 렉카·크레인·어선·준설선 전용 유압 모터 구동 윈치',
        specs: [
          ['모델 코드', code],
          ['품명 / 시리즈', item.series],
          ['정격 견인력', item.cap],
          ['구동 방식', '고압 유압 모터(Hydraulic Motor) + 유성 감속 기어 + 밸런스 밸브'],
          ['특징', '전기 모터 대비 발열이 적고 방수·방폭 환경 및 장시간 연속 부하 작업에 적합'],
          ['세부 제원 및 치수', '하단 원본 유압 유량(L/min)·작동압력(Bar)·외형 치수 도면 참조 (클릭 시 확대)']
        ],
        highlights: [
          '차량 PTO 유압 펌프나 선박·플랜트 유압 유니트에 직결해 장시간 쉬지 않고 고하중 연속 견인이 가능합니다.',
          '스파크가 발생하지 않아 해수·우천·방폭·선박 갑판·특장 구난차 현장에 가장 안전한 구동 방식입니다.'
        ],
        applications: ['대형 구난차·셀프로더·크레인', '어선·작업선·항만 계류', '방폭 플랜트·광산·준설 현장'],
        safetyTips: ['차량/설비의 유압 펌프 토출 유량(L/min)과 최대 작동압력(MPa/Bar)에 맞춰 카운터밸런스 밸브를 세팅해야 합니다.'],
        accessories: ['카운터밸런스 밸브', '유압 방향제어 밸브', '에어 클러치 옵션', '롤러 페어리드'],
        youtube: [],
        youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent('유압윈치 ' + code)}`,
        gallery: [item.img],
        links: extraLink
      };
    }

    // 5. KT 전동윈치 (KT-10 휴대용 삼발이 수동 크레인 오분류 방지 & isShock 크래시 제거)
    if (!/^KT-10(\b|$)/i.test(code) && item.cat !== '수동하역제품' && (/^KT-(200|300|450|500|750|1000)/i.test(code) || /^KT_(PLUG|HC)$/i.test(code) || slug.includes('winch/electric/kt'))) {
      return {
        maker: 'KT 산업용 전동윈치 (오라테크 국내 공급)',
        origin: '대만 / 한국 산업 표준',
        tagline: '플러그타입 간편 결선 · 마그네트 고용량 브레이크 — 가성비·내구성 겸비 현장 주력 전동윈치',
        specs: [
          ['모델 코드', code],
          ['정격 하중', item.cap],
          ['와이어 로프', item.rope],
          ['세부 사양', item.spec],
          ['제어/브레이크', /M$/i.test(code) ? '고용량 마그네트 전자 브레이크 (정밀 제동)' : '플러그 타입 탈부착 제어 스위치 + 자동 브레이크']
        ],
        highlights: [
          '제어 스위치와 전원선을 플러그 방식으로 간편하게 탈부착할 수 있어 현장 이동·보관 및 스위치 교체가 매우 쉽습니다.',
          '200kg 경량형부터 1톤 대용량까지 폭넓은 라인업으로 공사 현장과 공장에서 검증된 베스트셀러입니다.'
        ],
        applications: ['건설현장 자재 양중', '공장·창고 고정식 리프트', '농업·축산 시설물 승강'],
        safetyTips: ['마그네트 브레이크형(M)은 고빈도 반복 승강 작업 시 제동 안정성이 더욱 우수합니다.'],
        accessories: ['플러그형 연장 펜던트 스위치', '무선 리모컨 변환 모듈', '와이어로프 30m/50m'],
        youtube: [],
        youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent('전동윈치 ' + code)}`,
        gallery: [item.img],
        links: extraLink.length ? extraLink : [{ label: '오라테크 KT 전동윈치 카탈로그', url: 'http://www.orawinch.co.kr/products/winch/electric/KT_plug/r01.htm' }]
      };
    }

    function buildLkOfficialLinks(codeStr, slugStr, detailUrl) {
      const c = String(codeStr || '').toUpperCase();
      const s = String(slugStr || '').toLowerCase();
      const links = [{ label: 'LK 호이스트 공식 홈페이지', url: 'https://lk.co.kr/ko' }];
      if (/X-?WINCH/i.test(c) || s.includes('x-winch')) {
        links.push({ label: 'LK X-Winch 공식 제품안내', url: 'https://lk.co.kr/ko/catalogue/items/x-winch' });
        links.push({ label: 'LK 제품인증자료 (KCs 안전인증 · ISO · CE)', url: 'https://lk.co.kr/ko/boards/certifications' });
        return links;
      }
      if (/^LK-LT/i.test(c) || s.includes('/lk/lt')) {
        links.push({ label: 'LK LT·LD 저상형 공식 제품안내', url: 'https://lk.co.kr/ko/catalogue/items/lk-chain-hoist-ltld-seires' });
      } else {
        links.push({ label: 'LK DA·DB 시리즈 공식 제품안내', url: 'https://lk.co.kr/ko/catalogue/items/dadb-series-dadb-type' });
      }
      if (detailUrl && /lk\.co\.kr\/ko\/inspections\//i.test(detailUrl)) {
        links.push({ label: 'LK 공식 설계검사자료 원본 페이지', url: detailUrl });
      } else {
        links.push({ label: 'LK 설계검사자료 전체 검색', url: 'https://lk.co.kr/ko/inspections' });
      }
      links.push({ label: 'LK 제품인증자료 (KCs 안전인증 · ISO · CE 인증서)', url: 'https://lk.co.kr/ko/boards/certifications' });
      return links;
    }

    function buildDaesanLinks(detailUrl) {
      const links = [{ label: '대산이노텍 공식 홈페이지', url: 'https://www.daesaninotec.com/' }];
      if (detailUrl && /daesaninotec\.com/i.test(detailUrl)) {
        links.push({ label: '대산이노텍 공식 제품 상세페이지', url: detailUrl });
      }
      return links;
    }

    // 6. 미니·특수·건축구조 윈치 (종혁 Power-UP 단상 체인호이스트 DU-500K/1000K/700/800/KS/시리즈 절대 혼입 금지 — 대만 DUKE 와이어 미니윈치만 화이트리스트 매칭)
    const isDukeMiniWire = /^DU-(160|200|203|210|212|240|250|250A|300|300A|500|500A)$/i.test(code) || /^DUKE/i.test(code);
    const isHoistItem = item.cat === '호이스트' || slug.startsWith('hoist/') || /^DU-(\d+K|700|800|KS|시리즈|SERIES)/i.test(code);
    if (!isHoistItem && (isDukeMiniWire || /^(KIO-|YT-|FY-|KW-|AT-|NS-)/i.test(code) || slug.startsWith('winch/mini/') || slug.startsWith('winch/special/') || slug.startsWith('winch/structure/'))) {
      const hasVerifiedMaker = Boolean(item.oraMaker && item.oraMaker !== '오라테크 공식공급');
      const brandLabel = isDukeMiniWire ? 'DUKE (대만 Chi Zong Machine 정품)'
        : code.startsWith('KIO-') ? 'KIO Winch (대만 Chi Yeah Industrial 정품)'
        : hasVerifiedMaker ? item.oraMaker
        : code.startsWith('NS-') ? 'NAGASAKI (나가사키)'
        : code.startsWith('YT-') ? 'YAMAGATA (야마가타)'
        : code.startsWith('FY-') ? '후지야마 (FUJIYAMA)'
        : code.startsWith('KW-') ? 'KUMAMOTO (쿠마모토)'
        : code.startsWith('AT-') ? 'AKITA (아키타)'
        : `오라테크 ${item.series || '미니·특수·건축용 윈치'}`;
      const miniOrigin = (isDukeMiniWire || code.startsWith('KIO-') || /COMEUP/i.test(brandLabel))
        ? '대만 (Taiwan 정품)'
        : (/LK호이스트|대산|극동|쌍용/.test(brandLabel) ? '대한민국' : '아시아 전문 제조 / 오라테크 직영 검수');
      return {
        maker: brandLabel,
        origin: miniOrigin,
        tagline: '단상 220V 가정용 콘센트 직결 · 고층 비계·옥상·인테리어·특수현장 고속 양중 윈치',
        specs: [
          ['제조사 / 브랜드', brandLabel],
          ['모델 코드', code],
          ['정격 인양 하중', item.cap],
          ['기본 와이어 로프', item.rope],
          ['전원 / 모터 / 속도', item.spec],
          ['안전 장치', '상한 리미트 스위치(과권 방지) + 이중 기계식·전자 브레이크'],
          ['설치 방식', '상부 고리(후크) 걸이식 또는 전용 거치대·삼각대 장착']
        ],
        highlights: [
          '별도 삼상 전기 공사 없이 일반 220V 가정용 콘센트에 꽂아 즉시 사용할 수 있어 인테리어·리모델링·옥상 공사 현장에서 필수 장비입니다.',
          '가벼운 무게로 작업자 혼자 비계 상단·거치대에 설치할 수 있으며, 상한 리미트 스위치가 후크 충돌을 자동 차단합니다.',
          '하단 원본 제원표·외형 치수 도면을 클릭하면 크게 확대해서 상세 치수를 확인하실 수 있습니다.'
        ],
        applications: ['아파트·상가 인테리어 자재 양중', '건축 현장 비계·아시바 양중', '옥상 방수·태양광·에어컨 실외기 인양', '단독주택·창고 2층 화물 승강'],
        safetyTips: [
          '고층(30m 이상) 양중 시 바람에 의한 자재 흔들림 방지 가이드 로프를 함께 사용하세요.',
          '연장 전선은 전압강하 방지를 위해 2.5~4sq 이상 굵은 전선을 단독 사용하세요.'
        ],
        accessories: ['옥상·비계 전용 거치대 (삼각대/암대)', '무선 리모컨 세트', '전용 중량추 & 안전 후크', '예비 카본 브러시'],
        youtube: [],
        youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(code + ' 미니윈치 양중')}`,
        gallery: [item.img],
        links: (/X-?WINCH/i.test(code) || slug.includes('x-winch')) ? [...buildLkOfficialLinks(code, slug, item.oraDetailUrl), ...extraLink] : (extraLink.length ? extraLink : [{ label: '오라테크 미니·특수윈치 목록', url: 'http://www.orawinch.co.kr/products/winch/mini/list-r1.htm' }])
      };
    }

    // 7. 크레인 & 주문제작·특수납품
    const _rawName = String(item.oraName || item.series || '');
    const _isWinchStacker = /윈치스테커|윈치스태커|핸드윈치형리프트|포크리프트/.test(_rawName);
    const _isCraneLike = !(_isWinchStacker) && (
      item.oraRawCat === '크레인 설비' ||
      item.oraSubCat === '크레인' ||
      item.oraSubCat === '건축/구조윈치' ||
      slug.startsWith('crane/') ||
      /크레인|갠트리|겐트리|붐대/.test(_rawName)
    );
    if (item.cat === '제작윈치' || item.cat === '크레인/주문제작' || slug.startsWith('winch/order_made/') || _isCraneLike) {
      const isCrane = _isCraneLike;
      return {
        maker: '오라테크 자체 설계·제작·시공 사업부',
        origin: '대한민국 (오라테크 맞춤 엔지니어링)',
        tagline: isCrane
          ? '지브크레인·오버헤드·갠트리·모노레일 — 공장·현장 맞춤 설계부터 안전검사·시공까지 일괄 지원'
          : '비표준 드럼·방폭·고속·이중드럼·특수 제어반까지 현장 도면 맞춤 1:1 주문제작 윈치',
        specs: [
          ['구분 / 모델', `${code} (${item.series})`],
          ['정격 하중 / 사양', item.cap],
          ['맞춤 설계 범위', isCrane ? '스팬(폭)·양정·주행거리·I빔/H빔 구조계산 및 시공' : '권취량·선속·전압(단상/삼상/DC/유압)·인버터 제어·특수 프레임'],
          ['안전 검사 / 서류', '제작 사양서, 외형 치수 도면, 부하 테스트 검수 지원'],
          ['상세 납품 사례', '하단 실물 제작 사진 및 상세 도면 참조 (클릭 시 확대)']
        ],
        highlights: [
          '기성품으로 해결되지 않는 특수 양정, 초장거리 와이어 권취, 무대/수문/선박/플랜트 맞춤 윈치 및 크레인을 직접 설계·제작합니다.',
          '현장 사진이나 간략한 스케치를 보내주시면 담당 엔지니어가 적정 용량·감속비·제어 방식을 검토해 드립니다.'
        ],
        applications: ['공장 생산라인 크레인 시공', '무대·조명·강당 특수 승강기구', '댐·수문·양식장·선박 특수 윈치', '관공서·플랜트 비표준 설비'],
        safetyTips: ['주문제작·크레인 설비는 현장 실측(전원, 천장고, 지지 구조물 하중) 확인 후 정확한 견적과 납기를 안내드립니다.'],
        accessories: ['인버터 속도 제어반', '산업용 무선 리모컨', '로드셀 과부하 차단장치', '쇼크레스타 소프트스타터'],
        youtube: [],
        youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent('오라테크 ' + item.series)}`,
        gallery: [item.img],
        links: extraLink
      };
    }

    // 8. 전동 호이스트 (종혁 Power-UP DU-*K/700/800/KS, LK, 대산, 극동, LGM, 삼성, 엘레판트, 키토, 쇼크레스타, 부품)
    if (item.cat === '호이스트' || /^LK-/i.test(code) || slug.startsWith('hoist/') || isHoistItem) {
      const isShock = code === 'SHOCK-STAR' || code === 'PARTS05';
      const isHoistPart = isShock || item.oraSubCat === '호이스트부품' || slug.includes('hoist/parts/');
      const hoistMaker = (item.oraMaker && item.oraMaker !== '오라테크 공식공급')
        ? item.oraMaker
        : isShock ? '쇼크레스타 (SHOCK-STAR)'
        : (/^DU-(KS|903KS|904KS|700|시리즈)/i.test(code) || slug.includes('ssy_du') || slug.includes('du-ks') || slug.includes('du-700')) ? '쌍용리프트'
        : /^DU-(\d+K|800|_SERIES)/i.test(code) ? '종혁산업 (Power-UP)'
        : slug.includes('/kd/') ? '극동호이스트 (KUKDONG)'
        : slug.includes('/lgm/') ? 'LGM호이스트'
        : slug.includes('/samsung/') ? '삼성호이스트'
        : slug.includes('/ss/') ? '쌍용리프트'
        : ((code.startsWith('DS-') || slug.startsWith('daesan/')) ? '대산 (DAESAN)' : ((code.startsWith('LK-') || slug.includes('/lk/')) ? 'LK호이스트 ((주)엘케이)' : ((item.oraSubCat === '호이스트(쌍용)' || slug.startsWith('sy_')) ? '쌍용리프트' : '오라테크 취급 정품 (전동 호이스트)')));
      const hoistOrigin = /키토|KITO|엘레판트|ELEPHANT/i.test(hoistMaker)
        ? '일본 (Japan 정품)'
        : (/LK호이스트|대산|극동|삼성호이스트|LGM호이스트/.test(hoistMaker) ? '대한민국' : '한국 / 글로벌 산업용 규격');
      return {
        maker: hoistMaker,
        origin: hoistOrigin,
        tagline: isShock
          ? '호이스트·크레인 기동 충격 및 화물 흔들림(스웨이) 원천 차단 소프트스타트 제어기'
          : '산업용 전동 호이스트 · 로드체인과 보호장치 사양은 모델별 제조사 자료 확인',
        specs: [
          ['모델 코드', code],
          ['시리즈 / 구분', item.series],
          ['정격 하중', item.cap],
          ['로드체인 / 와이어', item.rope],
          ['기본 양정', isHoistPart ? '해당 없음 (제어기·부속품)' : (/DU-700|CK500/i.test(code) ? '기본 3m (연장 주문 가능)' : '표준 4m (현장 맞춤 양정 연장 가능)')],
          ['세부 사양', item.spec],
          ['안전 장치', isShock ? '기동 가속시간(0.5~5초) 미세 조절 · 기어/모터 충격 보호' : '전자식 페일세이프 브레이크 + 상·하한 리미트 + 역상방지(삼상)']
        ],
        highlights: isShock ? [
          '크레인·호이스트 출발 시 발생하는 급격한 덜컹거림과 화물 흔들림을 부드럽게 제어해 정밀 금형·유리·중량물 파손을 예방합니다.',
          '기존 3상 R·S·T 전원선에 간편하게 직렬 연결해 기어박스·모터 수명을 크게 늘려줍니다.'
        ] : [
          '산업 안전 기준을 충족하는 고강도 로드체인/와이어와 전자 브레이크로 공장·금형·크레인 수직 인양에 적합합니다.',
          '정치식(후크걸이형), 수동 기어드 트로리형, 전동 트로리형(I빔 주행), 저상형(로헤드) 등 현장 H빔/I빔 규격에 맞춰 출고됩니다.'
        ],
        applications: ['금형·CNC 머시닝센터 공작물 탈착', '공장 I빔·지브크레인·오버헤드 크레인', '물류창고·정비소 엔진/중량물 인양'],
        safetyTips: ['호이스트는 반드시 수직 인양 전용으로 사용하며, 대각선 끌기(사선 인양)는 체인/와이어 가이드 파손의 원인이 됩니다.'],
        accessories: ['수동/전동 I빔 트로리', '산업용 무선 리모컨 (2~6버튼)', '로드체인 양정 연장', '쇼크레스타 소프트스타터'],
        youtube: [],
        youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent('전동 호이스트 ' + code)}`,
        gallery: [item.img],
        links: (code.startsWith('DS-') || slug.startsWith('daesan/')) ? buildDaesanLinks(item.oraDetailUrl) : ((code.startsWith('LK-') || slug.includes('/lk/')) ? [...buildLkOfficialLinks(code, slug, item.oraDetailUrl), ...extraLink] : (extraLink.length ? extraLink : [{ label: '오라테크 호이스트 카탈로그', url: 'http://www.orawinch.co.kr/products/hoist/lk/list-r1.htm' }]))
      };
    }

    // 9. 수동하역제품 (체인블럭, 레바블럭, 루퍼, 영구자석, 클램프, 트로리, 도비롤러, 삼각대, 도르래, 케이블바이스, 체인타이다운)
    if (
      item.cat === '수동하역제품' ||
      item.cat === '수동하역·도르래' ||
      item.oraRawCat === '수동하역·도르래' ||
      /^(체인블럭|레바블럭|트로리|클램프|도르래\/활차|삼각대|케이블바이스|체인타이다운|영구자석리프터)$/.test(String(item.oraSubCat || '')) ||
      slug.startsWith('manual/') ||
      (slug.startsWith('daesan/') && item.cat !== '전동 호이스트')
    ) {
      const isMag = /^PML-/i.test(code) || slug.includes('magnetic') || item.oraSubCat === '영구자석리프터';
      const isTil = /^(TIL-|S_SERIES|SM_SERIES)/i.test(code) || slug.includes('wirerope') || slug.includes('wr_winch') || item.oraSubCat === '와이어로프윈치';
      const isLever = /^LX-/i.test(code) || slug.includes('block_lever') || item.oraSubCat === '레바블럭';
      const isClamp = slug.includes('clamp') || item.oraSubCat === '클램프';
      const isTrolley = slug.includes('trolley') || item.oraSubCat === '트로리';
      const isDobi = slug.includes('dobi') || slug.includes('jaki') || item.oraSubCat === '도비/롤러';
      const isPulley = slug.includes('dolelae') || slug.includes('pulley') || slug.includes('tripod') || /^KT-10$/i.test(code) || item.oraSubCat === '도르래/활차' || item.oraSubCat === '삼각대';
      const isVice = item.oraSubCat === '케이블바이스' || /VICE/i.test(code);
      const isTieDown = item.oraSubCat === '체인타이다운' || /TIEDOWN/i.test(code);
      const isDaesanMan = code.startsWith('DS-') || slug.startsWith('daesan/');
      if (isTrolley && isDaesanMan && typeof isDsTrolley === 'function' && isDsTrolley(item)) {
        const isEx = /EX/i.test(code);
        return {
          maker: item.oraMaker || '대산 (DAESAN)',
          origin: '원산지 확인 필요 (공급 제품 명판·제조사 자료 기준 안내)',
          tagline: item.spec || (isEx
            ? '스파크 발생 위험 저감 동합금 휠 · 무전해 니켈도금 · 드롭스톱·고무범퍼 적용 방폭형 수동 트로리'
            : '구상흑연주철 고내마모 휠 · 무주유 밀폐형 볼 베어링 적용 수동 플레인(DP)·기어(DG) 트로리'),
          specs: [
            ['모델 코드', code],
            ['시리즈 / 품명', item.oraName || item.series],
            ['정격 하중', item.cap],
            ['표준 빔폭 · 방식', item.rope || '플레인·기어 / 표준 빔폭은 모델별 참조'],
            ['세부 사양', item.spec],
            ['자료 출처', isEx ? '대산이노텍 공식 방폭 카탈로그 36~37쪽' : '대산이노텍 공식 카탈로그 35쪽 및 통합 매뉴얼']
          ],
          highlights: Array.isArray(item.oraFeatures) && item.oraFeatures.length ? item.oraFeatures : [item.spec],
          applications: isEx
            ? ['습윤 환경 설비 정비', '식품공장 장비 교체', '부식 우려 구간 주행', '스파크 저감이 필요한 이송 작업']
            : ['공장 I빔·H빔 레일 주행', '체인블럭·전동호이스트 결합', '금형·설비 부품 수평 이송', '정비용 장비 위치 조정'],
          safetyTips: [
            'I빔·H빔의 플랜지 폭과 레일 상태를 확인해 주세요. H빔은 높이도 해당 모델의 설치 조건에 맞아야 합니다.',
            '조정 와셔와 스페이서는 모델별 조립도에 따라 중앙판 양쪽에 대칭으로 배치하고 잠금너트 체결 상태를 확인해 주세요.',
            '빔 양끝에 이탈 방지 스토퍼가 없으면 설치하거나 운전하지 마세요. 휠의 마모·균열과 이탈 방지 장치의 손상 여부도 점검해 주세요.',
            '트로리와 결합 호이스트 각각의 정격하중을 준수하고, 사선 인양·옆으로 당기기 및 사람 위 이송을 금지합니다.',
            ...(isEx
              ? ['드롭 스톱과 고무범퍼 손상 여부를 점검하고, 위험구역 사용 전 담당 전문가에게 해당 형식의 적합성·롤러 전도성·빔 등전위 연결을 확인받아 주세요.']
              : ['플레인(DP)은 끝단에서 속도를 줄여 스토퍼 충돌을 피하고, 기어(DG)는 핸드체인 꼬임·걸림 시 무리하게 당기지 마세요.'])
          ],
          accessories: [],
          youtube: [],
          youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent('대산이노텍 ' + code)}`,
          gallery: [item.img],
          links: buildDaesanLinks(item.oraDetailUrl)
        };
      }
      const manMaker = (item.oraMaker && item.oraMaker !== '오라테크 공식공급')
        ? item.oraMaker
        : isDaesanMan ? '대산 (DAESAN)'
        : (/엘레판트|엘레펀트|elephant|^C-21$/i.test(code + ' ' + String(item.oraName || '') + ' ' + String(item.series || '') + ' ' + slug) ? '엘레판트 (ELEPHANT · 일본)'
        : (/키토|\bkito\b/i.test(code + ' ' + String(item.oraName || '') + ' ' + slug) ? '키토 (KITO · 일본)'
        : isMag ? 'PML 네오디뮴 영구자석 리프터'
        : isTil ? 'SUPER TIL (슈퍼틸)'
        : isLever ? (/^LX-|MAX/i.test(code + ' ' + String(item.oraName || '')) ? 'MAX (쌍용 MAX)' : '오라테크 취급 정품 (수동 레바블럭)')
        : isClamp ? '산업용 강판·H빔·드럼 리프팅 클램프'
        : isTrolley ? 'I빔 / H빔 주행용 기어드·플레인 트로리'
        : isDobi ? '중량물 이설 도비롤러 · 유압 자키'
        : isPulley ? '중량물 스내치 도르래 · 삼각대(트라이포드)'
        : isVice ? '전선·케이블 포설 인장 바이스'
        : isTieDown ? '중량물 고박용 래칫 체인 타이다운'
        : (/^VC-|V-?TAL/i.test(code + ' ' + String(item.oraName || '')) ? 'V-TAL (바이탈)' : '오라테크 취급 정품 (수동 체인블럭)')));
      const manOrigin = /키토|KITO|엘레판트|ELEPHANT|SUPERTOOL|슈퍼툴/i.test(manMaker)
        ? '일본 (Japan 정품)'
        : (/대산|SUPER TIL/.test(manMaker) ? '대한민국' : '제조사 및 공급 사양 확인');
      return {
        maker: manMaker,
        origin: manOrigin,
        tagline: isMag
          ? '무전원 영구자석 리프터 · 소재와 형상별 허용하중은 제조사 자료 확인'
          : isClamp
            ? '철판 수직·수평 이송 및 H빔 클램핑 전용 고장력 안전 잠금 리프팅 클램프'
            : isDobi
              ? '공장 대형 기계·금형·변압기 중량물 바닥 이설 필수 도비롤러·자키 장비'
              : '전기 없는 야외·공장·선박 어디서나 즉시 투입 가능한 산업 표준 수동 하역장비',
        specs: [
          ['모델 코드', code],
          ['시리즈 / 품명', item.series],
          ['정격 하중', item.cap],
          ['핵심 사양', item.rope],
          ['세부 제원', item.spec],
          ['제원 · 안전 자료', '해당 모델의 제조사 설명서와 적용 조건을 확인해 주세요.']
        ],
        highlights: [
          '전기 공급이 없는 야외·선박·기계실·협소 공간에서도 즉시 투입 가능한 고신뢰 수동 하역 장비입니다.',
          '하단 [원본 제원표 · 외형 치수 도면]에서 턱 개구 폭, 빔 플랜지 적용 범위, 치수(mm)와 자중을 정확히 확인하실 수 있습니다.'
        ],
        applications: ['배관·철골 정렬 및 설치', '기계 장비 도비·이설', '철판·강재·금형 이송', '무전원 현장 중량물 인양·고박'],
        safetyTips: ['정격 하중을 초과하지 않도록 안전율을 확보하고, 사용 전 후크·핀·래치 마모 상태를 점검하세요.'],
        accessories: ['벨트 슬링 & 샤클', '체인 슬링', 'I빔 클램프 / 트로리'],
        youtube: [],
        youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(item.series + ' ' + code)}`,
        gallery: [item.img],
        links: isDaesanMan ? buildDaesanLinks(item.oraDetailUrl) : (extraLink.length ? extraLink : [{ label: '오라테크 수동하역제품 목록', url: 'http://www.orawinch.co.kr/products/manual/block_chain/list-r1.htm' }])
      };
    }

    // 10. 수동 핸드윈치 & PCW 액세서리 (Dutton-Lainson, 후지야마 스텐, 쌍용타이거, PCA)
    if (/^(DLB-|BHW-|HW-|PCA-)/i.test(code) || slug.startsWith('winch/manual/')) {
      const isDutton = /^DLB-/i.test(code) || slug.includes('dutton');
      const isSts = /^HW-/i.test(code) || /스텐|SUS/i.test(item.series);
      const isPca = /^PCA-/i.test(code);
      const manualOraMaker = String(item.oraMaker || '').trim();
      const isDomesticManual = /종혁산업|쌍용리프트/.test(manualOraMaker);
      return {
        maker: isDutton ? 'Dutton-Lainson (미국 네브래스카 1886년 설립 정품)'
          : isSts ? '후지야마 / 올스테인리스(SUS304) 방청 수동윈치'
          : isPca ? 'Portable Winch Co. (캐나다 순정 정품 액세서리)'
          : (manualOraMaker && manualOraMaker !== '오라테크 공식공급') ? manualOraMaker
          : '쌍용타이거 (오토브레이크 수동 핸드윈치)',
        origin: isDutton ? '미국 (Made in USA)' : isPca ? '캐나다 정품' : isDomesticManual ? '대한민국' : '대만 / 한국 산업 정품',
        tagline: isSts
          ? '부식·염분·습기 완벽 차단! 수산·식품공장·양계장·정수장 전용 올스텐(SUS304) 오토브레이크 윈치'
          : isDutton
            ? '미국 정품 TUFFPLATE 방청 도금 · 핸들을 놓는 순간 자동 제동되는 오토브레이크 핸드윈치'
            : isPca
              ? 'PCW 캡스턴 윈치 견인력을 2~4배 증폭하고 현장 효율을 극대화하는 캐나다 순정 부자재'
              : '디스크 마찰 오토브레이크 탑재 · 안전하고 부드러운 산업 표준 수동 핸드윈치',
        specs: [
          ['모델 코드', code],
          ['시리즈 / 품명', item.series],
          ['정격 하중 / 규격', item.cap],
          ['재질 / 로프 사양', item.rope],
          ['세부 제원', item.spec],
          ['브레이크 / 특징', isSts ? 'SUS304 스테인리스 바디 + 자동 브레이크 (해풍·물청소 대응)' : isDutton ? '자동 마찰 브레이크 · 방청 코팅' : isPca ? 'Portable Winch 전 기종 호환' : '자동 브레이크 내장']
        ],
        highlights: isSts ? [
          '몸체·기어 커버·볼트까지 스테인리스(SUS304)를 적용해 바닷가 선박, 양식장, 식품·도축·제약 공장, 하수처리장에서도 녹슬지 않습니다.',
          '오토브레이크 내장으로 손잡이에서 손을 떼는 순간 하중이 정지해 추락 사고를 원천 차단합니다.'
        ] : [
          '현장 작업 환경과 하중에 딱 맞는 오라테크 검증 라인업으로, 와이어/로프 규격 맞춤 세팅 및 즉시 출고가 가능합니다.',
          '하단 원본 제원표·외형 치수 도면 이미지를 클릭하면 베이스 볼트 홀 간격과 치수를 크게 보실 수 있습니다.'
        ],
        applications: isSts ? ['수산·양식장·선박 부두', '식품·제약·클린룸 공장', '하수·정수처리장 수문 개폐', '양계장·축사 급이라인 승강']
          : ['축사·비닐하우스 개폐', '소형 크레인·리프트', '보트·장비 수동 견인'],
        safetyTips: ['오토브레이크 수동윈치는 브레이크 디스크 패드에 절대 그리스나 오일을 바르지 마세요(제동력 상실 주의).'],
        accessories: isSts ? ['SUS304 스테인리스 와이어로프 (Ø5~6mm)', '스텐 안전 후크 & 심블'] : ['아연도금 와이어로프 맞춤 재단', '전용 스냅후크'],
        youtube: [],
        youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(code + ' 수동윈치')}`,
        gallery: [item.img],
        links: [
          ...(isDutton ? [{ label: 'Dutton-Lainson 제조사 홈페이지', url: 'https://www.dutton-lainson.com/' }] : []),
          ...extraLink
        ]
      };
    }

    // 11. 운반하역유압 (파레트트럭, 수동/전동 스태커, 테이블리프트, 드럼운반, 고소작업대, 공조리프트, 대차)
    // 무대설치용장비 전용 프로파일
    if (item.cat === '무대설치용장비' || item.oraRawCat === '무대설치용장비' || /^STAGE-/i.test(code)) {
      const isConsol = /CONSOL|콘솔|컨트롤러|제어반/i.test(code + ' ' + _rawName);
      const isAcc = /ACC|부속|액세서리/i.test(code + ' ' + _rawName);
      return {
        maker: item.oraMaker || '오라테크',
        origin: '제조사·구성별 상이 (견적 시 안내)',
        tagline: isConsol
          ? '공연장·컨벤션·방송 스튜디오용 무대 호이스트 통합 제어 콘솔·컨트롤러'
          : isAcc
            ? '무대 트러스·리깅·호이스트 설치 전용 인증 부속품 및 액세서리'
            : '공연장·전시장·방송국 트러스 상부 설치 전용 저소음 무대 모터·체인호이스트',
        specs: [
          ['모델 코드', code],
          ['시리즈 / 품명', item.series],
          ['정격 하중 / 규격', item.cap],
          ['세부 사양', item.spec]
        ],
        highlights: [
          '무대 트러스·조명·음향 리깅 환경에 맞춘 정밀 동기 제어 및 안전 브레이크 구성을 지원합니다.',
          '현장 트러스 하중, 제어 채널 수, 양정 길이에 맞춰 맞춤 견적과 기술 도면을 안내해 드립니다.'
        ],
        applications: ['공연장·문화예술회관 무대 리깅', '방송 스튜디오·전시장 조명/음향 설치', '컨벤션·다목적 홀 트러스 인양'],
        safetyTips: ['무대 상부 인양 장비는 설치 전 구조 하중 검토와 2차 안전와이어 체결을 반드시 병행하세요.'],
        accessories: ['동기 제어 컨트롤러', '리깅 샤클·슬링', '전용 전원/제어 케이블'],
        youtube: [],
        youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(item.series + ' ' + code)}`,
        gallery: [item.img],
        links: extraLink
      };
    }

    // 케이블 윈치 / 케이블플러 / 윈치카트 / 미니·전동·엔진 윈치 전용 폴백 (스태커 템플릿 오매칭 원천 차단)
    const _isWinchFallback = !_isWinchStacker && (
      item.cat === '전동윈치' ||
      item.cat === '미니/특수윈치' ||
      item.cat === '수동/DC/유압윈치' ||
      item.oraRawCat === '산업용 전동윈치' ||
      item.oraRawCat === '미니·특수윈치' ||
      /^(전동윈치|미니윈치|엔진윈치|배터리윈치)$/.test(String(item.oraSubCat || '')) ||
      /윈치|케이블플러|WINCH/i.test(_rawName)
    );
    if (_isWinchFallback) {
      const isCablePuller = /케이블\s*윈치|케이블플러|H-2500|HC-3500/i.test(code + ' ' + _rawName);
      const isWinchCart = /윈치카트|유리구르마|GC-300/i.test(code + ' ' + _rawName);
      const isEngineRope = /엔진\s*로프|JW3000/i.test(code + ' ' + _rawName);
      const isMiniRc = /무선리모컨|MINI-RC/i.test(code + ' ' + _rawName);
      const isMiniWinch = !isCablePuller && !isWinchCart && !isEngineRope && !isMiniRc && (
        item.cat === '미니/특수윈치' || item.oraSubCat === '미니윈치' || /미니윈치|TY-100|PA-300|PA-500|SY-TY/i.test(code + ' ' + _rawName)
      );
      return {
        maker: item.oraMaker || '오라테크 공식공급',
        origin: '제조사별 상이 (하단 제원표 확인)',
        tagline: isCablePuller
          ? '전력·통신 지중 관로 케이블 포설·견인 전용 고토크 케이블 윈치'
          : isWinchCart
            ? '유리·석재·판재·건자재 현장 이동 및 양중 작업용 이동식 윈치카트'
            : isEngineRope
              ? '전기 없는 야외·산림·관로 현장에서 즉시 사용하는 엔진 구동 로프 윈치'
              : isMiniRc
                ? '단상 미니윈치 원격 제어용 전용 무선 리모컨 세트'
                : isMiniWinch
                  ? '단상 220V 콘센트 직결 · 소형 경량 현장 양중용 미니 전동윈치'
                  : '산업·건설 현장 자재 견인 및 인양 작업용 전동윈치',
        specs: [
          ['모델 코드', code],
          ['시리즈 / 품명', item.series],
          ['정격 하중', item.cap],
          ['로프 / 체인', item.rope],
          ['세부 사양', item.spec]
        ],
        highlights: isCablePuller ? [
          '지중 전력선·통신선 관로 포설 및 장거리 케이블 견인 작업에 맞춘 안정적인 구동력과 장력 제어를 제공합니다.',
          '하단 상세 제원·치수 이미지를 클릭하면 정격 견인력, 와이어 규격, 외형 치수를 크게 확인하실 수 있습니다.'
        ] : isWinchCart ? [
          '대형 유리·석재·건축 자재를 현장 내에서 안전하게 이동·거치하며 윈치 작업과 연계할 수 있습니다.',
          '하단 상세 제원표를 통해 적재 하중과 차체 규격을 확인하실 수 있습니다.'
        ] : [
          '현장 전원(단상/삼상)과 작업 하중·양정 조건에 맞춰 안정적인 인양·견인 성능을 제공합니다.',
          '하단 원본 제원표·치수 도면을 클릭해 상세 사양을 확인하고 담당 엔지니어와 맞춤 상담을 받으실 수 있습니다.'
        ],
        applications: isCablePuller
          ? ['지중 전력·통신 케이블 관로 포설', '변전소·공장 간선 케이블 견인', '전기·토목 시공 현장']
          : isWinchCart
            ? ['건축 현장 유리·석재·창호 운반', '실내외 자재 이동 및 설치']
            : isEngineRope
              ? ['산림·벌목·전원 없는 야외 견인', '농임업·토목·장비 회수']
              : ['건설·인테리어 현장 자재 양중', '공장·창고 화물 인양 및 견인'],
        safetyTips: isCablePuller ? [
          '케이블 견인 전 본체 앵커 고정 상태와 와이어로프·가이드 롤러 정렬을 반드시 점검하세요.',
          '정격 견인 하중을 초과하지 않도록 하고, 작업 반경 내 인원 접근을 통제하세요.'
        ] : [
          '정격 하중을 초과해 사용하지 마시고, 작업 전 와이어로프 손상·브레이크 작동 상태를 점검하세요.'
        ],
        accessories: isCablePuller
          ? ['스내치 활차 (배력 도르래)', '케이블 그립·스위벨', '연장 와이어로프', '무선 리모컨']
          : ['무선 리모컨 세트', '연장 와이어로프', '전용 거치 브라켓'],
        youtube: [],
        youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(item.series + ' ' + code)}`,
        gallery: [item.img],
        links: extraLink
      };
    }

    const isNonSelfPropelledWork = /^(PL-SERIES|DYT-D|DYT2-|GTWY-SERIES|AWP-SERIES)/i.test(code);
    const isScissor = /^JCPT/i.test(code) || (slug.includes('sy_work') && !isNonSelfPropelledWork);
    const isAerialLift = !isScissor && slug.includes('sy_work');
    const isElecStacker = !isAerialLift && (/^(SEF|EDYC)-/i.test(code) || (/전동/.test(item.series) && !/윈치|호이스트|크레인/.test(item.series)));
    const isPallet = /^JH-/i.test(code) || slug.includes('pallet');
    const isTable = slug.includes('table');
    const isDrum = slug.includes('drum');
    const liftMaker = (item.oraMaker && item.oraMaker !== '오라테크 공식공급')
      ? item.oraMaker
      : ((/^ih_/i.test(slug)) ? 'Runva (런바)' : ((/^jh_/i.test(slug) || /jhlift\.or\.kr/i.test(String(item.oraMakerUrl || ''))) ? '종혁산업' : (isScissor ? '딩리 (DINGLI)' : '쌍용리프트')));
    const liftOrigin = /Bishamon|비샤몬/i.test(liftMaker) ? '일본 (Japan 정품)' : '한국 / 글로벌 산업용 규격';
    return {
      maker: liftMaker,
      origin: liftOrigin,
      tagline: isScissor
        ? '실내외 천장 배관·전기·소방 공사 필수 — 24V 전동 자주식 시저스·수직 고소작업대'
        : isAerialLift
          ? '실내 천장 배관·전기·조명 유지보수용 경량·수직 마스트 고소작업대'
          : isTable
            ? '금형 교체·조립 라인·작업대 높이 맞춤용 유압/전동 시저스 테이블 리프트'
            : isDrum
              ? '200L 철·플라스틱 드럼통 1인 안전 운반·상승·회전 투입 전용 드럼리프트/포터'
              : isElecStacker
                ? '버튼 하나로 힘들이지 않고 상하차! 물류창고·1톤 트럭 적재용 전동 스태커'
                : isPallet
                  ? '고하중 · 우레탄 저소음 바퀴 — 물류창고·공장 표준 핸드파레트 트럭'
                  : '전기 없이 페달·핸들로 간편 상승 — 유지비 부담 적은 산업용 수동 유압 스태커·운반장비',
      specs: [
        ['모델 코드', code],
        ['시리즈 / 품명', item.series],
        ['정격 하중', item.cap],
        ['양정 / 작업높이 / 포크', item.rope],
        ['세부 사양', item.spec],
        ['구동 / 안전 장치', isScissor ? '24V 딥사이클 배터리 · 경사경보·포트홀 가드·비상하강 밸브' : isAerialLift ? '모델별 수동·AC/DC 승강 구동 · 아웃트리거·안전난간·비상하강 장치 (제원표 기준)' : isElecStacker ? 'DC 배터리 유압 상승 · 전자브레이크 · 비상정지 스위치' : '고강도 일체형 유압 실린더 · 과부하 바이패스 밸브 · 풋 브레이크']
      ],
      highlights: (isScissor || isAerialLift) ? [
        '슬림한 차체로 일반 출입문과 화물 엘리베이터 통과가 가능해 실내 천장 설비·전기·덕트·소방 공사에 매우 효율적입니다.',
        '하단 원본 제원표·치수 도면을 클릭하면 최대 작업높이, 데크 치수, 최소 회전반경을 크게 확인하실 수 있습니다.'
      ] : [
        '좁은 창고 통로에서도 지게차 없이 파레트·금형·드럼 적재 및 화물차 상하차를 안전하고 경제적으로 해결합니다.',
        '바닥 손상을 최소화하는 고강도 우레탄 바퀴와 안전 풋 브레이크를 기본 장착했습니다.'
      ],
      applications: (isScissor || isAerialLift) ? ['공장·물류센터 천장 전기·소방·덕트 공사', '실내 유지보수·조명 설치'] : ['물류창고·공장 파레트 이송', '1톤~2.5톤 화물차 상하차', '금형·드럼·자재 적재'],
      safetyTips: [
        (isScissor || isAerialLift) ? '작업 전 지면 수평(허용 경사각 이내)을 확인하고 안전난간 및 안전벨트를 반드시 착용하세요.' : '경사면에서는 반드시 하중을 내린 상태로 이동하고, 적재 중심이 포크/테이블 중앙에 오도록 배치하세요.'
      ],
      accessories: isScissor ? ['전용 자동 충전기', '논마킹 타이어'] : isAerialLift ? ['아웃트리거·수평계', '모델별 전용 충전기·옵션'] : ['포크 폭 조절형 옵션', '전용 배터리 충전기'],
      youtube: [],
      youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(item.series + ' ' + code)}`,
      gallery: [item.img],
      links: extraLink.length ? extraLink : [{ label: '오라테크 운반·하역 유압장비 목록', url: 'http://www.orawinch.co.kr/products/lift/sy_stacker/list.htm' }]
    };
  }

  // ==================== 380종 마스터 카탈로그 매칭 & 무누락 병합 엔진 ====================
  function cleanSpecCell(s) {
    if (s && (/404\s*File\s*Not\s*Found|\uFFFD/i.test(String(s)))) return '상세 제원 및 규격은 전화·온라인 상담으로 안내해 드립니다.';
    return String(s || '').replace(/\s+/g, ' ').trim();
  }

  function isRealDetailImg(url) {
    const u = String(url || '').toLowerCase();
    if (!u) return false;
    const isGoogleCdn = /^https?:\/\/(?:lh\d\.googleusercontent\.com\/|storage\.googleapis\.com\/cr-resource\/image\/)/i.test(u);
    if (!isGoogleCdn && !/\.(jpg|jpeg|png|gif|webp)(\?|$)/i.test(u)) return false;
    if (/\/common\/images\//i.test(u)) return false;
    const fname = u.split('/').pop().split('?')[0];
    if (/^(closeup|celink|kcslink|snlink|title_catagori|menu|top_|bt_|btn_|icon|dot|blank|spacer|logo|banner|bar_|line_|arrow|copyright|left_|main_)/i.test(fname)) return false;
    return true;
  }

  function getDetailImgCaption(url, kind, customCaption) {
    if (customCaption && String(customCaption).trim()) return String(customCaption).trim();
    const fname = String(url || '').split('/').pop().split('?')[0].toLowerCase();
    if (kind === 'cert' || /_cert\.(jpg|jpeg|png|webp)$/i.test(fname)) return '안전인증서 (공식 PDF)';
    if (kind === 'dim' || /_dim\.(jpg|jpeg|png|webp)$/i.test(fname)) return '외형도 · 치수도면 (공식 PDF)';
    if (/block_tackle/i.test(fname)) return '도르래 배력 구성도';
    if (/accessories/i.test(fname)) return '호환 액세서리 구성';
    if (/user_guide/i.test(fname)) return '사용 가이드';
    if (/(work_site|slide_|feature)/i.test(fname)) return '실물·현장 상세 사진';
    if (kind === 'spec' || /(spec|dim|size|draw|chisu|table|chart)/i.test(fname)) return '외형 치수·제원 도면';
    return '실물 상세 사진';
  }

  // 제원표 셀 → 그 셀이 처음 나오는 레코드. 모델마다 전체 표를 다시 훑지 않도록 목록당 한 번만 만든다.
  const specCellIndexCache = new WeakMap();
  function getSpecCellIndex(fullList) {
    let idx = specCellIndexCache.get(fullList);
    if (idx) return idx;
    idx = { exact: new Map(), compact: new Map() };
    fullList.forEach((rec, n) => {
      if (String(rec.code || '').toUpperCase() === 'HANDCAR' || String(rec.slug || '').toLowerCase().includes('special/handcar')) return;
      if (!Array.isArray(rec.specTables)) return;
      for (const tbl of rec.specTables) {
        for (const row of tbl) {
          for (const cell of row) {
            const c = String(cell || '').toUpperCase().replace(/\s+/g, '');
            if (!idx.exact.has(c)) idx.exact.set(c, n);
            const compact = c.replace(/[^A-Z0-9]/g, '');
            if (!idx.compact.has(compact)) idx.compact.set(compact, n);
          }
        }
      }
    });
    specCellIndexCache.set(fullList, idx);
    return idx;
  }

  function findMatchingOraRecordForCurated(item, fullList) {
    if (item.hand) return fullList.find(r => r.id === item.hand.id) || null;
    const code = String(item.code || '').toUpperCase();
    const codeCompact = code.replace(/[^A-Z0-9]/g, '');

    // 이 모델들에 유사 코드·접두사 또는 타사 장비 자료를 빌려오지 않습니다.
    if (['PCW-5000HS', 'DU-500K', 'DU-250'].includes(code)) return null;
    if (code === 'PCW-5000' || code === 'PCW-3000LI') {
      return fullList.find(r => String(r.code || '').toUpperCase().replace(/[-_]/g, '') === codeCompact) || null;
    }

    // 1) 스펙 테이블 셀 안에 정확히 모델코드가 있는 경우 최우선 매칭 (예: PU-200B -> winch/electric/PU)
    // 단, 특수장비(HANDCAR 등)가 다른 기본 윈치(PU-200B 등)의 제원을 인용한 경우는 제외
    const cellIdx = getSpecCellIndex(fullList);
    const hitNo = Math.min(cellIdx.exact.get(code) ?? Infinity, cellIdx.compact.get(codeCompact) ?? Infinity);
    if (hitNo !== Infinity) return fullList[hitNo];

    // 2) 코드 직접 매칭 (하이픈 무시)
    for (const rec of fullList) {
      const rc = String(rec.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (rc && rc === codeCompact) {
        return rec;
      }
    }

    // 3) 시리즈별 명시적 슬러그 매핑
    const slugRules = [
      [/^PCW-5000$/i, 'winch/engine/portable/PCW5000'],
      [/^PCW-4000/i, 'winch/engine/portable/PCW4000'],
      [/^PCW-3000LI/i, 'winch/engine/portable/PCW3000-Li'],
      [/^PCW-3000$/i, 'winch/engine/portable/PCW3000'],
      [/^PCW-4500/i, 'winch/engine/portable/PCW4500'],
      [/^APW-6000/i, 'winch/engine/portable/APW6000'],
      [/^VF-150/i, 'winch/engine/docma/VF150'],
      [/^VF-155/i, 'winch/engine/docma/VF155_aut'],
      [/^VF-80/i, 'winch/engine/docma/VF80_bolt'],
      [/^PU-/i, 'winch/electric/PU'],
      [/^FU-(1060S|1100S|1060-S|1100-S|1P)/i, 'CODE:FU-1060S/FU-1100S'],
      [/^FU-(1050|3050)/i, 'CODE:FU-1050B/FU-3050B'],
      [/^FU-(1060|1100|2000|3000|5000|10000|3P)/i, 'CODE:FU-1060~FU-10000'],
      [/^CP-(500|750|900|1000)/i, 'CODE:CP-HD'],
      [/^CP-/i, 'CODE:CP-STD'],
      [/^CWG-(300|500|10077|10151|30075|30151)$/i, 'CODE:CWG-1P3P'],
      [/^CWG-/i, 'CODE:CWG-3P'],
      [/^GXR-/i, 'winch/electric/GXR'],
      [/^GX-/i, 'winch/electric/GX'],
      [/^KT-(500|750|1000)/i, 'winch/electric/KT_hc'],
      [/^KT-/i, 'winch/electric/KT_plug'],
      [/^DV-6000/i, 'winch/dc/DV-6000S'],
      [/^DV-9000/i, 'winch/dc/DV-9i'],
      [/^DV-(12000|15000)/i, 'winch/dc/DV-12'],
      [/^DHC-/i, 'winch/dc_hoist/dhc'],
      [/^RKEP-3500U/i, 'winch/dc/runva/RKEP-3500U'],
      [/^DLB-/i, 'winch/manual/dutton_dlb'],
      [/^BHW-/i, 'winch/manual/sy_bhw'],
      [/^HW-/i, 'winch/manual/fujiyama'],
      [/^DU-1000K/i, 'hoist/sphase/du-1000k'],
      [/^DU-(160|200|300|300A|500)$/i, 'winch/mini/duke'],
      [/^KIO-/i, 'winch/mini/kio'],
      [/^YT-/i, 'winch/mini/yamagata'],
      [/^FY-/i, 'winch/mini/fujiyama'],
      [/^KW-/i, 'winch/mini/kumamoto'],
      [/^AT-/i, 'winch/mini/akita'],
      [/^NS-/i, 'winch/mini/nagasaki'],
      [/^VC-/i, 'manual/block_chain/v-tal'],
      [/^LX-/i, 'manual/block_lever/max'],
      [/^TIL-/i, 'manual/wr_winch/s_series'],
      [/^PML-/i, 'magnetic_lift'],
      [/^JH-2500/i, 'lift/hand/hand01'],
      [/^SHOCK-STAR$/i, 'BORROW:PARTS05'],
      [/^SYC-516$/i, 'BORROW:SYC-SERIES'],
      [/^SEF-4150$/i, 'BORROW:SEF-4120-4150'],
      [/^EDYC-(1025|1530)$/i, 'BORROW:EDYC-ZDYC'],
      [/^JCPT-0807$/i, 'BORROW:JCPT-0807-AC'],
      [/^JCPT-1008HD$/i, 'BORROW:JCPT-1008-AC']
    ];
    for (const [rx, sl] of slugRules) {
      if (rx.test(code)) {
        if (sl.startsWith('BORROW:')) {
          const targetCode = sl.slice(7).toUpperCase();
          const hit = fullList.find(r => String(r.code || '').toUpperCase() === targetCode);
          if (hit) {
            item._borrowSpecOnly = true;
            return hit;
          }
        } else if (sl.startsWith('CODE:')) {
          const targetCode = sl.slice(5).toUpperCase();
          const hit = fullList.find(r => String(r.code || '').toUpperCase() === targetCode);
          if (hit) return hit;
        } else {
          const slLow = sl.toLowerCase();
          const hitExact = fullList.find(r => {
            const rs = String(r.slug || '').toLowerCase().replace(/^\/+|\/+$/g, '');
            return rs === slLow || rs.endsWith('/' + slLow);
          });
          if (hitExact) return hitExact;
          const hit = fullList.find(r => {
            const rs = String(r.slug || '').toLowerCase();
            return rs.includes(slLow) && !(slLow === 'winch/electric/gx' && rs.includes('winch/electric/gxr'));
          });
          if (hit) return hit;
        }
      }
    }
    return null;
  }

  function extractCapAndRopeFromOra(rec) {
    let cap = cleanSpecCell(rec.cap || '');
    if (!cap || cap === '상세 제원표 참조') {
      const m = String(rec.name || '').match(/(\d+(?:\.\d+)?\s*(?:톤|ton|t|kg|lb))/i);
      if (m) cap = m[1];
      else cap = '상세 제원표 참조';
    } else if (/^\d/.test(cap) && !/(kg|톤|ton|lb|t|v|w|kw|hp|cc|mm|cm|m|인치|inch|점식|bar|mpa|hz)/i.test(cap)) {
      cap = cap + ' kg';
    }
    let rope = '상세 도면·제원 참조';
    if (Array.isArray(rec.specTables)) {
      for (const tbl of rec.specTables) {
        const wr = tbl.find(r => /와이어|로프|체인|포크|양정/i.test(String(r[0] || '')));
        if (wr && wr.length > 1) {
          const vals = wr.slice(1).map(cleanSpecCell).filter(Boolean);
          if (vals.length) {
            rope = vals.length > 2 ? `${vals[0]} ~ ${vals[vals.length - 1]}` : vals.join(' / ');
            break;
          }
        }
      }
    }
    const spec = cleanSpecCell(rec.specSummary || rec.name || 'orawinch.co.kr 공식 등록 제품 (상세 도면·제원표 확인)');
    return { cap, rope, spec };
  }

  function extractSpecTableModelTokens(rec) {
    if (!rec) return '';
    const found = new Set();
    const rx = /[A-Z]{1,6}[-_ ]?\d{2,6}[A-Z0-9\-\/]*/gi;
    const scanText = (txt) => {
      const m = String(txt || '').match(rx);
      if (m) m.forEach(tok => { if (tok.length >= 4 && tok.length <= 24) found.add(tok.trim()); });
    };
    if (rec.specSummary) scanText(rec.specSummary);
    if (Array.isArray(rec.specTables)) {
      for (const tbl of rec.specTables) {
        if (!Array.isArray(tbl)) continue;
        tbl.forEach((row, rIdx) => {
          if (!Array.isArray(row)) return;
          row.forEach((cell, cIdx) => {
            if (rIdx === 0 || cIdx === 0) scanText(cell);
          });
        });
      }
    }
    return Array.from(found).slice(0, 40).join(' ');
  }

  function buildSearchAliases(code, name, subCat, rec) {
    const aliases = [code, name, subCat];
    // Runva 폰트 오독 보정: RKEX <-> RKFX, RKED <-> RKFD, RKEN <-> RKFN
    if (/^RKE/i.test(code)) aliases.push(code.replace(/^RKE/i, 'RKF'));
    if (/^RKF/i.test(code)) aliases.push(code.replace(/^RKF/i, 'RKE'));
    if (/NVT/i.test(code)) aliases.push('NVT-2500 NVT-3500 NVT-4500 NVT-10000S NVT-18000');
    if (rec) {
      if (rec.code && rec.code !== code) aliases.push(rec.code);
      if (rec.searchAlias) aliases.push(rec.searchAlias);
      const tblToks = extractSpecTableModelTokens(rec);
      if (tblToks) aliases.push(tblToks);
    }
    return aliases.filter(Boolean).join(' ');
  }

  // 검수 프로필 및 부속품 정보는 정확히 같은 카탈로그 행에만 연결합니다.
  // 큐레이션에 모델 고유 정보가 있으면 원자료 라인업 프로필보다 우선합니다.
  function applyCatalogPdpReview(it, rec, newCatalogItem = false) {
    const sameModel = rec && (newCatalogItem || String(rec.code || '').toUpperCase() === String(it.code || '').toUpperCase());
    if (sameModel) {
      if (rec.summaryDimension) it.rope = rec.summaryDimension;
      if (!it.oraPdpReview && rec.pdpReview && typeof rec.pdpReview === 'object' && !Array.isArray(rec.pdpReview)) {
        it.oraPdpReview = rec.pdpReview;
      }
      if (!it.oraAccessoryKind && /^(?:remote|part)$/.test(rec.accessoryKind || '')) {
        it.oraAccessoryKind = rec.accessoryKind;
      }
      if (rec.pendingVerification === true) it.oraPendingVerification = true;
      if (rec.pdpReview && rec.liftSafe === false) it.liftSafe = false;
    }
    if (/^(?:remote|part)$/.test(it.oraAccessoryKind || '')) {
      it.oraAccessory = true;
      it.liftSafe = false;
      it.noEstimatedPullTable = true;
    }
    if (it.oraPendingVerification) {
      it.liftSafe = false;
      it.noEstimatedPullTable = true;
    }
    if (typeof it.oraPdpReview?.rope === 'string') it.rope = it.oraPdpReview.rope;
  }

  // 한정된 검증 모델에만 적용하며, 이전 백업 JSON도 제외된 자료를 복원하지 못하게 합니다.
  function applyVerifiedPdpItem(it) {
    // Exact curated record: filter only the confirmed borrowed/mixed materials.
    const w1 = it.oraW1Audit;
    if (w1) {
      if (w1.hideMakerTabs) it.oraMakerTabs = null;
      if (w1.disableVariants) it.oraSubModels = [];
      if (Array.isArray(w1.subModels)) it.oraSubModels = w1.subModels.slice();
      if (Array.isArray(w1.tables)) it.oraSpecTables = w1.tables.map(t => t.map(r => r.slice()));
      if (w1.clearOldLink) it.oraDetailUrl = '';
      if (w1.skipImages || w1.onlyImages) {
        const keep = src => {
          const key = String(src || '').split('?')[0].split('/').pop();
          return key && (!w1.skipImages || !w1.skipImages.includes(key)) &&
            (!w1.onlyImages || w1.onlyImages.includes(key));
        };
        for (const name of ['oraDetailImgs']) {
          if (Array.isArray(it[name])) it[name] = it[name].filter(d => keep(typeof d === 'string' ? d : d?.url));
        }
        if (it.cadImg && !keep(it.cadImg)) it.cadImg = '';
      }
    }
    applyCatalogPdpReview(it, null);
    if (it.oraOwnDetail) {
      // Do not inherit artwork or documentation from a different series variant.
      it.oraName = it.oraPdpReview.tagline;
      it.series = it.oraName;
      it.oraMakerUrl = ''; it.oraPdfs = []; it.oraFeatures = [];
      it.oraTextHints = []; it.oraYoutubeIds = []; it.cadImg = '';
      it.oraCode = it.code;
      it.searchAlias = [it.code,it.series,it.oraName,it.oraMaker].join(' ');
      if (it.code === 'JCPT-1008HD') it.oraDetailImgs = [{url: 'details_hq/dt_897e1ea4861e.jpg',kind: 'detail'}];
    }
    if (typeof handWinchItem === 'function') {
      const reviewed = handWinchItem(it.code);
      if (reviewed) {
        Object.assign(it, reviewed);
        delete it._cachedHay;
        delete it._cachedHayAlias;
        return;
      }
    }
    if (typeof isDsTrolley === 'function' && isDsTrolley(it)) {
      it.liftSafe = false;
      it.noEstimatedPullTable = true;
      it.rope = '플레인·기어 / 표준 빔폭은 모델별 참조';
      delete it._cachedHay;
      delete it._cachedHayAlias;
      return;
    }
    const code = it.code;
    const raw = { oraDetailImgs: [], oraSpecTables: [], oraYoutubeIds: [], oraTextHints: [],
      oraPdfs: [], oraMakerTabs: null, oraFeatures: [], oraSubModels: [] };
    if (VERIFIED_PCW_DOCS[code]) {
      const hs = code === 'PCW-5000HS';
      const li = code === 'PCW-3000LI';
      Object.assign(it, raw, {
        cap: hs ? '단선 최대 350 kg (기본 Ø85mm 드럼)' : '단선 최대 1,000 kg (기본 드럼)',
        rope: PCW_ROPE, spec: hs ? '기본 Ø85 mm · 공표 속도 36 m/min · 엔진 작동각 ±20° · 견인 전용'
          : li ? '80/82V 배터리 · 기본 Ø76 mm · 3단 속도 · 견인 전용'
            : '기본 Ø57 mm · 공표 속도 12 m/min · 엔진 작동각 ±20° · 견인 전용',
        oraSubCat: li ? '배터리윈치' : '엔진윈치',
        oraName: li ? '80/82V 무선 배터리 캡스턴 윈치' : hs ? '고속형 엔진 캡스턴 윈치' : '표준형 엔진 캡스턴 윈치',
        series: li ? 'Portable Winch 배터리 캡스턴 윈치' : 'Portable Winch 엔진 캡스턴 윈치',
        oraPdfs: VERIFIED_PCW_DOCS[code], cadImg: '', liftSafe: false, noEstimatedPullTable: true
      });
      if (hs) it.img = window.ORA_NO_IMG_SVG;
    } else if (code === 'GG-200AC' || code === 'GG-200AC-W') {
      const winch = code === 'GG-200AC-W';
      Object.assign(it, raw, {
        oraAccessory: true, liftSafe: false, cap: '해당 없음 (부속품)',
        rope: winch ? 'AC 220V 단상 / AC 380V 삼상' : 'AC 220V · 2점식',
        spec: winch ? 'GG-200AC(30X5) 전동윈치용 무선리모컨' : 'GG-200AC(30X7) 단상호이스트용 무선리모컨',
        oraMaker: '', oraSubCat: winch ? '전동윈치 부속품' : '호이스트부품', cadImg: '', img: window.ORA_NO_IMG_SVG
      });
    } else if (code === 'DU-500K' || code === 'DU_SERIES') {
      Object.assign(it, raw, {
        liftSafe: false, oraPendingVerification: true, cap: '정확한 모델·제원 확인 필요',
        rope: '정확한 모델·제원 확인 필요', spec: '정확한 제조사 제원과 명판 확인',
        oraMaker: code === 'DU_SERIES' ? '종혁산업 (Power-UP)' : '',
        cadImg: '', img: window.ORA_NO_IMG_SVG
      });
      if (code === 'DU_SERIES') it.oraSubModels = ['DU-900', 'DU-901'].map(c => ({ code: c, spec: '제조사 문서와 명판 확인' }));
    } else if (code === 'DU-250') {
      Object.assign(it, raw, { cadImg: '', oraMaker: 'DUKE (대만)', oraSubCat: '미니윈치',
        noEstimatedPullTable: true, img: getAssetBase() + 'DU-250.jpg' });
    } else if (code === 'DU-시리즈') {
      Object.assign(it, raw, {
        cap: '모델별 용량 확인', rope: '기본 체인 길이 4 m',
        spec: '쌍용리프트 DU-900A / DU-901A · 제조사 모델별 사양',
        cadImg: '', oraDetailImgs: [{ url: 'thumbs/hoist_sphase_ssy_du_181.jpg', kind: 'detail' }],
        oraSubModels: [
          { code: 'DU-900A', spec: '용량(kg) 250 · 기본 양정 4 m' },
          { code: 'DU-901A', spec: '용량(kg) 490 · 기본 양정 4 m' }
        ]
      });
    } else if (code === 'Y2-SERIES') {
      Object.assign(it, {
        cap: '모델별 정격하중 확인', rope: '수동 체인 레바블럭',
        spec: 'YⅡ-15 / YⅡ-25 / YⅡ-50 · 모델별 정격하중 확인',
        oraSubModels: [
          { code: 'YⅡ-15', spec: '정격하중(kg) 150' },
          { code: 'YⅡ-25', spec: '정격하중(kg) 250' },
          { code: 'YⅡ-50', spec: '정격하중(kg) 500' }
        ]
      });
    }
  }

  async function fetchOraCatalogJson() {
    const ver = '20261231-review1';
    // Only the verified static export belongs in the public browser, including mirrors.
    const loc = typeof location === 'undefined' ? null : location;
    const localOrMirror = loc && (loc.protocol === 'file:' || /(^|\.)onrender\.com$/i.test(loc.hostname || ''));
    const catalogRoot = localOrMirror ? 'https://www.orawinch.co.kr' : getStaticRoot();
    const url = `${catalogRoot}/ora_catalog_full.json?v=${ver}`;
    const early = typeof window !== 'undefined' && window.__oraCatalogEarly;
    if (early && url.endsWith(early.url)) {
      window.__oraCatalogEarly = null;
      const res = await early.res;
      if (res && res.ok && !res.bodyUsed) return res;
    }
    return fetch(url);
  }

  // 관리자 페이지에서 직접 고친 값(rec.adminEdited)은 여기 미리 정해 둔 값보다 우선한다.
  // 시리즈 하나가 여러 모델로 나뉘어 있으면 어느 모델 값인지 알 수 없으므로 하중·사진은 1:1일 때만 바꾼다.
  function applyAdminEdits(items, records) {
    const edited = new Map(records.filter(r => Array.isArray(r.adminEdited) && r.adminEdited.length).map(r => [r.id, r]));
    if (!edited.size) return;
    const shared = {};
    for (const it of items) if (edited.has(it.oraId)) shared[it.oraId] = (shared[it.oraId] || 0) + 1;
    const compact = s => String(s || '').toUpperCase().replace(/[^0-9A-Z가-힣]/g, '');
    for (const it of items) {
      const rec = edited.get(it.oraId);
      if (!rec || (shared[rec.id] > 1 && compact(rec.code) !== compact(it.code))) continue;
      const has = k => rec.adminEdited.includes(k) && String(rec[k] || '').trim();
      if (has('name')) { it.oraName = rec.name; it.series = `[${rec.subCat || rec.cat}] ${rec.name}`; }
      if (has('cap')) {
        const review = it.oraPdpReview;
        if (review && Array.isArray(review.specs)) {
          // 상세 제원에 옛 하중이 남아 서로 다른 값이 보이지 않게 한다
          let at = review.specs.findIndex(r => r[1] === it.cap);
          if (at < 0) at = review.specs.findIndex(r => /하중|용량|견인|적재|능력/.test(r[0]) && /\d\s*(kg|톤|ton|t|lb)/i.test(r[1]));
          if (at >= 0 && review.specs[at][1] !== rec.cap) it.oraPdpReview = { ...review, specs: review.specs.map((r, n) => (n === at ? [r[0], rec.cap, ...r.slice(2)] : r)) };
        }
        it.cap = extractCapAndRopeFromOra(rec).cap;
      }
      if (has('specSummary')) it.spec = rec.specSummary;
      if (has('thumbLocal')) it.img = window.proxyOraImg(rec.thumbLocal);
      delete it._cachedHay;
      delete it._cachedHayAlias;
    }
  }

  async function bootstrapFullOraCatalog() {
    if (typeof CATALOG_ITEMS === 'undefined' || !Array.isArray(CATALOG_ITEMS)) return;
    try {
      const detailManifestUrl = `${getStaticRoot()}/ora_detail_pages/manifest.json?v=20270102-review2`;
      const [res, cfgRes, mfRes] = await Promise.all([
        fetchOraCatalogJson(),
        fetch(`${getApiBase()}/api/public/homepage-config?t=${Date.now()}`, { cache: 'no-store' }).catch(() => null),
        fetch(detailManifestUrl, { cache: 'no-store' }).catch(() => null)
      ]);
      if (!res.ok) return;
      const rawFullList = await res.json();
      if (!Array.isArray(rawFullList) || !rawFullList.length) return;

      let adminCfg = null;
      if (cfgRes && cfgRes.ok) {
        try { adminCfg = await cfgRes.json(); } catch (_) {}
      }
      window.__ORA_DETAIL_PAGE_CONFIG = (adminCfg && adminCfg.detailPageConfig && typeof adminCfg.detailPageConfig === 'object')
        ? adminCfg.detailPageConfig
        : { globalMode: 'basic', categoryModes: {}, productModes: {} };
      if (mfRes && mfRes.ok) {
        try { window.__ORA_DETAIL_PAGE_MANIFEST = await mfRes.json(); } catch (_) {}
      }
      const hiddenSet = new Set(((adminCfg && adminCfg.hiddenCodes) || []).map(x => String(x || '').toUpperCase()));
      const deletedSet = new Set(((adminCfg && adminCfg.deletedCodes) || []).map(x => String(x || '').toUpperCase()));
      if (adminCfg && adminCfg.siteConfig) {
        const sc = adminCfg.siteConfig;
        const bar = document.getElementById('oraSiteNoticeBar');
        if (bar && sc.noticeEnabled && sc.noticeText) {
          bar.textContent = sc.noticeText;
          bar.style.display = 'block';
        }
        if (sc.heroTitle) {
          const h1 = document.querySelector('.hero h1, #heroTitle, h1');
          if (h1) h1.textContent = sc.heroTitle;
        }
        if (sc.heroSubtitle) {
          const sub = document.querySelector('.hero-sub, .hero p');
          if (sub) sub.textContent = sc.heroSubtitle;
        }
      }
      // 숨김/삭제 처리된 제품 필터링 (fullList + 기존 큐레이션 개별 모델까지 시리즈 단위로 연동 차단)
      const isRecHiddenOrDeleted = (r) => {
        if (!r) return false;
        if (r.hidden) return true;
        const c = String(r.code || '').toUpperCase();
        const id = String(r.id || '').toUpperCase();
        return hiddenSet.has(c) || hiddenSet.has(id) || deletedSet.has(c) || deletedSet.has(id);
      };
      for (let i = CATALOG_ITEMS.length - 1; i >= 0; i--) {
        const it = CATALOG_ITEMS[i];
        const c = String(it.code || '').toUpperCase();
        if (hiddenSet.has(c) || deletedSet.has(c)) {
          CATALOG_ITEMS.splice(i, 1);
          continue;
        }
        const parentRec = findMatchingOraRecordForCurated(it, rawFullList);
        if (parentRec && !it._borrowSpecOnly && isRecHiddenOrDeleted(parentRec)) {
          CATALOG_ITEMS.splice(i, 1);
        }
      }
      const fullList = rawFullList.filter(r => !isRecHiddenOrDeleted(r));

      const baseAsset = getAssetBase();
      const matchedRecordIds = new Set();

      // 1단계: 기존 132종 상세 모델에 orawinch.co.kr 원본 HTML 제원표/치수표 + 원본 도면 이미지 연결
      for (const it of CATALOG_ITEMS) {
        let rec = findMatchingOraRecordForCurated(it, fullList);
        // DU-300·DU-500: 분류·제조사·정렬만 쓰고 DU-300A의 이름·제원표·사진·주소는 쓰지 않음
        if (rec && ['DU-300', 'DU-500'].includes(it.code)) rec = { ...rec, code: '', slug: '', name: 'DUKE(듀크) 미니윈치', detailUrl: '', specTables: [], detailImgs: [], textHints: [] };
        if (rec) {
          it.oraId = rec.id;
          it.oraCode = rec.code || '';
          it.oraSlug = rec.slug;
          it.oraSubCat = rec.subCat || '';
          it.oraMaker = rec.maker || '';
          it.oraName = rec.name || '';
          it.oraRawCat = rec.cat || '';
          it.oraDetailUrl = rec.detailUrl;
          it.oraSpecTables = Array.isArray(rec.specTables) ? rec.specTables : [];
          it.oraDetailImgs = (Array.isArray(rec.detailImgs) ? rec.detailImgs : []).filter(d => isRealDetailImg(d.url));
          it.oraYoutubeIds = Array.isArray(rec.youtubeIds) ? rec.youtubeIds : [];
          it.oraTextHints = Array.isArray(rec.textHints) ? rec.textHints : [];
          it.oraPdfs = Array.isArray(rec.pdfs) ? rec.pdfs : [];
            if (rec.makerTabs) it.oraMakerTabs = rec.makerTabs;
          it.oraFeatures = Array.isArray(rec.features) ? rec.features : [];
          it.oraSubModels = Array.isArray(rec.subModels) ? rec.subModels : [];
          it.oraMakerUrl = rec.makerUrl || rec.jhRefUrl || '';
          applyCatalogPdpReview(it, rec);
          it.priorityGroup = Number(rec.priorityGroup || (rec.featured ? 1 : 4));
          it.sortOrder = Number(rec.sortOrder || 9999);
          it.featured = Boolean(rec.featured || it.priorityGroup === 1);
          it.catalogTieOrder = Number(rec.catalogTieOrder || 0);
          const recCodeAlias = rec.code ? (rec.code + ' ' + String(rec.code).replace(/[-_]/g, '')) : '';
          it.searchAlias = (buildSearchAliases(it.code, rec.name, rec.subCat, rec) + ' ' + recCodeAlias).trim();
          // 다중 모델 페이지가 아닌 1:1 단일 제품 페이지만 중복 제외 표시 (단, WBSR·HANDCAR 등 독립 모델은 절대 삼키지 않음)
          const recCodeUp = String(rec.code || '').toUpperCase();
          const neverSwallow = Boolean(it._borrowSpecOnly) || (recCodeUp === 'WBSR' || recCodeUp === 'HANDCAR');
          const isSeriesMatched = !neverSwallow && /^(PU|FU|CP|CWG|GX|GXR|KT|PCW|VF|APW|DU|KIO|YT|FY|KW|AT|NS|DV|DHC|RKEP|RKEX|RKED|RKEN|RKEXC|DLB|BHW|HW|VC|LX|TIL|PML|LK-DA|JH-)/i.test(it.code);
          if (isSeriesMatched) matchedRecordIds.add(rec.id);
        }
      }

      // 2단계: 기존 132종에 누락된 orawinch.co.kr 전 제품(Runva, NVT, 유압, 크레인, 주문제작, 호이스트, 수동하역, 리프트 등) 100% 추가
      const existingCodes = new Set(CATALOG_ITEMS.map(x => String(x.code || '').toUpperCase()));
      for (const rec of fullList) {
        if (matchedRecordIds.has(rec.id)) continue;

        let rawCode = String(rec.code || rec.id || '').trim().toUpperCase();
        if (!rawCode || rawCode === 'R01' || rawCode === 'LIST' || rawCode === 'INDEX' || rawCode.length <= 1) {
          rawCode = rec.id;
        }
        // 중복 코드 방지 (동일 모델코드 이중 표기 방지: RKEX-5000U-RKEX-5000U 금지)
        let uniqueCode = rawCode;
        if (existingCodes.has(uniqueCode)) {
          const subTag = /호이스트/.test(String(rec.subCat || '')) ? 'HOIST' : '';
          const slugPart = String(rec.slug || '').split('/').pop() || '';
          const cleanSlug = slugPart.toUpperCase().replace(/[^A-Z0-9\-_]/g, '');
          if (subTag && !existingCodes.has(`${rawCode}-${subTag}`)) {
            uniqueCode = `${rawCode}-${subTag}`;
          } else if (cleanSlug && cleanSlug !== rawCode && !cleanSlug.includes(rawCode)) {
            uniqueCode = `${rawCode}-${cleanSlug}`.slice(0, 26);
          }
          if (existingCodes.has(uniqueCode)) {
            uniqueCode = `${rawCode}-${String(rec.id || '').replace(/^ORA-0*/i, '')}`;
          }
        }
        existingCodes.add(uniqueCode);

        const mappedCat = CAT_MAP_FROM_FULL[rec.cat] || '크레인/주문제작';
        const { cap, rope, spec } = extractCapAndRopeFromOra(rec);
        const thumbBase = baseAsset;
        const detailImgs = (Array.isArray(rec.detailImgs) ? rec.detailImgs : []).map(d => (typeof d === 'string' ? { url: d, kind: 'detail' } : d)).filter(d => d && isRealDetailImg(d.url));
        const rawThumb = String(rec.thumbLocal || rec.thumb || (detailImgs[0] && detailImgs[0].url) || '').trim();
        const imgUrl = rawThumb ? (/^https?:\/\//i.test(rawThumb) ? window.proxyOraImg(rawThumb) : (thumbBase + rawThumb)) : window.ORA_NO_IMG_SVG;

        CATALOG_ITEMS.push({
          cat: mappedCat,
          series: `[${rec.subCat || rec.cat}] ${rec.name || uniqueCode}`,
          liftSafe: Boolean(rec.liftSafe),
          priorityGroup: Number(rec.priorityGroup || (rec.featured ? 1 : 4)),
          sortOrder: Number(rec.sortOrder || 9999),
          featured: Boolean(rec.featured || Number(rec.priorityGroup) === 1),
          catalogTieOrder: Number(rec.catalogTieOrder || 0),
          code: uniqueCode,
          cap,
          rope,
          spec,
          img: imgUrl,
          cadImg: detailImgs.length ? window.proxyOraImg(detailImgs[0].url) : imgUrl,
          oraId: rec.id,
          oraSlug: rec.slug,
          oraSubCat: rec.subCat || '',
          oraMaker: rec.maker || '',
          oraName: rec.name || '',
          oraRawCat: rec.cat || '',
          oraDetailUrl: rec.detailUrl,
          oraSpecTables: Array.isArray(rec.specTables) ? rec.specTables : [],
          oraDetailImgs: detailImgs,
          oraYoutubeIds: Array.isArray(rec.youtubeIds) ? rec.youtubeIds : [],
          oraTextHints: Array.isArray(rec.textHints) ? rec.textHints : [],
          oraPdfs: Array.isArray(rec.pdfs) ? rec.pdfs : [],
          oraMakerTabs: rec.makerTabs || null,
          oraFeatures: Array.isArray(rec.features) ? rec.features : [],
          oraSubModels: Array.isArray(rec.subModels) ? rec.subModels : [],
          oraMakerUrl: rec.makerUrl || rec.jhRefUrl || '',
          searchAlias: (buildSearchAliases(uniqueCode, rec.name, rec.subCat) + (rec.searchAlias ? (' ' + rec.searchAlias) : '')).trim()
        });
        applyCatalogPdpReview(CATALOG_ITEMS[CATALOG_ITEMS.length - 1], rec, true);
      }

      CATALOG_ITEMS.forEach(applyVerifiedPdpItem);
      applyAdminEdits(CATALOG_ITEMS, fullList);

      // 총 모델 수 및 탭/카탈로그/모델찾기 UI 즉시 갱신
      document.querySelectorAll('.js-model-count').forEach(el => {
        el.textContent = String(CATALOG_ITEMS.length);
      });
      if (typeof renderFilterBars === 'function') renderFilterBars();
      if (typeof renderCatalog === 'function') renderCatalog();
      try { window.dispatchEvent(new CustomEvent('oraCatalogReady')); } catch (_) {}
      if (typeof updateFinderPreviewCount === 'function') updateFinderPreviewCount();
      if (typeof calcFieldPhysics === 'function') calcFieldPhysics();

    } catch (e) {
      console.warn('[ORA Catalog Merge]', e);
    }
  }

  // ==================== 갤러리 & 영상 헬퍼 ====================
  window.switchPdpMainImg = function (src, thumbEl, idx) {
    const main = document.getElementById('pdpHeroMainImg');
    if (main) {
      main.dataset.jhCleaned = '';
      if (/jhlift\.or\.kr/i.test(String(src || ''))) {
        main.crossOrigin = 'anonymous';
        main.onload = function () { window.cleanJhLogoOnImg && window.cleanJhLogoOnImg(main); };
      } else {
        main.removeAttribute('crossorigin');
        main.onload = null;
      }
      main.src = src;
      main.dataset.rawSrc = src;
      if (typeof idx === 'number') main.dataset.zoomIdx = String(idx);
    }
    document.querySelectorAll('.pdp-thumb-btn').forEach(b => b.classList.remove('active'));
    if (thumbEl) thumbEl.classList.add('active');
  };

  window.switchPdpVideo = function (ytId, btnEl) {
    const iframe = document.getElementById('pdpYoutubeFrame');
    if (iframe) {
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?rel=0`;
      if (btnEl?.textContent) iframe.title = btnEl.textContent.trim();
    }
    const direct = document.getElementById('pdpVerifiedYoutubeDirect');
    if (direct && /^[A-Za-z0-9_-]{11}$/.test(String(ytId || ''))) {
      direct.href = `https://www.youtube.com/watch?v=${ytId}`;
    }
    document.querySelectorAll('.pdp-yt-tab').forEach(b => b.classList.remove('active'));
    if (btnEl) btnEl.classList.add('active');
  };

  window.copyProductDirectLink = function (code) {
    const cleanCode = String(code || '').trim();
    if (!cleanCode) return;
    const url = window.OraProductRouting
      ? window.OraProductRouting.shareUrl(location.href, cleanCode)
      : `${location.origin}${location.pathname}#product=${encodeURIComponent(cleanCode)}`;
    if (typeof window.copyTextWithToast === 'function') {
      window.copyTextWithToast(url, `[${cleanCode}] 직통 링크가 복사되었습니다! 카톡·문자에 바로 붙여넣기 하세요.`);
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => alert(`[${cleanCode}] 직통 링크가 복사되었습니다.\n` + url));
    } else {
      prompt('아래 제품 직통 링크를 복사하세요:', url);
    }
  };

  window.requestConsultFromPdp = function (code) {
    const opts = typeof getSelectedPdpOptions === 'function' ? getSelectedPdpOptions() : [];
    const optStr = opts.length ? ` (+ ${opts.map(o => o.name).join(', ')})` : '';
    if (typeof closeModalById === 'function') closeModalById('pdpModal');
    if (typeof prefillDivisionInquiry === 'function') {
      prefillDivisionInquiry(`${code}${optStr} — 단가·재고·납기 상담 요청`);
    }
  };

  // 제조사 공식 기술자료 탭 전환 핸들러 (제원 / 퍼포먼스 / 악세서리 / 패키지 / 다운로드)
  window.switchPdpMakerTab = function (btn, tabKey) {
    const wrap = btn && btn.closest('.pdp-maker-tabs-wrap');
    if (!wrap) return;
    wrap.querySelectorAll('.pdp-maker-tab-btn').forEach(b => b.classList.toggle('active', b === btn));
    wrap.querySelectorAll('.pdp-maker-tab-panel').forEach(p => {
      p.style.display = (p.dataset.tab === tabKey) ? 'block' : 'none';
    });
  };

  // 제조사 공식 자료 탭 렌더러 (Specifications · Performance · Accessories · Package · Download)
  // Only offer actual product models, not row labels from old catalog tables.
  function pdpSubModels(it) {
    const modelRows = Array.isArray(it?.oraSubModels) ? it.oraSubModels : [];
    const sourceHeaders = /^(?:형식|사양|용량|높이|포크\/플랫폼 규격|승강높이|전체높이|자체중량|조작방식|브레이크|Percentage Duty Cycle|Br[ae]+k[ae] System|Type of Brake|Rope Rewinding|Cable winding|Weight|Textile Cord Diameter)(?:\s*\([^)]*\))?$/i;
    return modelRows.filter(m => m && String(m.code || '').trim() && !sourceHeaders.test(String(m.code).trim()));
  }

  const variantCapLabel = /^(?:정격\s*(?:(?:수직\s*)?인양\s*)?하중|허용\s*(?:(?:작업|적재)\s*)?하중|안전\s*사용\s*하중|적재\s*(?:용량|하중)|(?:정격\s*)?용량|최대\s*견인력)(?:\s*\(\s*(kgf|kg|㎏|lb|t|ton|톤)\s*\))?$/i;
  const variantRopeLabel = /^(?:와이어(?:로프)?(?:\s*규격|\s*길이)?|로프(?:\s*규격|\s*길이)?|(?:로드\s*)?체인(?:\s*규격|\s*길이)?|기본\s*양정|양정|상승높이|승강높이|높이|표준\s*(?:I|H)?빔\s*폭|포크(?:\s*길이|\s*규격)?)(?:\s*\((mm\s*[×x/]\s*m|mm|m)\))?$/i;
  const explicitCapUnit = /\d\s*(?:kgf|kg|㎏|lbs?|ton|톤|t)(?![a-z%°])/i;
  const normalizeModel = value => String(value ?? '').trim().toUpperCase().replace(/[\s_-]+/g, '');
  const unpublishedVariantCap = '해당 모델의 제조사 제원 확인';
  const unpublishedVariantRope = '해당 모델의 규격 자료 확인';

  function variantField(label, value, capacity) {
    const m = String(label ?? '').trim().match(capacity ? variantCapLabel : variantRopeLabel);
    const text = String(value ?? '').trim();
    if (!m || !/\d/.test(text) || /파단|조작|수조력|자중|시험|최소\s*부하/i.test(text)) return '';
    if (capacity) {
      if (/\bkgf?\s*\/\s*(?:mm|cm|m)\b|\b(?:lbf?|lbs)\s*(?:[·*]\s*)?ft\b/i.test(text)) return '';
      if (explicitCapUnit.test(text)) return text;
      if (m[1] && /^[\d,.]+(?:\s*[~–-]\s*[\d,.]+)?$/.test(text)) return text + ' ' + m[1];
      return '';
    }
    if (m[1] && /^[\d,.]+(?:\s*[~–-]\s*[\d,.]+)?$/.test(text) && /^(m|mm)$/i.test(m[1])) return text + ' ' + m[1];
    // A value like 4 × 12 in a chain-dimension column may have no metres at all.
    return /(?:\d\s*(?:mm|m|인치|″)(?![a-z])|[ØΦφ]\s*\d)/i.test(text) ? text : '';
  }

  function resolvePdpSubModel(it, code) {
    const model = pdpSubModels(it).find(m => String(m.code).trim() === String(code || '').trim());
    if (!model) return null;

    const cap = new Set(), rope = new Set();
    const add = (label, value) => {
      const cv = variantField(label, value, true), rv = variantField(label, value, false);
      if (cv) cap.add(cv);
      if (rv) rope.add(rv);
    };
    const matchCode = value => normalizeModel(value) === normalizeModel(model.code);
    const tables = Array.isArray(it.oraSpecTables) ? it.oraSpecTables : [];
    for (const table of tables) {
      if (!Array.isArray(table) || !Array.isArray(table[0]) || table.length < 2) continue;
      const head = table[0];
      const column = head.findIndex((cell, c) => c > 0 && matchCode(cell));
      for (const row of table.slice(1)) {
        if (!Array.isArray(row)) continue;
        if (column > 0) add(row[0], row[column]);
        if (matchCode(row[0])) head.slice(1).forEach((label, n) => add(label, row[n + 1]));
      }
    }
    // The exact per-variant text can supply a labeled unit when the original table does not.
    const hints = String(model.spec || '').split(/\s*[·|]\s*/);
    const fromHints = capacity => {
      const pattern = capacity ? variantCapLabel : variantRopeLabel;
      const candidates = new Set();
      for (const hint of hints) {
        for (const cut of Array.from(hint.matchAll(/[:：\s](?=\s*[\dØΦφ])/g), m => m.index)) {
          const label = hint.slice(0, cut).replace(/[:：]\s*$/, '').trim();
          const value = hint.slice(cut + 1).trim();
          if (!pattern.test(label)) continue;
          const clean = variantField(label, value, capacity);
          if (clean) candidates.add(clean);
          break;
        }
      }
      return candidates.size === 1 ? [...candidates][0] : '';
    };
    const structured = val => typeof val === 'string' ? val.trim() : '';
    const explicitCap = structured(model.cap);
    const explicitRope = structured(model.rope) || structured(model.beam);
    const capVal = explicitCap || (!it.oraPendingVerification && !it.oraAccessory && !it.oraAccessoryKind
      ? (cap.size === 1 ? [...cap][0] : cap.size === 0 ? fromHints(true) : '') : '');
    const ropeVal = explicitRope || (!it.oraPendingVerification
      ? (rope.size === 1 ? [...rope][0] : rope.size === 0 ? fromHints(false) : '') : '');
    const own = String(it.code).trim().toUpperCase() === String(model.code).trim().toUpperCase();
    return {
      code: String(model.code).trim(), spec: String(model.spec || ''),
      capVal: own ? explicitCap || structured(it.cap) : capVal,
      ropeVal: own ? explicitRope || structured(it.rope) : ropeVal
    };
  }

  function currentPdpVariant(it) {
    const modal = document.getElementById('pdpModal');
    if (!modal || modal.style.display === 'none' || modal.dataset.productCode !== it?.code) return null;
    return resolvePdpSubModel(it, window.__SELECTED_PDP_SUBMODEL);
  }

  function pdpSummaryRole(label) {
    const clean = String(label ?? '').trim();
    if (/^(?:모델 코드|모델코드)$/.test(clean)) return 'code';
    if (/^정격\s*하중$/.test(clean)) return 'cap';
    if (/^로프\s*\/\s*체인$/.test(clean)) return 'rope';
    return '';
  }

  window.selectPdpSubModel = function (code) {
    const it = window.CURRENT_PDP_ITEM;
    const modal = document.getElementById('pdpModal');
    if (!modal || !it || modal.dataset.productCode !== it.code) return;
    const variant = resolvePdpSubModel(it, code);
    const cleanCode = variant?.code || '';
    // Independent SKUs must use the same product renderer as a direct visit.
    // A family alias, partial code, or catalog record ID is not a product match.
    const target = cleanCode && window.findOraCatalogItemByCode(cleanCode);
    if (target && target.code !== it.code && !target.hidden &&
        String(target.code).toUpperCase() === cleanCode.toUpperCase()) {
      const sourceCode = modal.querySelector('#pdpReturnToSeries')?.dataset.sourceCode || it.code;
      const active = document.activeElement;
      const fromSelect = active?.id === 'pdpSubModelSelect';
      const fromPill = active?.classList.contains('pdp-submodel-pill');
      // Rebuild the whole modal, including the photo gallery, share/print/quote
      // actions and route. An item with no dedicated sheet uses its own basic PDP.
      window.renderEnhancedProductDetailModal(target.code);
      if (modal.dataset.productCode !== target.code) return;
      const choices = pdpSubModels(target);
      if (choices.some(m => String(m.code).trim() === target.code)) {
        window.selectPdpSubModel(target.code);
      }
      // Some series lead to a product with a smaller selector or none at all.
      if (sourceCode !== target.code && (choices.length < 2 ||
          !choices.some(m => String(m.code).trim() === sourceCode))) {
        const back = document.createElement('button');
        back.id = 'pdpReturnToSeries';
        back.type = 'button';
        back.className = 'pdp-hero-trust-btn';
        back.dataset.sourceCode = sourceCode;
        back.textContent = '← ' + sourceCode + ' 모델 목록';
        back.addEventListener('click', () => window.renderEnhancedProductDetailModal(sourceCode));
        modal.querySelector('.pdp-ed-kpi-strip')?.before(back);
      }
      if (fromSelect || fromPill) {
        const focus = modal.querySelector(fromPill ? '.pdp-submodel-pill.active' : '#pdpSubModelSelect');
        (focus || modal.querySelector('#pdpReturnToSeries'))?.focus({ preventScroll: true });
      }
      return;
    }
    window.__SELECTED_PDP_SUBMODEL = cleanCode;

    modal.querySelectorAll('#pdpSubModelPills .pdp-submodel-pill').forEach(btn => {
      const isMatch = Boolean(cleanCode && btn.dataset.code === cleanCode);
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
      btn.style.background = isMatch ? '#0E448A' : '#FFFFFF';
      btn.style.color = isMatch ? '#FFFFFF' : '#1E293B';
      btn.style.borderColor = isMatch ? '#0E448A' : '#CBD5E1';
    });
    const sel = modal.querySelector('#pdpSubModelSelect');
    if (sel && sel.value !== cleanCode) sel.value = cleanCode;

    const box = modal.querySelector('#pdpSubModelSpecBox');
    if (box) {
      box.replaceChildren();
      box.style.display = variant ? 'flex' : 'none';
      if (variant) {
        const codeText = document.createElement('span');
        codeText.style.cssText = 'font-weight:800;color:#0E448A;font-family:var(--mono,monospace);white-space:nowrap;';
        codeText.textContent = '✓ ' + cleanCode;
        const valueText = document.createElement('span');
        valueText.style.color = '#334155';
        valueText.textContent = variant.spec || '선택한 모델은 상담 및 제품 제원서에 반영됩니다.';
        box.append(codeText, valueText);
      }
    }

    const values = variant ? { code: cleanCode, cap: variant.capVal || unpublishedVariantCap,
      rope: variant.ropeVal || unpublishedVariantRope } : {};
    const update = (target, role) => {
      if (target) target.textContent = values[role] ?? target.dataset.default ?? '';
    };
    update(modal.querySelector('#pdpHeroTitle'), 'code');
    update(modal.querySelector('#pdpKpiCap'), 'cap');
    update(modal.querySelector('#pdpKpiRope'), 'rope');
    // Never rewrite original tables, manufacturer tabs or the family comparison.
    modal.querySelectorAll('.pdp-ed-table--2col [data-pdp-summary-role]')
      .forEach(cell => update(cell, cell.dataset.pdpSummaryRole));
    const note = modal.querySelector('#pdpSummaryScope');
    if (note) note.textContent = variant ? cleanCode + ' · 나머지 항목은 기본 표시 기준' : '';
  };

  function getCategoryAddonOptions(it) {
    if (it.hand) return [];
    if (typeof isDsTrolley === 'function' && isDsTrolley(it)) {
      return [
        { id: 'opt_ds_beam', name: '특수 빔폭(표준 외 I/H빔) 상담' },
        { id: 'opt_ds_hoist', name: '체인블럭·호이스트 결합 사양 상담' },
        { id: 'opt_ds_chain', name: '기어트로리 핸드체인 연장 상담' },
        { id: 'opt_ds_doc', name: '적용 도면·카탈로그·서류 요청' }
      ];
    }
    const cat = String((it && it.cat) || '');
    const sub = String((it && it.oraSubCat) || '');
    if (cat === '운반하역유압' || cat === '운반·유압·리프트' || /파레트|스태커|테이블|드럼|고소|공조|리프트/.test(sub)) {
      return [
        { id: 'opt_wheel', name: '우레탄 / 나일론 바퀴 상담' },
        { id: 'opt_fork', name: '포크 길이·외폭 맞춤 상담' },
        { id: 'opt_delivery', name: '현장 화물·하차 지원 문의' },
        { id: 'opt_parts', name: '정기 점검·예비 부품 문의' }
      ];
    }
    if (cat === '수동하역제품' || cat === '수동하역·도르래' || /체인블럭|레바블럭|트로리|클램프|도비|도르래/.test(sub)) {
      return [
        { id: 'opt_chain_ext', name: '체인 길이 연장(특수 양정)' },
        { id: 'opt_trolley', name: '빔 트로리·클램프 세트' },
        { id: 'opt_cert', name: '시험성적서·인증서류 요청' },
        { id: 'opt_parts', name: '예비 부품·수리 상담' }
      ];
    }
    return (typeof PDP_ADDON_CATALOG !== 'undefined' ? PDP_ADDON_CATALOG : []).filter(o => !(it && it.liftSafe && o.code === 'OPT-PULLEY'));
  }

  function renderMakerOfficialTabsHtml(it, esc) {
    const mt = it && it.oraMakerTabs;
    if (!mt || typeof mt !== 'object') return '';
    const hasSpecs = Array.isArray(mt.specs) && mt.specs.length > 0;
    const hasPerf = mt.performance && Array.isArray(mt.performance.rows) && mt.performance.rows.length > 0;
    const hasAcc = (Array.isArray(mt.accessoriesStd) && mt.accessoriesStd.length > 0) || (Array.isArray(mt.accessoriesOpt) && mt.accessoriesOpt.length > 0);
    const hasPkg = Array.isArray(mt.packageInfo) && mt.packageInfo.length > 0;
    const pdfManuals = (Array.isArray(mt.manuals) ? mt.manuals : []).filter(m => m && /\.pdf(\?|$)/i.test(String(m.url || ''))); const hasMan = pdfManuals.length > 0;
    if (!hasSpecs && !hasPerf && !hasAcc && !hasPkg && !hasMan) return '';

    const tabs = [];
    if (hasSpecs) tabs.push({ key: 'specs', label: '공식 제원 (Specs)' });
    if (hasPerf) tabs.push({ key: 'perf', label: '퍼포먼스 (Performance)' });
    if (hasAcc) tabs.push({ key: 'acc', label: '기본·옵션 악세서리' });
    if (hasPkg) tabs.push({ key: 'pkg', label: '포장·중량 (Package)' });
    if (hasMan) tabs.push({ key: 'man', label: `매뉴얼 PDF (${pdfManuals.length})` });
    const firstKey = tabs[0].key;

    return `
      <div class="pdp-rich-section pdp-maker-tabs-wrap">
        <div class="pdp-sec-head">
          <span><span class="pdp-sec-num">02-B</span>제조사 공식 기술자료 탭 · ${esc(mt.makerName || '공식 제조사')}</span>

        </div>
        <div class="pdp-maker-tab-bar" role="tablist">
          ${tabs.map(t => `<button type="button" role="tab" class="pdp-maker-tab-btn ${t.key === firstKey ? 'active' : ''}" onclick="switchPdpMakerTab(this, '${t.key}')">${esc(t.label)}</button>`).join('')}
        </div>
        ${hasSpecs ? `
          <div class="pdp-maker-tab-panel" data-tab="specs" style="display:${firstKey === 'specs' ? 'block' : 'none'};">
            <div class="pdp-table-scroll">
              <table class="pdp-ed-table pdp-ed-table--2col">
                <tbody>${mt.specs.map(([k, v]) => `<tr><th>${esc(k)}</th><td style="font-weight:600;">${esc(v)}</td></tr>`).join('')}</tbody>
              </table>
            </div>
          </div>
        ` : ''}
        ${hasPerf ? `
          <div class="pdp-maker-tab-panel" data-tab="perf" style="display:${firstKey === 'perf' ? 'block' : 'none'};">
            ${mt.performance.note ? `<div class="pdp-maker-note">ℹ️ ${esc(mt.performance.note)}</div>` : ''}
            <div class="pdp-table-scroll">
              <table class="pdp-ed-table pdp-ed-table--multi">
                <thead><tr>${(mt.performance.headers || []).map(h => `<th style="text-align:center;">${esc(h)}</th>`).join('')}</tr></thead>
                <tbody>${mt.performance.rows.map(r => `<tr>${r.map((c, ci) => ci === 0 ? `<th style="background:#F7F7F5;text-align:left;">${esc(c)}</th>` : `<td class="mono" style="text-align:center;font-weight:700;">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
              </table>
            </div>
          </div>
        ` : ''}
        ${hasAcc ? `
          <div class="pdp-maker-tab-panel" data-tab="acc" style="display:${firstKey === 'acc' ? 'block' : 'none'};">
            <div class="pdp-two-col">
              <div class="pdp-ed-col-box">
                <div style="font-size:15px;font-weight:800;color:#093268;margin-bottom:10px;">기본 포함 구성품 (Standard)</div>
                <ul class="pdp-bullet-list">${(mt.accessoriesStd || []).map((a, i) => `<li><span class="pdp-bullet-num">0${i + 1}</span><span>${esc(a)}</span></li>`).join('')}</ul>
              </div>
              <div class="pdp-ed-col-box muted">
                <div style="font-size:15px;font-weight:800;color:#141414;margin-bottom:10px;">선택 옵션 악세서리 (Optional)</div>
                <ul class="pdp-bullet-list">${(mt.accessoriesOpt || []).map((a, i) => `<li><span class="pdp-bullet-num" style="color:#71717A;">0${i + 1}</span><span>${esc(a)}</span></li>`).join('')}</ul>
              </div>
            </div>
          </div>
        ` : ''}
        ${hasPkg ? `
          <div class="pdp-maker-tab-panel" data-tab="pkg" style="display:${firstKey === 'pkg' ? 'block' : 'none'};">
            <div class="pdp-table-scroll">
              <table class="pdp-ed-table pdp-ed-table--2col">
                <tbody>${mt.packageInfo.map(([k, v]) => `<tr><th>${esc(k)}</th><td class="mono" style="font-weight:600;">${esc(v)}</td></tr>`).join('')}</tbody>
              </table>
            </div>
          </div>
        ` : ''}
        ${hasMan ? `
          <div class="pdp-maker-tab-panel" data-tab="man" style="display:${firstKey === 'man' ? 'block' : 'none'};">
            <div style="display:flex;flex-wrap:wrap;gap:10px;padding:6px 0;">
              ${pdfManuals.map(m => `<a href="${esc(m.url)}" target="_blank" rel="noopener noreferrer" class="pdp-ref-pill pdp-ref-pill--pdf">📄 ${esc(m.label)} ↗</a>`).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  // 알파벳 치수 기호(A, B, C, D, E, R, K, M 등) 한글 병기 매핑
  function annotateDimSymbol(rawText, tbl) {
    const t = cleanSpecCell(rawText);
    const m = t.match(/^([A-Z])(\(mm\))?$/);
    if (!m) return t;
    const ch = m[1];
    const flatTokens = new Set(tbl.flat().map(x => cleanSpecCell(x).replace(/\(mm\)$/i, '').trim()));
    const isPwStyle = flatTokens.has('F') && flatTokens.has('G') && flatTokens.has('H') && flatTokens.has('I');
    const isDuStyle = flatTokens.has('H') && !flatTokens.has('E') && !flatTokens.has('M');
    const isWinchStd = flatTokens.has('K') || flatTokens.has('M') || flatTokens.has('R');
    let kor = '';
    if (isPwStyle) {
      kor = ({ A: '전폭', B: '전고', C: '하부내측', D: '하부외측', E: '전장', F: '드럼폭', G: '드럼직경', H: '측면내측', I: '측면외측' })[ch] || '';
    } else if (isWinchStd) {
      kor = ({ A: '전폭', B: '전고', C: '전장', D: '볼트간격·가로', E: '볼트간격·세로', I: '플랜지경', K: '드럼직경', M: '드럼폭', R: '볼트홀' })[ch] || '';
    } else if (isDuStyle) {
      kor = ({ A: '전폭', B: '깊이', C: '전장', D: '취부간격', H: '전고' })[ch] || '';
    } else {
      kor = ({ A: '가로(폭)', B: '세로(높이)', C: '길이(깊이)', D: '간격', E: '외폭' })[ch] || '';
    }
    return kor ? `${ch} (${kor})` : t;
  }

  // 원본 HTML 제원표/치수표(mm) 렌더러 (규격화된 에디토리얼 기술표 + 외형 치수 도면 자동 연동)
  function renderOraSpecTablesHtml(it, esc, detailZoomItems) {
    const tables = Array.isArray(it.oraSpecTables) ? it.oraSpecTables : [];
    if (!tables.length) return '';
    const targetCompact = String(it.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

    const filteredTables = tables.filter((tbl) => {
      if (!Array.isArray(tbl) || !tbl.length) return false;
      const col0 = tbl.map(r => cleanSpecCell((Array.isArray(r) ? r[0] : '') || ''));
      const bulletCnt = col0.filter(c => /^[·•\-\*\u00b7\u2022\u25aa\u25cf\u25cb\.]$/.test(c) || c === '').length;
      if (bulletCnt >= Math.max(2, Math.ceil(tbl.length * 0.5))) return false;
      const flatText = tbl.flat().map(cleanSpecCell).join(' ');
      if (/설명서를 숙지|초소형,\s*초경량\s*디자인/.test(flatText)) return false;
      // If table header explicitly names specific model codes (e.g., DU-300A, KIO-490) and current model code is absent, skip mismatched table
      const headRow = Array.isArray(tbl[0]) ? tbl[0] : [];
      const headCells = headRow.slice(1).map(c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '')).filter(Boolean);
      const looksLikeModelHeader = /^(모델|모델명|model|형식|품번)/i.test(cleanSpecCell(headRow[0] || '')) && headCells.some(c => /[A-Z]{2,}\d{2,}/.test(c));
      if (looksLikeModelHeader && targetCompact.length >= 4 && /[A-Z]{2,}\d{2,}/.test(targetCompact)) {
        const allNorm = tbl.flat().map(c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''));
        const hasSelf = allNorm.some(c => c === targetCompact || c.includes(targetCompact));
        if (!hasSelf) return false;
      }
      return true;
    });
    if (!filteredTables.length) return '';

    // 외형 치수 도면(CAD) 탐색: detailZoomItems 중 kind==='spec' 우선
    const specDiagrams = Array.isArray(detailZoomItems)
      ? detailZoomItems.filter(d => d.kind === 'spec' || /도면|치수|cad/i.test(d.label || ''))
      : [];
    // 로컬 details_hq 도면(구 홈페이지 A·B·C 치수 도면)을 최우선 선택
    const primaryCad = specDiagrams.find(d => /details_hq\//i.test(String(d.src || ''))) || specDiagrams[0] || null;
    let cadShownOnce = false;

    const htmlTables = filteredTables.map((tbl, tIdx) => {
      if (!Array.isArray(tbl) || !tbl.length) return '';
      const headLetters = (Array.isArray(tbl[0]) ? tbl[0] : []).filter(c => /^[A-Z](\(mm\))?$/.test(cleanSpecCell(c))).length;
      const col0Letters = tbl.map(r => cleanSpecCell((Array.isArray(r) ? r[0] : '') || '')).filter(c => /^[A-Z](\(mm\))?$/.test(c)).length;
      const hasLetterDim = headLetters >= 3 || col0Letters >= 3;
      const isDimTbl = hasLetterDim || tbl.some(row => row.some(c => /^(A|B|C|D|E|M|K|R|치수|외형|mm)$/i.test(cleanSpecCell(c)) || /치수\(mm\)|외형/i.test(cleanSpecCell(c))));
      const label = it.hand
        ? esc(tbl[0][0] + ' · 원도면 단위 미표기')
        : isDimTbl ? `외형 치수표 (단위: mm)` : it.oraPdpReview?.specTableTitle ? esc(it.oraPdpReview.specTableTitle) : `실측 상세 제원표 #${tIdx + 1}`;
      let hiCol = -1;
      let hiRow = -1;
      if (tbl[0] && Array.isArray(tbl[0])) {
        tbl[0].forEach((c, cIdx) => {
          const cc = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
          if (cc && cc === targetCompact) hiCol = cIdx;
        });
      }
      if (hiCol < 0 && targetCompact.length >= 4) {
        tbl.forEach((r, rIdx) => {
          if (rIdx === 0 || !Array.isArray(r)) return;
          const cc = String(r[0] || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
          if (cc && cc === targetCompact) hiRow = rIdx;
        });
      }
      const maxCols = Math.max(...tbl.map(r => Array.isArray(r) ? r.length : 0));
      const isTwoCol = maxCols <= 2;
      const rowsHtml = tbl.map((row, rIdx) => {
        const isHead = rIdx === 0;
        const isHiRow = (rIdx === hiRow && hiRow > 0);
        const paddedRow = Array.from({ length: maxCols }, (_, idx) => (Array.isArray(row) && idx < row.length) ? row[idx] : '-');
        const cells = paddedRow.map((cell, cIdx) => {
          let cellText = cleanSpecCell(cell) || '-';
          if (!it.hand && !(typeof isDsTrolley === 'function' && isDsTrolley(it)) && hasLetterDim && (isHead || cIdx === 0)) {
            cellText = annotateDimSymbol(cellText, tbl);
          }
          const val = esc(cellText);
          const hiStyle = ((cIdx === hiCol && hiCol >= 0) || isHiRow) ? 'background:#EDF2F7;color:#1B365D;font-weight:800;' : '';
          if (isHead) return `<th style="${hiStyle}text-align:${isTwoCol && cIdx === 0 ? 'left' : 'center'};">${val}</th>`;
          if (cIdx === 0) return `<th style="background:${isHiRow ? '#E2ECFA' : '#F7F7F5'};text-align:left;${isHiRow ? 'color:#093268;font-weight:800;' : ''}">${val}</th>`;
          return `<td class="${isTwoCol ? '' : 'mono'}" style="text-align:${isTwoCol ? 'left' : 'center'};${hiStyle}">${val}</td>`;
        }).join('');
        return `<tr>${cells}</tr>`;
      }).join('');

      let cadInlineHtml = '';
      const cad = it.hand ? specDiagrams.find(d => d.label === tbl[0][0]) : (!cadShownOnce && primaryCad);
      if ((hasLetterDim || isDimTbl) && cad) {
        cadShownOnce = true;
        const cadTitle = it.hand ? cad.label : '외형 치수 도면';
        cadInlineHtml = `
          <div class="pdp-dim-cad-box" onclick="openOraImgZoom('${esc(cad.src)}', '${esc(it.code)} ${esc(cadTitle)}', window.__CURRENT_PDP_ZOOM_GALLERY, ${cad.zoomIdx})">
            <div class="pdp-dim-cad-hdr">
              <span>📐 ${it.hand ? esc(cadTitle) : '외형 치수 기준 도면 (아래 표의 알파벳 기호 A·B·C... 위치 참고)'}</span>
              <span class="pdp-dim-cad-zoom">클릭하여 크게 보기 🔍</span>
            </div>
            <img src="${esc(cad.src)}" alt="${esc(it.code)} ${esc(cadTitle)}" loading="lazy" onerror="this.closest('.pdp-dim-cad-box').style.display='none'" />
          </div>
        `;
      }

      return `
        <div style="margin-bottom:${tIdx < filteredTables.length - 1 ? '18px' : '0'};">
          <div style="font-size:14px;font-weight:700;color:#3F3F46;margin-bottom:7px;display:flex;align-items:center;flex-wrap:wrap;gap:6px;">
            <span>${label}</span>
            ${(hiCol >= 0 || hiRow > 0) ? `<span style="font-size:12px;background:#F7F7F5;border:1px solid #D4D4D8;color:#1B365D;padding:2px 7px;border-radius:2px;">${esc(it.code)} 해당 규격</span>` : ''}
          </div>
          ${cadInlineHtml}
          ${!isTwoCol ? `<div class="pdp-scroll-hint">← 표를 좌우로 밀어 전체 제원을 확인하세요 →</div>` : ''}
          <div class="pdp-table-scroll">
            <table class="pdp-ed-table ${isTwoCol ? 'pdp-ed-table--2col' : 'pdp-ed-table--multi'}">${rowsHtml}</table>
          </div>
        </div>
      `;
    }).filter(Boolean).join('');

    if (!htmlTables) return '';
    return `
      <div class="pdp-rich-section">
        <div class="pdp-sec-head">
          <span><span class="pdp-sec-num">03</span>${it.hand ? '도면별 치수표 · 원도면 단위 미표기' : it.oraPdpReview?.specTableTitle ? esc(it.oraPdpReview.specTableTitle) : '실측 제원표 · 외형 치수표 (mm)'}</span>
          <span style="font-size:14px;color:#71717A;font-weight:600;">${it.hand && it.code === 'BHW' ? 'HW-1200 참고값' : '모델 ' + esc(it.code) + ' 기준'}</span>
        </div>
        ${it.oraPdpReview?.specTableNotice ? `<p style="padding:0 16px;color:#44566e;">${esc(it.oraPdpReview.specTableNotice)}</p>` : ''}
        ${htmlTables}
      </div>
    `;
  }

  // ==================== 규격화된 에디토리얼 제품 상세페이지(PDP) 렌더링 ====================
  window.findOraCatalogItemByCode = function (code) {
    if (typeof CATALOG_ITEMS === 'undefined' || !CATALOG_ITEMS.length) return null;
    const rawC = String(code || '').trim();
    if (!rawC) return null;
    const upC = rawC.toUpperCase();
    const normalize = key => String(key || '').toUpperCase().replace(/[-_\s]/g, '');
    const exact = CATALOG_ITEMS.find(item => String(item.code || '').toUpperCase() === upC);
    if (exact) return exact;
    const byId = CATALOG_ITEMS.find(item => String(item.oraId || '').toUpperCase() === upC && upC);
    if (byId) return byId;
    const normC = normalize(upC);
    if (!normC) return null;
    const alias = CATALOG_ITEMS.filter(item => normalize(item.code) === normC || normalize(item.oraCode) === normC);
    return alias.length === 1 ? alias[0] : null;
  };

  // Shared helpers for reviewed manual winches rendered through the standard PDP & A4 spec sheet.
  const handRopeLabel = it => String((it && it.code) || '').startsWith('DLB-') ? '형식별 권취 용량' : '와이어 · 로프';
  const handConsult = '이동할 물체의 무게와 이동 거리, 설치 공간을 알려주세요. 교체 시 명판과 고정 부위 사진도 보내주시면 사양과 납기를 안내드립니다.';
  const isPdfRef = url => /\.pdf(?:[?#]|$)/i.test(String(url || ''));

  function handSpecRows(hand, esc) {
    return (hand.data || []).map(([key, value]) =>
      `<tr><th scope="row">${esc(key)}</th><td>${esc(value)}</td></tr>`
    ).join('');
  }

  function handReferences(hand, esc) {
    return (hand.links || []).map(([label, src]) =>
      `<a class="pdp-ref-pill" href="${esc(normImgUrl(src))}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`
    ).join('');
  }

  function renderPdpQuestionsAndRefs(p, esc) {
    const q = Array.isArray(p.questions) ? p.questions : [];
    const links = Array.isArray(p.links) ? p.links : [];
    const faqHtml = q.length ? `
      <div class="pdp-rich-section">
        <div class="pdp-sec-head"><span><span class="pdp-sec-num">07</span>자주 묻는 질문</span></div>
        <div style="display:grid;gap:10px;">
          ${q.map(([question, answer]) => `
            <details class="pdp-ed-col-box" open style="padding:14px 16px;">
              <summary style="cursor:pointer;font-size:15.5px;font-weight:800;color:#093268;line-height:1.45;">${esc(question)}</summary>
              <p style="margin:8px 0 0;font-size:15px;color:#334155;line-height:1.68;">${esc(answer)}</p>
            </details>
          `).join('')}
        </div>
      </div>` : '';
    const refHtml = links.length ? `
      <div class="pdp-rich-section">
        <div class="pdp-sec-head"><span>공식 참고 자료 (${links.length}건)</span></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          ${links.map(({ label, url }) => `<a class="pdp-ref-pill" href="${esc(normImgUrl(url))}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`).join('')}
        </div>
      </div>` : '';
    return faqHtml + refHtml;
  }

  function resolveDetailAdminMainCat(it) {
    if (!it) return '윈치';
    const rawSub = String(it.oraSubCat || it.subCat || '').trim();
    const rawCat = String(it.oraRawCat || it.cat || '').trim();
    if (/무대/.test(rawSub) || /무대/.test(rawCat)) return '무대설치용장비';
    if (rawSub) {
      if (['체인블럭','레바블럭','와이어로프윈치','트로리','클램프','도비/롤러','도르래/활차','영구자석리프터','삼각대','케이블바이스','체인타이다운'].includes(rawSub)) return '수동제품';
      if (['엔진윈치','엔진·배터리윈치','배터리윈치','전동윈치','미니윈치','특수윈치','건축/구조윈치','수동윈치','DC윈치','DC호이스트','유압윈치'].includes(rawSub)) return '윈치';
      if (rawSub.includes('호이스트')) return '호이스트';
      if (rawSub === '크레인') return '크레인';
      if (['핸드파레트','전동핸드파레트','유압스태커','포크리프트','리치포크리프트','오더피커','테이블리프트','드럼리프트','고소작업대','공조리프트','차량용리프트','엔진리프트','팜잭/하이리프트'].includes(rawSub) || /운반|유압|리프트|파레트|스태커|오더피커/.test(rawSub)) return '운반·하역유압';
      if (['주문형','기본형','전동케이블포설','엔진케이블포설'].includes(rawSub) || rawSub.startsWith('주문제작')) return '제작윈치';
    }
    if (/호이스트/.test(rawCat)) return '호이스트';
    if (/크레인/.test(rawCat)) return '크레인';
    if (/수동하역|수동제품/.test(rawCat)) return '수동제품';
    if (/운반|유압|리프트/.test(rawCat)) return '운반·하역유압';
    if (/제작윈치|주문제작/.test(rawCat)) return '제작윈치';
    return '윈치';
  }

  function resolveManifestEntryUrl(entry, mfVersion) {
    if (!entry || typeof entry !== 'object') return '';
    if (entry.url && /^https?:\/\//i.test(entry.url)) return entry.url;
    if (entry.path) {
      const v = encodeURIComponent(entry.updatedAt || mfVersion || '');
      const sep = entry.path.includes('?') ? '&' : '?';
      return `${getStaticRoot()}/ora_detail_pages/${entry.path}${v ? sep + 'v=' + v : ''}`;
    }
    return '';
  }

  function findDetailPageHtmlUrl(it) {
    const mf = window.__ORA_DETAIL_PAGE_MANIFEST;
    if (!mf || !mf.items || typeof mf.items !== 'object' || !it) return '';
    const candidates = [
      String(it.code || '').trim().toUpperCase(),
      String(it.oraCode || '').trim().toUpperCase(),
      String(it.id || '').trim().toUpperCase(),
      String(it.code || '').trim().toUpperCase().replace(/[^A-Z0-9._\-]+/g, '_'),
      String(it.code || '').trim().toUpperCase().replace(/[-_\s]/g, '')
    ].filter(Boolean);
    for (const c of candidates) {
      const u = resolveManifestEntryUrl(mf.items[c], mf.version);
      if (u) return u;
    }
    const keys = Object.keys(mf.items);
    const normCode = String(it.code || '').replace(/[-_\s]/g, '').toUpperCase();
    if (normCode) {
      const hit = keys.find(k => k.replace(/[-_\s]/g, '').toUpperCase() === normCode);
      if (hit) {
        const u = resolveManifestEntryUrl(mf.items[hit], mf.version);
        if (u) return u;
      }
    }
    return '';
  }

  /* ==================== PCW 6종 3D CAD 외형 · 실측 치수 뷰어 연동 ==================== */
  const PCW_3D_MODEL_MAP = {
    'PCW3000': 'PCW-3000',
    'PCW3000LI': 'PCW-3000LI',
    'PCW4000': 'PCW-4000',
    'PCW4500': 'PCW-4500',
    'PCW5000': 'PCW-5000',
    'PCW5000HS': 'PCW-5000HS'
  };

  function resolvePcw3DModelId(item) {
    if (!item) return '';
    const candidates = typeof item === 'string'
      ? [item]
      : [item.code, item.oraCode, item.id];
    for (const raw of candidates) {
      if (!raw) continue;
      const norm = String(raw).trim().toUpperCase().replace(/[\s_-]+/g, '');
      if (PCW_3D_MODEL_MAP[norm]) return PCW_3D_MODEL_MAP[norm];
    }
    return '';
  }

  function ensurePcw3DStyles() {
    if (typeof document === 'undefined' || document.getElementById('ora-pcw3d-pdp-style')) return;
    const st = document.createElement('style');
    st.id = 'ora-pcw3d-pdp-style';
    st.textContent = [
      '.ora-3d-section{margin:18px 0;padding:16px 18px;border:1px solid #CBD5E1;border-radius:14px;background:linear-gradient(180deg,#F8FAFC 0%,#FFFFFF 100%);box-shadow:0 4px 16px rgba(15,23,42,.05);}',
      '.ora-3d-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:12px;}',
      '.ora-3d-title-group{display:flex;align-items:center;flex-wrap:wrap;gap:8px;}',
      '.ora-3d-badge{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;background:#0E448A;color:#FFFFFF;font-size:12.5px;font-weight:800;letter-spacing:-0.01em;}',
      '.ora-3d-title{font-size:16px;font-weight:800;color:#0F172A;}',
      '.ora-3d-actions{display:flex;align-items:center;flex-wrap:wrap;gap:6px;}',
      '.ora-3d-btn,.ora-3d-link{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:34px;padding:0 12px;border-radius:8px;font-size:13px;font-weight:700;text-decoration:none;cursor:pointer;white-space:nowrap;box-sizing:border-box;transition:background .15s,border-color .15s;}',
      '.ora-3d-btn{background:#093268;color:#FFFFFF;border:1px solid #093268;}',
      '.ora-3d-btn:hover{background:#0E448A;}',
      '.ora-3d-link{background:#FFFFFF;color:#0E448A;border:1px solid #CBD5E1;}',
      '.ora-3d-link:hover{background:#EFF6FF;border-color:#93C5FD;}',
      '.ora-3d-body{border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;background:#0F172A;}',
      '.ora-3d-body[hidden]{display:none !important;}',
      '.ora-3d-frame{width:100%;height:460px;border:0;border-radius:12px;touch-action:none !important;display:block;background:#0F172A;}',
      '.ora-3d-note{margin-top:8px;font-size:12.5px;color:#475569;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;}',
      '@media (max-width:720px){.ora-3d-section{padding:12px;}.ora-3d-frame{height:420px;}.ora-3d-actions{width:100%;}.ora-3d-btn,.ora-3d-link{flex:1 1 auto;padding:0 9px;font-size:12.5px;}}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  }

  window.toggleOraPcw3DViewer = function (btn, bodyId) {
    const body = document.getElementById(bodyId);
    if (!body) return;
    const isHidden = body.hasAttribute('hidden');
    if (isHidden) {
      body.removeAttribute('hidden');
      if (btn) {
        btn.setAttribute('aria-expanded', 'true');
        btn.textContent = '3D 뷰어 닫기';
      }
    } else {
      body.setAttribute('hidden', '');
      if (btn) {
        btn.setAttribute('aria-expanded', 'false');
        btn.textContent = '3D 뷰어 열기';
      }
    }
  };

  function buildPcw3DSectionHtml(item) {
    const modelId = resolvePcw3DModelId(item);
    if (!modelId) return '';
    const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
    ensurePcw3DStyles();
    const base = `${getStaticRoot()}/ora_assets/pcw3d`;
    const encId = encodeURIComponent(modelId);
    const bodyId = `oraPcw3dBody_${modelId.replace(/[^A-Z0-9]/gi, '')}`;
    const viewerUrl = `${base}/viewer.html?model=${encId}`;
    const embedUrl = `${base}/viewer.html?model=${encId}&embed=1`;
    const previewUrl = `${base}/preview.html`;
    return `
        <section class="pdp-rich-section ora-3d-section" data-ora-3d-model="${esc(modelId)}" aria-label="${esc(modelId)} 3D 모델 및 실측 치수">
          <div class="ora-3d-head">
            <div class="ora-3d-title-group">
              <span class="ora-3d-badge">3D CAD 외형 · 실측 치수 (L×W×H · 드럼 Ø)</span>
              <span class="ora-3d-title">${esc(modelId)} 3D 모델 &amp; 실측 치수 보기</span>
            </div>
            <div class="ora-3d-actions">
              <button type="button" class="ora-3d-btn" aria-expanded="true" aria-controls="${esc(bodyId)}" onclick="window.toggleOraPcw3DViewer && window.toggleOraPcw3DViewer(this, '${esc(bodyId)}')">3D 뷰어 닫기</button>
              <a class="ora-3d-link" href="${esc(viewerUrl)}" target="_blank" rel="noopener noreferrer">전체화면 ↗</a>
              <a class="ora-3d-link" href="${esc(previewUrl)}" target="_blank" rel="noopener noreferrer">PCW 6종 비교 ↗</a>
            </div>
          </div>
          <div id="${esc(bodyId)}" class="ora-3d-body">
            <iframe class="ora-3d-frame" data-ora-3d-viewer="true" src="${esc(embedUrl)}" loading="lazy" style="width:100%;height:460px;border:0;border-radius:12px;touch-action:none !important;display:block;" title="${esc(modelId)} 3D 모델 및 실측 치수 뷰어"></iframe>
          </div>
          <div class="ora-3d-note">
            <span>드래그로 360° 회전 · 휠/핀치로 확대·축소 · 치수선/카메라 프리셋 지원</span>
            <span>문의: 오라테크 1600-5157 (견인 전용 · 수직 인양 불가)</span>
          </div>
        </section>`;
  }

  function resolveProductDetailMode(it) {
    const cfg = window.__ORA_DETAIL_PAGE_CONFIG || {};
    const pModes = (cfg.productModes && typeof cfg.productModes === 'object') ? cfg.productModes : {};
    const cModes = (cfg.categoryModes && typeof cfg.categoryModes === 'object') ? cfg.categoryModes : {};
    const codeUp = String(it?.code || '').trim().toUpperCase();
    const oraCodeUp = String(it?.oraCode || '').trim().toUpperCase();
    if (codeUp && pModes[codeUp]) return pModes[codeUp];
    if (oraCodeUp && pModes[oraCodeUp]) return pModes[oraCodeUp];
    const mainCat = resolveDetailAdminMainCat(it);
    if (mainCat && cModes[mainCat]) return cModes[mainCat];
    if (it?.cat && cModes[it.cat]) return cModes[it.cat];
    return cfg.globalMode === 'detail_html' ? 'detail_html' : 'basic';
  }

  window.attachOraRichDetailFrameResize = function (frame) {
    if (!frame) return;
    const syncHeight = () => {
      try {
        const doc = frame.contentDocument || frame.contentWindow?.document;
        if (!doc || !doc.body) return;
        let maxB = 0;
        const win = frame.contentWindow;
        const kids = doc.body ? doc.body.children : [];
        for (let i = 0; i < kids.length; i++) {
          const el = kids[i];
          if (!el || el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'DIALOG' || el.hidden) continue;
          const cs = win && win.getComputedStyle ? win.getComputedStyle(el) : null;
          if (cs && (cs.display === 'none' || cs.visibility === 'hidden' || cs.position === 'fixed')) continue;
          const r = el.getBoundingClientRect();
          if (r.height > 0) {
            const b = Math.ceil(r.bottom + ((win && win.scrollY) || 0));
            if (b > maxB) maxB = b;
          }
        }
        const h = maxB || (doc.body ? doc.body.scrollHeight : 0);
        if (h > 100) frame.style.height = Math.ceil(h) + 'px';
      } catch (_) {}
    };
    syncHeight();
    try {
      const doc = frame.contentDocument || frame.contentWindow?.document;
      if (doc && doc.body) {
        doc.querySelectorAll('img').forEach(img => {
          if (!img.complete) {
            img.addEventListener('load', syncHeight, { once: true });
            img.addEventListener('error', syncHeight, { once: true });
          }
        });
        if (typeof ResizeObserver === 'function') {
          const ro = new ResizeObserver(syncHeight);
          ro.observe(doc.body);
        }
      }
    } catch (_) {}
    const onWinResize = () => {
      if (!frame.isConnected) {
        window.removeEventListener('resize', onWinResize);
        window.removeEventListener('orientationchange', onWinResize);
        return;
      }
      syncHeight();
    };
    window.addEventListener('resize', onWinResize, { passive: true });
    window.addEventListener('orientationchange', onWinResize, { passive: true });
    setTimeout(syncHeight, 300);
    setTimeout(syncHeight, 1200);
  };

  if (typeof window !== 'undefined' && !window.__oraRichHeightMsgBound) {
    window.__oraRichHeightMsgBound = true;
    window.addEventListener('message', function (ev) {
      try {
        const d = ev && ev.data;
        if (!d || typeof d !== 'object') return;
        const frame = document.getElementById('pdpRichDetailFrame');
        if (!frame) return;
        if (d.type === 'ora-rich-height') {
          const h = Number(d.height || 0);
          if (h > 120 && h < 50000) {
            frame.style.height = Math.ceil(h) + 'px';
            frame.setAttribute('scrolling', 'no');
            frame.style.overflow = 'hidden';
            frame.dataset.heightSynced = '1';
          }
        } else if (d.type === 'ora-rich-scrollto') {
          const modalBody = document.getElementById('pdpModalBody');
          const top = Number(d.top || 0);
          if (modalBody && Number.isFinite(top)) {
            const bodyRect = modalBody.getBoundingClientRect();
            const frameRect = frame.getBoundingClientRect();
            const targetY = Math.max(0, modalBody.scrollTop + (frameRect.top - bodyRect.top) + top - 12);
            modalBody.scrollTo({ top: targetY, behavior: 'smooth' });
          }
        }
      } catch (_) {}
    });
  }

  window.renderEnhancedProductDetailModal = function (code, options = {}) {
    const it = window.findOraCatalogItemByCode(code);
    if (!it) return;
    if (typeof window !== 'undefined') window.CURRENT_PDP_ITEM = it;
    try { CURRENT_PDP_ITEM = it; } catch (_) {}
    if (window.fireNaverConversion) window.fireNaverConversion('view_content');

    const hand = it.hand;
    const baseAsset = getAssetBase();
    const profile = buildRichProfileForItem(it);
    const isDsTr = typeof isDsTrolley === 'function' && isDsTrolley(it);
    // A category alone cannot establish a truck class, brake type or permitted operation.
    if (!hand && !isDsTr && !it.oraPdpReview && !it.oraPcaRope && !it.oraAccessory &&
        ['운반하역유압', '운반·유압·리프트', '수동하역제품', '수동하역·도르래'].includes(it.cat)) {
      profile.tagline = it.oraName || it.oraSubCat || it.series;
      profile.applications = [];
      profile.specs = (profile.specs || []).filter(row => !/^구동 . 안전 장치/.test(row[0]));
      profile.highlights = [it.spec, '허용하중과 사용 조건은 해당 형식의 명판과 제원표에서 확인하세요.'].filter(Boolean);
      profile.safetyTips = ['실제 사용 조건이 제조사 설명서와 맞는지 확인하세요.'];
      profile.eyebrow = it.oraSubCat || '형식별 사용 조건 확인';
    }
    if (!it.liftSafe && Array.isArray(profile.applications)) {
      profile.applications = profile.applications.filter(a => a !== '무전원 현장 중량물 인양·고박');
    }
    const _verifiedOraMaker = String(it.oraMaker || '').trim();
    if (_verifiedOraMaker === '오라테크 공식공급' && !hand && !isDsTr) {
      profile.makerLabel = '공급사';
      profile.maker = '오라테크';
      profile.specs = (profile.specs || []).map(row => /^제조사/.test(row[0]) ? ['공급사', '오라테크'] : row);
    }
    if (!hand && !isDsTr && _verifiedOraMaker && _verifiedOraMaker !== '오라테크 공식공급') {
      profile.maker = _verifiedOraMaker;
      // 스펙표 내 제조사/브랜드 행 및 확정 원산지 화이트리스트 동기화 (대외무역법 준수: 검증된 정품 제조사만 단일 국가 표기)
      if (Array.isArray(profile.specs)) {
        profile.specs = profile.specs.map(row => {
          if (Array.isArray(row) && /^제조사\s*\/\s*(브랜드|모델)$/.test(String(row[0] || '').trim())) {
            return [row[0], row[0].includes('모델') ? `${_verifiedOraMaker} · ${it.code}` : _verifiedOraMaker];
          }
          return row;
        });
      }
      if (/키토|\bKITO\b|엘레판트|\bELEPHANT\b|\bBishamon\b|비샤몬|SUPERTOOL|슈퍼툴/i.test(_verifiedOraMaker)) {
        profile.origin = '일본 (Japan 정품)';
      } else if (/COMEUP|\bDUKE\b|\bKIO\b/i.test(_verifiedOraMaker)) {
        profile.origin = '대만 (Taiwan 정품)';
      } else if (/\bDOCMA\b/i.test(_verifiedOraMaker)) {
        profile.origin = '이탈리아 (100% Made in Italy)';
      } else if (/Portable Winch/i.test(_verifiedOraMaker)) {
        profile.origin = /^APW/i.test(it.code) ? '캐나다 (독일 STIHL 36V AP 배터리 협업)' : '캐나다 (Portable Winch 정품)';
      } else if (/Dutton-Lainson/i.test(_verifiedOraMaker)) {
        profile.origin = '미국 (Made in USA)';
      } else if (/LK호이스트|대산\s*\(DAESAN\)|극동호이스트|삼성호이스트|LGM호이스트|SUPER TIL/i.test(_verifiedOraMaker) || (String(it.oraSlug || '').toLowerCase().startsWith('winch/manual/') && /종혁산업|쌍용리프트/.test(_verifiedOraMaker))) {
        profile.origin = '대한민국';
      }
    }
    const myGroupKey = typeof getGalleryGroupMeta === 'function' ? getGalleryGroupMeta(it).key : it.series;
    const siblings = isDsTr && Array.isArray(it.oraSubModels) && typeof dsDisplay === 'function'
      ? it.oraSubModels.map(m => dsDisplay(it, m))
      : (it.oraAccessory || it.oraPendingVerification || ['DU-시리즈', 'DU-250', 'Y2-SERIES'].includes(it.code) ? [] : (() => {
        const matched = CATALOG_ITEMS.filter(x => {
          if (x.hidden || x.oraAccessory || x.oraPendingVerification) return false;
          if (hand || x.hand) return Boolean(hand && x.hand && hand.group === x.hand.group);
          if (typeof getGalleryGroupMeta === 'function') return getGalleryGroupMeta(x).key === myGroupKey;
          return x.series === it.series;
        });
        if (matched.length <= 30) return matched;
        const sliced = matched.slice(0, 30);
        if (!sliced.some(x => x.code === it.code)) {
          sliced[sliced.length - 1] = it;
        }
        return sliced;
      })());
    const esc = typeof escapeHtmlOra === 'function' ? escapeHtmlOra : (s => String(s || ''));

    // 갤러리 목록 구성
    const proxiedDetailImgs = (Array.isArray(it.oraDetailImgs) ? it.oraDetailImgs : [])
      .map((d, idx) => {
        const label = getDetailImgCaption(d.url, d.kind, d.caption);
        return {
          src: window.proxyOraImg(d.url),
          zoomSrc: profile.photoOnly && isRealDetailImg(d.zoomUrl) ? window.proxyOraImg(d.zoomUrl) : '',
          kind: d.kind || 'detail',
          label,
          caption: `${it.code} ${label} #${idx + 1}`
        };
      })
      .filter(d => d.src);

    const heroCandidates = [it.img, ...(profile.gallery || []), ...(it.oraW1Audit?.heroExtra || []).map(path => baseAsset + path)].filter(u => u && !/^data:image\/svg\+xml/i.test(u));
    const uniqHero = [...new Set(heroCandidates)];
    const photoNotice = window.oraSharedPhotoNotice?.(it);
    const allZoomGallery = [];
    const seenZoomNorm = new Map();
    function pushZoomItem(src, caption) {
      const k = normImgUrl(src);
      if (seenZoomNorm.has(k)) return seenZoomNorm.get(k);
      const idx = allZoomGallery.length;
      allZoomGallery.push({ src, caption });
      seenZoomNorm.set(k, idx);
      return idx;
    }
    const zoomByDisplay = new Map(proxiedDetailImgs.filter(d => d.zoomSrc).map(d => [normImgUrl(d.src), d]));
    const heroZoomItems = uniqHero.map((u, i) => {
      const detail = zoomByDisplay.get(normImgUrl(u));
      const zoomSrc = detail?.zoomSrc || u;
      const caption = photoNotice && u === it.img ? `${it.code} · ${photoNotice}` : detail?.caption || (hand ? hand.caption : `${it.code} 대표 사진 #${i + 1}`);
      return { src: u, zoomIdx: pushZoomItem(zoomSrc, caption) };
    });
    const detailZoomItems = proxiedDetailImgs.map((d) => ({
      ...d,
      zoomIdx: pushZoomItem(d.zoomSrc || d.src, d.caption)
    }));
    window.__CURRENT_PDP_ZOOM_GALLERY = allZoomGallery;
    const isVerifiedPCW = Boolean(VERIFIED_PCW_DOCS[it.code]);
    const isBatteryPCW = ['PCW-3000LI','APW-6000'].includes(it.code);
    const puDrawing = it.code === 'PU-200B' ? detailZoomItems.find(d => /\/dt_5a9a90b07e2e\.jpg(?:\?|$)/.test(d.src)) : null;
    const makerLink = it.oraPcaRope
      ? 'https://www.portablewinch.ca/products/double-braided-polyester-ropes-o-12-mm'
      : ({
      'DU_SERIES': 'https://www.jhlift.co.kr/product/list021.html?cate_no=32',
      'DU-시리즈': 'https://sylift.net/product/250',
      'GG-200AC': 'https://sylift.net/product/246',
      'GG-200AC-W': 'https://sylift.net/product/239',
      'Y2-SERIES': 'https://www.elephant.co.jp/en/pages/609/'
    })[it.code];

    // 팝업 오픈 시 브라우저 주소창 URL을 변경하지 않아 새로고침 시 메인 화면을 유지합니다.

    const titleEl = document.getElementById('pdpModalTitle');
    if (titleEl) titleEl.textContent = `${it.code} · ${it.oraSubCat || it.cat}`;

    // 유튜브 영상 통합
    const ytMap = new Map();
    (profile.youtube || []).forEach(v => ytMap.set(v.id, v));
    if (!profile.reviewedVideo) (it.oraYoutubeIds || []).forEach((id, i) => {
      if (!ytMap.has(id)) ytMap.set(id, { id, title: `${it.code} 현장 작동 영상 #${i + 1}` });
    });
    const ytList = [...ytMap.values()];

    const ytHtml = ytList.length
      ? `
        <div class="pdp-rich-section">
          <div class="pdp-sec-head">
            <span><span class="pdp-sec-num">05</span>${profile.reviewedVideo ? '영상 자료' : '현장 작동 참고 영상'} (${ytList.length})</span>
            ${profile.reviewedVideo
              ? `<a id="pdpVerifiedYoutubeDirect" href="https://www.youtube.com/watch?v=${encodeURIComponent(ytList[0].id)}" target="_blank" rel="noopener" class="pdp-ext-link">유튜브에서 보기 ↗</a>`
              : (profile.youtubeSearchUrl ? `<a href="${esc(profile.youtubeSearchUrl)}" target="_blank" rel="noopener" class="pdp-ext-link">유튜브에서 더 보기 ↗</a>` : '')}

          </div>
          ${ytList.length > 1 ? `
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
              ${ytList.map((v, idx) => `<button type="button" class="pdp-yt-tab ${idx === 0 ? 'active' : ''}" onclick="switchPdpVideo('${esc(v.id)}', this)">${esc(v.title)}</button>`).join('')}
            </div>
          ` : ''}
          ${profile.reviewedVideo && ytList.length === 1 ? `<div class="pdp-video-label">${esc(ytList[0].title)}</div>` : ''}
          <div class="pdp-yt-wrap">
            <iframe id="pdpYoutubeFrame" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytList[0].id)}?rel=0" title="${esc(ytList[0].title || (it.code + ' 작동 영상'))}" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>
          </div>
        </div>
      `
      : !profile.reviewedVideo && profile.youtubeSearchUrl && !it.oraAccessory && !it.oraPendingVerification && !isVerifiedPCW ? `
        <div class="pdp-rich-section" style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;">
          <div>
            <div style="font-size:16.5px;font-weight:800;color:#141414;"><span class="pdp-sec-num">05</span>${esc(it.code)} 현장 작동 참고 영상</div>
            <div style="font-size:15px;color:#71717A;margin-top:4px;">유튜브에서 동일 기종 및 시리즈의 현장 작업 영상을 확인하실 수 있습니다.</div>
          </div>
          <a href="${esc(profile.youtubeSearchUrl)}" target="_blank" rel="noopener" class="pdp-ref-pill">유튜브 영상 검색 ↗</a>
        </div>
      ` : '';

    const detailImgsHtml = detailZoomItems.length
      ? `
        <div class="pdp-rich-section">
          <div class="pdp-sec-head">
            <span><span class="pdp-sec-num">04</span>${profile.mediaTitle ? esc(profile.mediaTitle) : profile.photoOnly ? '실물 상세 사진' : '실물 상세 사진 · 외형 치수 도면'} (<span id="pdpDetailImgCnt">${detailZoomItems.length}</span>장)</span>
            <span style="font-size:14px;color:#71717A;font-weight:600;">이미지를 클릭하면 원본 크기로 확대됩니다</span>
          </div>
          <div class="pdp-detail-img-grid${detailZoomItems.length === 1 ? ' single' : ''}">
            ${detailZoomItems.map((d, idx) => `
              <figure class="pdp-detail-img-card" onclick="openOraImgZoom('${esc(d.src)}', '${esc(d.caption)}', window.__CURRENT_PDP_ZOOM_GALLERY, ${d.zoomIdx})">
                <div class="pdp-detail-img-box">
                  <img src="${esc(d.src)}" alt="${esc(d.caption)}" loading="lazy" onload="if(this.naturalWidth>0 && this.naturalHeight/this.naturalWidth>1.8){this.classList.add('is-tall-sheet');var p=this.parentElement&&this.parentElement.querySelector('.pdp-zoom-pill');if(p)p.textContent='긴 상세 · 나눠보기';}" onerror="var fg=this.closest('figure');if(fg){fg.style.display='none';var g=fg.parentElement;var c=document.getElementById('pdpDetailImgCnt');if(g&&c){c.textContent=g.querySelectorAll('figure:not([style*=&quot;display: none&quot;])').length;}}" />
                  <span class="pdp-zoom-pill">원본 확대</span>
                </div>
                <figcaption>${esc(d.label || '실물 상세 사진')} #${idx + 1}</figcaption>
              </figure>
            `).join('')}
          </div>
        </div>
      `
      : '';

    const addons = (hand || it.oraAccessory || it.oraPendingVerification || isVerifiedPCW || profile.noAddons) ? [] : getCategoryAddonOptions(it);
    const oraSpecHtml = renderOraSpecTablesHtml(it, esc, detailZoomItems) || (profile.specNotice ? `
      <div class="pdp-rich-section">
        <div class="pdp-sec-head"><span><span class="pdp-sec-num">03</span>모델별 상세 제원</span></div>
        <p style="padding:0 16px 14px;color:#44566e;">${esc(profile.specNotice)}</p>
      </div>` : '');
    const makerTabsHtml = renderMakerOfficialTabsHtml(it, esc);

    const bodyEl = document.getElementById('pdpModalBody');
    if (!bodyEl) return;
    const richDetailUrl = it.oraOwnDetail ? '' : findDetailPageHtmlUrl(it);
    const useRichDetailHtml = Boolean(richDetailUrl && resolveProductDetailMode(it) === 'detail_html');

    bodyEl.innerHTML = `
      <div class="pdp-ed-wrap">
        <!-- SECTION 01: 규격 에디토리얼 히어로 -->
        <div class="pdp-ed-top">
          <div class="pdp-hero-left">
            ${heroZoomItems.length ? `
            <div class="pdp-hero-stage" style="cursor:zoom-in;" title="클릭 시 원본 확대" onclick="const m=document.getElementById('pdpHeroMainImg');openOraImgZoom(m.dataset.rawSrc||m.src, '${esc(hand ? hand.caption : (it.code + ' 대표 사진'))}', window.__CURRENT_PDP_ZOOM_GALLERY, Number(m.dataset.zoomIdx||0))">
              ${hand && hand.crop ? handWinchPhoto(it, hand.crop === 'ratchet' ? 210 : 264, true) : `<img id="pdpHeroMainImg" src="${esc(heroZoomItems[0].src)}" data-raw-src="${esc(heroZoomItems[0].src)}" data-zoom-idx="${heroZoomItems[0].zoomIdx}" alt="${esc(it.code)}" ${/jhlift\.or\.kr/i.test(String(heroZoomItems[0].src || '')) ? 'crossorigin="anonymous" onload="window.cleanJhLogoOnImg && window.cleanJhLogoOnImg(this)"' : ''} onerror="window.handleOraImgError && window.handleOraImgError(this)" />`}
              <span class="pdp-zoom-pill" style="bottom:10px;right:10px;">클릭 확대</span>
            </div>
            ` : `<div class="pdp-hero-stage"><img src="${esc(window.ORA_NO_IMG_SVG)}" alt="${esc(it.code)} 확인된 제품 사진 준비 중" /></div>`}
            ${photoNotice ? `<small class="ora-photo-note">${esc(photoNotice)}</small>` : ''}${heroZoomItems.length > 1 ? `
              <div class="pdp-thumb-strip">
                ${heroZoomItems.slice(0, 6).map((g, idx) => `
                  <button type="button" class="pdp-thumb-btn ${idx === 0 ? 'active' : ''}" onclick="switchPdpMainImg('${esc(g.src)}', this, ${g.zoomIdx})">
                    <img src="${esc(g.src)}" alt="상세컷 ${idx + 1}" onerror="this.style.display='none'" />
                  </button>
                `).join('')}
              </div>
            ` : ''}
            <div class="pdp-hero-trust-card">
              ${profile.mediaNotice ? `<p style="font-size:13px;font-weight:600;color:#44566e;margin:0 0 8px;">${esc(profile.mediaNotice)}</p>` : ''}
              <div class="pdp-hero-trust-row">${hand ? esc(hand.caption) : it.oraPcaRope ? '제조사 규격 기준 · 공급 여부 별도 문의' : '오라테크 공급 상담 · 모델별 정비 및 부품 문의'}</div>
              <div class="pdp-hero-trust-sub">${hand ? handConsult : (profile.consultNote ? esc(profile.consultNote) : '현장 하중·전원(단상/삼상/DC)·양정 조건을 알려주시면 담당 엔지니어가 최적 사양을 무료로 검토해 드립니다. (직통 1600-5157)')}</div>
              <div class="pdp-hero-trust-actions">
                ${heroZoomItems.length ? `<button type="button" class="pdp-hero-trust-btn" onclick="const m=document.getElementById('pdpHeroMainImg');openOraImgZoom(m.dataset.rawSrc||m.src, '${esc(hand ? hand.caption : (it.code + ' 대표 사진'))}', window.__CURRENT_PDP_ZOOM_GALLERY, Number(m.dataset.zoomIdx||0))">🔍 사진 크게 보기 (${profile.mediaTitle || profile.mediaNotice ? allZoomGallery.length : heroZoomItems.length}장)</button>` : ''}
                ${puDrawing ? `<button type="button" class="pdp-hero-trust-btn" onclick="openOraImgZoom('${esc(puDrawing.src)}', 'PU-200B 외형 치수 도면', window.__CURRENT_PDP_ZOOM_GALLERY, ${puDrawing.zoomIdx})">📐 PU-200B 외형 치수 도면</button>` : ''}
                <button type="button" class="pdp-hero-trust-btn" onclick="copyProductDirectLink('${esc(it.code)}')">🔗 이 제품 링크 복사</button>
                <button type="button" class="pdp-hero-trust-btn" onclick="printProductSpecSheet('${esc(it.code)}')">📄 제품 제원서(PDF)</button>

              </div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;justify-content:space-between;">
            <div>
              <div class="pdp-ed-eyebrow">${esc(it.oraAccessory ? '부속품' : isBatteryPCW ? '배터리윈치' : it.cat)} · ${(() => {
                if (hand) return esc(hand.use);
                if (profile.eyebrow) return esc(profile.eyebrow);
                if (it.oraPcaRope) return '견인 로프';
                if (it.oraAccessory) return '장비 제어용 무선리모컨';
                if (it.oraPendingVerification) return '모델·용도 확인 필요';
                const sub = String(it.oraSubCat || '');
                if (it.cat === '무대설치용장비' || /무대/.test(sub)) return '공연장·극장·강당 무대 전용 설비';
                if (it.cat === '제작윈치' || it.cat === '크레인/주문제작' || sub.startsWith('주문제작') || ['주문형','기본형','전동케이블포설','엔진케이블포설'].includes(sub)) return sub === '크레인' ? '산업용 크레인·호이스트 설비' : '현장 맞춤형 주문제작';
                if (it.cat === '운반하역유압' || it.cat === '운반·유압·리프트') {
                  if (/파레트/.test(sub)) return '파레트 운반·하역 장비';
                  if (/팜잭/.test(sub)) return '차량·현장 리프팅 잭';
                  return '수직 승강·하역 장비';
                }
                if (it.cat === '수동하역제품' || it.cat === '수동하역·도르래') {
                  if (/도비|롤러|타이다운|바이스/.test(sub)) return '중량물 운반·결속 공구';
                  return '수동 하역·인양 장비';
                }
                return it.liftSafe ? '인양 용도 및 한도는 형식별 정격 확인' : '수평·경사 견인 전용';
              })()}</div>
              ${(it.cat === '제작윈치' || ['주문형','기본형','전동케이블포설','엔진케이블포설'].includes(String(it.oraSubCat || '')) || String(it.oraSubCat || '').startsWith('주문제작') || it.cat === '무대설치용장비') && (it.oraName || it.series)
                ? `<h2 style="font-size:27px;font-weight:900;color:#093268;margin:0 0 8px 0;letter-spacing:-0.03em;line-height:1.28;">${esc(String(it.oraName || it.series).replace(/^\[[^\]]+\]\s*/, ''))}</h2>`
                : `<h2 id="pdpHeroTitle" data-default="${esc(it.code)}" class="mono" style="font-size:36px;font-weight:900;color:#093268;margin:0 0 8px 0;letter-spacing:-0.03em;">${esc(it.code)}</h2>`}
              <div style="font-size:18.5px;font-weight:700;color:#0E448A;line-height:1.58;margin-bottom:6px;">${esc(profile.tagline)}</div>
              <div style="font-size:16.5px;color:#5B6B82;">${it.series === profile.tagline ? "" : esc(it.series)}</div>
              ${(() => {
                window.__SELECTED_PDP_SUBMODEL = '';
                const sms = pdpSubModels(it);
                if (sms.length < 2) return '';
                return `
                  <div style="margin:14px 0 4px 0;padding:12px 14px;background:#F8FAFC;border:1px solid #DCE6F2;border-radius:8px;">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
                      <span style="font-size:14.5px;font-weight:800;color:#093268;">세부 모델 구성 (${sms.length}종)</span>
                      <span style="font-size:12.5px;color:#64748B;">모델을 클릭하거나 선택해 견적 문의</span>
                    </div>
                    <div id="pdpSubModelPills" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
                      ${sms.map(m => `<button type="button" class="pdp-submodel-pill" data-code="${esc(m.code)}" aria-pressed="false" onclick="window.selectPdpSubModel(this.dataset.code)" style="padding:5px 11px;border-radius:999px;border:1px solid #CBD5E1;background:#FFFFFF;color:#1E293B;font-size:13.5px;font-weight:700;font-family:var(--mono,monospace);cursor:pointer;transition:all .15s;">${esc(m.code)}</button>`).join('')}
                    </div>
                    <select id="pdpSubModelSelect" onchange="window.selectPdpSubModel(this.value);" style="width:100%;height:42px;padding:0 12px;border:1px solid #CBD5E1;border-radius:6px;background:#FFFFFF;color:#0F172A;font-size:14.5px;font-weight:700;cursor:pointer;">
                      <option value="">세부 모델을 선택해주세요 (전체 ${sms.length}종)</option>
                      ${sms.map(m => `<option value="${esc(m.code)}">${esc(m.code)}${m.spec ? ' — ' + esc(m.spec) : ''}</option>`).join('')}
                    </select>
                    <div id="pdpSubModelSpecBox" style="display:none;margin-top:8px;padding:8px 10px;border-radius:6px;background:#EFF6FF;border:1px solid #BFDBFE;font-size:13.5px;align-items:center;gap:8px;flex-wrap:wrap;"></div>
                  </div>
                `;
              })()}

              <div class="pdp-ed-kpi-strip">
                <div class="pdp-ed-kpi-cell">
                  <div class="pdp-ed-kpi-lbl">${hand ? esc(hand.label) : profile.capLabel ? esc(profile.capLabel) : /^PCW-/.test(it.code) ? '최대 견인력' : it.oraPendingVerification ? '제원 확인' : it.cap === '규격별 맞춤 견적' ? '용량 안내' : '표기 용량'}</div>
                  <div id="pdpKpiCap" data-default="${esc(it.cap)}" class="pdp-ed-kpi-val mono" style="color:#0E448A;transition:background .25s;">${esc(it.cap)}</div>
                </div>
                <div class="pdp-ed-kpi-cell">
                  <div class="pdp-ed-kpi-lbl">${(() => {
                    if (hand) return handRopeLabel(it);
                    if (profile.ropeLabel) return esc(profile.ropeLabel);
                    if (it.rope === '상세 도면·제원 참조') return '세부 규격';
                    const c = (it.oraSubCat || it.cat || '') + ' ' + (it.series || '');
                    if (/핸드파레트|파레트|파렛트|스태커|포크리프트/.test(c)) return '포크 · 양정';
                    if (/테이블|리프트|고소작업|대차|드럼/.test(c)) return '규격 · 상승높이';
                    if (/트로리|트롤리|클램프|마그넷|도비|롤러|크레인/.test(c)) return '적용 규격 · 방식';
                    if (/밸런서|리모컨|주문제작|무대/.test(c)) return '적용 사양';
                    return '로프 / 체인';
                  })()}</div>
                  <div id="pdpKpiRope" data-default="${esc(it.rope)}" class="pdp-ed-kpi-val mono" style="transition:background .25s;">${esc(it.rope)}</div>
                </div>
                <div class="pdp-ed-kpi-cell">
                  <div class="pdp-ed-kpi-lbl">${esc(profile.makerLabel || '제조사')}</div>
                  <div class="pdp-ed-kpi-val" style="font-size:16px;font-weight:700;">${esc(profile.maker)}</div>
                </div>
                <div class="pdp-ed-kpi-cell">
                  <div class="pdp-ed-kpi-lbl">품목 구분</div>
                  <div class="pdp-ed-kpi-val" style="font-size:16px;font-weight:700;">${esc(profile.categoryLabel || it.oraSubCat || it.cat)}</div>
                </div>
              </div>

              ${(profile.applications && profile.applications.length) ? `
                <div class="pdp-app-badges">
                  ${profile.applications.map(a => `<span class="pdp-app-chip">${esc(a)}</span>`).join('')}
                </div>
              ` : ''}

              ${addons.length ? `
              <div style="margin:0 0 18px 0;">
                <div style="font-size:15.5px;font-weight:700;color:#334155;margin-bottom:8px;">함께 문의할 현장 옵션 선택</div>
                <div class="pdp-opt-grid">
                  ${addons.map(o => `<label style="border:1px solid #DCE6F2;border-radius:4px;padding:8px 11px;cursor:pointer;display:flex;align-items:center;gap:7px;font-size:15.5px;color:#1E293B;background:#F5F9FF;"><input type="checkbox" id="${o.id}" /> ${esc(o.name)}</label>`).join('')}
                </div>
              </div>
              ` : ''}
            </div>

            <div style="display:grid;gap:9px;">
              <a href="tel:1600-5157" class="pdp-tel-btn" onclick="window.fireNaverConversion && window.fireNaverConversion('custom001', 1);" style="width:100%;min-height:48px;height:auto;padding:10px 14px;border-radius:5px;background:#0E448A;color:#fff;text-decoration:none;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:4px 6px;font-size:clamp(14.5px,3.8vw,16.5px);font-weight:800;line-height:1.35;text-align:center;letter-spacing:-0.02em;box-sizing:border-box;"><span>전화상담 · 단가·재고 문의</span><span style="white-space:nowrap;">1600-5157</span></a>
              <button type="button" data-ora-kakao-cta="pdp_hero" onclick="openKakaoConsultAction()" style="width:100%;height:46px;border-radius:5px;background:#FEE500;color:#191919;border:1px solid #E5CE00;font-size:16px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;">💬 카카오톡 사진·재고 상담</button>
              <button type="button" onclick="requestConsultFromPdp(window.__SELECTED_PDP_SUBMODEL || '${esc(it.code)}')" style="width:100%;height:46px;border-radius:5px;background:#093268;color:#fff;border:none;font-size:16.5px;font-weight:800;cursor:pointer;">온라인 견적·사양 상담</button>
            </div>
          </div>
        </div>

        ${ /^(PCW-5000|PCW-5000HS)$/.test(it.code) ? '<p class="pdp-rich-section">엔진 작동 기울기는 ±20°입니다. 작업 현장의 경사각과 구분해 주세요.</p>' : ''}
        ${buildPcw3DSectionHtml(it)}

        ${(() => {
          // 2026-12-20: 22개 모델 전용 로컬 상세페이지(ora_detail_pages) 이관·매니페스트 등록 완료로 차단 해제
          const CRITICAL_MISLINKED_PDP_CODES = new Set([]);
          const normPdpCode = String(it.code || '').trim().toUpperCase();
          if (useRichDetailHtml && CRITICAL_MISLINKED_PDP_CODES.has(normPdpCode)) {
            return `
          <div class="pdp-rich-section" style="padding:28px 22px;border:1px solid #F59E0B;border-radius:10px;background:#FFFBEB;text-align:center;">
            <div style="display:inline-block;padding:4px 10px;border-radius:999px;background:#FEF3C7;border:1px solid #F59E0B;color:#92400E;font-size:13.5px;font-weight:800;margin-bottom:10px;">전용 도면·제원 검수 중</div>
            <div style="font-size:17px;font-weight:800;color:#1E293B;margin-bottom:8px;">${esc(it.code)} 전용 상세 자료를 준비·검수하고 있습니다.</div>
            <div style="font-size:14.5px;color:#475569;line-height:1.65;max-width:560px;margin:0 auto 16px;">다른 모델 자료와의 혼선·오발주를 방지하기 위해 타 모델 상세 문서 연결을 제한했습니다. 상단 기본 제원을 참고하시거나 정확한 도면·사양서를 요청해 주세요.</div>
            <button type="button" onclick="requestConsultFromPdp('${esc(it.code)}')" style="height:44px;padding:0 22px;border-radius:6px;background:#093268;color:#fff;border:none;font-size:15px;font-weight:800;cursor:pointer;">${esc(it.code)} 도면·제원·견적 요청</button>
          </div>`;
          }
          if (!useRichDetailHtml) return null;
          return (() => {
          const STAGING_ORIGIN = 'https://oratech-readonly-staging-26.levelheron8.chatgpt.site';
          const PROXY_BASE = 'https://oratech-manager.onrender.com/api/public/staging-proxy';
          let frameUrl = richDetailUrl;
          let isProxiedStaging = false;
          if (typeof richDetailUrl === 'string' && richDetailUrl.startsWith(STAGING_ORIGIN)) {
            const tail = richDetailUrl.slice(STAGING_ORIGIN.length);
            frameUrl = PROXY_BASE + (tail.startsWith('/') ? tail : '/' + tail);
            isProxiedStaging = true;
          }
          const isExternalRich = !isProxiedStaging && /^https?:\/\//i.test(frameUrl) && (typeof location === 'undefined' || !frameUrl.startsWith(location.origin));
          return isExternalRich ? `
          <div class="pdp-rich-section pdp-rich-html-wrap" style="padding:0;overflow:hidden;border:1px solid #E2E8F0;border-radius:10px;background:#fff;">
            <iframe id="pdpRichDetailFrame" class="pdp-rich-iframe-local" src="${esc(frameUrl)}" title="${esc(it.code)} 상세페이지" scrolling="auto" style="height:82vh;min-height:600px;"></iframe>
          </div>
        ` : `
          <div class="pdp-rich-section pdp-rich-html-wrap" style="padding:0;overflow:hidden;border:1px solid #E2E8F0;border-radius:10px;background:#fff;">
            <iframe id="pdpRichDetailFrame" class="pdp-rich-iframe-local" src="${esc(frameUrl)}" title="${esc(it.code)} 상세페이지" scrolling="no" onload="window.attachOraRichDetailFrameResize && window.attachOraRichDetailFrameResize(this); setTimeout(function(f){ if(f && f.isConnected && f.dataset.heightSynced!=='1'){ try{ var d=f.contentDocument; if(d&&d.body&&d.body.scrollHeight>120) return; }catch(_){} f.setAttribute('scrolling','auto'); f.style.overflow='auto'; f.style.height='80dvh'; } }, 5000, this);"></iframe>
          </div>
        `;
        })();
        })() ?? `
        <!-- SECTION 01-B: 핵심 특징 & 현장 설치·안전 참고 -->
        <div class="pdp-rich-section">
          <div class="pdp-sec-head">
            <span><span class="pdp-sec-num">01</span>현장 핵심 특징 및 사용 참고사항</span>
            <span style="font-size:14px;color:#71717A;font-weight:600;">${esc(it.code)} 실무 가이드</span>
          </div>
          <div class="pdp-two-col">
            <div class="pdp-ed-col-box">
              <div style="font-size:15.5px;font-weight:800;color:#141414;margin-bottom:12px;">주요 설계 및 현장 장점</div>
              <ul class="pdp-bullet-list">
                ${[...(Array.isArray(it.oraFeatures) ? it.oraFeatures : []), ...(profile.highlights || [])].filter((v, idx, arr) => v && !/공식 취급 라인업 연동|공식 취급 제품:/.test(v) && arr.indexOf(v) === idx).slice(0, 6).map((h, i) => `<li><span class="pdp-bullet-num">0${i + 1}</span><span>${esc(h)}</span></li>`).join('')}
              </ul>
            </div>
            <div class="pdp-ed-col-box muted">
              <div style="font-size:15.5px;font-weight:800;color:#141414;margin-bottom:12px;">현장 설치·운용 시 주의사항</div>
              <ul class="pdp-bullet-list">
                ${(profile.safetyTips || []).map((s, i) => `<li><span class="pdp-bullet-num" style="color:#71717A;">0${i + 1}</span><span>${esc(s)}</span></li>`).join('')}
              </ul>
              ${(profile.accessories && profile.accessories.length) ? `
                <div style="margin-top:14px;padding-top:12px;border-top:1px solid #ECECE8;">
                  <div style="font-size:14px;font-weight:700;color:#52525B;margin-bottom:8px;">함께 사용하는 호환 부자재</div>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;">
                    ${profile.accessories.map(acc => `<span style="font-size:14px;background:#F7F7F5;border:1px solid #E4E4E0;color:#27272A;padding:3px 9px;border-radius:2px;font-weight:600;">${esc(acc)}</span>`).join('')}
                  </div>
                </div>
              ` : ''}
            </div>
          </div>
        </div>

        <!-- SECTION 02: 표준 기술 사양표 -->
        <div class="pdp-rich-section">
          <div class="pdp-sec-head">
            <span><span class="pdp-sec-num">02</span>표준 기술 사양표${hand && it.code === 'BHW' ? ' · 제품군 예시' : ''} <small id="pdpSummaryScope" style="font-size:.76em;font-weight:600;color:#5B6B82;"></small></span>
            <span style="font-size:14px;color:#71717A;font-weight:600;">${esc(profile.origin)}</span>
          </div>
          <div class="pdp-table-scroll">
            <table class="pdp-ed-table pdp-ed-table--2col">
              <tbody>
                ${(profile.specs || []).map(([k, v]) => {
                  const role = pdpSummaryRole(k);
                  return `<tr><th>${esc(k)}</th><td ${role ? `data-pdp-summary-role="${role}" data-default="${esc(v)}"` : ''} style="font-weight:600;">${esc(v)}</td></tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- SECTION 02-B: 제조사 공식 기술자료 탭 (제원·퍼포먼스·악세서리·패키지·PDF) -->
        ${makerTabsHtml}

        <!-- SECTION 03: 실측 제원표 · 외형 치수표(mm) -->
        ${oraSpecHtml}

        <!-- 층별·배력 안내: 임의 계수로 제조사 제원을 생성하지 않음 -->
        ${(!it.noEstimatedPullTable && /윈치/.test(it.cat) && !(it.oraMakerTabs?.performance?.rows?.length)
          && ((typeof parseKg === 'function' && parseKg(it.cap) > 0) || it.oraPendingVerification || it.oraAccessory || it.oraAccessoryKind)) ? `
          <div class="pdp-rich-section">
            <div class="pdp-sec-head"><span><span class="pdp-sec-num">03-B</span>${/^(?:JW-?3000|PCW-|PCH-)/i.test(it.code) ? '캡스턴 성능 및 작업 조건 확인' : '드럼 권취 층수별 성능 및 도르래 배력 확인'}</span></div>
            <div class="pdp-table-scroll">
              <table class="eng-table" style="border:1px solid var(--line);margin-top:8px;">
                <thead><tr><th>항목</th><th>확인 기준</th></tr></thead>
                <tbody><tr><td><b>작업 사양</b></td><td>${it.oraAccessory || it.oraAccessoryKind
                  ? '부속품은 독립적으로 견인하거나 인양하는 장비가 아닙니다. 호환 모델과 적용 조건을 확인해 주세요.'
                  : /^(?:JW-?3000|PCW-|PCH-)/i.test(it.code)
                    ? '캡스턴의 허용하중과 작업 방향은 장비와 로프 구성에 따라 달라집니다. 제조사 자료를 확인해 주세요.'
                    : '권취 층별 허용하중과 배력은 장비·로프·작업 조건에 따라 달라집니다. 해당 모델의 제조사 성능표를 확인해 주세요.'}</td></tr></tbody>
              </table>
            </div>
          </div>
        ` : ''}

        <!-- SECTION 04: 실물 상세 사진 · 치수 도면 -->
        ${detailImgsHtml}

        <!-- SECTION 05: 현장 작동 영상 -->
        ${ytHtml}

        <!-- SECTION 06: 동일 시리즈 모델 비교 & 관련 자료 -->
        ${siblings.length > 1 ? `
          <div class="pdp-rich-section">
            <div class="pdp-sec-head">
              <span><span class="pdp-sec-num">06</span>동일 시리즈 모델 비교 (${siblings.length}종)</span>
              <span style="font-size:14px;color:#71717A;font-weight:600;">모델코드 클릭 시 바로 이동</span>
            </div>
            <div class="pdp-scroll-hint">← 표를 좌우로 밀어 전체 모델 사양을 비교하세요 →</div>
            <div class="pdp-table-scroll">
              <table class="pdp-ed-table pdp-ed-table--siblings">
                <thead><tr><th>모델코드</th><th>${hand ? esc(hand.label) : '정격하중'}</th><th>${hand ? handRopeLabel(it) : isDsTr ? '표준 빔폭 · 방식' : '로프/체인'}</th><th>세부 사양</th><th style="text-align:center;">문의</th></tr></thead>
                <tbody>${siblings.map(s => `<tr style="${s.code === it.code ? 'background:#F0F6FF;font-weight:700;' : ''}">
                  <td class="mono pdp-sib-code" onclick="${isDsTr ? `window.selectPdpSubModel('${esc(s.code)}', '${esc(s.spec || '')}')` : `openProductDetailByCode('${esc(s.code)}')`}">${esc(s.code)}</td>
                  <td class="mono pdp-sib-cap">${esc(s.cap)}</td>
                  <td class="mono pdp-sib-rope">${esc(s.rope)}</td>
                  <td class="pdp-sib-spec">${esc(s.spec)}</td>
                  <td style="text-align:center;white-space:nowrap;"><button type="button" class="pdp-sib-btn" onclick="requestConsultFromPdp('${esc(s.code)}')">견적</button></td>
                </tr>`).join('')}</tbody>
              </table>
            </div>
          </div>
        ` : ''}

        ${(hand || isDsTr || it.oraPdpReview || it.oraAccessoryKind) ? renderPdpQuestionsAndRefs(profile, esc) : ''}

        ${(() => {
          const pdfLinks = (Array.isArray(it.oraPdfs) ? it.oraPdfs : []).map((p, idx) => {
            if (typeof p === 'string') return { label: `공식 카탈로그·도면 PDF #${idx + 1}`, url: p };
            if (p && p.url) return { label: p.label || `공식 카탈로그·도면 PDF #${idx + 1}`, url: p.url };
            return null;
          }).filter(lk => lk && isPdfRef(lk.url));
          if (!pdfLinks.length) return '';
          return `
            <div class="pdp-rich-section">
              <div class="pdp-sec-head"><span>${(hand || isVerifiedPCW) ? '제조사 공식 자료 PDF' : '공식 인증서 · 외형도 · 전기도면 · 카탈로그 PDF'} (${pdfLinks.length}종)</span></div>
              <div style="display:flex;gap:10px;flex-wrap:wrap;">
                ${pdfLinks.map(lk => `<a href="${esc(lk.url)}" target="_blank" rel="noopener" class="pdp-ref-pill pdp-ref-pill--pdf">📄 ${esc(lk.label)} ↗</a>`).join('')}
              </div>
            </div>`;
        })()}

        ${makerLink ? `<div class="pdp-rich-section"><a href="${esc(makerLink)}" target="_blank" rel="noopener" class="pdp-ref-pill">제품 원자료 ↗</a></div>` : ''}

        `}

        <!-- 공통 규격 푸터: 출고 · 정비 · 서류 안내 -->
        <div class="pdp-ed-footer">
          <div class="pdp-ed-footer-grid">
            <div class="pdp-ed-footer-item">
              <b>출고 및 화물 발송</b>
              <span>재고, 발송 방법과 출고일은 모델별로 안내합니다.</span>
            </div>
            <div class="pdp-ed-footer-item">
              <b>정비 · 부품 문의</b>
              <span>서울 중구 청계천로 110 본사 매장 운영 · 적용 부품과 공급 여부는 모델별 문의</span>
            </div>
            <div class="pdp-ed-footer-item">
              <b>견적서 · 세금계산서</b>
              <span>견적서와 규격서 등 필요한 서류를 말씀해 주세요.</span>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding-top:16px;border-top:1px solid #C3D4E9;font-size:16.5px;">
            <span style="color:#334155;">현장 조건에 맞는 기종 선정이 필요하시면 명판이나 작업 현장 사진을 보내주십시오.</span>
            <span class="mono" style="font-weight:800;color:#093268;font-size:16.5px;display:inline-flex;flex-wrap:wrap;gap:4px 10px;"><span style="white-space:nowrap;">대표전화 1600-5157</span><span style="white-space:nowrap;">매장 02-2266-0989</span></span>
          </div>
        </div>
      </div>
      <div class="pdp-mobile-cta-bar">
        <a class="pdp-mobile-cta-call" href="tel:1600-5157">📞 전화상담</a>
        <button type="button" class="pdp-mobile-cta-kakao" data-ora-kakao-cta="pdp_mobile_bar" onclick="openKakaoConsultAction()">💬 카톡상담</button>
        <button type="button" class="pdp-mobile-cta-quote" onclick="requestConsultFromPdp(window.__SELECTED_PDP_SUBMODEL || '${esc(it.code)}')">📋 견적문의</button>
      </div>
    `;

    if (hand && heroZoomItems.length) {
      const main = document.getElementById('pdpHeroMainImg');
      if (main) {
        main.dataset.rawSrc = heroZoomItems[0].src;
        main.dataset.zoomIdx = String(heroZoomItems[0].zoomIdx);
      }
    }
    const modal = document.getElementById('pdpModal');
    if (modal) {
      modal.dataset.productCode = it.code;
      if (typeof window.__oraWriteProductRoute === 'function') window.__oraWriteProductRoute(it.code, options.fromUrl);
      if (typeof window.openModalById === 'function') window.openModalById('pdpModal');
      else modal.style.display = 'flex';
      bodyEl.scrollTop = 0;
    }
  };

  if (typeof CATALOG_ITEMS !== 'undefined' && Array.isArray(CATALOG_ITEMS)) {
    CATALOG_ITEMS.forEach(applyVerifiedPdpItem);
    if (typeof renderCatalog === 'function') renderCatalog();
  }
  // Resolve the requested product after the reviewed full catalogue is ready.
  bootstrapFullOraCatalog().finally(() => {
    window.__oraCatalogRouteSettled = true;
    if (typeof window.__oraOpenProductFromUrl === 'function') window.__oraOpenProductFromUrl();
  });

  // ==================== #2 제품 제원서(PDF) 1페이지 출력 ====================
  window.printProductSpecSheet = function (code) {
    try {
      const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
      const it = (typeof CATALOG_ITEMS !== 'undefined' ? CATALOG_ITEMS : []).find(x => String(x.code || '').toUpperCase() === String(code || '').toUpperCase());
      if (!it) { alert('제품 정보를 찾을 수 없습니다.'); return; }
      if (typeof window.trackOraEvent === 'function') {
        window.trackOraEvent('pdf', it.code || code || 'spec', '제품 제원서 PDF');
      }
      const hand = it.hand;
      const profile = reviewedPdpProfile(it);
      const photoNotice = window.oraSharedPhotoNotice?.(it) || profile?.mediaNotice;
      const variant = currentPdpVariant(it);
      const displayCode = variant ? variant.code : it.code;
      const displayCap = variant ? (variant.capVal || unpublishedVariantCap) : (it.cap || '상세 제원표 참조');
      const displayRope = variant ? (variant.ropeVal || unpublishedVariantRope) : (it.rope || '상세 도면·제원 참조');
      const capLabel = hand ? hand.label : (typeof displayOraCapacityLabel === 'function' ? displayOraCapacityLabel(it) : '용량 표기');
      const heroEl = document.getElementById('pdpHeroMainImg');
      const current = document.getElementById('pdpModal')?.dataset.productCode === it.code;
      let imgSrc = profile?.photoOnly ? normImgUrl(it.img) : ((!hand && current && heroEl && heroEl.src) ? heroEl.src : (it.img || ''));
      // Reuse the loaded, same-model photo in the isolated print document.
      if (profile?.photoOnly && current && heroEl?.complete && heroEl.naturalWidth
          && normImgUrl(heroEl.currentSrc || heroEl.src) === imgSrc) {
        try {
          const photo = document.createElement('canvas');
          photo.width = Math.min(1200, heroEl.naturalWidth);
          photo.height = Math.round(heroEl.naturalHeight * photo.width / heroEl.naturalWidth);
          photo.getContext('2d').drawImage(heroEl, 0, 0, photo.width, photo.height);
          imgSrc = photo.toDataURL('image/webp', 0.88);
        } catch (_) { /* Use the real image URL if canvas is unavailable. */ }
      }
      const cleanName = String(it.oraName || it.series || it.code).replace(/^\[[^\]]+\]\s*/, '');
      const makerEl = document.querySelector('.pdp-ed-kpi-strip .pdp-ed-kpi-cell:nth-child(3) .pdp-ed-kpi-val');
      const makerTxt = hand ? hand.maker : (profile?.photoOnly ? profile.maker : (makerEl && current ? makerEl.textContent.trim() : (it.maker || '오라테크 취급 정품')));
      const feats = !hand && !variant
        ? (it.oraPdpReview ? (it.oraPdpReview.highlights || []) : (Array.isArray(it.oraTextHints) ? it.oraTextHints : [])).slice(0, 8)
        : [];
      const dt = new Date().toLocaleDateString('ko-KR');
      const url = 'https://www.orawinch.co.kr/?model=' + encodeURIComponent(it.code);
      const handDrawingValues = d => (d.values || []).map((n, i) => String.fromCharCode(65 + i) + '&nbsp;' + esc(String(n))).join(' · ');
      const html = `<!doctype html><html lang="ko"><head><meta charset="UTF-8"><title>${esc(displayCode)} 제품 제원서 — 오라테크</title>
        <style>
          @page { size: A4; margin: 14mm; }
          body { font-family: 'Pretendard','Malgun Gothic',sans-serif; color:#0F172A; margin:0; padding:0; line-height:1.5; }
          .hdr { display:flex; justify-content:space-between; align-items:flex-end; border-bottom:3px solid #0B2A5B; padding-bottom:10px; margin-bottom:18px; }
          .brand { font-size:22px; font-weight:900; color:#0B2A5B; }
          .sub { font-size:12px; color:#475569; margin-top:2px; }
          .meta { text-align:right; font-size:12px; color:#475569; }
          .hero { display:grid; grid-template-columns: 240px 1fr; gap:20px; align-items:center; margin-bottom:18px; }
          .photo { border:1px solid #CBD5E1; border-radius:10px; padding:12px; text-align:center; background:#fff; }
          .photo img { max-width:100%; max-height:210px; object-fit:contain; }
          .code { font-size:26px; font-weight:900; color:#0B2A5B; margin:0 0 6px; }
          .name { font-size:16px; font-weight:700; color:#1E293B; margin:0 0 12px; }
          table { width:100%; border-collapse:collapse; margin-bottom:16px; font-size:13.5px; }
          th, td { border:1px solid #CBD5E1; padding:8px 10px; text-align:left; }
          th { background:#F1F5F9; width:130px; font-weight:800; color:#0B2A5B; }
          .box { background:#F8FAFC; border:1px solid #CBD5E1; border-radius:8px; padding:12px 14px; margin-bottom:16px; }
          .box h3 { margin:0 0 8px; font-size:14.5px; color:#0B2A5B; }
          .box ul { margin:0; padding-left:18px; font-size:13px; color:#334155; }
          .ftr { border-top:1.5px solid #CBD5E1; padding-top:10px; margin-top:20px; display:flex; justify-content:space-between; font-size:12px; color:#475569; }
          @media print { .no-print { display:none; } }
          ${hand ? `
          body { font-size:12px; line-height:1.45; word-break:keep-all; overflow-wrap:anywhere; }
          .hdr, .hero, table, .box { margin-bottom:10px; } .hero { gap:14px; } .hero table { margin:0; }
          table { font-size:12px; } th, td { padding:5px 8px; } th { width:148px; } .hero th { width:104px; }
          .photo { padding:8px; } .sub, .ftr { font-size:11px; } .name, .code, .box h3 { margin-bottom:4px; }
          .box { padding:9px 12px; } .box h3 { font-size:13.5px; } .ftr { margin-top:10px; padding-top:8px; }
          .hero, .box, tr, .ftr { break-inside:avoid; } .box a { display:inline-block; margin-right:10px; color:#093268; }
          .dims { display:flex; align-items:center; gap:10px; margin-top:6px; } .dims img { width:88px; height:54px; object-fit:contain; }
          ` : ''}
        </style></head><body>
        <div class="no-print" style="background:#0B2A5B;color:#fff;padding:10px 16px;display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <span>📄 ${hand ? '오라테크 제품 제원서' : 'A4 1페이지 제품 제원서'} — 인쇄 대화상자에서 <b>PDF로 저장</b>을 선택하세요.</span>
          <button onclick="window.print()" style="background:#fff;color:#0B2A5B;border:none;padding:6px 14px;border-radius:6px;font-weight:800;cursor:pointer;">🖨️ 인쇄 / PDF 저장</button>
        </div>
        <div class="hdr">
          <div><div class="brand">오라테크 (ORATECH) 제품 제원서</div><div class="sub">윈치 · 호이스트 · 리프트 · 크레인 수입·공급·정비 전문기업</div></div>
          <div class="meta">발행일: ${dt}<br>직통상담: <b>1600-5157</b></div>
        </div>
        <div class="hero">
          <div class="photo">${hand ? `<a href="${esc(normImgUrl(it.img))}" target="_blank" rel="noopener noreferrer" aria-label="원본 사진 확대">${hand.crop ? handWinchPhoto({ ...it, img: normImgUrl(it.img) }, 150) : `<img src="${esc(normImgUrl(it.img))}" alt="${esc(it.code)}" />`}</a><div class="sub">${esc(hand.caption)}</div>` : `<img src="${imgSrc}" alt="${esc(it.code)}" />${photoNotice ? `<div class="sub">${esc(photoNotice)}</div>` : ''}`}</div>
          <div>
            <div class="code">${esc(displayCode)}</div>
            <div class="name">${esc(cleanName)}</div>
            ${variant ? `<div class="sub">상위 제품군 ${esc(it.code)} · 사진과 원자료는 공용일 수 있습니다.</div>` : ''}
            <table>
              ${profile?.photoOnly ? `<tr><th>${esc(profile.makerLabel)}</th><td>${esc(makerTxt)}</td></tr>
                ${profile.specs.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}` : `
              <tr><th>품목 구분</th><td>${esc(it.oraSubCat || it.cat)}</td></tr>
              <tr><th>${esc(capLabel)}</th><td><b>${esc(displayCap)}</b></td></tr>
              <tr><th>${hand ? handRopeLabel(it) : (/핸드파레트|파레트|파렛트|스태커|포크리프트/.test((it.oraSubCat||it.cat||'')+' '+(it.series||'')) ? '포크 · 양정' : (/테이블|리프트|고소작업|대차|드럼/.test((it.oraSubCat||it.cat||'')+' '+(it.series||'')) ? '규격 · 상승높이' : (/트로리|트롤리|클램프|마그넷|도비|롤러|크레인|밸런서|리모컨|주문제작|무대/.test((it.oraSubCat||it.cat||'')+' '+(it.series||'')) ? '적용 규격 · 사양' : '로프 / 체인')))}</th><td>${esc(displayRope)}</td></tr>
              <tr><th>제조사</th><td>${esc(makerTxt)}</td></tr>`}
            </table>
          </div>
        </div>
        ${hand ? `
          <table><tbody>${handSpecRows(hand, esc)}</tbody></table>
          <div class="box"><h3>📐 치수와 설치 공간</h3><div>${esc(hand.dimensions)}</div>
            ${(hand.drawings || []).map(d => `<div class="dims"><img src="${esc(normImgUrl(d.src))}" alt="${esc(d.name)}"><div><b>${esc(d.name)}</b>${d.values && d.values.length ? `<br>${handDrawingValues(d)}` : ''}</div></div>`).join('')}
          </div>
          <div class="box"><h3>⚠️ 작업 전 확인</h3><div>${esc(hand.note)}</div><div style="margin-top:4px;">${esc(hand.caution)}</div>
            <div style="margin-top:6px;font-size:11.5px;color:#475569;">자료: ${esc(hand.source)}</div>
            <div style="margin-top:4px;">${handReferences(hand, esc)}</div>
          </div>
        ` : ((variant ? variant.spec : it.spec) ? `<div class="box"><h3>📋 주요 사양 요약</h3><div style="font-size:13.5px;color:#334155;">${esc(variant ? variant.spec : it.spec)}</div></div>` : '')}
        ${profile?.specNotice ? `<div class="box"><h3>모델별 상세 제원</h3><div>${esc(profile.specNotice)}</div></div>` : ''}
        ${feats.length && !profile?.photoOnly ? `<div class="box"><h3>✅ 주요 특징 및 적용 포인트</h3><ul>${feats.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>` : ''}
        <div class="box"><h3>📞 현장 맞춤 견적 · 기술 검토 안내</h3>
          <div style="font-size:13px;color:#334155;">${hand ? handConsult : (profile?.consultNote ? esc(profile.consultNote) : '현장 하중·전원(단상 220V / 삼상 380V / DC)·양정 조건을 알려주시면 담당 엔지니어가 최적 사양과 납기를 무료로 검토해 드립니다.')}<br>온라인 상세보기: ${url}</div>
        </div>
        <div class="ftr">
          <span>상호: 오라테크 | 사업자등록번호: 104-05-66181 | 대표전화: 1600-5157</span>
          <span>www.orawinch.co.kr</span>
        </div>
        ${(hand || profile?.photoOnly) ? '<script>window.addEventListener("load",function(){window.print()},{once:true});<\/script>' : '<script>setTimeout(function(){ window.print(); }, 450);<\/script>'}
      </body></html>`;
      const w = window.open('', '_blank', 'width=900,height=1050');
      if (!w) { alert('팝업 차단을 해제한 뒤 다시 눌러주세요.'); return; }
      w.document.open();
      w.document.write(html);
      if (hand) {
        w.document.querySelector('.photo a')?.addEventListener('click', event => {
          if (event.ctrlKey || event.metaKey || event.shiftKey || !window.openOraImgZoom || !document.getElementById('oraImgZoomModal')) return;
          event.preventDefault();
          window.focus();
          window.openOraImgZoom(it.img, hand.caption, [{ src: it.img, caption: hand.caption }], 0);
        });
      }
      w.document.close();
    } catch (e) {
      alert('제원서 생성 오류: ' + e.message);
    }
  };
})();
