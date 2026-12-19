// Self-hosted detail page interactive script for Oratech custom guides.
// Mirrors studio_guide.js class/attribute conventions without external module imports.
(() => {
 'use strict';

 function initSheet(sheet) {
  const q = (s) => sheet.querySelector(s);
  const all = (s) => [...sheet.querySelectorAll(s)];
  const main = q('#product');
  const nav = q('#tabs');
  if (!main) return;

  const id = main.dataset.classic || '';
  const title = main.dataset.model || id || document.title;

  // Lightbox <dialog> for [data-shot] images and drawings
  const dlg = document.createElement('dialog');
  dlg.setAttribute('aria-label', '제품 자료 크게 보기');
  dlg.innerHTML =
   '<div class="tools"><strong></strong>' +
   '<button type="button" data-zoom="-1" aria-label="축소">−</button>' +
   '<button type="button" data-zoom="0">맞춤</button>' +
   '<button type="button" data-zoom="1" aria-label="확대">+</button>' +
   '<button type="button" data-dismiss>닫기</button></div>' +
   '<div class="viewport"></div>';
  sheet.append(dlg);

  const viewport = dlg.querySelector('.viewport');
  const caption = dlg.querySelector('strong');
  let scale = 1;
  let frame = 0;

  const tabs = nav ? [...nav.querySelectorAll('[data-go]')] : [];

  const active = () => {
   frame = 0;
   if (!nav || !nav.offsetHeight || !tabs.length) return;
   const limit = nav.getBoundingClientRect().bottom + 10;
   const isEnd =
    window.scrollY + window.innerHeight >=
    document.documentElement.scrollHeight - 3;
   const pick = isEnd
    ? tabs[tabs.length - 1]
    : tabs
       .slice()
       .reverse()
       .find((a) => {
        const sec = q('#' + a.dataset.go);
        return sec && sec.getBoundingClientRect().top <= limit;
       }) || tabs[0];
   tabs.forEach((t) => {
    if (t === pick) t.setAttribute('aria-current', 'location');
    else t.removeAttribute('aria-current');
   });
  };

  const refresh = () => {
   if (!frame) frame = requestAnimationFrame(active);
  };

  const zoom = (n) => {
   scale = n ? Math.max(1, Math.min(5, scale + n * 0.5)) : 1;
   const pic = viewport.querySelector('.frame');
   if (!pic) return;
   pic.style.width = scale * 100 + '%';
   const btnMinus = dlg.querySelector('[data-zoom="-1"]');
   const btnPlus = dlg.querySelector('[data-zoom="1"]');
   const btnReset = dlg.querySelector('[data-zoom="0"]');
   if (btnMinus) btnMinus.disabled = scale <= 1;
   if (btnPlus) btnPlus.disabled = scale >= 5;
   if (btnReset) btnReset.textContent = scale === 1 ? '맞춤' : Math.round(scale * 100) + '%';
   if (!n) viewport.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  async function copyArea(box, status) {
   if (!box) return;
   try {
    await navigator.clipboard.writeText(box.value);
    if (status) status.textContent = '복사했습니다.';
   } catch {
    box.focus();
    box.select();
    try {
     document.execCommand('copy');
     if (status) status.textContent = '복사했습니다.';
    } catch {
     if (status) status.textContent = '선택된 글을 복사해 주세요.';
    }
   }
  }

  const memo = () => {
   const area = q('[data-memo]');
   if (!area) return;
   const values = all('input[data-field]')
    .filter((b) => b.value.trim())
    .map((b) => b.dataset.field + ' : ' + b.value.trim());
   const chosen =
    q('[data-variant-choice][aria-pressed="true"]')?.dataset.variantChoice ||
    q('[data-plan-choice][aria-pressed="true"]')?.dataset.planChoice;
   area.value = [
    title + ' 제품 문의',
    chosen && '비교 항목 : ' + chosen,
    ...values
   ]
    .filter(Boolean)
    .join('\n');
   const status = q('.local [role="status"]');
   if (status) status.textContent = '';
  };

  // Optional variant / plan selector support (matches studio_guide.js)
  const selectors = {};
  const modelKeys = {
   variant: all('[data-variant-choice]'),
   plan: all('[data-plan-choice]')
  };
  const groups = {
   variant: all('[data-variant]'),
   plan: all('[data-plan]')
  };
  const missingNote = {};

  function explainSelection(kind, choice, use) {
   if (!modelKeys[kind].length) return;
   const mismatch = !!choice && !use;
   if (!mismatch && !missingNote[kind]) return;
   const dims = kind === 'plan';
   if (!missingNote[kind]) {
    const label = document.createElement('p');
    label.className = 'journal-alert';
    label.setAttribute('role', 'status');
    q(dims ? '#drawing h2' : '#spec h2')?.after(label);
    missingNote[kind] = label;
   }
   const note = missingNote[kind];
   note.textContent = mismatch
    ? '선택하신 ‘' +
      choice +
      '’의 ' +
      (dims ? '치수' : '제원') +
      '는 이 표에 없습니다. 다른 모델의 수치를 대신 적용하지 마세요.'
    : '';
   note.hidden = !mismatch;
  }

  function mark(kind, choice) {
   const key = kind + 'Choice';
   const buttons = modelKeys[kind];
   const use = buttons.some((n) => n.dataset[key] === choice) ? choice : '';
   for (const n of buttons) {
    n.setAttribute('aria-pressed', String(n.dataset[key] === use));
   }
   for (const n of groups[kind]) {
    n.hidden = !!use && n.dataset[kind] !== use;
   }
   if (selectors[kind]) selectors[kind].value = use;
   explainSelection(kind, choice, use);
  }

  function choose(kind, choice, anchor) {
   const ref = anchor ? anchor.getBoundingClientRect().top : 0;
   mark(kind, choice);
   mark(kind === 'plan' ? 'variant' : 'plan', choice);
   if (kind === 'plan' && anchor) {
    const delta = anchor.getBoundingClientRect().top - ref;
    if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: 'instant' });
   }
   memo();
   refresh();
  }

  for (const [kind, buttons] of Object.entries(modelKeys)) {
   if (buttons.length < 8) continue;
   const bar = buttons[0].closest('.variant-bar');
   if (!bar) continue;
   const sel = document.createElement('select');
   const lead = kind === 'plan' ? '치수를 볼 형식' : '제원을 볼 형식';
   const heading = document.createElement('label');
   heading.textContent = lead;
   sel.setAttribute('aria-label', lead);
   heading.append(sel);
   selectors[kind] = sel;
   for (const n of buttons) {
    const opt = document.createElement('option');
    opt.value = n.dataset[kind + 'Choice'];
    opt.textContent = opt.value || '전체 ' + (buttons.length - 1) + '개 형식';
    sel.append(opt);
   }
   sel.addEventListener('change', () => choose(kind, sel.value, bar));
   bar.append(heading);
   bar.classList.add('long-series');
  }

  const onClick = (e) => {
   const target = e.target.closest('button,a');
   if (!target) return;
   const b = target.dataset;

   if ('go' in b) {
    e.preventDefault();
    const section = q('#' + b.go);
    if (section) {
     const navBottom = nav ? nav.getBoundingClientRect().bottom : 0;
     window.scrollBy({
      top: section.getBoundingClientRect().top - navBottom,
      behavior: 'smooth'
     });
    }
    refresh();
   } else if (
    'shot' in b &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.shiftKey &&
    !e.altKey &&
    typeof dlg.showModal === 'function'
   ) {
    const imgWrap = target.querySelector('.frame')?.cloneNode(true);
    if (!imgWrap) return;
    e.preventDefault();
    const hi = imgWrap.querySelector('img');
    if (hi) {
     hi.loading = 'eager';
     const big = hi.dataset.hires;
     if (big) hi.src = big;
     caption.textContent = hi.alt || title;
    } else {
     caption.textContent = title;
    }
    dlg.dataset.mode = 'photo';
    viewport.replaceChildren(imgWrap);
    dlg.showModal();
    zoom(0);
   } else if ('dismiss' in b) {
    dlg.close();
   } else if ('zoom' in b) {
    zoom(Number(b.zoom));
   } else if ('variantChoice' in b || 'planChoice' in b) {
    const kind = 'planChoice' in b ? 'plan' : 'variant';
    choose(kind, b[kind + 'Choice'], target.closest('.variant-bar'));
   } else if ('memoCopy' in b) {
    copyArea(q('[data-memo]'), q('.local [role="status"]'));
   } else if ('top' in b) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    refresh();
   }
  };

  dlg.addEventListener('close', () => viewport.replaceChildren());
  dlg.addEventListener('click', (e) => {
   if (e.target === dlg) {
    const r = dlg.getBoundingClientRect();
    if (
     e.clientX < r.left ||
     e.clientX > r.right ||
     e.clientY < r.top ||
     e.clientY > r.bottom
    ) {
     dlg.close();
    }
   }
  });

  const preparePrint = () => {
   for (const im of all('main img[loading="lazy"]')) {
    im.loading = 'eager';
   }
  };

  const onInput = (e) => {
   if (e.target.matches('input[data-field]')) memo();
  };

  sheet.addEventListener('click', onClick);
  sheet.addEventListener('input', onInput);
  window.addEventListener('scroll', refresh, { passive: true });
  window.addEventListener('beforeprint', preparePrint);

  if (typeof ResizeObserver === 'function') {
   const resize = new ResizeObserver(refresh);
   resize.observe(sheet);
  }

  memo();
  sheet.classList.add('interactive');
  refresh();
 }

 const boot = () => {
  const sheet = document.querySelector('.studio.journal');
  if (sheet) initSheet(sheet);
 };

 if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
 } else {
  boot();
 }
})();

