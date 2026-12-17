/* ЛинТех 28 — жесты, хаптика и мелкие эффекты.
   Работает поверх UI: подключается после store.js, до ui.js. */
(function () {
  'use strict';

  const reduce = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------- тактильная отдача ----------------
  const Haptics = {
    _on() { try { return window.Store ? Store.hapticsOn() : true; } catch (e) { return true; } },
    _v(p) {
      if (!this._on() || reduce()) return;
      if (navigator.vibrate) { try { navigator.vibrate(p); } catch (e) {} }
    },
    light() { this._v(8); },       // навигация, табы
    medium() { this._v(18); },     // действия с данными
    success() { this._v([10, 40, 10]); },
    error() { this._v([30, 60, 30]); }, // двойной отклик на ошибку
  };

  // ---------------- конфетти ----------------
  function confetti(x, y) {
    if (reduce()) return;
    const colors = ['#7c4dff', '#2ebe72', '#42a5f5', '#ffb300', '#ff5a5a', '#2fc4c4'];
    const layer = document.createElement('div');
    layer.className = 'confetti-layer';
    document.body.appendChild(layer);
    const cx = x == null ? window.innerWidth / 2 : x;
    const cy = y == null ? window.innerHeight / 2 : y;
    for (let i = 0; i < 34; i++) {
      const p = document.createElement('i');
      const s = 5 + Math.random() * 6;
      p.style.width = s + 'px';
      p.style.height = s * (0.5 + Math.random()) + 'px';
      p.style.background = colors[i % colors.length];
      const ang = Math.random() * Math.PI * 2;
      const dist = 60 + Math.random() * 130;
      const dx = Math.cos(ang) * dist;
      const dy = Math.sin(ang) * dist - 40;
      p.style.left = cx + 'px';
      p.style.top = cy + 'px';
      p.style.transform = 'translate(-50%,-50%)';
      p.animate([
        { transform: 'translate(-50%,-50%) rotate(0deg) scale(1)', opacity: 1 },
        { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) rotate(' + (Math.random() * 720 - 360) + 'deg) scale(.4)', opacity: 0 },
      ], { duration: 700 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' });
      layer.appendChild(p);
    }
    setTimeout(() => layer.remove(), 1300);
  }

  // ---------------- счётчик чисел ----------------
  function animateNumber(node, from, to, opts) {
    if (!node) return;
    const o = opts || {};
    const dur = reduce() ? 0 : (o.duration == null ? 650 : o.duration);
    const dec = o.decimals == null ? 2 : o.decimals;
    const fmt = (v) => (o.format ? o.format(v) : v.toFixed(dec).replace('.', ','));
    if (dur === 0 || from == null || to == null) { node.textContent = fmt(to == null ? (from || 0) : to); return; }
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      const v = from + (to - from) * e;
      node.textContent = fmt(v);
      if (o.color && window.getComputedStyle) node.style.color = o.color;
      if (p < 1) requestAnimationFrame(step);
    };
    node.textContent = fmt(from || 0);
    requestAnimationFrame(step);
    // В фоновой вкладке requestAnimationFrame замирает — значение всё равно
    // должно дойти до итогового, а не остаться на нуле.
    setTimeout(() => { if (node.textContent !== fmt(to)) node.textContent = fmt(to); }, dur + 120);
  }

  // ---------------- View Transitions ----------------
  function transition(fn) {
    if (document.startViewTransition && !reduce()) {
      try {
        const t = document.startViewTransition(fn);
        if (t) {
          if (t.ready && t.ready.catch) t.ready.catch(() => {});
          if (t.finished && t.finished.catch) t.finished.catch(() => {});
          if (t.updateCallbackDone && t.updateCallbackDone.catch) t.updateCallbackDone.catch(() => {});
        }
        return t;
      } catch (e) {}
    }
    fn();
  }

  function themeCircle(x, y, fn) {
    if (!document.startViewTransition || reduce()) { fn(); return; }
    const r = Math.hypot(window.innerWidth, window.innerHeight);
    const t = document.startViewTransition(fn);
    try {
      t.ready.then(() => {
        document.documentElement.animate(
          { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + r + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 520, easing: 'cubic-bezier(.3,.9,.3,1)', pseudoElement: '::view-transition-new(root)' }
        );
      });
    } catch (e) {}
    return t;
  }

  // ---------------- pull-to-refresh ----------------
  // Ничего не трансформируем: экран и нижняя навигация должны стоять на месте.
  // Показываем только плавающую плашку у верхнего края.
  function pullToRefresh(el, onRefresh) {
    if (!el || el.dataset.ptrBound === '1') return;
    el.dataset.ptrBound = '1';
    const ind = document.createElement('div');
    ind.className = 'ptr';
    ind.innerHTML = '<span class="spin"></span><span class="ptr-text">Потяни, чтобы обновить</span>';
    document.body.appendChild(ind);
    let startY = null;
    let pull = 0;
    let busy = false;
    const atTop = () => (window.scrollY || document.documentElement.scrollTop || 0) <= 0;
    el.addEventListener('touchstart', (e) => {
      if (busy || e.touches.length !== 1 || !atTop()) { startY = null; return; }
      startY = e.touches[0].clientY;
      pull = 0;
    }, { passive: true });
    el.addEventListener('touchmove', (e) => {
      if (startY == null) return;
      const dy = e.touches[0].clientY - startY;
      if (dy <= 0) { ind.classList.remove('show', 'ready'); return; }
      pull = dy;
      const ready = dy >= 70;
      ind.classList.add('show');
      ind.classList.toggle('ready', ready);
      ind.querySelector('.ptr-text').textContent = ready ? 'Отпусти, чтобы обновить' : 'Потяни, чтобы обновить';
    }, { passive: true });
    const finish = (fire) => {
      if (startY == null) return;
      startY = null;
      const trigger = fire && pull >= 70;
      pull = 0;
      if (trigger && onRefresh) {
        busy = true;
        Haptics.medium();
        ind.classList.add('show', 'ready');
        ind.querySelector('.ptr-text').textContent = 'Обновляю…';
        onRefresh();
        setTimeout(() => { ind.classList.remove('show', 'ready'); busy = false; }, 1400);
      } else {
        ind.classList.remove('show', 'ready');
      }
    };
    el.addEventListener('touchend', () => finish(true), { passive: true });
    el.addEventListener('touchcancel', () => finish(false), { passive: true });
  }

  // ---------------- свайпы ----------------
  function swipe(el, handlers) {
    if (!el) return;
    let x0 = null; let y0 = null; let lock = null;
    el.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; lock = null;
    }, { passive: true });
    el.addEventListener('touchmove', (e) => {
      if (x0 == null) return;
      const dx = e.touches[0].clientX - x0;
      const dy = e.touches[0].clientY - y0;
      if (!lock) lock = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (lock === 'x' && Math.abs(dx) > 12) {
        if ((dx > 0 && !handlers.onRight) || (dx < 0 && !handlers.onLeft)) return;
        e.preventDefault();
      }
    }, { passive: false });
    el.addEventListener('touchend', (e) => {
      if (x0 == null) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - x0;
      const dy = t.clientY - y0;
      x0 = null;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      if (dx < 0 && handlers.onLeft) { Haptics.light(); handlers.onLeft(); }
      if (dx > 0 && handlers.onRight) { Haptics.light(); handlers.onRight(); }
    }, { passive: true });
  }

  // ---------------- шторка: свайп вниз ----------------
  function sheetDrag(sheet, onClose) {
    if (!sheet) return;
    let y0 = null; let dy = 0;
    sheet.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      y0 = e.touches[0].clientY;
      dy = 0;
      sheet.style.transition = 'none';
    }, { passive: true });
    sheet.addEventListener('touchmove', (e) => {
      if (y0 == null) return;
      dy = Math.max(0, e.touches[0].clientY - y0);
      if (dy > 0) e.preventDefault();
      sheet.style.transform = 'translateY(' + dy + 'px)';
      sheet.style.opacity = String(Math.max(0.4, 1 - dy / 600));
    }, { passive: false });
    sheet.addEventListener('touchend', () => {
      if (y0 == null) return;
      y0 = null;
      sheet.style.transition = 'transform .28s cubic-bezier(.3,.9,.3,1), opacity .2s';
      if (dy > 110) { Haptics.light(); sheet.style.transform = ''; sheet.style.opacity = ''; onClose(); }
      else { sheet.style.transform = ''; sheet.style.opacity = ''; }
      dy = 0;
    });
  }

  // ---------------- офлайн ----------------
  function offlineBanner() {
    const b = document.getElementById('offline');
    if (!b) return;
    const paint = () => {
      const off = !navigator.onLine;
      b.hidden = !off;
      b.classList.toggle('show', off);
    };
    window.addEventListener('online', paint);
    window.addEventListener('offline', paint);
    paint();
  }

  // ---------------- PWA ----------------
  let installEvent = null;
  function initPWA() {
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    offlineBanner();
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      installEvent = e;
      window.dispatchEvent(new CustomEvent('lt:pwa-available'));
    });
    window.addEventListener('appinstalled', () => {
      installEvent = null;
      window.dispatchEvent(new CustomEvent('lt:pwa-installed'));
    });
  }
  function canInstallPrompt() { return !!installEvent; }
  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;
  }
  async function promptInstall() {
    if (!installEvent) return { outcome: 'unavailable' };
    const p = installEvent;
    installEvent = null;
    try {
      p.prompt();
      const choice = await p.userChoice;
      return choice || { outcome: 'dismissed' };
    } catch (e) {
      return { outcome: 'dismissed' };
    }
  }

  window.FX = {
    Haptics, confetti, animateNumber, transition, themeCircle, pullToRefresh, swipe, sheetDrag, reduce,
    initPWA, canInstallPrompt, isStandalone, promptInstall,
  };
})();
