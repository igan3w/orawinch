(function () {
  if (window.__ORA_CONTENT_GUARD_INIT__) return;
  window.__ORA_CONTENT_GUARD_INIT__ = true;

  // 2026-12-21: 텍스트 선택·복사·우클릭·인쇄 차단 해제 (전화번호·모델명 복사 및 인쇄 허용)
  // 3D CAD 캔버스 조작 안정성(터치·우클릭 드래그)만 유지
  var style = document.createElement('style');
  style.id = 'ora-content-guard-style';
  style.textContent = 'canvas[data-ora-3d-canvas="true"], .ora-3d-viewport canvas { touch-action: none !important; -webkit-user-drag: none; }';
  (document.head || document.documentElement).appendChild(style);

  function isInteractive3DCanvas(el) {
    if (!el || el.nodeType !== 1) return false;
    if ((el.tagName || '').toUpperCase() === 'CANVAS' && (
      el.getAttribute('data-ora-3d-canvas') === 'true' ||
      (el.closest && el.closest('[data-ora-3d-viewer], .ora-3d-viewport'))
    )) return true;
    return Boolean(el.closest && el.closest('canvas[data-ora-3d-canvas="true"]'));
  }

  document.addEventListener('contextmenu', function (e) {
    if (isInteractive3DCanvas(e.target)) {
      e.preventDefault();
    }
  }, { capture: true });
})();