/* Content protection lock */
(function () {
  if (window.__ORA_CONTENT_GUARD_INIT__) return;
  window.__ORA_CONTENT_GUARD_INIT__ = true;

  var style = document.createElement('style');
  style.id = 'ora-content-guard-style';
  style.textContent = [
    'html, body { -webkit-user-select: none; -moz-user-select: none; -ms-user-select: none; user-select: none; -webkit-touch-callout: none; }',
    'input, textarea, select, [contenteditable="true"] { -webkit-user-select: text !important; -moz-user-select: text !important; user-select: text !important; -webkit-touch-callout: default !important; }',
    'img { -webkit-user-drag: none; user-drag: none; -webkit-touch-callout: none; }',
    'canvas[data-ora-3d-canvas="true"], .ora-3d-viewport canvas { touch-action: none !important; -webkit-user-drag: none; }'
  ].join('\n');
  (document.head || document.documentElement).appendChild(style);

  function isEditable(el) {
    if (!el) return false;
    var tag = (el.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    return Boolean(el.isContentEditable);
  }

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
      return;
    }
    if (!isEditable(e.target)) e.preventDefault();
  }, { capture: true });

  document.addEventListener('dragstart', function (e) {
    if (isInteractive3DCanvas(e.target)) return;
    e.preventDefault();
  }, { capture: true });

  document.addEventListener('selectstart', function (e) {
    if (!isEditable(e.target) && !isInteractive3DCanvas(e.target)) e.preventDefault();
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
