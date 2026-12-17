/* ЛинТех 28 — новогоднее оформление основного сайта (снег и гирлянда). */
(function () {
  'use strict';
  var enabled = true;
  try { enabled = localStorage.getItem('lt_new_year') !== '0'; } catch (e) {}
  if (!enabled) return;

  function buildGarland() {
    var palette = ['#ff5a6e', '#ffc857', '#5ad67d', '#6fb5ff', '#e68cff'];
    var n = 17;
    var bulbs = '';
    for (var i = 0; i < n; i++) {
      var t = i / (n - 1);
      var x = 16 + t * 968;
      var y = 9 + Math.sin(Math.PI * t) * 17;
      var c = palette[i % palette.length];
      bulbs += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="6" fill="' + c + '" opacity=".2"/>' +
        '<circle class="ny-bulb" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3" fill="' + c + '" style="animation-delay:' + (-i * 0.16).toFixed(2) + 's"/>';
    }
    return '<svg viewBox="0 0 1000 32" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M0 9 Q500 42 1000 9" fill="none" stroke="rgba(255,215,120,.7)" stroke-width="1.8"/>' + bulbs + '</svg>';
  }

  function init() {
    if (document.getElementById('nyGarland')) return;
    document.body.classList.add('ny-on');
    var g = document.createElement('div');
    g.className = 'ny-garland';
    g.id = 'nyGarland';
    g.setAttribute('aria-hidden', 'true');
    g.innerHTML = buildGarland();
    document.body.appendChild(g);

    var c = document.createElement('canvas');
    c.className = 'ny-snow';
    c.id = 'nySnow';
    c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    var ctx = c.getContext && c.getContext('2d');
    if (!ctx) return;

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = window.innerWidth;
    var h = window.innerHeight;
    var flakes = [];
    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      c.width = Math.floor(w * dpr);
      c.height = Math.floor(h * dpr);
      c.style.width = w + 'px';
      c.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.max(24, Math.min(54, Math.round(w / 28)));
      flakes = [];
      for (var i = 0; i < count; i++) {
        flakes.push({
          x: Math.random(),
          y: Math.random(),
          r: 1 + Math.random() * 2.1,
          speed: 0.35 + Math.random() * 0.8,
          sway: 0.5 + Math.random() * 1.1,
          phase: Math.random() * 6.28,
          alpha: 0.3 + Math.random() * 0.4,
        });
      }
    }
    resize();
    window.addEventListener('resize', resize);

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function draw(now) {
      ctx.clearRect(0, 0, w, h);
      var dark = document.documentElement.getAttribute('data-theme') === 'dark';
      var rgb = dark ? '255,255,255' : '111,143,232';
      var t = now || 0;
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        var x = ((f.x + Math.sin(t * 0.001 * f.sway + f.phase) * 0.018) % 1 + 1) % 1 * w;
        var y = ((f.y + t * 0.00004 * f.speed) % 1 + 1) % 1 * h;
        ctx.beginPath();
        ctx.fillStyle = 'rgba(' + rgb + ',' + f.alpha + ')';
        ctx.arc(x, y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (reduce) { draw(0); return; }
    var last = 0;
    function loop(now) {
      if (!document.hidden && now - last > 33) {
        draw(now);
        last = now;
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
