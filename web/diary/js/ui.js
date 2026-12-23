/* ЛинТех 28 — веб-дневник. Переписан с нуля по интерфейсу Android-приложения:
   те же экраны, стеклянные карточки, шторки, анимации и логика. */
(() => {
  'use strict';

  // ---------------- DOM ----------------
  const $ = (id) => document.getElementById(id);
  function el(tag, cls, html) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html != null) node.innerHTML = html;
    return node;
  }
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt2 = (v) => (v == null ? '—' : v.toFixed(2).replace('.', ','));
  const isNum = (v) => v != null && !isNaN(v);
  const hap = () => (window.FX ? window.FX.Haptics : { light() {}, medium() {}, success() {}, error() {} });

  // ---------------- иконки ----------------
  const ICONS = {
    dairy: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v18H6.5A2.5 2.5 0 0 1 4 18.5z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v18h4.5A2.5 2.5 0 0 0 20 18.5z"/>',
    schedule: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    marks: '<path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.3l6.1-.7z"/>',
    goals: '<path d="M5 21V4"/><path d="M5 4h11l-2 3 2 3H5"/>',
    events: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/><path d="M8.5 15h7"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.3 1a7 7 0 0 0-1.7-1L14.5 3h-4l-.4 2.5a7 7 0 0 0-1.7 1l-2.3-1-2 3.4L6 10.5a7 7 0 0 0 0 2L4 14l2 3.4 2.3-1a7 7 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7 7 0 0 0 1.7-1l2.3 1 2-3.4-2-1.5a7 7 0 0 0 .1-1z"/>',
    back: '<path d="m15 5-7 7 7 7"/>',
    left: '<path d="m14 6-6 6 6 6"/>',
    right: '<path d="m10 6 6 6-6 6"/>',
    bell: '<path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
    homework: '<path d="M5 4h9l5 5v11H5z"/><path d="M14 4v5h5"/>',
    download: '<path d="M12 4v11"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 0-4H13a2 2 0 0 1 0-4h4a4 4 0 0 0 0-8z"/><circle cx="7.5" cy="10.5" r=".8"/><circle cx="10" cy="7" r=".8"/><circle cx="14.5" cy="7" r=".8"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0"/><path d="M16 5.5a3 3 0 0 1 0 5.6"/><path d="M17.5 20a5 5 0 0 0-2-4"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 13h10l1-13"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r=".9"/>',
    logout: '<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4"/><path d="M6 12h9"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 3 2 3H5"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.2"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    up: '<path d="m6 14 6-6 6 6"/>',
    sparkles: '<path d="m12 3 1.9 4.7L18.6 9.6l-4.7 1.9L12 16.2l-1.9-4.7L5.4 9.6l4.7-1.9z"/><path d="m18 15 .9 2.1 2.1.9-2.1.9L18 21l-.9-2.1-2.1-.9 2.1-.9z"/>',
  };
  function icon(name, size) {
    const s = size || 20;
    return '<svg class="icon" viewBox="0 0 24 24" width="' + s + '" height="' + s + '" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  // ---------------- цвета предметов ----------------
  const SUBJ_COLORS = ['#7c4dff', '#ff4081', '#00bfa6', '#ff9800', '#42a5f5',
    '#ab47bc', '#26a69a', '#ef5350', '#5c6bc0', '#8d6e63', '#66bb6a', '#ec407a'];
  const subjColor = (id) => SUBJ_COLORS[((Number(id) % SUBJ_COLORS.length) + SUBJ_COLORS.length) % SUBJ_COLORS.length];
  // «У» — уважительная причина, «ЗАЧТ» — зачёт: зелёные, как отличная оценка.
  const positiveMark = (m) => {
    const v = String(m == null ? '' : m).replace(/^!/, '').trim().toUpperCase();
    return v === 'У' || v === 'ЗАЧТ' || v === 'ЗАЧ' || v === 'З';
  };
  const markClass = (m) => {
    if (positiveMark(m)) return 'm5';
    const n = parseInt(m, 10);
    return isNaN(n) ? 'm4' : n >= 5 ? 'm5' : n >= 4 ? 'm4' : n >= 3 ? 'm3' : 'm2';
  };
  const markColor = (m) => {
    if (positiveMark(m)) return 'var(--success)';
    const n = parseInt(m, 10);
    return isNaN(n) ? 'var(--text-3)' : n >= 5 ? 'var(--success)' : n >= 4 ? 'var(--accent)' : n >= 3 ? 'var(--warning)' : 'var(--danger)';
  };
  const gradeColor = (avg) => avg == null ? 'var(--text-3)' : avg >= 4.5 ? 'var(--success)' : avg >= 3.5 ? 'var(--warning)' : 'var(--danger)';
  function initials(name) {
    return String(name || '').trim().slice(0, 2);
  }
  function lessonLabel(n) {
    const v = Number(n);
    return v >= 1 && v <= 12 ? v + ' урок' : '';
  }

  // ---------------- тема ----------------
  function applyTheme() {
    let t = Store.themeRaw();
    if (t === 'system') {
      t = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.dataset.theme = t;
    const bg = $('bg');
    const bgPref = Store.background();
    const photo = bgPref === 'photo' || (bgPref === 'auto' && t === 'zhan');
    if (bg) bg.classList.toggle('zhan', photo);
  }
  if (window.matchMedia) {
    try {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (Store.themeRaw() === 'system') applyTheme();
      });
    } catch (e) {}
  }
  function setTheme(t, ev) {
    Store.setTheme(t);
    const x = ev && ev.clientX != null ? ev.clientX : window.innerWidth / 2;
    const y = ev && ev.clientY != null ? ev.clientY : 60;
    const apply = () => { applyTheme(); render(); };
    if (window.FX) window.FX.themeCircle(x, y, apply); else apply();
    toast('Тема: ' + ({ system: 'системная', light: 'светлая', dark: 'тёмная', zhan: 'книжная' }[t] || t));
  }

  // ---------------- состояние ----------------
  const TABS = ['dairy', 'schedule', 'marks', 'goals', 'events'];
  const S = {
    route: { screen: 'dairy', tab: 'dairy' },
    weekOffset: 0,
    schedDay: null,
    subjects: null,
    subjectsAt: 0,
    schedule: null,
    scheduleAt: 0,
    bells: null,
    classes: [],
    diary: new Map(),
    user: null,
    search: null,
    highlight: null,
    hw: { data: null, loading: false, stage: 0, error: null, timer: null, paint: null },
  };

  let toastTimer = null;
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  // ---------------- данные ----------------
  async function ensureClass() {
    const key = Store.studentId() + '|' + Store.uchYear();
    let cid = Store.classId();
    if (cid !== -1 && Store.get('diary_class_key', '') === key) return cid;
    cid = await Diary.getStudentClass(Store.studentId(), Store.uchYear());
    Store.setClassId(cid);
    Store.set('diary_class_key', key);
    return cid;
  }

  function reviveSubjects(list) {
    return (list || []).map((s) => ({
      ...s,
      marks: (s.marks || []).map((m) => ({ ...m, date: m.date ? new Date(m.date) : null })),
    }));
  }

  async function loadSubjects(force) {
    if (!S.subjects) {
      const cached = Store.getJson(Store.KEYS.marksCache, null);
      if (cached && Array.isArray(cached.data)) {
        S.subjects = reviveSubjects(cached.data);
        S.subjectsAt = cached.at || 0;
      }
    }
    const fresh = Date.now() - S.subjectsAt < 10 * 60 * 1000;
    if (S.subjects && fresh && !force) return S.subjects;
    const cid = await ensureClass();
    const had = S.subjects;
    const latest = await Diary.getMarks(cid, Store.studentId(), Store.uchYear());
    // Пустой ответ не затирает сохранённые оценки (сервер бывает перегружен).
    if (latest.length || !had || !had.length) {
      S.subjects = latest;
      S.subjectsAt = Date.now();
      Store.setJson(Store.KEYS.marksCache, { at: S.subjectsAt, data: S.subjects });
    }
    try { recordNewMarks(S.subjects); } catch (e) {}
    if (had && !force && (S.route.screen === 'marks' || S.route.screen === 'subject')) render();
    return S.subjects;
  }

  async function loadWeek(offset, force) {
    const { monday, sunday } = Diary.weekRange(offset);
    const key = U.dateKey(monday);
    if (S.diary.has(key) && !force) return S.diary.get(key);
    const cid = await ensureClass();
    const entries = await Diary.getDairy(cid, Store.studentId(), monday, sunday);
    // Пустой ответ не должен затирать сохранённые данные: сервер журнала
    // иногда отдаёт пустоту при перегрузке, и кэш иначе теряется.
    const cached = S.diary.get(key);
    if (entries.length || !Array.isArray(cached) || !cached.length) {
      S.diary.set(key, entries);
    }
    saveDiaryCache();
    return S.diary.get(key) || entries;
  }

  // Последние недели кладём в localStorage: при следующем запуске дневник
  // показывается сразу, не дожидаясь медленного журнала.
  function saveDiaryCache() {
    try {
      const weeks = {};
      const keys = Array.from(S.diary.keys()).slice(-8);
      keys.forEach((k) => {
        const list = S.diary.get(k);
        if (Array.isArray(list) && list.length) weeks[k] = list;
      });
      Store.setJson(Store.KEYS.diaryCache, { at: Date.now(), weeks });
    } catch (e) { /* хранилище недоступно — работаем без кэша */ }
  }

  function seedFromCache() {
    if (!S.subjects) {
      const cached = Store.getJson(Store.KEYS.marksCache, null);
      if (cached && Array.isArray(cached.data)) {
        S.subjects = reviveSubjects(cached.data);
        S.subjectsAt = cached.at || 0;
      }
    }
    if (!S.diary.size) {
      const cached = Store.getJson(Store.KEYS.diaryCache, null);
      const weeks = cached && cached.weeks;
      if (weeks && typeof weeks === 'object') {
        Object.keys(weeks).forEach((key) => {
          const list = weeks[key];
          if (!Array.isArray(list)) return;
          S.diary.set(key, list.map((e) => ({ ...e, date: e.date ? new Date(e.date) : null })));
        });
      }
    }
  }

  async function fetchDairyByWeeks(from, to) {
    const weeks = [];
    let cur = U.mondayOf(from);
    const end = new Date(to);
    while (cur <= end && weeks.length < 60) {
      weeks.push(new Date(cur));
      const next = new Date(cur);
      next.setDate(next.getDate() + 7);
      cur = next;
    }
    const cid = await ensureClass();
    const sid = Store.studentId();
    const out = [];
    for (let i = 0; i < weeks.length; i += 6) {
      const part = await Promise.all(weeks.slice(i, i + 6).map(async (mon) => {
        const key = U.dateKey(mon);
        if (S.diary.has(key)) return S.diary.get(key);
        const sun = new Date(mon);
        sun.setDate(mon.getDate() + 6);
        sun.setHours(23, 59, 59, 999);
        let entries = [];
        try { entries = await Diary.getDairy(cid, sid, mon, sun); } catch (e) { entries = []; }
        S.diary.set(key, entries);
        return entries;
      }));
      part.forEach((arr) => out.push(...arr));
    }
    const a = new Date(from); a.setHours(0, 0, 0, 0);
    const b = new Date(to); b.setHours(23, 59, 59, 999);
    return out.filter((e) => e.date >= a && e.date <= b);
  }

  async function loadSchedule(force) {
    if (!S.schedule) {
      const cached = Store.getJson(Store.KEYS.scheduleCache, null);
      if (cached && cached.data) {
        S.schedule = cached.data;
        S.scheduleAt = cached.at || 0;
      }
    }
    const fresh = Date.now() - S.scheduleAt < 5 * 60 * 1000;
    if (S.schedule && fresh && !force) return S.schedule;
    for (const url of ['../data/schedule.json', 'data/schedule.json']) {
      try {
        const r = await fetch(url, { cache: 'no-store' });
        if (!r.ok) continue;
        const data = await r.json();
        if (!data || !data.lessons) continue;
        S.schedule = data;
        S.scheduleAt = Date.now();
        S.classes = Array.isArray(data.classes) ? data.classes : [];
        S.bells = data.bells || { weekday: [], saturday: [] };
        Store.setJson(Store.KEYS.scheduleCache, { at: S.scheduleAt, data });
        return S.schedule;
      } catch (e) {}
    }
    if (S.schedule) return S.schedule;
    throw new Error('Не удалось скачать расписание');
  }

  async function loadEvents() {
    for (const url of ['../data/events.json', 'data/events.json']) {
      try {
        const r = await fetch(url, { cache: 'no-store' });
        if (!r.ok) continue;
        const j = await r.json();
        const list = Array.isArray(j) ? j : (j.events || []);
        return list.slice().sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
      } catch (e) {}
    }
    return [];
  }

  // ---------------- web-уведомления ----------------
  async function showWebNotification(title, opts) {
    const o = opts || {};
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') return false;
      if ('serviceWorker' in navigator) {
        const reg = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise((r) => setTimeout(() => r(null), 1800)),
        ]);
        if (reg && reg.showNotification) {
          await reg.showNotification(title, {
            body: o.body || '',
            icon: new URL('img/logo.png', document.baseURI).href,
            badge: new URL('img/logo.png', document.baseURI).href,
            tag: o.tag || undefined,
            renotify: !!o.tag,
            data: { url: o.url || './' },
          });
          return true;
        }
      }
    } catch (e) {}
    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, { body: o.body || '' });
        return true;
      }
    } catch (e) {}
    return false;
  }

  function updateNotifBadge() {
    const btn = document.querySelector('#appbar [data-act="notifs"]');
    if (!btn) return;
    const unread = Store.unreadNotifs();
    let dot = btn.querySelector('.dotbadge');
    if (unread > 0) {
      if (!dot) {
        dot = document.createElement('i');
        dot.className = 'dotbadge';
        btn.appendChild(dot);
      }
      dot.textContent = unread > 99 ? '99+' : String(unread);
    } else if (dot) {
      dot.remove();
    }
  }

  function recordNewMarks(subjects) {
    if (!Store.notifOn()) return 0;
    const seenRaw = Store.get(Store.KEYS.seenMarks, '');
    const now = [];
    subjects.forEach((s) => s.marks.forEach((m) => { if (m.mark) now.push(s.subjectId + '|' + m.lessonId); }));
    if (!seenRaw) { Store.set(Store.KEYS.seenMarks, JSON.stringify(now.slice(-2000))); return 0; }
    let seen = [];
    try { seen = JSON.parse(seenRaw) || []; } catch (e) {}
    const set = new Set(seen);
    const added = [];
    subjects.forEach((s) => s.marks.forEach((m) => {
      if (!m.mark) return;
      const key = s.subjectId + '|' + m.lessonId;
      if (set.has(key)) return;
      added.push({ id: key + '_' + Date.now(), title: s.subjectName, text: 'Оценка ' + m.mark + (m.theme ? ' · ' + m.theme : ''), at: Date.now(), read: false, subjectId: s.subjectId });
    }));
    if (added.length) {
      Store.saveNotifs(added.concat(Store.notifs()));
      updateNotifBadge();
      const first = added.slice(0, 3).map((x) => x.title + ': ' + x.text).join(' · ');
      const body = added.length > 3 ? first + ' · и ещё ' + (added.length - 3) : first;
      showWebNotification(added.length > 1 ? 'Новые оценки · ' + added.length : 'Новая оценка', {
        body: body,
        tag: 'lt-marks',
        url: './?tab=notifications',
      });
    }
    Store.set(Store.KEYS.seenMarks, JSON.stringify(now.slice(-2000)));
    return added.length;
  }

  // Проверка новых оценок, пока открыта вкладка или установленное PWA.
  // Без сервера/крона фоновый Web Push с закрытой вкладкой невозможен.
  let marksPolling = false;
  async function pollNewMarks() {
    if (marksPolling) return 0;
    if (!Store.notifOn()) return 0;
    if (!('Notification' in window) || Notification.permission !== 'granted') return 0;
    if (Store.studentId() === -1) return 0;
    marksPolling = true;
    try {
      const cid = await ensureClass();
      const latest = await Diary.getMarks(cid, Store.studentId(), Store.uchYear());
      if (latest.length || !S.subjects || !S.subjects.length) {
        S.subjects = latest;
        S.subjectsAt = Date.now();
        Store.setJson(Store.KEYS.marksCache, { at: S.subjectsAt, data: S.subjects });
      }
      const count = recordNewMarks(S.subjects || []);
      if (count && S.route.screen === 'notifications') render();
      return count;
    } catch (e) {
      return 0;
    } finally {
      marksPolling = false;
    }
  }

  let marksWatchTimer = null;
  function startMarkWatcher() {
    if (marksWatchTimer) return;
    marksWatchTimer = setInterval(() => { pollNewMarks(); }, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') pollNewMarks();
    });
  }

  // ---------------- новогоднее оформление ----------------
  let nySnowRaf = 0;
  let nySnowResize = null;
  let nyFlakes = null;
  let nySnowTimer = 0;
  let nySnowIdle = 0;

  function nyEnabled() { return Store.newYearOn(); }

  function buildNyGarland() {
    const palette = ['#ff5a6e', '#ffc857', '#5ad67d', '#6fb5ff', '#e68cff'];
    const n = 15;
    let bulbs = '';
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const x = 20 + t * 960;
      const y = 10 + Math.sin(Math.PI * t) * 20;
      const c = palette[i % palette.length];
      bulbs += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="7" fill="' + c + '" opacity=".2"/>' +
        '<circle class="ny-bulb" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.4" fill="' + c + '" style="animation-delay:' + (-i * 0.18).toFixed(2) + 's"/>';
    }
    return '<svg viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M0 10 Q500 50 1000 10" fill="none" stroke="rgba(255,215,120,.65)" stroke-width="2"/>' + bulbs + '</svg>';
  }

  function stopNySnow() {
    if (nySnowTimer) { clearTimeout(nySnowTimer); nySnowTimer = 0; }
    if (nySnowIdle && window.cancelIdleCallback) {
      try { window.cancelIdleCallback(nySnowIdle); } catch (e) {}
      nySnowIdle = 0;
    }
    if (nySnowRaf) { cancelAnimationFrame(nySnowRaf); nySnowRaf = 0; }
    if (nySnowResize) { window.removeEventListener('resize', nySnowResize); nySnowResize = null; }
    const c = $('nySnow');
    if (c) c.remove();
    nyFlakes = null;
  }

  function startNySnow() {
    const canvas = $('nySnow');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = window.innerWidth;
    let h = window.innerHeight;
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    nySnowResize = resize;
    const count = Math.max(24, Math.min(56, Math.round(w / 26)));
    nyFlakes = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1 + Math.random() * 2.2,
      speed: 0.35 + Math.random() * 0.8,
      sway: 0.5 + Math.random() * 1.1,
      phase: Math.random() * 6.28,
      alpha: 0.32 + Math.random() * 0.45,
    }));
    const draw = (now) => {
      ctx.clearRect(0, 0, w, h);
      const dark = document.documentElement.dataset.theme === 'dark';
      const rgb = dark ? '255,255,255' : '111,143,232';
      const t = now || 0;
      for (let i = 0; i < nyFlakes.length; i++) {
        const f = nyFlakes[i];
        const x = (((f.x + Math.sin(t * 0.001 * f.sway + f.phase) * 0.018) % 1) + 1) % 1 * w;
        const y = (((f.y + t * 0.00004 * f.speed) % 1) + 1) % 1 * h;
        ctx.beginPath();
        ctx.fillStyle = 'rgba(' + rgb + ',' + f.alpha + ')';
        ctx.arc(x, y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    if (reduce) { draw(0); return; }
    let last = 0;
    const loop = (now) => {
      if (!document.hidden && now - last > 33) {
        draw(now);
        last = now;
      }
      nySnowRaf = requestAnimationFrame(loop);
    };
    nySnowRaf = requestAnimationFrame(loop);
  }

  function ensureNySnow() {
    if (!Store.newYearOn() || $('nySnow')) return;
    const c = document.createElement('canvas');
    c.id = 'nySnow';
    c.className = 'ny-snow';
    c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    startNySnow();
  }

  function scheduleNySnow() {
    if (nySnowTimer || nySnowIdle || $('nySnow')) return;
    // Запускаем снег после первого кадра, чтобы не задерживать старт приложения.
    nySnowTimer = setTimeout(() => {
      nySnowTimer = 0;
      if (!Store.newYearOn()) return;
      if (window.requestIdleCallback) {
        nySnowIdle = window.requestIdleCallback(() => { nySnowIdle = 0; ensureNySnow(); }, { timeout: 1500 });
      } else {
        ensureNySnow();
      }
    }, 350);
  }

  function applyNewYear() {
    const on = Store.newYearOn();
    document.body.classList.toggle('ny-on', on);
    if (!on) {
      stopNySnow();
      const g = $('nyGarland');
      if (g) g.remove();
      return;
    }
    if (!$('nyGarland')) {
      const g = el('div', 'ny-garland');
      g.id = 'nyGarland';
      g.setAttribute('aria-hidden', 'true');
      g.innerHTML = buildNyGarland();
      document.body.appendChild(g);
    }
    if (!$('nySnow')) scheduleNySnow();
  }

  // ---------------- навигация ----------------
  function go(route) {
    S.route = route;
    window.scrollTo({ top: 0 });
    if (window.FX) window.FX.transition(render); else render();
  }
  function back() {
    if (S.route.back) return go(S.route.back);
    go({ screen: S.route.tab || 'dairy', tab: S.route.tab || 'dairy' });
  }

  function headerTitle() {
    const r = S.route;
    const map = {
      dairy: ['Дневник', 'учебная неделя'],
      schedule: ['Расписание', 'класс · уроки · звонки'],
      marks: ['Оценки', ''],
      goals: ['Цели', 'личные цели по предметам'],
      events: ['События', 'афиша школы'],
      settings: ['Настройки', 'аккаунт и оформление'],
      appearance: ['Оформление', 'тема, фон и иконка'],
      notifications: ['Уведомления', 'оценки и напоминания'],
      export: ['Экспорт', 'оценки, дневник и расписание'],
      search: ['Поиск', 'предмет, тема, д/з или день недели'],
      subject: [r.title || 'Предмет', 'средний балл и все оценки'],
      week: ['Итоги недели', 'с понедельника по воскресенье'],
      day: [r.title || 'Итоги дня', ''],
      critical: ['Критические предметы', 'низкий балл или много двоек'],
      subjects: ['Предметы', 'скрытие, избранное и порядок'],
      homework: ['Домашка на завтра', 'расписание на завтра и последняя домашка'],
    };
    return map[r.screen] || ['ЛинТех 28', ''];
  }

  function renderHeader() {
    const h = $('appbar');
    const r = S.route;
    const isTab = TABS.indexOf(r.screen) >= 0;
    const [title, sub] = headerTitle();
    const actions = [];
    if (!isTab) actions.push('<button class="iconbtn" data-act="back" aria-label="Назад">' + icon('back') + '</button>');
    if (isTab) {
      actions.push('<button class="iconbtn" data-act="refresh" aria-label="Обновить">' + icon('refresh') + '</button>');
      const unread = Store.unreadNotifs();
      actions.push('<button class="iconbtn icon-btn" data-act="notifs" aria-label="Уведомления">' + icon('bell') +
        (unread ? '<i class="dotbadge">' + unread + '</i>' : '') + '</button>');
      actions.push('<button class="iconbtn" data-act="search" aria-label="Поиск">' + icon('search') + '</button>');
    }
    actions.push('<button class="iconbtn" data-act="settings" aria-label="Настройки">' + icon('settings') + '</button>');
    h.innerHTML =
      '<div class="titles"><h1>' + esc(title) + '</h1><div class="sub" id="appbar-sub">' + esc(sub) + '</div></div>' +
      '<div class="actions">' + actions.join('') + '</div>';
    h.querySelectorAll('[data-act]').forEach((b) => {
      b.onclick = () => {
        const a = b.dataset.act;
        if (a === 'back') back();
        if (a === 'settings') go({ screen: 'settings', tab: r.tab || 'dairy' });
        if (a === 'search') openSearch();
        if (a === 'notifs') go({ screen: 'notifications', tab: r.tab || 'dairy', back: { screen: r.screen, tab: r.tab } });
        if (a === 'refresh') refreshCurrent();
      };
    });
  }
  function setSub(text) {
    const node = $('appbar-sub');
    if (node) node.textContent = text;
  }
  function setSubFor(screen, text) {
    if (S.route.screen === screen) setSub(text);
  }

  function refreshCurrent() {
    const sc = S.route.screen;
    if (sc === 'dairy') S.diary.clear();
    if (sc === 'marks' || sc === 'subject' || sc === 'goals' || sc === 'critical') {
      S.subjects = null; S.subjectsAt = 0; Store.del(Store.KEYS.marksCache);
    }
    if (sc === 'schedule') { S.schedule = null; S.scheduleAt = 0; Store.del(Store.KEYS.scheduleCache); }
    render();
    toast('Обновляю…');
  }

  function renderTabbar() {
    const bar = $('tabbar');
    const visible = TABS.indexOf(S.route.screen) >= 0;
    bar.hidden = !visible;
    const hint = $('hwPullHint');
    if (hint) hint.classList.remove('show', 'ready');
    if (!visible) return;
    bar.style.transition = '';
    bar.style.transform = '';
    const names = { dairy: 'Дневник', schedule: 'Расписание', marks: 'Оценки', goals: 'Цели', events: 'События' };
    const active = S.route.tab || S.route.screen;
    const idx = Math.max(0, TABS.indexOf(active));
    bar.innerHTML = '<span class="tab-ind" style="transform:translateX(' + (idx * 100) + '%)"></span>' +
      TABS.map((t) =>
      '<button class="tab' + (t === active ? ' on' : '') + '" data-tab="' + t + '">' +
        '<span class="ico">' + icon(t, 21) + '</span><span>' + names[t] + '</span></button>').join('');
    bar.querySelectorAll('[data-tab]').forEach((b) => {
      b.onclick = () => {
        if ((S.route.tab || S.route.screen) === b.dataset.tab) return;
        hap().light();
        go({ screen: b.dataset.tab, tab: b.dataset.tab });
      };
    });
  }

  function render() {
    if (S.nextTimer) { clearInterval(S.nextTimer); S.nextTimer = null; }
    renderHeader();
    renderTabbar();
    if (S.route.screen !== 'homework') {
      const g = $('hwGlow');
      if (g) g.classList.remove('show');
    }
    const content = $('content');
    content.innerHTML = '';
    const root = el('div', 'screen');
    content.appendChild(root);
    const map = {
      dairy: screenDairy, schedule: screenSchedule, marks: screenMarks,
      goals: screenGoals, events: screenEvents, settings: screenSettings,
      appearance: screenAppearance, notifications: screenNotifications,
      export: screenExport, search: screenSearch, subject: screenSubject,
      week: screenWeek, day: screenDay, critical: screenCritical,
      subjects: screenSubjects, homework: screenHomework,
    };
    (map[S.route.screen] || screenDairy)(root);
  }

  // ---------------- шторки ----------------
  let sheetTimer = null;
  function openSheet(html, mount) {
    const ov = $('overlay');
    const sheet = $('sheet');
    clearTimeout(sheetTimer);
    sheet.innerHTML = '<div class="grab"></div>' + html;
    ov.hidden = false;
    requestAnimationFrame(() => ov.classList.add('show'));
    ov.onclick = (e) => { if (e.target === ov) closeSheet(); };
    if (window.FX) window.FX.sheetDrag(sheet, closeSheet);
    if (mount) mount(sheet);
  }
  function closeSheet() {
    const ov = $('overlay');
    ov.classList.remove('show');
    sheetTimer = setTimeout(() => { ov.hidden = true; $('sheet').innerHTML = ''; }, 280);
    ov.onclick = null;
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

  // ---------------- дневник ----------------
  function screenDairy(root) {
    if (Store.newYearOn()) {
      const ny = el('div', 'ny-banner');
      ny.innerHTML =
        '<div class="ny-banner-icon">' + icon('sparkles', 22) + '</div>' +
        '<div class="ny-banner-body">' +
          '<div class="ny-banner-title">С Новым 2027 годом!</div>' +
          '<div class="ny-banner-sub">Пусть новый год принесёт только пятёрки, а домашка делается легко.</div>' +
        '</div>';
      root.appendChild(ny);
    }
    const offset = S.weekOffset || 0;
    const { monday, sunday } = Diary.weekRange(offset);
    const bar = el('div', 'weekbar');
    bar.innerHTML =
      '<button class="iconbtn" data-w="-1" aria-label="Прошлая неделя">' + icon('left', 18) + '</button>' +
      '<div class="label">' + U.shortDate(monday) + ' — ' + U.shortDate(sunday) + '</div>' +
      (offset !== 0 ? '<button class="pill" data-w="0">Сегодня</button>' : '') +
      '<button class="iconbtn" data-w="1" aria-label="Следующая неделя">' + icon('right', 18) + '</button>';
    root.appendChild(bar);
    bar.querySelectorAll('[data-w]').forEach((b) => {
      b.onclick = () => {
        S.weekOffset = b.dataset.w === '0' ? 0 : offset + Number(b.dataset.w);
        render();
      };
    });

    const nextBox = el('div', 'next-lesson');
    nextBox.hidden = true;
    root.appendChild(nextBox);
    if (offset === 0) fillNextLesson(nextBox);

    if (window.FX) window.FX.swipe(root, {
      onLeft: () => { S.weekOffset = offset + 1; render(); },
      onRight: () => { S.weekOffset = offset - 1; render(); },
    });

    const list = el('div', 'stagger');
    root.appendChild(list);
    list.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div>';

    (async () => {
      try {
        const entries = await loadWeek(offset);
        const byDay = new Map();
        for (let i = 0; i < 6; i++) {
          const d = new Date(monday);
          d.setDate(monday.getDate() + i);
          byDay.set(U.dateKey(d), { date: d, items: [] });
        }
        entries.forEach((e) => {
          const k = U.dateKey(e.date);
          if (byDay.has(k)) byDay.get(k).items.push(e);
        });

        list.innerHTML = '';
        let any = false;
        for (const { date, items } of byDay.values()) {
          if (!items.length) continue;
          any = true;
          items.sort((a, b) => a.lessonNumber - b.lessonNumber);
          const hw = items.filter((i) => i.homework);
          const done = hw.filter(Store.isHwDone).length;
          const title = el('div', 'daytitle');
          title.innerHTML = '<b>' + esc(U.DAYS_TITLE[date.getDay()]) + ', ' + date.getDate() + ' ' + U.MONTHS[date.getMonth()] + '</b>' +
            (hw.length ? '<span>домашки: ' + done + ' из ' + hw.length + '</span>' : '');
          const btn = el('button', 'pill', 'Итоги');
          btn.onclick = () => go({ screen: 'day', date: date.getTime(), tab: 'dairy', back: { screen: 'dairy', tab: 'dairy' } });
          title.appendChild(btn);
          list.appendChild(title);

          const card = el('div', 'card');
          card.style.padding = '0';
          items.forEach((it) => card.appendChild(lessonRow(it)));
          list.appendChild(card);
        }
        if (!any) list.innerHTML = '<div class="empty">На этой неделе уроков нет</div>';
        setSubFor('dairy', 'неделя ' + U.shortDate(monday) + ' — ' + U.shortDate(sunday));
        if (S.route.screen === 'dairy') scheduleHwIntro();
      } catch (e) {
        list.innerHTML = '<div class="card empty">Не удалось загрузить неделю<br><span class="muted">' + esc(e.message) + '</span></div>';
      }
    })();
  }

  function lessonRow(it) {
    const done = Store.isHwDone(it);
    const row = el('div', 'lesson');
    if (S.highlight && S.highlight.lessonNumber === it.lessonNumber && U.sameDay(S.highlight.date, it.date)) {
      row.classList.add('hl');
    }
    const label = lessonLabel(it.lessonNumber);
    row.innerHTML =
      '<div class="avatar" style="background:' + subjColor(it.subjectId) + '">' + esc(initials(it.subjectName)) + '</div>' +
      '<div class="lbody"><div class="lsubj">' + esc(it.subjectName) +
        (label ? '<span class="ln">' + label + '</span>' : '') + '</div>' +
        (it.theme ? '<div class="ltheme">' + esc(it.theme) + '</div>' : '') +
        (it.homework ? '<div class="lhw">' + icon('homework', 11) + '<span>' + esc(it.homework) + '</span></div>' : '') +
        (it.teacherFio ? '<div class="lteacher">' + esc(it.teacherFio) + '</div>' : '') +
      '</div>' +
      (it.mark ? '<div class="mark ' + markClass(it.mark) + '">' + esc(it.mark) + '</div>' : '') +
      (it.homework ? '<button class="hwcheck' + (done ? ' on' : '') + '" aria-label="Домашка">' + icon('check', 18) + '</button>' : '');
    row.onclick = () => openLessonSheet(it);
    const check = row.querySelector('.hwcheck');
    if (check) {
      check.onclick = (e) => {
        e.stopPropagation();
        Store.toggleHw(it);
        const nowDone = Store.isHwDone(it);
        const dayEntries = (S.diary.get(U.dateKey(it.date)) || S.diary.get(Array.from(S.diary.keys()).find((k) => S.diary.get(k).some((x) => U.sameDay(x.date, it.date)))) || []);
        const hw = dayEntries.filter((x) => x.homework);
        const allDone = hw.length > 0 && hw.every(Store.isHwDone);
        if (nowDone) { hap().success(); check.classList.add('pop'); }
        else hap().light();
        if (nowDone && allDone && window.FX) window.FX.confetti(e.clientX, e.clientY);
        render();
      };
    }
    return row;
  }

  function openLessonSheet(e) {
    const done = Store.isHwDone(e);
    const label = lessonLabel(e.lessonNumber);
    const extra = Store.commentFor(e.subjectId, e.lessonId);
    openSheet(
      '<h3>' + esc(e.subjectName) + '</h3>' +
      '<div class="sub">' + esc(U.fullDate(e.date)) + (label ? ' · ' + label : '') + '</div>' +
      '<div class="block"><div class="lbl">Тема урока</div><div class="txt">' + esc(e.theme || 'Тема не указана') + '</div></div>' +
      (e.mark ? '<div class="block"><div class="lbl">Оценка за урок</div><div class="txt"><span class="mark ' + markClass(e.mark) + '" style="display:inline-grid">' + esc(e.mark) + '</span></div></div>' : '') +
      (e.markComment ? '<div class="block"><div class="lbl">За что оценка</div><div class="txt">' + esc(e.markComment) + '</div></div>' :
        (extra ? '<div class="block"><div class="lbl">За что оценка</div><div class="txt">' + esc(extra) + '</div></div>' : '')) +
      '<div class="block"><div class="lbl">Домашнее задание</div><div class="txt">' + esc(e.homework || 'Задано не было') + '</div>' +
        (e.homework ? '<label class="row-item" style="margin-top:10px;padding:12px 14px;border-radius:16px;background:rgba(120,126,160,.12)">' +
          '<input type="checkbox" id="hwDone" class="switch" ' + (done ? 'checked' : '') + '>' +
          '<span class="ri-title">Домашка сделана</span></label>' : '') + '</div>' +
      '<button class="btn secondary" id="lsClose" style="margin-top:18px">Закрыть</button>',
      () => {
        $('lsClose').onclick = closeSheet;
        const cb = $('hwDone');
        if (cb) cb.onchange = () => { Store.toggleHw(e); toast(cb.checked ? 'Домашка отмечена' : 'Отметка снята'); };
      }
    );
  }

  // ---------------- домашка на завтра ----------------
  const HW_STAGES = [
    'Запускаю ИИ-анализ…',
    'Читаю расписание на завтра…',
    'Изучаю дневник за последние 60 дней…',
    'Сопоставляю предметы и задания…',
    'Собираю домашку в список…',
  ];
  const HW_MIN_MS = 5200;

  function hwTomorrowStart() {
    const x = new Date();
    x.setHours(0, 0, 0, 0);
    x.setDate(x.getDate() + 1);
    return x;
  }
  function hwTomorrowLabel() {
    const t = hwTomorrowStart();
    const base = U.DAYS_TITLE[t.getDay()] + ', ' + t.getDate() + ' ' + U.MONTHS[t.getMonth()];
    const cls = (S.hw.data && S.hw.data.className) || Store.className() || '';
    return base + (cls ? ' · класс ' + cls : '');
  }
  function loadSavedHwTomorrow() {
    const d = Store.hwTomorrow();
    if (!d || !d.forDate) return null;
    if (d.forDate !== U.dateKey(hwTomorrowStart())) return null;
    return d;
  }
  function hwNormalizeSubject(raw) {
    return String(raw || '').toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  }
  function hwSourceEntry(item) {
    return {
      date: new Date(item.sourceDate || item.givenDate),
      lessonNumber: item.sourceLessonNumber || item.lessonNumber,
      subjectId: item.sourceSubjectId,
    };
  }
  function hwGlowEl() {
    let g = $('hwGlow');
    if (!g) {
      g = el('div', 'hw-glow');
      g.id = 'hwGlow';
      document.body.appendChild(g);
    }
    return g;
  }
  function hwSetGlow(on) {
    const g = hwGlowEl();
    g.classList.toggle('show', !!on);
  }

  async function processHwTomorrow() {
    const now = new Date();
    const tomorrow = hwTomorrowStart();
    const forDate = U.dateKey(tomorrow);
    const schedule = await loadSchedule(false);
    if (!schedule) throw new Error('Расписание недоступно');

    let className = Store.className();
    const classes = schedule.classes || [];
    if (!className || (classes.length && classes.indexOf(className) < 0)) {
      className = classes[0] || '';
      if (className) Store.set(Store.KEYS.className, className);
    }
    if (!className) throw new Error('Класс не выбран');

    const dayKeys = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const dayKey = dayKeys[tomorrow.getDay()];
    const lessons = (dayKey === 'sun' ? [] : (((schedule.lessons || {})[className] || {})[dayKey] || []))
      .filter((x) => !x.hidden)
      .slice()
      .sort((a, b) => (Number(a.n) || 0) - (Number(b.n) || 0));
    const bells = dayKey === 'sun' ? [] : ((dayKey === 'sat' ? (schedule.bells || {}).saturday : (schedule.bells || {}).weekday) || []);

    if (!lessons.length) {
      return { forDate, computedAt: now.getTime(), className, items: [], noLessons: true };
    }

    if (Store.studentId() === -1) throw new Error('Нужно войти в аккаунт');
    const cutoff = new Date(now);
    cutoff.setDate(cutoff.getDate() - 60);
    cutoff.setHours(0, 0, 0, 0);

    const entries = await fetchDairyByWeeks(cutoff, now);
    const withHomework = entries.filter((e) => e && e.homework && String(e.homework).trim() && e.date && e.date >= cutoff && e.date <= now);
    const bySubject = new Map();
    withHomework.forEach((e) => {
      const k = hwNormalizeSubject(e.subjectName);
      if (!bySubject.has(k)) bySubject.set(k, []);
      bySubject.get(k).push(e);
    });

    const items = lessons.map((lesson) => {
      const bell = bells.find((b) => Number(b.n) === Number(lesson.n));
      const norm = hwNormalizeSubject(lesson.subject);
      let candidates = bySubject.get(norm) || [];
      if (!candidates.length && norm.length >= 3) {
        candidates = withHomework.filter((e) => {
          const n2 = hwNormalizeSubject(e.subjectName);
          return n2.indexOf(norm) >= 0 || norm.indexOf(n2) >= 0;
        });
      }
      let best = null;
      candidates.forEach((e) => {
        if (!best || e.date.getTime() > best.date.getTime() ||
          (e.date.getTime() === best.date.getTime() && e.lessonNumber > best.lessonNumber)) best = e;
      });
      const base = {
        lessonNumber: Number(lesson.n) || 0,
        subject: lesson.subject || '',
        teacher: lesson.teacher || null,
        room: lesson.room || null,
        start: bell ? bell.start : null,
        end: bell ? bell.end : null,
        homework: '',
        found: false,
        givenDate: 0,
        sourceDate: 0,
        sourceLessonNumber: 0,
        sourceSubjectId: null,
      };
      if (best) {
        base.homework = best.homework;
        base.found = true;
        base.givenDate = best.date.getTime();
        base.sourceDate = best.date.getTime();
        base.sourceLessonNumber = best.lessonNumber;
        base.sourceSubjectId = best.subjectId;
      }
      return base;
    });

    return { forDate, computedAt: Date.now(), className, items, noLessons: false };
  }

  function hwStageProgress() {
    const idx = Math.max(0, Math.min(HW_STAGES.length - 1, S.hw.stage));
    return Math.round(Math.max(0.08, Math.min(1, (idx + 1) / HW_STAGES.length)) * 100);
  }
  function hwUpdateStageDom() {
    const st = $('hwStageText');
    if (st) st.textContent = HW_STAGES[Math.max(0, Math.min(HW_STAGES.length - 1, S.hw.stage))];
    const bar = $('hwProgressBar');
    if (bar) bar.style.width = hwStageProgress() + '%';
  }
  function hwStartStageTimer() {
    const HW = S.hw;
    if (HW.timer) clearInterval(HW.timer);
    HW.timer = setInterval(() => {
      if (S.hw.stage < HW_STAGES.length - 1) S.hw.stage += 1;
      hwUpdateStageDom();
    }, 950);
  }
  function hwPaintActive() {
    if (S.route.screen === 'homework' && typeof S.hw.paint === 'function') S.hw.paint();
  }
  function runHwProcess() {
    const HW = S.hw;
    if (HW.loading) return;
    HW.loading = true;
    HW.error = null;
    HW.stage = 0;
    hap().medium();
    hwStartStageTimer();
    hwPaintActive();
    const started = Date.now();
    (async () => {
      try {
        const result = await processHwTomorrow();
        const elapsed = Date.now() - started;
        if (elapsed < HW_MIN_MS) await new Promise((r) => setTimeout(r, HW_MIN_MS - elapsed));
        Store.setHwTomorrow(result);
        HW.data = result;
        hap().medium();
      } catch (e) {
        const elapsed = Date.now() - started;
        if (elapsed < HW_MIN_MS) await new Promise((r) => setTimeout(r, HW_MIN_MS - elapsed));
        HW.error = (e && e.message) || 'Не удалось выполнить обработку';
        hap().error();
      } finally {
        if (HW.timer) { clearInterval(HW.timer); HW.timer = null; }
        HW.loading = false;
        hwPaintActive();
      }
    })();
  }
  function openHomeworkScreen() {
    const cur = TABS.indexOf(S.route.screen) >= 0 ? S.route.screen : (S.route.tab || 'dairy');
    const tab = TABS.indexOf(cur) >= 0 ? cur : 'dairy';
    hap().medium();
    go({ screen: 'homework', tab: tab, back: { screen: tab, tab: tab } });
  }

  function screenHomework(root) {
    const HW = S.hw;
    if (!HW.data) HW.data = loadSavedHwTomorrow();
    if (HW.data && HW.data.forDate !== U.dateKey(hwTomorrowStart())) {
      HW.data = null;
      Store.setHwTomorrow(null);
    }
    const wrap = el('div', 'hw-screen');
    root.appendChild(wrap);
    const statusBox = el('div', 'hw-status');
    const bodyBox = el('div', 'hw-body');
    wrap.appendChild(statusBox);
    wrap.appendChild(bodyBox);

    function paint() {
      HW.data = HW.data || loadSavedHwTomorrow();
      setSubFor('homework', hwTomorrowLabel());
      hwSetGlow(HW.loading);

      statusBox.innerHTML = '';
      const runBtn = el('button', 'btn hw-run-btn');
      if (HW.loading) {
        runBtn.disabled = true;
        runBtn.innerHTML = '<span class="spin light"></span><span>ИИ собирает домашку…</span>';
      } else {
        runBtn.innerHTML = icon('homework', 18) + '<span>Выполнить обработку</span>';
        runBtn.onclick = () => runHwProcess();
      }
      statusBox.appendChild(runBtn);
      statusBox.appendChild(el('div', 'hw-hint',
        Store.hwAuto()
          ? 'Автосбор включён: обработка запускается сама при открытии экрана'
          : 'ИИ берёт расписание на завтра и ищет последнюю домашку по каждому предмету за 60 дней'));

      bodyBox.innerHTML = '';
      const data = HW.data;

      if (HW.error) {
        const err = el('div', 'card hw-empty');
        err.innerHTML = '<div class="hw-error-title">Не удалось выполнить обработку</div>' +
          '<div class="hw-empty-text">' + esc(HW.error) + '</div>';
        const retry = el('button', 'btn secondary', 'Повторить');
        retry.style.marginTop = '12px';
        retry.onclick = () => runHwProcess();
        err.appendChild(retry);
        bodyBox.appendChild(err);
      } else if (HW.loading) {
        const ai = el('div', 'card hw-ai');
        ai.innerHTML = '<span class="hw-badge">ИИ-сбор домашки</span>' +
          '<div class="hw-ai-title">ИИ собирает домашку</div>' +
          '<div class="hw-ai-stage" id="hwStageText">' + esc(HW_STAGES[Math.min(HW.stage, HW_STAGES.length - 1)]) + '</div>' +
          '<div class="progress"><i id="hwProgressBar" style="width:' + hwStageProgress() + '%"></i></div>' +
          '<div class="hw-ai-note">Анализирую расписание и дневник — это займёт пару секунд</div>';
        bodyBox.appendChild(ai);
      } else if (!data) {
        bodyBox.appendChild(el('div', 'card hw-empty',
          '<div class="hw-empty-title">Обработка ещё не запускалась</div>' +
          '<div class="hw-empty-text">Нажмите «Выполнить обработку» — приложение возьмёт расписание на завтра и найдёт последнюю домашку по каждому предмету за последние 60 дней.</div>'));
      } else if (data.noLessons || !data.items || !data.items.length) {
        bodyBox.appendChild(el('div', 'card hw-empty',
          '<div class="hw-empty-title">На завтра уроков нет</div>' +
          '<div class="hw-empty-text">В расписании на завтра пусто — домашка не задана.</div>'));
      } else {
        const found = data.items.filter((x) => x.found).length;
        const stats = el('div', 'hw-stats');
        stats.innerHTML = '<span class="hw-badge">' + found + ' из ' + data.items.length + ' с домашкой</span>' +
          (data.computedAt ? '<span class="hw-time">обработано в ' + new Date(data.computedAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) + '</span>' : '');
        bodyBox.appendChild(stats);
        bodyBox.appendChild(el('div', 'hw-section-label', 'Уроки на завтра'));

        const list = el('div', 'hw-list stagger');
        data.items.forEach((item) => {
          const card = el('div', 'card hw-card');
          const slot = [item.start, item.end].filter(Boolean).join('–');
          const meta = [item.teacher, item.room ? 'каб. ' + item.room : ''].filter(Boolean).join(' · ');
          const canCheck = item.found && item.sourceSubjectId != null;
          const entry = canCheck ? hwSourceEntry(item) : null;
          const done = canCheck && Store.isHwDone(entry);
          const given = item.givenDate ? new Date(item.givenDate) : null;
          card.innerHTML =
            '<div class="hw-num' + (item.found ? ' found' : '') + '">' + esc(item.lessonNumber) + '</div>' +
            '<div class="hw-main">' +
              '<div class="hw-subj-row"><span class="hw-subj">' + esc(item.subject) + '</span>' +
                (slot ? '<span class="hw-slot">' + esc(slot) + '</span>' : '') + '</div>' +
              (meta ? '<div class="hw-meta">' + esc(meta) + '</div>' : '') +
              (item.found
                ? '<div class="hw-homework">' + esc(item.homework) + '</div>' +
                  (given ? '<div class="hw-given">задано ' + given.getDate() + ' ' + U.MONTHS[given.getMonth()] + '</div>' : '')
                : '<div class="hw-nohome">нет задания</div>') +
            '</div>' +
            (canCheck ? '<button class="hwcheck hw-check-btn' + (done ? ' on' : '') + '" aria-label="Домашка сделана">' + icon('check', 18) + '</button>' : '');
          if (canCheck) {
            const btn = card.querySelector('.hw-check-btn');
            btn.onclick = (e) => {
              e.stopPropagation();
              Store.toggleHw(entry);
              const nowDone = Store.isHwDone(entry);
              if (nowDone) { hap().success(); btn.classList.add('pop'); if (window.FX) window.FX.confetti(e.clientX, e.clientY); }
              else hap().light();
              btn.classList.toggle('on', nowDone);
              setTimeout(() => btn.classList.remove('pop'), 460);
            };
          }
          list.appendChild(card);
        });
        bodyBox.appendChild(list);
      }

      const exitWrap = el('div', 'hw-exit');
      const exitBtn = el('button', 'btn secondary hw-exit-btn');
      exitBtn.innerHTML = icon('logout', 17) + '<span>Выйти из этого режима</span>';
      exitBtn.onclick = () => {
        Store.setHwTomorrow(null);
        HW.data = null;
        HW.error = null;
        hap().light();
        back();
      };
      exitWrap.appendChild(exitBtn);
      exitWrap.appendChild(el('div', 'hw-exit-hint', 'Выход из режима удаляет результат обработки'));
      bodyBox.appendChild(exitWrap);
    }

    S.hw.paint = paint;
    paint();
    hwUpdateStageDom();
    if (!HW.data && !HW.loading && !HW.error && Store.hwAuto()) {
      setTimeout(() => { if (S.route.screen === 'homework' && !HW.data && !HW.loading && !HW.error) runHwProcess(); }, 0);
    }
  }

  // Жест: потяните нижний бар вверх — откроется «Домашка на завтра».
  function hwHintEl() {
    let h = $('hwPullHint');
    if (!h) {
      h = el('div', 'hw-pull-hint');
      h.id = 'hwPullHint';
      h.innerHTML = '<span class="ico">' + icon('up', 16) + '</span><span class="txt">Потяните вверх сильнее</span>';
      document.body.appendChild(h);
    }
    return h;
  }
  function initHwGesture() {
    const bar = $('tabbar');
    if (!bar || bar.dataset.hwBound === '1') return;
    bar.dataset.hwBound = '1';
    let startY = null;
    let startX = null;
    let pointerId = null;
    let pull = 0;
    let pullStep = 0;
    let dragging = false;
    let suppressClick = false;
    const threshold = () => Math.min(150, Math.max(90, window.innerHeight * 0.16));
    const resetVisual = (animate) => {
      bar.style.transition = animate ? 'transform .2s cubic-bezier(.2,.8,.2,1)' : 'none';
      bar.style.transform = '';
      const hint = $('hwPullHint');
      if (hint) hint.classList.remove('show', 'ready');
      pull = 0;
      pullStep = 0;
      dragging = false;
    };
    const cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      startY = null;
      startX = null;
      pointerId = null;
    };
    const onMove = (e) => {
      if (startY == null || (pointerId != null && e.pointerId !== pointerId)) return;
      const dx = Math.abs(e.clientX - startX);
      const dy = startY - e.clientY;
      if (!dragging && dy < 8 && dx < 12) return;
      if (!dragging && dx > dy) {
        cleanup();
        resetVisual(false);
        return;
      }
      dragging = true;
      pull = Math.max(0, Math.min(1, dy / threshold()));
      const step = Math.floor(pull * 6);
      if (pull > 0 && step > pullStep) hap().light();
      pullStep = step;
      bar.style.transition = 'none';
      bar.style.transform = 'translateX(-50%) translateY(' + (-pull * 22) + 'px)';
      const hint = hwHintEl();
      hint.classList.add('show');
      hint.classList.toggle('ready', pull >= 0.92);
      const txt = hint.querySelector('.txt');
      if (txt) txt.textContent = pull >= 0.92 ? 'Отпустите — открою домашку' : 'Потяните вверх сильнее';
      e.preventDefault();
    };
    const finish = (fire) => {
      const open = fire && dragging && pull >= 0.92;
      if (dragging) {
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 80);
      }
      cleanup();
      resetVisual(true);
      if (open) openHomeworkScreen();
    };
    const onUp = () => finish(true);
    const onCancel = () => finish(false);
    bar.addEventListener('pointerdown', (e) => {
      if (TABS.indexOf(S.route.screen) < 0) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      startY = e.clientY;
      startX = e.clientX;
      pointerId = e.pointerId;
      pull = 0;
      pullStep = 0;
      dragging = false;
      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
    });
    bar.addEventListener('click', (e) => {
      if (!suppressClick) return;
      e.preventDefault();
      e.stopPropagation();
      suppressClick = false;
    }, true);
  }

  // Анонс новой функции после загрузки дневника (один раз).
  let hwIntroTimer = null;
  function scheduleHwIntro() {
    if (Store.hwIntroSeen() || $('hwIntro')) { schedulePwaPrompt(1000); return; }
    clearTimeout(hwIntroTimer);
    hwIntroTimer = setTimeout(() => {
      if (S.route.screen !== 'dairy') return;
      if (Store.hwIntroSeen() || $('hwIntro')) { schedulePwaPrompt(1000); return; }
      showHwIntro();
    }, 550);
  }
  function hwIntroFeat(ico, title, sub) {
    return '<div class="hw-feat"><div class="hw-feat-ico">' + icon(ico, 19) + '</div>' +
      '<div><div class="hw-feat-title">' + esc(title) + '</div><div class="hw-feat-sub">' + esc(sub) + '</div></div></div>';
  }
  function showHwIntro() {
    if ($('hwIntro')) return;
    const ov = el('div', 'hw-intro');
    ov.id = 'hwIntro';
    ov.innerHTML =
      '<div class="hw-intro-shell">' +
        '<div class="hw-intro-card" role="dialog" aria-modal="true" aria-label="Домашка на завтра">' +
          '<div class="hw-intro-top">' +
            '<span class="hw-badge">НОВОЕ</span>' +
            '<button class="hw-intro-close" id="hwIntroClose" aria-label="Закрыть">' + icon('close', 16) + '</button>' +
          '</div>' +
          '<div class="hw-intro-title">Домашка на завтра</div>' +
          '<div class="hw-intro-text">Теперь уроки и задания на завтра — в один жест. Потяните нижний бар вверх, и приложение само соберёт всё, что задали.</div>' +
          '<div class="hw-demo">' +
            '<div class="hw-demo-rows">' +
              '<div class="hw-demo-row">' + icon('schedule', 14) + '<span>Завтра · 6 уроков</span></div>' +
              '<div class="hw-demo-row">' + icon('sparkles', 14) + '<span>Домашка найдена</span></div>' +
            '</div>' +
            '<div class="hw-demo-label">' + icon('up', 16) + '<span>Потяните бар вверх</span></div>' +
            '<div class="hw-demo-bar"><i class="on"></i><i></i><i></i><i></i><i></i></div>' +
          '</div>' +
          '<div class="hw-intro-feats">' +
            hwIntroFeat('schedule', 'Расписание на завтра', 'Завтрашние уроки подтягиваются автоматически') +
            hwIntroFeat('sparkles', 'ИИ ищет домашку', 'Последнее задание по каждому предмету за 60 дней') +
            hwIntroFeat('check', 'Галочки «сделано»', 'Отмечайте выполненное — прогресс общий с дневником') +
          '</div>' +
          '<button class="btn hw-intro-try" id="hwIntroTry">' + icon('up', 18) + '<span>Попробовать</span></button>' +
          '<button class="hw-intro-later" id="hwIntroLater">Позже</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(ov);
    hap().light();
    const close = () => {
      Store.setHwIntroSeen();
      ov.classList.remove('show');
      document.removeEventListener('keydown', onKey);
      setTimeout(() => ov.remove(), 200);
      schedulePwaPrompt(900);
    };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    $('hwIntroClose').onclick = close;
    $('hwIntroLater').onclick = close;
    $('hwIntroTry').onclick = () => {
      Store.setHwIntroSeen();
      ov.remove();
      document.removeEventListener('keydown', onKey);
      openHomeworkScreen();
    };
    requestAnimationFrame(() => ov.classList.add('show'));
  }

  // ---------------- установка PWA ----------------
  let pwaPromptTimer = null;
  const PWA_DISMISS_COOLDOWN = 5 * 24 * 60 * 60 * 1000;

  function isIosDevice() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function isAndroidDevice() {
    return /android/i.test(navigator.userAgent);
  }
  function pwaStandalone() {
    return !!(window.FX && window.FX.isStandalone && window.FX.isStandalone());
  }
  function pwaInstallMode() {
    if (pwaStandalone()) return null;
    if (window.FX && window.FX.canInstallPrompt && window.FX.canInstallPrompt()) return 'prompt';
    if (isIosDevice()) return 'ios';
    if (isAndroidDevice()) return 'manual';
    return null;
  }
  function pwaPromptAllowed() {
    if (pwaStandalone() || Store.pwaInstalled()) return false;
    const last = Store.pwaDismissedAt();
    if (last && Date.now() - last < PWA_DISMISS_COOLDOWN) return false;
    return true;
  }
  function hidePwaBanner() {
    const b = $('pwaInstall');
    if (!b) return;
    b.classList.remove('show');
    setTimeout(() => {
      const cur = $('pwaInstall');
      if (cur && !cur.classList.contains('show')) cur.remove();
    }, 220);
  }
  function dismissPwaBanner() {
    Store.setPwaDismissed();
    hidePwaBanner();
    hap().light();
  }
  function showPwaBanner(mode) {
    if ($('pwaInstall')) return;
    const b = el('div', 'pwa-banner');
    b.id = 'pwaInstall';
    const title = mode === 'prompt' ? 'Установить ЛинТех 28' : 'Установить на главный экран';
    const sub = mode === 'prompt'
      ? 'Дневник как приложение: иконка на главном экране и быстрый запуск'
      : mode === 'ios'
        ? 'Нажмите «Поделиться» → «На экран „Домой“» — дневник появится как приложение'
        : 'Откройте меню браузера и выберите «Установить приложение» или «На главный экран»';
    const btnLabel = mode === 'prompt' ? 'Установить' : 'Как установить';
    b.innerHTML =
      '<div class="pwa-banner-inner">' +
        '<div class="pwa-banner-icon"><img src="img/logo.png" alt=""></div>' +
        '<div class="pwa-banner-body">' +
          '<div class="pwa-banner-title">' + esc(title) + '</div>' +
          '<div class="pwa-banner-sub">' + esc(sub) + '</div>' +
        '</div>' +
        '<button class="pwa-banner-btn" id="pwaInstallBtn">' + esc(btnLabel) + '</button>' +
        '<button class="pwa-banner-close" id="pwaInstallClose" aria-label="Закрыть">' + icon('close', 15) + '</button>' +
      '</div>';
    document.body.appendChild(b);
    $('pwaInstallBtn').onclick = () => triggerPwaInstall();
    $('pwaInstallClose').onclick = (e) => { e.stopPropagation(); dismissPwaBanner(); };
    requestAnimationFrame(() => b.classList.add('show'));
  }
  function schedulePwaPrompt(delay) {
    if (pwaPromptTimer) clearTimeout(pwaPromptTimer);
    pwaPromptTimer = setTimeout(() => {
      pwaPromptTimer = null;
      if (S.route.screen !== 'dairy' || $('hwIntro') || $('pwaInstall')) return;
      if (!pwaPromptAllowed()) return;
      const mode = pwaInstallMode();
      if (mode) showPwaBanner(mode);
    }, delay == null ? 1000 : delay);
  }
  function openPwaInstallSheet() {
    const ios = isIosDevice();
    const steps = ios
      ? [
          'Нажмите кнопку «Поделиться» внизу Safari',
          'Пролистайте и выберите «На экран „Домой“»',
          'Нажмите «Добавить» — иконка появится на главном экране',
        ]
      : [
          'Откройте меню браузера (три точки или значок в адресной строке)',
          'Выберите «Установить приложение» или «На главный экран»',
          'Подтвердите установку — дневник откроется как обычное приложение',
        ];
    openSheet(
      '<h3>Установить на главный экран</h3>' +
      '<div class="sub">' + (ios ? 'Safari на iPhone / iPad' : 'Chrome, Edge или другой браузер') + '</div>' +
      '<div class="pwa-steps">' +
        steps.map((t, i) => '<div class="pwa-step"><span class="pwa-step-num">' + (i + 1) + '</span><span>' + esc(t) + '</span></div>').join('') +
      '</div>' +
      '<button class="btn secondary" id="pwaSheetOk" style="margin-top:18px">Понятно</button>',
      () => { $('pwaSheetOk').onclick = closeSheet; }
    );
  }
  async function triggerPwaInstall() {
    if (pwaStandalone()) { hidePwaBanner(); return; }
    if (window.FX && window.FX.canInstallPrompt && window.FX.canInstallPrompt()) {
      hap().medium();
      const choice = await window.FX.promptInstall();
      if (choice && choice.outcome === 'accepted') {
        Store.setPwaInstalled();
        hidePwaBanner();
        toast('Приложение установлено');
      } else {
        Store.setPwaDismissed();
        hidePwaBanner();
      }
      return;
    }
    hidePwaBanner();
    Store.setPwaDismissed();
    hap().light();
    openPwaInstallSheet();
  }
  function initPwaUi() {
    window.addEventListener('lt:pwa-available', () => schedulePwaPrompt(600));
    window.addEventListener('lt:pwa-installed', () => {
      Store.setPwaInstalled();
      hidePwaBanner();
      toast('Приложение установлено');
    });
  }

  // ---------------- расписание ----------------
  function screenSchedule(root) {
    const today = (new Date().getDay() + 6) % 7;
    const day = S.schedDay == null ? (today < 6 ? today : 0) : S.schedDay;
    const days = el('div', 'days');
    U.DAYS_SHORT.slice(1).concat(['Сб']).forEach((d, i) => {
      const b = el('button', 'daytab' + (i === day ? ' on' : ''), ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'][i]);
      b.onclick = () => { S.schedDay = i; render(); };
      days.appendChild(b);
    });
    root.appendChild(days);

    if (window.FX) window.FX.swipe(root, {
      onLeft: () => { S.schedDay = Math.min(5, day + 1); render(); },
      onRight: () => { S.schedDay = Math.max(0, day - 1); render(); },
    });
    const cls = Store.className();
    const body = el('div');
    root.appendChild(body);

    if (!cls) {
      body.innerHTML = '<div class="card empty"><div class="flag">' + icon('schedule', 30) + '</div>Класс не выбран' +
        '<div style="margin-top:6px" class="muted">Выбери класс, чтобы видеть уроки и звонки</div></div>';
      const pick = el('button', 'btn', 'Выбрать класс');
      pick.onclick = openClassSheet;
      body.appendChild(pick);
      setSubFor('schedule', 'класс не выбран');
      return;
    }

    body.innerHTML = '<div class="skeleton"></div>';
    const key = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'][day];
    (async () => {
      try {
        const data = await loadSchedule(false);
        const lessons = (((data.lessons || {})[cls] || {})[key] || []).filter((x) => !x.hidden).slice().sort((a, b) => (a.n || 0) - (b.n || 0));
        const bells = ((day === 5 ? (data.bells || {}).saturday : (data.bells || {}).weekday) || []);
        body.innerHTML = '';
        if (!lessons.length) {
          body.innerHTML = '<div class="card empty">На ' + U.DAYS_FULL[(day + 1) % 7] + ' уроков нет</div>';
        } else {
          const card = el('div', 'card stagger');
          card.style.padding = '0';
          lessons.forEach((x) => {
            const bell = bells.find((b) => Number(b.n) === Number(x.n));
            const row = el('div', 'sched');
            row.innerHTML =
              '<div class="time"><b>' + (bell ? esc(bell.start) + '–' + esc(bell.end) : (x.n || '')) + '</b>' +
                (bell ? x.n + '-й урок' : '') + '</div>' +
              '<div style="flex:1;min-width:0"><div class="sched-subj">' + esc(x.subject || '') + '</div>' +
                '<div class="sched-meta">' + [x.teacher, x.room ? 'каб. ' + x.room : ''].filter(Boolean).map(esc).join(' · ') + '</div></div>';
            card.appendChild(row);
          });
          body.appendChild(card);
        }
        setSubFor('schedule', 'класс ' + cls + ' · ' + ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'][day]);
      } catch (e) {
        body.innerHTML = '<div class="card empty">Расписание недоступно<br><span class="muted">' + esc(e.message) + '</span></div>';
      }
    })();
  }

  function openClassSheet() {
    (async () => {
      let classes = S.classes;
      if (!classes || !classes.length) {
        try { await loadSchedule(false); classes = S.classes; } catch (e) {}
      }
      const current = Store.className();
      openSheet(
        '<h3>Класс</h3><div class="sub">Нужен для расписания и звонков</div>' +
        '<div class="block"><div class="chips">' +
          (classes && classes.length ? classes.map((c) =>
            '<button class="pill' + (c === current ? ' accent' : '') + '" data-cls="' + esc(c) + '">' + esc(c) + '</button>').join('')
            : '<span class="muted">Список классов недоступен</span>') +
        '</div></div>',
        (sheet) => {
          sheet.querySelectorAll('[data-cls]').forEach((b) => {
            b.onclick = () => {
              Store.set(Store.KEYS.className, b.dataset.cls);
              closeSheet();
              toast('Класс: ' + b.dataset.cls);
              render();
            };
          });
        }
      );
    })();
  }

  // ---------------- оценки ----------------
  function screenMarks(root) {
    const load = el('div');
    root.appendChild(load);
    load.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div>';

    (async () => {
      try {
        const subjects = await loadSubjects(false);
        const periodMarks = subjects.flatMap((s) => Diary.currentPeriodLessons(s));
        const overall = Diary.weightedAverage(periodMarks);
        load.innerHTML = '';

        const hero = el('div', 'card hero');
        hero.innerHTML = '<div class="cap">Общий средний балл</div>' +
          '<div class="big" style="color:' + gradeColor(overall) + '">' +
            (overall == null ? '—' : '<span class="num">0,00</span><small>из 5</small>') + '</div>' +
          '<div class="note">' + subjects.length + ' предметов · ' + periodMarks.length + ' оценок</div>';
        load.appendChild(hero);
        if (window.FX && overall != null) window.FX.animateNumber(hero.querySelector('.num'), 0, overall, { decimals: 2 });
        load.appendChild(criticalBlock(subjects));

        const week = el('button', 'pill', 'Итоги недели →');
        week.style.margin = '4px 0 14px';
        week.onclick = () => go({ screen: 'week', tab: 'marks', back: { screen: 'marks', tab: 'marks' } });
        load.appendChild(week);

        load.appendChild(dynamicsBlock(subjects));
        const visible = subjects.filter((s) => !Store.isSubjectHidden(s.subjectId));
        const favs = visible.filter((s) => Store.isSubjectFav(s.subjectId));
        const rest = visible.filter((s) => !Store.isSubjectFav(s.subjectId));
        const list = el('div', 'stagger');
        favs.sort((a, b) => a.subjectName.localeCompare(b.subjectName, 'ru'))
          .concat(rest.sort((a, b) => a.subjectName.localeCompare(b.subjectName, 'ru')))
          .forEach((s) => list.appendChild(subjectCard(s)));
        load.appendChild(list);
        setSubFor('marks', subjects.length + ' предметов · ' + periodMarks.length + ' оценок');
      } catch (e) {
        load.innerHTML = '<div class="card empty">Оценки не загрузились<br><span class="muted">' + esc(e.message) + '</span></div>';
      }
    })();
  }

  function criticalBlock(subjects) {
    const weak = subjects.map((s) => {
      const lessons = Diary.currentPeriodLessons(s);
      return {
        s,
        avg: Diary.weightedAverage(lessons),
        twos: lessons.filter((m) => parseInt(m.mark, 10) <= 2).length,
      };
    }).filter((x) => (x.avg != null && x.avg < 3.5) || x.twos >= 3)
      .sort((a, b) => (a.avg == null ? 99 : a.avg) - (b.avg == null ? 99 : b.avg));

    const box = el('div', 'card critical');
    if (!weak.length) {
      box.innerHTML = '<div class="t">Всё под контролем</div><div class="s">Нет предметов со средним ниже 3,5</div>';
      return box;
    }
    box.innerHTML = '<div class="t">Требуют внимания</div><div class="s">' +
      weak.length + ' ' + U.plural(weak.length, 'предмет', 'предмета', 'предметов') + ' проседает</div>';
    const list = el('div', 'critical-list');
    weak.slice(0, 6).forEach(({ s, avg, twos }) => {
      const chip = el('div', 'critical-chip');
      chip.innerHTML = '<span>' + esc(s.subjectName) + '</span><b>' +
        (avg == null ? 'нет оценок' : avg.toFixed(2).replace('.', ',')) +
        (twos >= 3 ? ' · ' + twos + ' «2»' : '') + '</b>';
      chip.onclick = () => go({ screen: 'subject', id: s.subjectId, tab: 'marks', back: { screen: 'marks', tab: 'marks' } });
      list.appendChild(chip);
    });
    box.appendChild(list);
    if (weak.length > 6) {
      const more = el('button', 'pill', 'Все критические →');
      more.style.marginTop = '10px';
      more.onclick = () => go({ screen: 'critical', tab: 'marks', back: { screen: 'marks', tab: 'marks' } });
      box.appendChild(more);
    }
    return box;
  }

  const TOTAL_LABELS = {
    360000: '1 четв.', 360001: '2 четв.', 360002: '3 четв.', 360003: '4 четв.',
    360011: '1 полуг.', 360012: '2 полуг.',
  };
  function totalMarkEntries(s) {
    return Object.entries((s && s.totalMarks) || {})
      .map(([p, v]) => [p, String(v == null ? '' : v).trim()])
      .filter(([, v]) => v !== '')
      .sort((a, b) => (Number(a[0]) || 0) - (Number(b[0]) || 0));
  }
  function totalLabel(p) {
    return TOTAL_LABELS[String(p)] || ('Пер. ' + p);
  }
  function totalsChipsHtml(totals) {
    return totals.map(([p, v]) =>
      '<span class="total-chip"><i>' + esc(totalLabel(p)) + '</i><b class="' + markClass(v) + '">' + esc(v) + '</b></span>').join('');
  }

  function subjectCard(s) {
    const card = el('div', 'card tap');
    const avg = Diary.currentPeriodAverage(s);
    const recent = s.marks.filter((m) => m.mark).sort((a, b) => a.date - b.date).slice(-20);
    const totals = totalMarkEntries(s);
    card.innerHTML =
      '<div class="subject-head">' +
        '<div class="avatar" style="background:' + subjColor(s.subjectId) + '">' + esc(initials(s.subjectName)) + '</div>' +
        '<div style="min-width:0"><div class="subject-name">' + esc(s.subjectName) + '</div>' +
          (s.teacherName ? '<div class="teacher">' + esc(s.teacherName) + '</div>' : '') + '</div>' +
        (avg != null ? '<div class="avgchip" style="color:' + gradeColor(avg) + ';background:rgba(120,126,160,.12)">' + avg.toFixed(2).replace('.', ',') + '</div>' : '') +
      '</div>' +
      (recent.length ? '<div class="chips">' + recent.map((m) =>
        '<span class="chip" style="color:' + markColor(m.mark) + ';background:rgba(120,126,160,.14)">' + esc(m.mark) + '</span>').join('') + '</div>' : '') +
      (totals.length ? '<div class="totals-line"><span class="totals-cap">Выведенные</span>' + totalsChipsHtml(totals) + '</div>' : '') +
      '<div class="subj-avg">' + (avg == null ? 'Нет оценок за период' : 'Средний за период: <b style="color:' + gradeColor(avg) + '">' + avg.toFixed(2).replace('.', ',') + '</b>') + '</div>';
    card.onclick = () => {
      const av = card.querySelector('.avatar');
      const chip = card.querySelector('.avgchip');
      if (av) av.style.viewTransitionName = 'subj-avatar';
      if (chip) chip.style.viewTransitionName = 'subj-avg';
      go({ screen: 'subject', id: s.subjectId, tab: 'marks', back: { screen: 'marks', tab: 'marks' } });
    };
    return card;
  }

  function screenSubject(root) {
    const s = (S.subjects || []).find((x) => x.subjectId === S.route.id);
    if (!s) { root.innerHTML = '<div class="card empty">Предмет не найден</div>'; return; }
    const avg = Diary.currentPeriodAverage(s);
    const hero = el('div', 'card hero');
    hero.innerHTML = '<div class="subject-head" style="margin-bottom:10px">' +
      '<div class="avatar" style="view-transition-name:subj-avatar;background:' + subjColor(s.subjectId) + '">' + esc(initials(s.subjectName)) + '</div>' +
      '<div class="subject-name" style="font-size:17px">' + esc(s.subjectName) + '</div></div>' +
      '<div class="cap">Средний балл за период</div>' +
      '<div class="big" style="color:' + gradeColor(avg) + '">' +
      (avg == null ? '—' : '<span class="num">0,00</span><small>из 5</small>') + '</div>' +
      '<div class="note">' + esc(s.teacherName || '') + '</div>';
    root.appendChild(hero);
    if (window.FX && avg != null) window.FX.animateNumber(hero.querySelector('.num'), 0, avg, { decimals: 2 });

    const totals = totalMarkEntries(s);
    if (totals.length) {
      const totalsCard = el('div', 'card totals-card');
      totalsCard.innerHTML = '<div class="totals-cap">Выведенные оценки</div>' +
        '<div class="totals-list">' + totals.map(([p, v]) =>
          '<div class="total-item"><span class="total-period">' + esc(totalLabel(p)) + '</span>' +
          '<b class="total-val ' + markClass(v) + '">' + esc(v) + '</b></div>').join('') + '</div>';
      root.appendChild(totalsCard);
    }

    const forecast = el('div', 'card forecast');
    forecast.innerHTML = '<div class="lbl">Что будет, если</div>' +
      '<div class="muted">Получу ещё одну оценку:</div><div class="row2" style="margin-top:8px">' +
      [5, 4, 3, 2].map((m) => '<button class="pill" data-if="' + m + '">' + m + '</button>').join('') + '</div>' +
      '<div class="if-out">—</div>';
    root.appendChild(forecast);
    const lessons = s.marks.filter((m) => m.mark).map((m) => ({ mark: m.mark, weight: m.weight }));
    forecast.querySelectorAll('[data-if]').forEach((b) => {
      b.onclick = () => {
        const v = Number(b.dataset.if);
        const out = forecast.querySelector('.if-out');
        const w = 1;
        const sum = lessons.reduce((a, m) => a + (parseInt(m.mark, 10) || 0) * (Number(m.weight) > 0 ? Number(m.weight) : 1), 0);
        const tot = lessons.reduce((a, m) => a + (Number(m.weight) > 0 ? Number(m.weight) : 1), 0);
        const next = (sum + v * w) / (tot + w);
        out.innerHTML = 'Средний станет <b style="color:' + gradeColor(next) + '">' + next.toFixed(2).replace('.', ',') + '</b>';
        hap().light();
      };
    });

    const fav = el('button', 'btn secondary', Store.isSubjectFav(s.subjectId) ? 'Убрать из избранного' : 'В избранное');
    fav.style.marginBottom = '10px';
    fav.onclick = () => { Store.toggleSubjectFav(s.subjectId); hap().medium(); toast(Store.isSubjectFav(s.subjectId) ? 'В избранном' : 'Убрано из избранного'); render(); };
    root.appendChild(fav);

    const goalBtn = el('button', 'btn secondary', 'Поставить цель');
    goalBtn.style.marginBottom = '14px';
    goalBtn.onclick = () => openGoalSheet(s, 'YEAR');
    root.appendChild(goalBtn);

    const marks = s.marks.filter((m) => m.mark).sort((a, b) => a.date - b.date);
    if (!marks.length) {
      root.appendChild(el('div', 'card empty', 'Оценок по предмету пока нет'));
    } else {
      const card = el('div', 'card stagger');
      card.style.padding = '0';
      marks.slice().reverse().forEach((m) => {
        const d = m.date ? new Date(m.date) : null;
        const row = el('div', 'lesson tap');
        const comment = m.comment || Store.commentFor(s.subjectId, m.lessonId);
        row.innerHTML =
          '<div class="lbody"><div class="lsubj">' + esc(d ? d.getDate() + ' ' + U.MONTHS[d.getMonth()] : '') + '</div>' +
            '<div class="ltheme">' + esc(m.theme || '') + '</div>' +
            (comment ? '<div class="lhw">За что: ' + esc(comment) + '</div>' : '') + '</div>' +
          '<div class="mark ' + markClass(m.mark) + '">' + esc(m.mark) + '</div>';
        row.onclick = () => openCommentSheet(s, m);
        card.appendChild(row);
      });
      root.appendChild(card);
      const hint = el('div', 'muted');
      hint.style.margin = '8px 4px 0';
      hint.textContent = 'Нажми на оценку, чтобы уточнить «за что».';
      root.appendChild(hint);
    }

    setSubFor('subject', s.subjectName);
  }

  function openCommentSheet(s, m) {
    const current = Store.commentFor(s.subjectId, m.lessonId) || m.comment || '';
    openSheet(
      '<h3>' + esc(s.subjectName) + '</h3><div class="sub">' + esc(m.mark) + ' · ' + esc(m.theme || 'без темы') + '</div>' +
      '<div class="block"><div class="lbl">За что оценка</div>' +
      '<input class="field" id="cmText" placeholder="Например: контрольная работа" value="' + esc(current) + '"></div>' +
      '<button class="btn" id="cmSave" style="margin-top:16px">Сохранить</button>',
      () => {
        $('cmSave').onclick = () => {
          Store.setComment(s.subjectId, m.lessonId, $('cmText').value.trim());
          closeSheet();
          toast('Сохранено');
          render();
        };
      }
    );
  }

  // ---------------- цели ----------------
  function screenGoals(root) {
    const load = el('div');
    root.appendChild(load);
    (async () => {
      let subjects = [];
      try { subjects = await loadSubjects(false); } catch (e) {}
      const byId = {};
      subjects.forEach((s) => { byId[s.subjectId] = s; });
      const goals = Store.goals();
      load.innerHTML = '';
      load.appendChild(criticalBlock(subjects));
      if (!goals.length) {
        load.innerHTML += '<div class="card empty"><div class="flag">' + icon('flag', 30) + '</div><b>Целей пока нет</b>' +
          '<div style="margin-top:6px">Открой «Оценки» → предмет → «Поставить цель»</div></div>';
        setSubFor('goals', 'личные цели по предметам');
        return;
      }
      const list = el('div', 'stagger');
      goals.sort((a, b) => a.subjectName.localeCompare(b.subjectName, 'ru')).forEach((g) => {
        const subject = byId[g.subjectId];
        const lessons = subject ? Diary.marksForPeriod(subject, g.periodKey) : [];
        const hint = subject ? Diary.hint(lessons, g) : 'Нет данных об оценках';
        const need = subject ? Diary.needed(lessons, g.targetMark, g.allowedMarks) : null;
        const avg = subject ? Diary.weightedAverage(lessons) : null;
        const progress = avg == null ? 0 : Math.min(100, Math.max(0, (avg / 5) * 100));
        const card = el('div', 'card tap');
        card.innerHTML =
          '<div class="subject-head">' +
            '<div class="avatar" style="background:' + subjColor(g.subjectId) + '">' + esc(initials(g.subjectName)) + '</div>' +
            '<div><div class="subject-name">' + esc(g.subjectName) + '</div>' +
              '<div class="goal-meta">' + esc(Diary.period(g.periodKey).label) + ' · цель «' + g.targetMark + '»</div></div>' +
            '<div class="goal-target" style="color:' + markColor(g.targetMark) + ';background:rgba(120,126,160,.14)">' + g.targetMark + '</div>' +
          '</div>' +
          '<div class="progress"><i style="width:' + progress + '%"></i></div>' +
          '<div class="goal-hint"><span>' + esc(hint) + '</span><b>' + (need === 0 ? 'достигнута' : 'Изменить') + '</b></div>';
        card.onclick = () => subject ? openGoalSheet(subject, g.periodKey) : toast('Оценки не загрузились');
        list.appendChild(card);
      });
      load.appendChild(list);
      setSubFor('goals', goals.length + ' ' + U.plural(goals.length, 'цель', 'цели', 'целей') + ' · следи за прогрессом');
    })();
  }

  function openGoalSheet(subject, initialPeriod) {
    const existing = Store.findGoal(subject.subjectId, initialPeriod || 'YEAR');
    const gs = {
      periodKey: initialPeriod || 'YEAR',
      targetMark: existing ? existing.targetMark : 5,
      allowed: new Set(existing ? existing.allowedMarks : [5]),
    };
    function paint() {
      const lessons = Diary.marksForPeriod(subject, gs.periodKey);
      const avg = Diary.weightedAverage(lessons);
      const allowed = Array.from(gs.allowed).sort((a, b) => b - a);
      const need = Diary.needed(lessons, gs.targetMark, allowed);
      const chips = lessons.length
        ? lessons.map((m) => '<span class="chip" style="color:' + markColor(m.mark) + ';background:rgba(120,126,160,.14)">' + esc(m.mark) + '</span>').join('')
        : '<span class="muted">Оценок за этот период нет</span>';
      let result;
      let cls = '';
      if (!allowed.length) { result = 'Выбери хотя бы одну оценку'; cls = 'var(--danger)'; }
      else if (need == null) { result = 'С такими оценками цель недостижима'; cls = 'var(--danger)'; }
      else if (need === 0) { result = 'Цель достигнута!'; cls = 'var(--success)'; }
      else { result = 'Нужно ещё ' + need + ' ' + U.plural(need, 'оценка', 'оценки', 'оценок') + ' «' + Math.max.apply(null, allowed) + '»'; }

      openSheet(
        '<h3>Цель по предмету</h3><div class="sub">' + esc(subject.subjectName) + '</div>' +
        '<div class="block"><div class="lbl">Текущие оценки</div><div class="chips">' + chips + '</div>' +
          (lessons.length ? '<div class="subj-avg">Средний: <b>' + fmt2(avg) + '</b></div>' : '') + '</div>' +
        '<div class="block"><div class="lbl">За какой период</div>' +
          '<select class="field" id="gsPeriod">' + Diary.periods.map((p) =>
            '<option value="' + p.key + '"' + (p.key === gs.periodKey ? ' selected' : '') + '>' + esc(p.label) + '</option>').join('') + '</select></div>' +
        '<div class="block"><div class="lbl">Какую оценку хочешь</div><div class="row2">' +
          [5, 4, 3].map((m) => '<button class="pill' + (gs.targetMark === m ? ' accent' : '') + '" data-target="' + m + '">' + m + '</button>').join('') + '</div></div>' +
        '<div class="block"><div class="lbl">Какими оценками набирать</div><div class="row2">' +
          [5, 4, 3, 2].map((m) => '<button class="pill' + (gs.allowed.has(m) ? ' accent' : '') + '" data-allowed="' + m + '">' + m + '</button>').join('') +
        '</div><div class="muted" style="margin-top:6px">Можно выбрать несколько — посчитаем по лучшей</div></div>' +
        '<div class="card" style="margin-top:16px;text-align:center;font-weight:700;' + (cls ? 'color:' + cls : '') + '">' + esc(result) + '</div>' +
        '<button class="btn" id="gsSave"' + (allowed.length ? '' : ' disabled') + '>Установить цель</button>' +
        (existing ? '<button class="btn danger" id="gsDelete" style="margin-top:10px">Удалить цель</button>' : ''),
        (sheet) => {
          $('gsPeriod').onchange = (ev) => { gs.periodKey = ev.target.value; paint(); };
          sheet.querySelectorAll('[data-target]').forEach((b) => {
            b.onclick = () => { gs.targetMark = Number(b.dataset.target); paint(); };
          });
          sheet.querySelectorAll('[data-allowed]').forEach((b) => {
            b.onclick = () => {
              const v = Number(b.dataset.allowed);
              if (gs.allowed.has(v)) gs.allowed.delete(v); else gs.allowed.add(v);
              paint();
            };
          });
          $('gsSave').onclick = () => {
            if (!gs.allowed.size) return;
            Store.upsertGoal({
              subjectId: subject.subjectId,
              subjectName: subject.subjectName,
              periodKey: gs.periodKey,
              targetMark: gs.targetMark,
              allowedMarks: Array.from(gs.allowed).sort((a, b) => b - a),
            });
            closeSheet();
            hap().medium();
            toast('Цель сохранена');
            render();
          };
          const del = $('gsDelete');
          if (del) del.onclick = () => {
            Store.removeGoal(subject.subjectId, gs.periodKey);
            closeSheet();
            toast('Цель удалена');
            render();
          };
        }
      );
    }
    paint();
  }

  // ---------------- итоги ----------------
  function screenWeek(root) {
    const load = el('div');
    root.appendChild(load);
    load.innerHTML = '<div class="skeleton"></div>';
    (async () => {
      try {
        const subjects = await loadSubjects(false);
        const { monday, sunday } = Diary.weekRange(0);
        const from = monday.getTime();
        const to = sunday.getTime() + 86399999;
        const marks = [];
        subjects.forEach((s) => s.marks.forEach((m) => {
          const t = m.date ? new Date(m.date).getTime() : 0;
          if (m.mark && t >= from && t <= to) marks.push({ ...m, subjectName: s.subjectName, subjectId: s.subjectId });
        }));
        load.innerHTML = '';
        const avg = Diary.weightedAverage(marks);
        const hero = el('div', 'card hero');
        hero.innerHTML = '<div class="cap">Средний балл за неделю</div>' +
          '<div class="big" style="color:' + gradeColor(avg) + '">' + (avg == null ? '—' : avg.toFixed(2).replace('.', ',')) + '</div>' +
          '<div class="note">' + marks.length + ' ' + U.plural(marks.length, 'оценка', 'оценки', 'оценок') + '</div>';
        load.appendChild(hero);
        if (!marks.length) {
          load.appendChild(el('div', 'card empty', 'На этой неделе оценок не было'));
        } else {
          const bySubj = {};
          marks.forEach((m) => { (bySubj[m.subjectId] = bySubj[m.subjectId] || []).push(parseInt(m.mark, 10)); });
          const ids = Object.keys(bySubj);
          const avgOf = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
          const best = ids.slice().sort((a, b) => avgOf(bySubj[b]) - avgOf(bySubj[a]))[0];
          const worst = ids.slice().sort((a, b) => avgOf(bySubj[a]) - avgOf(bySubj[b]))[0];
          const nameOf = (id) => (subjects.find((s) => String(s.subjectId) === String(id)) || {}).subjectName || '';
          const tiles = el('div', 'card');
          tiles.innerHTML =
            '<div class="lesson"><div class="lbody"><div class="lsubj">Лучший предмет</div><div class="ltheme">' + esc(nameOf(best)) + '</div></div>' +
              '<div class="mark m5">' + fmt2(avgOf(bySubj[best])) + '</div></div>' +
            (worst !== best ? '<div class="lesson"><div class="lbody"><div class="lsubj">Просел</div><div class="ltheme">' + esc(nameOf(worst)) + '</div></div>' +
              '<div class="mark m2">' + fmt2(avgOf(bySubj[worst])) + '</div></div>' : '');
          load.appendChild(tiles);
          const card = el('div', 'card stagger');
          card.style.padding = '0';
          marks.sort((a, b) => new Date(a.date) - new Date(b.date)).forEach((m) => {
            const d = new Date(m.date);
            const row = el('div', 'lesson');
            row.innerHTML = '<div class="lbody"><div class="lsubj">' + esc(m.subjectName) + '</div>' +
              '<div class="ltheme">' + d.getDate() + ' ' + U.MONTHS_SHORT[d.getMonth()] + '</div></div>' +
              '<div class="mark ' + markClass(m.mark) + '">' + esc(m.mark) + '</div>';
            card.appendChild(row);
          });
          load.appendChild(card);
        }
        setSubFor('week', U.shortDate(monday) + ' — ' + U.shortDate(sunday));
      } catch (e) {
        load.innerHTML = '<div class="card empty">Не удалось загрузить: ' + esc(e.message) + '</div>';
      }
    })();
  }

  function screenDay(root) {
    const date = new Date(S.route.date || Date.now());
    const { monday } = Diary.weekRange(0);
    const diff = Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate()) - monday) / 86400000);
    const weekOffset = diff >= 0 && diff <= 6 ? 0 : Math.floor(diff / 7);
    const load = el('div');
    root.appendChild(load);
    load.innerHTML = '<div class="skeleton"></div>';
    (async () => {
      try {
        const entries = (await loadWeek(weekOffset)).filter((e) => U.sameDay(e.date, date));
        load.innerHTML = '';
        const marks = entries.filter((e) => e.mark);
        const avg = Diary.average(marks.map((e) => parseInt(e.mark, 10)));
        const hero = el('div', 'card hero');
        hero.innerHTML = '<div class="cap">Средний балл за день</div>' +
          '<div class="big" style="color:' + gradeColor(avg) + '">' + (avg == null ? '—' : avg.toFixed(2).replace('.', ',')) + '</div>' +
          '<div class="note">' + esc(U.fullDate(date)) + ' · ' + marks.length + ' ' + U.plural(marks.length, 'оценка', 'оценки', 'оценок') + '</div>';
        load.appendChild(hero);
        if (!marks.length) load.appendChild(el('div', 'card empty', 'В этот день оценок не было'));
        const hw = entries.filter((e) => e.homework);
        if (hw.length) {
          const done = hw.filter(Store.isHwDone).length;
          const card = el('div', 'card');
          card.innerHTML = '<div class="critical"><div class="t">Домашнее задание</div><div class="s">' + done + ' из ' + hw.length + ' выполнено</div></div>';
          hw.forEach((e) => {
            const row = el('label', 'lesson');
            row.style.cursor = 'pointer';
            row.innerHTML = '<input type="checkbox" class="switch" ' + (Store.isHwDone(e) ? 'checked' : '') + '>' +
              '<div class="lbody"><div class="lsubj">' + esc(e.subjectName) + '</div><div class="ltheme">' + esc(e.homework) + '</div></div>';
            row.querySelector('input').onchange = () => { Store.toggleHw(e); render(); };
            card.appendChild(row);
          });
          load.appendChild(card);
        }
        setSubFor('day', U.fullDate(date));
      } catch (e) {
        load.innerHTML = '<div class="card empty">Не удалось загрузить: ' + esc(e.message) + '</div>';
      }
    })();
  }

  function screenCritical(root) {
    const load = el('div');
    root.appendChild(load);
    load.innerHTML = '<div class="skeleton"></div>';
    (async () => {
      try {
        const subjects = await loadSubjects(false);
        const weak = subjects.map((s) => {
          const lessons = Diary.currentPeriodLessons(s);
          return {
            s,
            avg: Diary.weightedAverage(lessons),
            twos: lessons.filter((m) => parseInt(m.mark, 10) <= 2).length,
            total: lessons.length,
          };
        }).filter((x) => (x.avg != null && x.avg < 3.5) || x.twos >= 3)
          .sort((a, b) => (a.avg == null ? 99 : a.avg) - (b.avg == null ? 99 : b.avg));
        load.innerHTML = '';
        if (!weak.length) {
          load.appendChild(el('div', 'card empty', 'Критических предметов нет. Всё под контролем.'));
          return;
        }
        const list = el('div', 'stagger');
        weak.forEach(({ s, avg, twos, total }) => {
          const reasons = [];
          if (avg != null && avg < 3.5) reasons.push('средний балл ' + fmt2(avg));
          if (twos >= 3) reasons.push(twos + ' «2»');
          const card = el('div', 'card tap');
          card.innerHTML = '<div class="subject-head">' +
            '<div class="avatar" style="background:' + subjColor(s.subjectId) + '">' + esc(initials(s.subjectName)) + '</div>' +
            '<div><div class="subject-name">' + esc(s.subjectName) + '</div>' +
            '<div class="teacher">' + esc(reasons.join(' · ')) + ' · всего оценок: ' + total + '</div></div>' +
            '<div class="avgchip" style="color:var(--danger);background:rgba(255,90,90,.12)">' + fmt2(avg) + '</div></div>' +
            '<div class="goal-hint"><span>Поставь цель и держи балл</span><b>Цель →</b></div>';
          card.onclick = () => openGoalSheet(s, 'YEAR');
          list.appendChild(card);
        });
        load.appendChild(list);
        setSubFor('critical', weak.length + ' ' + U.plural(weak.length, 'предмет требует', 'предмета требуют', 'предметов требуют') + ' внимания');
      } catch (e) {
        load.innerHTML = '<div class="card empty">Не удалось загрузить: ' + esc(e.message) + '</div>';
      }
    })();
  }

  // ---------------- события ----------------
  function screenEvents(root) {
    const load = el('div');
    root.appendChild(load);
    load.innerHTML = '<div class="skeleton"></div>';
    (async () => {
      try {
        const events = await loadEvents();
        load.innerHTML = '';
        if (!events.length) {
          load.innerHTML = '<div class="card empty"><div class="flag">' + icon('events', 30) + '</div>Событий пока нет</div>';
          setSubFor('events', 'афиша школы');
          return;
        }
        const list = el('div', 'stagger');
        events.forEach((ev) => {
          const d = ev.date ? new Date(ev.date + 'T00:00:00') : null;
          const card = el('div', 'card');
          card.innerHTML =
            '<div class="event-date">' + (d ? d.getDate() + ' ' + U.MONTHS[d.getMonth()] : esc(ev.date || '')) +
              (ev.time ? ' · ' + esc(ev.time) : '') + '</div>' +
            '<div class="event-title">' + esc(ev.title || '') + '</div>' +
            '<div class="event-text">' + (ev.text ? esc(ev.text) : (ev.content || '')) + '</div>' +
            ((ev.link || ev.url) ? '<a class="event-link" href="' + esc(ev.link || ev.url) + '" target="_blank" rel="noopener">Открыть →</a>' : '');
          list.appendChild(card);
        });
        load.appendChild(list);
        setSubFor('events', events.length + ' ' + U.plural(events.length, 'событие', 'события', 'событий'));
      } catch (e) {
        load.innerHTML = '<div class="card empty">События не загрузились: ' + esc(e.message) + '</div>';
      }
    })();
  }

  // ---------------- поиск ----------------
  const WEEKDAY_MAP = {
    'понедельник': 1, 'вторник': 2, 'среда': 3, 'четверг': 4, 'пятница': 5, 'суббота': 6, 'воскресенье': 0,
    'пн': 1, 'вт': 2, 'ср': 3, 'чт': 4, 'пт': 5, 'сб': 6, 'вс': 0,
  };
  function searchRanges() {
    const monday = Diary.weekRange(0).monday;
    const sunday = Diary.weekRange(0).sunday;
    const prevMon = new Date(monday); prevMon.setDate(monday.getDate() - 7);
    const prevSun = new Date(monday); prevSun.setDate(monday.getDate() - 1);
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const year = Store.uchYear() || U.schoolYearNow();
    return [
      { label: 'Текущая неделя', from: monday, to: sunday },
      { label: 'Прошлая', from: prevMon, to: prevSun },
      { label: 'Месяц', from: monthStart, to: monthEnd },
      { label: 'Учебный год', from: new Date(year, 8, 1), to: new Date(year + 1, 7, 31) },
    ];
  }
  function openSearch() {
    const tab = S.route.tab || (TABS.indexOf(S.route.screen) >= 0 ? S.route.screen : 'dairy');
    S.search = null;
    go({ screen: 'search', tab, back: { screen: S.route.screen, tab } });
  }
  function screenSearch(root) {
    const ranges = searchRanges();
    if (!S.search) S.search = { q: '', quick: 0, from: ranges[0].from, to: ranges[0].to, results: [], searched: false, loading: false, error: null };
    const st = S.search;

    const form = el('div', 'card');
    form.innerHTML = '<input class="field" id="q" placeholder="Например: математика, среда или контрольная" value="' + esc(st.q) + '" autocomplete="off">' +
      '<button class="btn" id="go" style="margin-top:10px">Найти</button>';
    root.appendChild(form);

    const period = el('div', 'section');
    root.appendChild(period);
    const chips = el('div', 'chips');
    ranges.forEach((r, i) => {
      const b = el('button', 'pill' + (st.quick === i ? ' accent' : ''), r.label);
      b.onclick = () => {
        st.quick = i; st.from = r.from; st.to = r.to;
        sync();
        if (st.q.trim()) run();
      };
      chips.appendChild(b);
    });
    root.appendChild(chips);

    const dates = el('div', 'card');
    dates.innerHTML = '<div class="row2">' +
      '<label class="muted" style="font-size:11px;font-weight:800">ОТ<input class="field" type="date" id="df" style="margin-top:6px" value="' + ymd(st.from) + '"></label>' +
      '<label class="muted" style="font-size:11px;font-weight:800">ДО<input class="field" type="date" id="dt" style="margin-top:6px" value="' + ymd(st.to) + '"></label>' +
      '</div>';
    root.appendChild(dates);

    const results = el('div');
    root.appendChild(results);

    function ymd(d) {
      const x = new Date(d);
      const p = (n) => String(n).padStart(2, '0');
      return x.getFullYear() + '-' + p(x.getMonth() + 1) + '-' + p(x.getDate());
    }
    function sync() {
      period.textContent = 'Период · ' + U.shortDate(st.from) + ' — ' + U.shortDate(st.to);
      const f = $('df');
      const t = $('dt');
      if (f) f.value = ymd(st.from);
      if (t) t.value = ymd(st.to);
      chips.querySelectorAll('.pill').forEach((b, i) => b.classList.toggle('accent', st.quick === i));
    }

    let token = 0;
    async function run() {
      const query = U.normText(st.q);
      if (!query) { toast('Введите предмет или день недели'); return; }
      const my = ++token;
      st.loading = true; st.error = null;
      draw();
      try {
        const entries = await fetchDairyByWeeks(st.from, st.to);
        const wd = WEEKDAY_MAP[query];
        const tokens = query.split(' ').filter(Boolean);
        const found = entries.filter((e) => {
          const hay = U.normText([e.subjectName, e.theme, e.homework, e.teacherFio, e.markComment, Store.commentFor(e.subjectId, e.lessonId)].join(' '));
          const textMatch = hay.indexOf(query) >= 0 || (tokens.length > 1 && tokens.every((t) => hay.indexOf(t) >= 0));
          const dayMatch = wd != null && new Date(e.date).getDay() === wd;
          return textMatch || dayMatch;
        }).sort((a, b) => new Date(a.date) - new Date(b.date));
        if (my !== token) return;
        st.results = found;
        st.searched = true;
      } catch (e) {
        if (my !== token) return;
        st.error = e.message;
      }
      st.loading = false;
      draw();
    }

    function draw() {
      results.innerHTML = '';
      if (st.loading) { results.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div>'; return; }
      if (st.error) { results.innerHTML = '<div class="card empty">Не удалось выполнить поиск<br><span class="muted">' + esc(st.error) + '</span></div>'; return; }
      if (!st.searched) return;
      if (!st.results.length) {
        results.innerHTML = '<div class="card empty">Ничего не нашлось<br><span class="muted">Попробуй другое слово или выбери «Месяц» / «Учебный год».</span></div>';
        return;
      }
      const n = st.results.length;
      const badge = el('div', 'muted');
      badge.style.margin = '12px 4px 8px';
      badge.textContent = n + ' ' + U.plural(n, 'запись', 'записи', 'записей');
      results.appendChild(badge);
      const groups = new Map();
      st.results.forEach((e) => {
        const k = U.dateKey(e.date);
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(e);
      });
      groups.forEach((items) => {
        const d = new Date(items[0].date);
        const title = el('div', 'daytitle');
        title.innerHTML = '<b>' + esc(U.DAYS_TITLE[d.getDay()]) + ', ' + d.getDate() + ' ' + U.MONTHS[d.getMonth()] + '</b>';
        results.appendChild(title);
        const card = el('div', 'card');
        card.style.padding = '0';
        items.forEach((e) => card.appendChild(lessonRow(e)));
        results.appendChild(card);
      });
    }

    const input = $('q');
    input.addEventListener('input', () => { st.q = input.value; });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
    $('go').onclick = run;
    $('df').onchange = (e) => {
      st.from = new Date(e.target.value + 'T00:00:00');
      if (st.to < st.from) st.to = st.from;
      st.quick = -1; sync();
      if (st.q.trim()) run();
    };
    $('dt').onchange = (e) => {
      st.to = new Date(e.target.value + 'T00:00:00');
      if (st.from > st.to) st.from = st.to;
      st.quick = -1; sync();
      if (st.q.trim()) run();
    };

    sync();
    draw();
    input.focus();
    setSubFor('search', 'предмет, тема, д/з или день недели');
  }

  // ---------------- настройки ----------------
  function row(ico, title, sub, value, act) {
    const icoHtml = ICONS[ico] ? icon(ico, 19) : esc(ico);
    return '<div class="row-item"' + (act ? ' data-act="' + act + '"' : '') + '>' +
      '<div class="ri-ico">' + icoHtml + '</div>' +
      '<div class="ri-body"><div class="ri-title">' + esc(title) + '</div>' +
        (sub ? '<div class="ri-sub">' + esc(sub) + '</div>' : '') + '</div>' +
      (value ? '<div class="ri-value">' + esc(value) + '</div>' : '') + '</div>';
  }

  function screenSettings(root) {
    const u = S.user;
    root.appendChild(el('div', 'section', 'Аккаунт'));
    const prof = el('div', 'card');
    prof.innerHTML = '<div class="subject-head">' +
      '<div class="avatar" style="background:linear-gradient(140deg,var(--accent),var(--accent-2))">' + esc((u && u.fio || 'Л').slice(0, 1)) + '</div>' +
      '<div><div class="subject-name">' + esc(u ? u.fio : 'Ученик') + '</div>' +
      '<div class="teacher">' + esc(u && u.uchName ? u.uchName : 'ЛинТех 28') + '</div></div></div>';
    root.appendChild(prof);

    root.appendChild(el('div', 'section', 'Разделы'));
    const nav = el('div', 'card rows');
    const unread = Store.unreadNotifs();
    nav.innerHTML =
      row('palette', 'Оформление', 'Тема, фон и иконка', '', 'appearance') +
      row('bell', 'Уведомления', unread ? unread + ' новых' : 'оценки и напоминания', '', 'notifications') +
      row('download', 'Экспорт', 'Оценки, дневник и расписание', '', 'export') +
      row('users', 'Класс', 'Для расписания и звонков', Store.className() || 'не выбран', 'class') +
      (!pwaStandalone()
        ? row('download', 'Установить приложение', 'На главный экран — быстрый запуск как приложение', '', 'install')
        : '');
    root.appendChild(nav);
    nav.querySelector('[data-act="appearance"]').onclick = () => go({ screen: 'appearance', tab: 'settings', back: { screen: 'settings', tab: 'marks' } });
    nav.querySelector('[data-act="notifications"]').onclick = () => go({ screen: 'notifications', tab: 'settings', back: { screen: 'settings', tab: 'marks' } });
    nav.querySelector('[data-act="export"]').onclick = () => go({ screen: 'export', tab: 'settings', back: { screen: 'settings', tab: 'marks' } });
    nav.querySelector('[data-act="class"]').onclick = openClassSheet;
    const installRow = nav.querySelector('[data-act="install"]');
    if (installRow) installRow.onclick = () => { hap().light(); triggerPwaInstall(); };

    root.appendChild(el('div', 'section', 'Интерфейс'));
    const uiCard = el('div', 'card rows');
    uiCard.innerHTML =
      '<label class="row-item"><div class="ri-ico">' + icon('target', 19) + '</div>' +
        '<div class="ri-body"><div class="ri-title">Тактильная отдача</div>' +
        '<div class="ri-sub">Лёгкая на навигацию, двойная на ошибку</div></div>' +
        '<input type="checkbox" id="hapOn" class="switch" ' + (Store.hapticsOn() ? 'checked' : '') + '></label>' +
      '<label class="row-item"><div class="ri-ico">' + icon('homework', 19) + '</div>' +
        '<div class="ri-body"><div class="ri-title">Автоматический сбор домашки</div>' +
        '<div class="ri-sub">Запускать обработку при открытии экрана</div></div>' +
        '<input type="checkbox" id="hwAutoOn" class="switch" ' + (Store.hwAuto() ? 'checked' : '') + '></label>' +
      '<label class="row-item"><div class="ri-ico">' + icon('sparkles', 19) + '</div>' +
        '<div class="ri-body"><div class="ri-title">Новогоднее оформление</div>' +
        '<div class="ri-sub">Снег, гирлянда и праздничное настроение</div></div>' +
        '<input type="checkbox" id="nyOn" class="switch" ' + (Store.newYearOn() ? 'checked' : '') + '></label>' +
      row('marks', 'Предметы', 'Скрытие, избранное и порядок', '', 'subjects') +
      row('bell', 'Напоминание о домашке', 'Вечером, если что-то не отмечено', Store.reminderTime(), 'reminder');
    root.appendChild(uiCard);
    $('hapOn').onchange = (e) => {
      Store.setHaptics(e.target.checked);
      if (e.target.checked) hap().medium();
      toast(e.target.checked ? 'Тактильная отдача включена' : 'Выключена');
    };
    $('hwAutoOn').onchange = (e) => {
      Store.setHwAuto(e.target.checked);
      if (e.target.checked) hap().light();
      toast(e.target.checked ? 'Автосбор домашки включён' : 'Автосбор домашки выключен');
    };
    $('nyOn').onchange = (e) => {
      Store.setNewYear(e.target.checked);
      applyNewYear();
      if (e.target.checked) hap().light();
      toast(e.target.checked ? 'Новогоднее оформление включено' : 'Новогоднее оформление выключено');
    };
    uiCard.querySelector('[data-act="subjects"]').onclick = () => { hap().light(); go({ screen: 'subjects', tab: 'settings', back: { screen: 'settings', tab: 'marks' } }); };
    uiCard.querySelector('[data-act="reminder"]').onclick = openReminderSheet;

    root.appendChild(el('div', 'section', 'Данные'));
    const dataCard = el('div', 'card rows');
    dataCard.innerHTML = row('trash', 'Очистить кэш', 'Загрузить данные заново', '', 'clear') +
      row('refresh', 'Обновить оценки и расписание', 'Сбросить сохранённые данные', '', 'refresh');
    root.appendChild(dataCard);
    dataCard.querySelector('[data-act="clear"]').onclick = () => {
      S.diary.clear(); S.subjects = null; S.schedule = null;
      toast('Кэш очищен');
    };
    dataCard.querySelector('[data-act="refresh"]').onclick = () => {
      S.subjects = null; S.schedule = null; S.subjectsAt = 0; S.scheduleAt = 0;
      Store.del(Store.KEYS.marksCache); Store.del(Store.KEYS.scheduleCache);
      toast('Данные обновятся при открытии экранов');
    };

    root.appendChild(el('div', 'section', 'О приложении'));
    const about = el('div', 'card rows');
    about.innerHTML = row('info', 'Версия', '3.3 · ios26', '', '') +
      row('users', 'Проект', 'Сделано как проект · Яровиков Сергей 10Е', '', '') +
      row('download', 'Релизы и APK', 'github.com/Bossbabos354/lintech-diary', '↗', 'releases') +
      row('logout', 'Выйти из аккаунта', '', '', 'logout');
    root.appendChild(about);
    about.querySelector('[data-act="releases"]').onclick = () =>
      window.open('https://github.com/Bossbabos354/lintech-diary/releases', '_blank');
    about.querySelector('[data-act="logout"]').onclick = logout;

    setSubFor('settings', u ? u.fio : 'аккаунт и оформление');
  }

  function screenAppearance(root) {
    const theme = Store.themeRaw();
    const bg = Store.background();
    const iconPref = Store.icon();

    root.appendChild(el('div', 'section', 'Тема'));
    const themeCard = el('div', 'card');
    themeCard.innerHTML = '<div class="segment">' +
      [['system', 'Системная'], ['light', 'Светлая'], ['dark', 'Тёмная'], ['zhan', 'Книжная']]
        .map(([k, l]) => '<button data-theme="' + k + '" class="' + (theme === k ? 'on' : '') + '">' + l + '</button>').join('') +
      '</div>';
    root.appendChild(themeCard);
    themeCard.querySelectorAll('[data-theme]').forEach((b) => {
      b.onclick = (e) => { setTheme(b.dataset.theme, e); };
    });

    root.appendChild(el('div', 'section', 'Фон приложения'));
    const bgCard = el('div', 'card');
    bgCard.innerHTML = '<div class="row2">' +
      '<button class="bg-choice' + (bg !== 'photo' ? ' on' : '') + '" data-bg="gradient"><span class="bg-prev grad"></span>Градиент</button>' +
      '<button class="bg-choice' + (bg === 'photo' ? ' on' : '') + '" data-bg="photo"><span class="bg-prev photo"></span>Фотография</button>' +
      '</div>';
    root.appendChild(bgCard);
    bgCard.querySelectorAll('[data-bg]').forEach((b) => {
      b.onclick = () => { Store.setBackground(b.dataset.bg); applyTheme(); render(); };
    });

    root.appendChild(el('div', 'section', 'Иконка'));
    const iconCard = el('div', 'card');
    iconCard.innerHTML = '<div class="row2">' +
      '<button class="bg-choice' + (iconPref === 'new' ? ' on' : '') + '" data-icon="new"><img class="app-ico-img" src="img/logo.png" alt="">Новая</button>' +
      '<button class="bg-choice' + (iconPref === 'old' ? ' on' : '') + '" data-icon="old"><img class="app-ico-img" src="img/logo-old.png" alt="">Старая</button>' +
      '</div><div class="muted" style="margin-top:10px">В браузере меняется значок на этом экране.</div>';
    root.appendChild(iconCard);
    iconCard.querySelectorAll('[data-icon]').forEach((b) => {
      b.onclick = () => { Store.setIcon(b.dataset.icon); render(); };
    });
    setSubFor('appearance', 'тема, фон и иконка');
  }

  function screenNotifications(root) {
    const on = Store.notifOn();
    const hasNotif = 'Notification' in window;
    const perm = hasNotif ? Notification.permission : 'unsupported';
    const permText = perm === 'granted' ? 'Разрешены'
      : perm === 'denied' ? 'Запрещены в браузере'
        : perm === 'unsupported' ? 'Не поддерживаются браузером'
          : 'Не запрошены';
    root.appendChild(el('div', 'section', 'Настройки'));
    const cfg = el('div', 'card rows');
    cfg.innerHTML =
      '<label class="row-item"><div class="ri-body"><div class="ri-title">Уведомления</div>' +
        '<div class="ri-sub">Новые оценки и домашние задания</div></div>' +
        '<input type="checkbox" id="nOn" class="switch" ' + (on ? 'checked' : '') + '></label>' +
      '<div class="row-item"><div class="ri-body"><div class="ri-title">Разрешение браузера</div>' +
        '<div class="ri-sub">' + esc(permText) + '</div></div>' +
        (perm === 'default' ? '<button class="pill accent" id="nPerm">Разрешить</button>' : '') + '</div>' +
      '<div class="row-item"><div class="ri-body"><div class="ri-title">Тихие часы</div>' +
        '<div class="ri-sub">С ' + Store.get(Store.KEYS.quietFrom, '22') + ':00 до ' + Store.get(Store.KEYS.quietTo, '7') + ':00</div></div></div>' +
      '<div class="row-item"><div class="ri-body"><div class="ri-title">Дайджест</div>' +
        '<div class="ri-sub">Сводка оценок за день</div></div>' +
        '<select class="field" id="nDigest" style="width:90px;padding:8px">' +
          Array.from({ length: 24 }, (_, h) => '<option value="' + h + '"' + (Number(Store.get(Store.KEYS.digest, '19')) === h ? ' selected' : '') + '>' +
            (h < 10 ? '0' + h : h) + ':00</option>').join('') +
        '</select></div>';
    root.appendChild(cfg);
    $('nOn').onchange = async (e) => {
      Store.set(Store.KEYS.notifOn, e.target.checked ? '1' : '0');
      if (e.target.checked) {
        if ('Notification' in window && Notification.permission === 'default') {
          try { await Notification.requestPermission(); } catch (err) {}
        }
        if ('Notification' in window && Notification.permission === 'granted') {
          toast('Уведомления включены');
          pollNewMarks();
        } else if ('Notification' in window && Notification.permission === 'denied') {
          toast('Уведомления запрещены в настройках браузера');
        } else {
          toast('Уведомления включены');
        }
      } else {
        toast('Уведомления выключены');
      }
      if (S.route.screen === 'notifications') render();
    };
    const permBtn = $('nPerm');
    if (permBtn) permBtn.onclick = async () => {
      try { await Notification.requestPermission(); } catch (err) {}
      if (S.route.screen === 'notifications') render();
    };
    $('nDigest').onchange = (e) => Store.set(Store.KEYS.digest, e.target.value);

    root.appendChild(el('div', 'section', 'Проверка'));
    const checkCard = el('div', 'card rows');
    checkCard.innerHTML =
      '<div class="row-item"><div class="ri-body"><div class="ri-title">Проверить новые оценки</div>' +
      '<div class="ri-sub">Без сервера уведомления приходят, пока открыта вкладка или установленное приложение. Фоновый Web Push с закрытой вкладкой потребует сервер/крон.</div></div>' +
      '<button class="pill accent" id="nCheck">Проверить</button></div>';
    root.appendChild(checkCard);
    $('nCheck').onclick = async (e) => {
      const btn = e.currentTarget;
      if (!Store.notifOn()) { toast('Сначала включите уведомления'); return; }
      if (!('Notification' in window) || Notification.permission !== 'granted') {
        toast('Сначала разрешите уведомления в браузере');
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Проверяю…';
      hap().light();
      const count = await pollNewMarks();
      toast(count ? 'Новых оценок: ' + count : 'Новых оценок нет');
      if (S.route.screen === 'notifications') render();
    };

    root.appendChild(el('div', 'section', 'Новые оценки'));
    const list = el('div', 'card');
    list.style.padding = '0';
    const items = Store.notifs();
    if (!items.length) {
      list.innerHTML = '<div class="empty">Пока пусто</div>';
    } else {
      items.forEach((n) => {
        const t = new Date(n.at);
        const r = el('div', 'lesson tap');
        r.innerHTML = '<div class="avatar sm" style="background:' + subjColor(n.subjectId || 0) + '">' + icon('marks', 16) + '</div>' +
          '<div class="lbody"><div class="lsubj">' + esc(n.title) + '</div><div class="ltheme">' + esc(n.text) + '</div>' +
          '<div class="lteacher">' + t.getDate() + ' ' + U.MONTHS_SHORT[t.getMonth()] + ', ' +
            String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0') + '</div></div>' +
          (n.read ? '' : '<span class="dotbadge" style="position:static"></span>');
        r.onclick = () => {
          Store.saveNotifs(Store.notifs().map((x) => x.id === n.id ? { ...x, read: true } : x));
          if (n.subjectId) go({ screen: 'subject', id: n.subjectId, tab: 'marks', back: { screen: 'notifications', tab: 'marks' } });
          else render();
        };
        list.appendChild(r);
      });
    }
    root.appendChild(list);
    const clear = el('button', 'btn danger', 'Очистить список');
    clear.style.marginTop = '8px';
    clear.onclick = () => { Store.saveNotifs([]); render(); toast('Список очищен'); };
    root.appendChild(clear);
    setSubFor('notifications', Store.unreadNotifs() ? Store.unreadNotifs() + ' новых' : 'оценки и напоминания');
  }

  // ---------------- экспорт ----------------
  function download(name, text, mime) {
    const blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const csvCell = (v) => {
    const s = String(v == null ? '' : v);
    return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const dd = (d) => {
    const x = new Date(d);
    const p = (n) => String(n).padStart(2, '0');
    return p(x.getDate()) + '.' + p(x.getMonth() + 1) + '.' + x.getFullYear();
  };

  function screenExport(root) {
    root.appendChild(el('div', 'section', 'Файлы'));
    const card = el('div', 'card rows');
    card.innerHTML = row('marks', 'Оценки', 'CSV: предмет, дата, оценка, вес', '', 'csvMarks') +
      row('dairy', 'Дневник недели', 'CSV: уроки, темы и домашние задания', '', 'csvDiary') +
      row('schedule', 'Расписание', 'ICS для календаря', '', 'ics') +
      row('download', 'Резервная копия целей', 'JSON', '', 'goals');
    root.appendChild(card);

    card.querySelector('[data-act="csvMarks"]').onclick = async () => {
      try {
        const subjects = await loadSubjects(false);
        const rows = [['Предмет', 'Дата', 'Оценка', 'Вес', 'Тема'].map(csvCell).join(';')];
        subjects.forEach((s) => s.marks.filter((m) => m.mark).forEach((m) => {
          rows.push([s.subjectName, dd(m.date), m.mark, m.weight == null ? 1 : m.weight, m.theme || ''].map(csvCell).join(';'));
        }));
        download('lintech-marks.csv', '\ufeff' + rows.join('\r\n'), 'text/csv;charset=utf-8');
        toast('Файл с оценками скачан');
      } catch (e) { toast('Ошибка: ' + e.message); }
    };

    card.querySelector('[data-act="csvDiary"]').onclick = async () => {
      try {
        const entries = await loadWeek(S.weekOffset || 0);
        const rows = [['Дата', 'Урок', 'Предмет', 'Тема', 'Домашнее задание', 'Оценка'].map(csvCell).join(';')];
        entries.forEach((e) => rows.push([dd(e.date), e.lessonNumber, e.subjectName, e.theme || '', e.homework || '', e.mark || ''].map(csvCell).join(';')));
        download('lintech-diary.csv', '\ufeff' + rows.join('\r\n'), 'text/csv;charset=utf-8');
        toast('Дневник скачан');
      } catch (e) { toast('Ошибка: ' + e.message); }
    };

    card.querySelector('[data-act="ics"]').onclick = async () => {
      try {
        const data = await loadSchedule(false);
        const cls = Store.className() || (data.classes || [])[0];
        if (!cls) throw new Error('Класс не выбран');
        const { monday } = Diary.weekRange(0);
        const pad = (n) => String(n).padStart(2, '0');
        const stamp = (d) => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
        const keys = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
        const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LinTech 28//RU'];
        keys.forEach((k, i) => {
          const d = new Date(monday);
          d.setDate(monday.getDate() + i);
          const bells = ((k === 'sat' ? (data.bells || {}).saturday : (data.bells || {}).weekday) || []);
          (((data.lessons || {})[cls] || {})[k] || []).filter((x) => !x.hidden).forEach((x) => {
            const bell = bells.find((b) => Number(b.n) === Number(x.n));
            const start = bell ? bell.start : '08:30';
            const end = bell ? bell.end : '09:15';
            lines.push('BEGIN:VEVENT', 'UID:' + cls + '-' + stamp(d) + '-' + x.n + '@lintech28',
              'DTSTAMP:' + stamp(d) + 'T000000', 'DTSTART;TZID=Europe/Kirov:' + stamp(d) + 'T' + start.replace(':', '') + '00',
              'DTEND;TZID=Europe/Kirov:' + stamp(d) + 'T' + end.replace(':', '') + '00',
              'SUMMARY:' + (x.subject || 'Урок') + (x.room ? ' (каб. ' + x.room + ')' : ''),
              'END:VEVENT');
          });
        });
        lines.push('END:VCALENDAR');
        download('lintech-schedule.ics', lines.join('\r\n'), 'text/calendar;charset=utf-8');
        toast('Календарь скачан');
      } catch (e) { toast('Ошибка: ' + e.message); }
    };

    card.querySelector('[data-act="goals"]').onclick = () => {
      download('lintech-goals.json', JSON.stringify(Store.goals(), null, 2), 'application/json');
      toast('Цели сохранены в файл');
    };
    setSubFor('export', 'оценки, дневник и расписание');
  }

  // ---------------- «Следующий урок» ----------------
  async function fillNextLesson(box) {
    const now = new Date();
    const day = (now.getDay() + 6) % 7;
    if (day > 5) return;
    let data;
    try { data = await loadSchedule(false); } catch (e) { return; }
    const cls = Store.className();
    if (!cls) return;
    const key = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'][day];
    const lessons = (((data.lessons || {})[cls] || {})[key] || []).filter((x) => !x.hidden).slice().sort((a, b) => (a.n || 0) - (b.n || 0));
    if (!lessons.length) return;
    const bells = ((day === 5 ? (data.bells || {}).saturday : (data.bells || {}).weekday) || []);
    const mins = (t) => { const p = String(t || '').split(':'); return Number(p[0]) * 60 + Number(p[1]); };
    const cur = now.getHours() * 60 + now.getMinutes();
    let pick = null;
    let state = '';
    lessons.forEach((x) => {
      const b = bells.find((y) => Number(y.n) === Number(x.n));
      if (!b) return;
      if (cur < mins(b.start) && !pick) { pick = { x, b, state: 'soon' }; }
      else if (cur >= mins(b.start) && cur <= mins(b.end)) { pick = { x, b, state: 'now' }; }
    });
    if (!pick) return;
    box.hidden = false;
    const b = pick.b;
    const left = pick.state === 'now' ? mins(b.end) - cur : mins(b.start) - cur;
    const render2 = () => {
      const t = new Date();
      const c = t.getHours() * 60 + t.getMinutes();
      const l = pick.state === 'now' ? mins(b.end) - c : mins(b.start) - c;
      const hh = Math.floor(Math.max(0, l) / 60);
      const mm = Math.max(0, l) % 60;
      const text = pick.state === 'now' ? 'до конца урока' : 'до звонка';
      box.innerHTML = '<div class="nl-top"><span class="nl-cap">' + (pick.state === 'now' ? 'Сейчас идёт' : 'Следующий урок') + '</span>' +
        '<span class="nl-time">' + (hh ? hh + ' ч ' : '') + mm + ' мин</span></div>' +
        '<div class="nl-subj">' + esc(pick.x.subject || '') + '</div>' +
        '<div class="nl-meta">' + esc(pick.x.teacher || '') + (pick.x.room ? ' · каб. ' + esc(pick.x.room) : '') +
          ' · ' + esc(b.start) + '–' + esc(b.end) + ' · ' + text + '</div>';
    };
    render2();
    S.nextTimer = setInterval(render2, 1000);
  }

  // ---------------- динамика и прогноз ----------------
  function dynamicsBlock(subjects) {
    const card = el('div', 'card dynamics');
    const weeks = [];
    for (let i = 7; i >= 0; i--) {
      const { monday, sunday } = Diary.weekRange(-i);
      const from = monday.getTime();
      const to = sunday.getTime() + 86399999;
      const marks = [];
      subjects.forEach((s) => s.marks.forEach((m) => {
        const t = m.date ? new Date(m.date).getTime() : 0;
        if (m.mark && !positiveMark(m.mark) && t >= from && t <= to) marks.push(m);
      }));
      const avg = Diary.weightedAverage(marks);
      if (avg != null) weeks.push({ label: U.shortDate(monday), avg, n: marks.length });
    }
    card.innerHTML = '<div class="dyn-head"><div class="lbl">Динамика среднего</div>' +
      '<div class="muted">' + (weeks.length ? 'последние ' + weeks.length + ' ' + U.plural(weeks.length, 'неделя', 'недели', 'недель') : 'нет данных') + '</div></div>';
    if (weeks.length >= 2) {
      const w = 300; const h = 84; const pad = 8;
      const min = Math.min.apply(null, weeks.map((x) => x.avg));
      const max = Math.max.apply(null, weeks.map((x) => x.avg));
      const span = Math.max(0.5, max - min);
      const pts = weeks.map((x, i) => {
        const px = pad + (i * (w - pad * 2)) / (weeks.length - 1);
        const py = h - pad - ((x.avg - min) / span) * (h - pad * 2);
        return px.toFixed(1) + ',' + py.toFixed(1);
      });
      card.innerHTML += '<svg class="dyn" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' +
        '<polyline points="' + pts.join(' ') + '" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
        pts.map((pt) => '<circle cx="' + pt.split(',')[0] + '" cy="' + pt.split(',')[1] + '" r="2.6" fill="var(--accent)"/>').join('') +
        '</svg>' +
        '<div class="dyn-foot"><span>' + esc(weeks[0].label) + '</span><b>' + fmt2(weeks[weeks.length - 1].avg) + '</b><span>' + esc(weeks[weeks.length - 1].label) + '</span></div>';
    } else {
      card.innerHTML += '<div class="muted" style="margin-top:8px">Нужно хотя бы две недели с оценками.</div>';
    }
    return card;
  }

  // ---------------- предметы: скрытие и избранное ----------------
  function screenSubjects(root) {
    const load = el('div');
    root.appendChild(load);
    load.innerHTML = '<div class="skeleton"></div>';
    (async () => {
      let subjects = [];
      try { subjects = await loadSubjects(false); } catch (e) {}
      load.innerHTML = '';
      if (!subjects.length) { load.innerHTML = '<div class="card empty">Оценки не загрузились</div>'; return; }
      const hint = el('div', 'muted');
      hint.style.margin = '0 4px 10px';
      hint.textContent = 'Скрытые предметы не показываются в «Оценках». Избранные — сверху.';
      load.appendChild(hint);
      const list = el('div', 'card rows');
      subjects.slice().sort((a, b) => a.subjectName.localeCompare(b.subjectName, 'ru')).forEach((s) => {
        const hidden = Store.isSubjectHidden(s.subjectId);
        const fav = Store.isSubjectFav(s.subjectId);
        const r = el('div', 'row-item');
        r.innerHTML = '<button class="star' + (fav ? ' on' : '') + '" data-fav="' + s.subjectId + '" aria-label="Избранное">' +
          '<svg viewBox="0 0 24 24" width="18" height="18"><path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.3l6.1-.7z"/></svg></button>' +
          '<div class="ri-body"><div class="ri-title">' + esc(s.subjectName) + '</div>' +
          '<div class="ri-sub">' + (hidden ? 'скрыт в оценках' : 'виден в оценках') + '</div></div>' +
          '<label class="row-item" style="padding:0;background:none"><input type="checkbox" class="switch" data-vis="' + s.subjectId + '" ' + (hidden ? '' : 'checked') + '></label>';
        list.appendChild(r);
      });
      load.appendChild(list);
      list.querySelectorAll('[data-fav]').forEach((b) => {
        b.onclick = () => { Store.toggleSubjectFav(b.dataset.fav); hap().light(); render(); };
      });
      list.querySelectorAll('[data-vis]').forEach((cb) => {
        cb.onchange = () => { Store.toggleSubjectHidden(cb.dataset.vis); hap().light(); render(); };
      });
      setSubFor('subjects', subjects.length + ' ' + U.plural(subjects.length, 'предмет', 'предмета', 'предметов'));
    })();
  }

  function openReminderSheet() {
    openSheet(
      '<h3>Напоминание о домашке</h3><div class="sub">Вечером, если домашка не отмечена</div>' +
      '<div class="block"><div class="lbl">Время</div>' +
      '<input class="field" type="time" id="remTime" value="' + esc(Store.reminderTime()) + '"></div>' +
      '<button class="btn" id="remSave" style="margin-top:16px">Сохранить</button>',
      () => {
        $('remSave').onclick = () => {
          Store.setReminderTime($('remTime').value || '19:00');
          closeSheet();
          toast('Напомню в ' + Store.reminderTime());
        };
      }
    );
  }

  // ---------------- вечернее напоминание ----------------
  let reminderTimer = null;
  function startReminder() {
    if (reminderTimer) return;
    const check = async () => {
      try {
        if (!Store.notifOn() || !window.Notification || Notification.permission !== 'granted') return;
        const [h, m] = String(Store.reminderTime() || '19:00').split(':').map(Number);
        const now = new Date();
        if (now.getHours() * 60 + now.getMinutes() < (h || 0) * 60 + (m || 0)) return;
        const today = U.dateKey(now);
        if (Store.get(Store.KEYS.lastReminder, '') === today) return;
        const entries = (await loadWeek(0)).filter((e) => U.sameDay(e.date, now) && e.homework);
        if (!entries.length) return;
        const left = entries.filter((e) => !Store.isHwDone(e));
        Store.set(Store.KEYS.lastReminder, today);
        if (!left.length) return;
        showWebNotification('Домашка на сегодня', {
          body: 'Не отмечено: ' + left.length + ' из ' + entries.length + ' · ' + left.slice(0, 3).map((e) => e.subjectName).join(', '),
          tag: 'lt-reminder',
          url: './?tab=dairy',
        });
      } catch (e) {}
    };
    reminderTimer = setInterval(check, 60000);
    check();
  }

  // ---------------- вход и запуск ----------------
  function showLogin() {
    $('app').hidden = true;
    $('login').hidden = false;
    $('login').innerHTML =
      '<div class="logo"><img src="img/logo.png" alt="ЛинТех 28"></div>' +
      '<h1>ЛинТех 28</h1>' +
      '<div class="sub">Электронный дневник школы №28</div>' +
      (Store.newYearOn() ? '<div class="ny-greeting">С Новым 2027 годом!</div>' : '') +
      '<div class="card" style="padding:18px">' +
        '<label class="muted" style="font-size:11px;font-weight:800">ЛОГИН</label>' +
        '<input class="field" id="lgLogin" autocapitalize="none" autocomplete="username" placeholder="Логин" style="margin-top:6px">' +
        '<label class="muted" style="display:block;margin-top:12px;font-size:11px;font-weight:800">ПАРОЛЬ</label>' +
        '<input class="field" id="lgPass" type="password" autocomplete="current-password" placeholder="Пароль" style="margin-top:6px">' +
        '<button class="btn" id="lgBtn" style="margin-top:16px">Войти</button>' +
        '<div class="form-error" id="lgErr"></div>' +
      '</div>' +
      '<div class="muted" style="text-align:center;margin-top:14px">Данные журнала идут через прокси</div>' +
      '<div class="ny-credit">Сделано как проект · Яровиков Сергей 10Е</div>';

    async function submit() {
      const login = $('lgLogin').value.trim();
      const pass = $('lgPass').value;
      const err = $('lgErr');
      const btn = $('lgBtn');
      err.textContent = '';
      if (!login || !pass) { err.textContent = 'Введите логин и пароль'; return; }
      btn.disabled = true;
      btn.textContent = 'Вхожу…';
      try {
        const res = await Diary.login(login, pass);
        if (!res) throw new Error('Неверный логин или пароль');
        Store.set(Store.KEYS.login, login);
        Store.set(Store.KEYS.password, pass);
        Store.setStudentId(res.studentId);
        Store.set('diary_user_id', String(res.userId));
        if (!Store.uchYear()) Store.setUchYear(U.schoolYearNow());
        S.user = { fio: res.fio, uchName: '' };
        showApp();
        Diary.getUserData().then((u) => { S.user = u; if (S.route.screen === 'settings') render(); }).catch(() => {});
        Diary.getUchYear().then((y) => Store.setUchYear(y)).catch(() => {});
      } catch (e) {
        err.textContent = e.message || 'Не удалось войти';
      } finally {
        btn.disabled = false;
        btn.textContent = 'Войти';
      }
    }
    $('lgBtn').onclick = submit;
    $('lgPass').addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  }

  function logout() {
    Store.clearAccount();
    ['diary_user_id'].forEach(Store.del);
    Store.setHwTomorrow(null);
    S.subjects = null; S.schedule = null; S.diary.clear(); S.user = null; S.search = null;
    S.hw = { data: null, loading: false, stage: 0, error: null, timer: null, paint: null };
    const g = $('hwGlow');
    if (g) g.classList.remove('show');
    showLogin();
  }

  function showApp(keepRoute) {
    $('login').hidden = true;
    $('app').hidden = false;
    if (!keepRoute) S.route = { screen: 'dairy', tab: 'dairy' };
    S.weekOffset = 0;
    initHwGesture();
    render();
    if (window.FX) window.FX.pullToRefresh($('content'), refreshCurrent);
    setTimeout(() => { loadSchedule(false).catch(() => {}); }, 800);
  }


  // ---------------- заставка ----------------
  const Splash = { lines: [], progress: 0 };

  function splashRender() {
    const pct = Math.round(Math.max(0, Math.min(1, Splash.progress)) * 100);
    const pctEl = $('splashPct');
    if (pctEl) pctEl.textContent = pct + '%';
    const bar = $('splashBar');
    if (bar) bar.style.width = pct + '%';
    const stateEl = $('splashState');
    if (stateEl) {
      const busy = Splash.lines.some((l) => l.state === 'run');
      stateEl.textContent = Splash.progress >= 1 && !busy ? 'Готово' : 'Загрузка';
    }
    const box = $('splashLines');
    if (!box) return;
    box.innerHTML = Splash.lines.slice(-6).map((l) => {
      let ico = '<span class="spin"></span>';
      if (l.state === 'ok') ico = icon('check', 13);
      if (l.state === 'err') ico = icon('close', 13);
      return '<div class="sline ' + l.state + (l.detail ? ' detail' : '') + '">' +
        '<span class="sicon">' + ico + '</span><span>' + esc(l.text) + '</span></div>';
    }).join('');
  }
  function splashLine(text) {
    Splash.lines.push({ text, state: 'run', detail: false });
    const i = Splash.lines.length - 1;
    splashRender();
    return i;
  }
  function splashDetail(text) {
    Splash.lines.push({ text, state: 'ok', detail: true });
    splashRender();
  }
  function splashSet(i, state) {
    if (Splash.lines[i]) Splash.lines[i].state = state;
    splashRender();
  }
  function splashProgress(v) {
    Splash.progress = Math.max(Splash.progress, v);
    splashRender();
  }

  async function splashConnect() {
    const login = Store.login();
    const pass = Store.password();
    if (!login || !pass) {
      const i = splashLine('вход в аккаунт');
      splashSet(i, 'ok');
      splashProgress(1);
      return false;
    }
    const iC = splashLine('подключение к серверу');
    try {
      await Diary.restoreSession(login, pass);
      if (!Store.uchYear()) Store.setUchYear(U.schoolYearNow());
      await ensureClass();
      splashSet(iC, 'ok');
      splashDetail('сессия восстановлена');
      splashProgress(0.3);
    } catch (e) {
      splashSet(iC, 'err');
      return true;
    }
    const cid = Store.classId();
    if (cid === -1) { splashProgress(1); return true; }

    const iM = splashLine('загрузка оценок');
    const iD = splashLine('загрузка домашних заданий');
    await Promise.all([
      (async () => {
        try {
          const subjects = await Diary.getMarks(cid, Store.studentId(), Store.uchYear());
          // Пустой ответ не должен стереть сохранённые оценки.
          if (subjects.length || !S.subjects || !S.subjects.length) {
            S.subjects = subjects;
            S.subjectsAt = Date.now();
            Store.setJson(Store.KEYS.marksCache, { at: S.subjectsAt, data: subjects });
          }
          splashSet(iM, 'ok');
          const period = subjects.flatMap((x) => Diary.currentPeriodLessons(x));
          const avg = Diary.weightedAverage(period);
          splashDetail('предметов: ' + subjects.length + ' · оценок: ' + period.length);
          splashDetail('средний балл: ' + (avg == null ? '—' : avg.toFixed(2).replace('.', ',')));
          splashProgress(0.65);
          try { recordNewMarks(subjects); } catch (e) {}
        } catch (e) { splashSet(iM, 'err'); }
      })(),
      (async () => {
        try {
          const { monday, sunday } = Diary.weekRange(0);
          const lessons = await Diary.getDairy(cid, Store.studentId(), monday, sunday);
          // Пустой ответ не стирает уже сохранённую неделю.
          const weekKey = U.dateKey(monday);
          const cachedWeek = S.diary.get(weekKey);
          if (lessons.length || !Array.isArray(cachedWeek) || !cachedWeek.length) {
            S.diary.set(weekKey, lessons);
          }
          saveDiaryCache();
          splashSet(iD, 'ok');
          const withHw = lessons.filter((x) => x.homework).length;
          const withMark = lessons.filter((x) => x.mark).length;
          const days = new Set(lessons.map((x) => U.dateKey(x.date))).size;
          splashDetail('уроков: ' + lessons.length + ' · дней: ' + days);
          splashDetail('с домашним заданием: ' + withHw + ' · с оценкой: ' + withMark);
          splashProgress(0.9);
        } catch (e) { splashSet(iD, 'err'); }
      })(),
    ]);
    const iG = splashLine('готово');
    splashSet(iG, 'ok');
    splashProgress(1);
    return true;
  }

  function runOutro(done) {
    const sp = $('splash');
    const ov = $('outro');
    // Терминал убираем сразу: иначе его логотип просвечивает сквозь выход.
    if (sp) sp.hidden = true;
    ov.hidden = false;
    requestAnimationFrame(() => ov.classList.add('show'));
    setTimeout(() => ov.classList.add('flip'), 160);
    setTimeout(() => ov.classList.add('wave'), 340);
    setTimeout(() => ov.classList.add('gone'), 820);
    setTimeout(() => {
      // Сначала полностью убираем выход, потом показываем дневник —
      // так логотип не наслаивается на интерфейс.
      ov.hidden = true;
      ov.classList.remove('show', 'flip', 'wave', 'gone');
      done();
    }, 1000);
  }

  let fastSplashLeaveTimer = 0;
  let fastSplashHideTimer = 0;
  function showFastSplash() {
    const el = $('fastSplash');
    if (!el) return;
    if (fastSplashLeaveTimer) clearTimeout(fastSplashLeaveTimer);
    if (fastSplashHideTimer) clearTimeout(fastSplashHideTimer);
    el.classList.remove('leave');
    el.hidden = false;
    const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (reduced) {
      fastSplashLeaveTimer = setTimeout(() => {
        el.hidden = true;
        el.classList.remove('leave');
      }, 260);
      return;
    }
    fastSplashLeaveTimer = setTimeout(() => {
      el.classList.add('leave');
      fastSplashHideTimer = setTimeout(() => {
        el.hidden = true;
        el.classList.remove('leave');
      }, 220);
    }, 640);
  }

  async function backgroundRefresh() {
    const login = Store.login();
    const pass = Store.password();
    if (!login || !pass) return false;
    try {
      await Diary.restoreSession(login, pass);
      if (!Store.uchYear()) Store.setUchYear(U.schoolYearNow());
      await ensureClass();
      const cid = Store.classId();
      if (cid === -1) return false;
      let changed = false;
      await Promise.all([
        (async () => {
          try {
            const subjects = await Diary.getMarks(cid, Store.studentId(), Store.uchYear());
            if (subjects.length || !S.subjects || !S.subjects.length) {
              S.subjects = subjects;
              S.subjectsAt = Date.now();
              Store.setJson(Store.KEYS.marksCache, { at: S.subjectsAt, data: subjects });
              changed = true;
            }
            try { recordNewMarks(S.subjects || []); } catch (e) {}
            updateNotifBadge();
          } catch (e) {}
        })(),
        (async () => {
          try {
            const { monday, sunday } = Diary.weekRange(0);
            const lessons = await Diary.getDairy(cid, Store.studentId(), monday, sunday);
            const weekKey = U.dateKey(monday);
            const cachedWeek = S.diary.get(weekKey);
            if (lessons.length || !Array.isArray(cachedWeek) || !cachedWeek.length) {
              S.diary.set(weekKey, lessons);
              saveDiaryCache();
              changed = true;
            }
          } catch (e) {}
        })(),
      ]);
      if (changed) {
        const sc = S.route.screen;
        const overlayOpen = document.getElementById('overlay') && document.getElementById('overlay').classList.contains('show');
        if (!overlayOpen && (sc === 'dairy' || sc === 'marks' || sc === 'goals')) render();
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  async function boot() {
    applyTheme();
    applyNewYear();
    if (window.FX) window.FX.initPWA();
    initPwaUi();
    const m = /[?&]tab=(dairy|schedule|marks|goals|events|homework|notifications)/.exec(location.search);
    if (m) {
      if (m[1] === 'homework') S.route = { screen: 'homework', tab: 'dairy', back: { screen: 'dairy', tab: 'dairy' } };
      else if (m[1] === 'notifications') S.route = { screen: 'notifications', tab: 'marks', back: { screen: 'marks', tab: 'marks' } };
      else S.route = { screen: m[1], tab: m[1] };
    }
    const hasCreds = !!(Store.login() && Store.password());
    // Сначала показываем последние сохранённые данные, сеть догружается в фоне.
    seedFromCache();
    const hasCache = !!S.subjects || S.diary.size > 0;

    // Быстрый запуск: с сохранённым входом и кэшем показываем интерфейс сразу,
    // а свежие данные догружаем в фоне.
    if (hasCreds && hasCache) {
      const sp = $('splash');
      if (sp) sp.hidden = true;
      showFastSplash();
      showApp(true);
      startReminder();
      startMarkWatcher();
      backgroundRefresh();
      Diary.getUserData().then((u) => { S.user = u; if (S.route.screen === 'settings') render(); }).catch(() => {});
      Diary.getUchYear().then((y) => { if (y) Store.setUchYear(y); }).catch(() => {});
      return;
    }

    // Без сохранённого входа сразу показываем форму входа.
    if (!hasCreds) {
      const sp = $('splash');
      if (sp) sp.hidden = true;
      showLogin();
      startReminder();
      startMarkWatcher();
      return;
    }

    // Первый запуск без кэша: показываем заставку и ждём сеть.
    splashRender();
    let timedOut = false;
    const budget = 8000;
    const timeout = new Promise((resolve) => setTimeout(() => { timedOut = true; resolve(); }, budget));
    const net = splashConnect();
    await Promise.race([net, timeout]);
    if (timedOut) {
      const last = Splash.lines.length - 1;
      if (last >= 0 && Splash.lines[last].state === 'run') splashSet(last, 'err');
      const i = splashLine('сервер не ответил, продолжаю');
      splashSet(i, 'err');
      splashProgress(1);
    }
    // Загрузка не должна задерживать показ: результат придёт и обновит экран.
    net.catch(() => {});
    await new Promise((r) => setTimeout(r, 250));
    runOutro(() => {
      if (hasCreds && Store.login()) showApp(true);
      else showLogin();
      startReminder();
      startMarkWatcher();
      Diary.getUserData().then((u) => { S.user = u; if (S.route.screen === 'settings') render(); }).catch(() => {});
      Diary.getUchYear().then((y) => { if (y) Store.setUchYear(y); }).catch(() => {});
    });
  }

  // отладка и тесты
  window.LT28 = {
    state: S, go, render, showApp, showLogin, openHomework: openHomeworkScreen,
    pwaPrompt: () => schedulePwaPrompt(0), showPwaBanner, pollNewMarks, showWebNotification,
  };

  boot();
})();
