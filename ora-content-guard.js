(function () {
  if (window.__ORA_CONTENT_GUARD_INIT__) return;
  window.__ORA_CONTENT_GUARD_INIT__ = true;

  var style = document.createElement('style');
  style.id = 'ora-content-guard-style';
  style.textContent = [
    'html, body { -webkit-user-select: none; -moz-user-select: none; -ms-user-select: none; user-select: none; -webkit-touch-callout: none; }',
    'input, textarea, select, [contenteditable="true"] { -webkit-user-select: text !important; -moz-user-select: text !important; user-select: text !important; -webkit-touch-callout: default !important; }',
    'img { -webkit-user-drag: none; user-drag: none; -webkit-touch-callout: none; }'
  ].join('\n');
  (document.head || document.documentElement).appendChild(style);

  function isEditable(el) {
    if (!el) return false;
    var tag = (el.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    return Boolean(el.isContentEditable);
  }

  document.addEventListener('contextmenu', function (e) {
    if (!isEditable(e.target)) e.preventDefault();
  }, { capture: true });

  document.addEventListener('dragstart', function (e) {
    e.preventDefault();
  }, { capture: true });

  document.addEventListener('selectstart', function (e) {
    if (!isEditable(e.target)) e.preventDefault();
  }, { capture: true });

  ['copy', 'cut'].forEach(function (evName) {
    document.addEventListener(evName, function (e) {
      if (!isEditable(e.target)) e.preventDefault();
    }, { capture: true });
  });

  document.addEventListener('keydown', function (e) {
    var key = (e.key || '').toLowerCase();
    var ctrl = e.ctrlKey || e.metaKey;
    if (key === 'f12') {
      e.preventDefault();
      return;
    }
    if (ctrl && e.shiftKey && (key === 'i' || key === 'j' || key === 'c' || key === 'k')) {
      e.preventDefault();
      return;
    }
    if (ctrl && (key === 'u' || key === 's' || key === 'p')) {
      e.preventDefault();
      return;
    }
    if (ctrl && !isEditable(e.target) && (key === 'c' || key === 'x' || key === 'a')) {
      e.preventDefault();
    }
  }, { capture: true });
})();
