/* ЛинТех 28 — веб-версия, повторяет интерфейс приложения (ios26). */
(() => {
'use strict';

// ---------------- утилиты ----------------
const $ = (id) => document.getElementById(id);
function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt2 = (v) => (v == null ? '—' : v.toFixed(2).replace('.', ','));

const SUBJ_COLORS = ['#7C4DFF', '#FF4081', '#00BFA6', '#FF9800', '#42A5F5',
  '#AB47BC', '#26A69A', '#EF5350', '#5C6BC0', '#8D6E63', '#66BB6A', '#EC407A'];
const subjColor = (id) => SUBJ_COLORS[((id % SUBJ_COLORS.length) + SUBJ_COLORS.length) % SUBJ_COLORS.length];

const DAYS_FULL = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
const DAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

function dayKey(d) {
  const x = new Date(d);
  return x.getFullYear() + '-' + (x.getMonth() + 1) + '-' + x.getDate();
}
function fmtDM(d) { return d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3); }
function fmtFull(d) { return DAYS_FULL[(d.getDay() + 6) % 7] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()]; }
// В журнале вместо номера урока приходит внутренний ключ (1416331),
// поэтому показываем номер только если он похож на настоящий.
function lessonLabel(n) {
  const v = Number(n);
  return v >= 1 && v <= 12 ? v + ' урок' : '';
}

function markClass(mark) {
  const n = parseInt(mark, 10);
  return isNaN(n) ? '' : (n >= 5 ? 'm5' : n >= 4 ? 'm4' : n >= 3 ? 'm3' : 'm2');
}
function markColor(mark) {
  const n = parseInt(mark, 10);
  return isNaN(n) ? 'var(--text3)' : (n >= 5 ? 'var(--success)' : n >= 4 ? 'var(--accent)' : n >= 3 ? 'var(--warning)' : 'var(--danger)');
}
function gradeColor(avg) {
  if (avg == null) return 'var(--text3)';
  return avg >= 4.5 ? 'var(--success)' : avg >= 3.5 ? 'var(--warning)' : 'var(--danger)';
}
let toastTimer = null;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

// ---------------- хранилище ----------------
function lsGetJson(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
}
function lsSetJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
}

const Prefs = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
  login: () => Prefs.get('diary_login', ''),
  password: () => Prefs.get('diary_password', ''),
  studentId: () => Number(Prefs.get('diary_student_id', -1)),
  setStudentId: (v) => Prefs.set('diary_student_id', String(v)),
  uchYear: () => Number(Prefs.get('diary_uch_year', 0)),
  setUchYear: (v) => Prefs.set('diary_uch_year', String(v)),
  classId: () => Number(Prefs.get('diary_class_id', -1)),
  setClassId: (v) => Prefs.set('diary_class_id', String(v)),
};

// ---------------- тема ----------------
const THEME_KEY = 'diary_theme';
function applyTheme() {
  let t = Prefs.get(THEME_KEY, 'system');
  if (t === 'system') {
    t = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.dataset.theme = t;
  const bg = $('bg');
  const photo = Prefs.get('lt_bg', 'auto') === 'photo' || (Prefs.get('lt_bg', 'auto') === 'auto' && t === 'zhan');
  if (bg) bg.classList.toggle('zhan', photo);
  document.querySelectorAll('.segment [data-theme]').forEach((b) =>
    b.classList.toggle('on', b.dataset.theme === Prefs.get(THEME_KEY, 'system')));
}
function setTheme(t) {
  Prefs.set(THEME_KEY, t);
  applyTheme();
  toast('Тема: ' + ({ system: 'системная', light: 'светлая', dark: 'тёмная', zhan: 'книжная' }[t] || t));
}
if (window.matchMedia) {
  try {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (Prefs.get(THEME_KEY, 'system') === 'system') applyTheme();
    });
  } catch (e) {}
}

// ---------------- состояние ----------------
const S = {
  route: { screen: 'dairy' },
  weekOffset: 0,
  subjects: null,
  subjectsAt: 0,
  schedule: null,
  scheduleAt: 0,
  bells: null,
  diary: new Map(),
  user: null,
  loading: false,
};
const TABS = ['dairy', 'schedule', 'marks', 'goals', 'events'];

function go(route) {
  S.route = route;
  window.scrollTo({ top: 0 });
  render();
}
function back() {
  if (S.route.back) return go(S.route.back);
  go({ screen: S.route.tab || 'dairy' });
}

function schoolYearNow() {
  const n = new Date();
  return n.getMonth() >= 8 ? n.getFullYear() : n.getFullYear() - 1;
}

// ---------------- данные ----------------
async function ensureClass() {
  const key = Prefs.studentId() + '|' + Prefs.uchYear();
  let cid = Prefs.classId();
  // Класс привязан к ученику и учебному году: старый id после смены года
  // или аккаунта даёт пустой журнал.
  if (cid !== -1 && Prefs.get('diary_class_key', '') === key) return cid;
  cid = await Diary.getStudentClass(Prefs.studentId(), Prefs.uchYear());
  Prefs.setClassId(cid);
  Prefs.set('diary_class_key', key);
  return cid;
}

function notifOn() { return Prefs.get('lt_notif_on', '1') === '1'; }
function loadNotifs() {
  try { const a = JSON.parse(Prefs.get('lt_notifs', '[]')); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
function saveNotifs(list) { Prefs.set('lt_notifs', JSON.stringify(list.slice(0, 120))); }
function unreadNotifs() { return loadNotifs().filter((n) => !n.read).length; }

function recordNewMarks(subjects) {
  if (!notifOn()) return;
  const seenRaw = Prefs.get('lt_seen_marks', '');
  const now = [];
  subjects.forEach((s) => s.marks.forEach((m) => {
    if (m.mark) now.push(s.subjectId + '|' + m.lessonId);
  }));
  if (!seenRaw) { Prefs.set('lt_seen_marks', JSON.stringify(now.slice(-2000))); return; }
  let seen = [];
  try { seen = JSON.parse(seenRaw) || []; } catch (e) { seen = []; }
  const seenSet = new Set(seen);
  const added = [];
  subjects.forEach((s) => s.marks.forEach((m) => {
    if (!m.mark) return;
    const key = s.subjectId + '|' + m.lessonId;
    if (seenSet.has(key)) return;
    added.push({
      id: key + '_' + Date.now(),
      title: s.subjectName,
      text: 'Оценка ' + m.mark + (m.theme ? ' · ' + m.theme : ''),
      at: Date.now(),
      read: false,
      subjectId: s.subjectId,
    });
  }));
  if (added.length) {
    saveNotifs(added.concat(loadNotifs()));
    if (window.Notification && Notification.permission === 'granted') {
      try {
        const n = new Notification('ЛинТех 28', { body: added.map((x) => x.title + ': ' + x.text).join('\n'), icon: '../basic/favicon.png' });
        setTimeout(() => n.close(), 6000);
      } catch (e) {}
    }
  }
  Prefs.set('lt_seen_marks', JSON.stringify(now.slice(-2000)));
}

function reviveSubjects(list) {
  return (list || []).map((s) => ({
    ...s,
    marks: (s.marks || []).map((m) => ({
      ...m,
      date: m.date ? new Date(m.date) : null,
    })),
  }));
}

async function loadSubjects(force) {
  if (!S.subjects) {
    const cached = lsGetJson('lt_marks_cache', null);
    if (cached && Array.isArray(cached.data)) {
      S.subjects = reviveSubjects(cached.data);
      S.subjectsAt = cached.at || 0;
    }
  }
  const fresh = Date.now() - S.subjectsAt < 10 * 60 * 1000;
  if (S.subjects && fresh && !force) return S.subjects;
  const cid = await ensureClass();
  const had = S.subjects;
  S.subjects = await Diary.getMarks(cid, Prefs.studentId(), Prefs.uchYear());
  S.subjectsAt = Date.now();
  lsSetJson('lt_marks_cache', { at: S.subjectsAt, data: S.subjects });
  try { recordNewMarks(S.subjects); } catch (e) {}
  if (had && !force) {
    if (S.route.screen === 'marks' || S.route.screen === 'subject') render();
  }
  return S.subjects;
}

async function loadWeek(offset, force) {
  const { monday, sunday } = Diary.weekRange(offset);
  const key = dayKey(monday) + (force ? '' : '');
  if (S.diary.has(key) && !force) return S.diary.get(key);
  const cid = await ensureClass();
  const entries = await Diary.getDairy(cid, Prefs.studentId(), monday, sunday);
  S.diary.set(key, entries);
  return entries;
}

async function loadSchedule(force) {
  if (!S.schedule) {
    const cached = lsGetJson('lt_schedule_cache_v2', null);
    if (cached && cached.data) { S.schedule = cached.data; S.scheduleAt = cached.at || 0; }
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
      lsSetJson('lt_schedule_cache_v2', { at: S.scheduleAt, data });
      return S.schedule;
    } catch (e) {}
  }
  if (S.schedule) return S.schedule;
  throw new Error('Не удалось скачать расписание');
}

async function loadBells() {
  const data = await loadSchedule(false);
  S.bells = data.bells || { weekday: [], saturday: [] };
  S.classes = Array.isArray(data.classes) ? data.classes : [];
  return S.bells;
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

// ---------------- цели ----------------
const GOALS_KEY = 'diary_goals';
function loadGoals() {
  try { const a = JSON.parse(Prefs.get(GOALS_KEY, '[]')); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
function saveGoals(list) { Prefs.set(GOALS_KEY, JSON.stringify(list)); }
function findGoal(subjectId, periodKey) {
  return loadGoals().find((g) => g.subjectId === subjectId && g.periodKey === periodKey) || null;
}
function upsertGoal(goal) {
  saveGoals(loadGoals().filter((g) => !(g.subjectId === goal.subjectId && g.periodKey === goal.periodKey)).concat([goal]));
}
function removeGoal(subjectId, periodKey) {
  saveGoals(loadGoals().filter((g) => !(g.subjectId === subjectId && g.periodKey === periodKey)));
}
function goalPlural(n) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return 'ку';
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'ки';
  return 'ок';
}

// ---------------- домашка ----------------
function hwKey(e) { return dayKey(e.date) + '_' + e.lessonNumber + '_' + e.subjectId; }
function loadHw() {
  try { const a = JSON.parse(Prefs.get('diary_hw', '{}')); return a && typeof a === 'object' ? a : {}; } catch (e) { return {}; }
}
function isHwDone(e) { return !!loadHw()[hwKey(e)]; }
function toggleHw(e) {
  const all = loadHw();
  if (all[hwKey(e)]) delete all[hwKey(e)]; else all[hwKey(e)] = 1;
  Prefs.set('diary_hw', JSON.stringify(all));
}

// ---------------- шторка ----------------
function openSheet(html, onMount) {
  const ov = $('overlay');
  const sheet = $('sheet');
  sheet.innerHTML = '<div class="grab"></div>' + html;
  ov.classList.remove('hidden');
  requestAnimationFrame(() => ov.classList.add('show'));
  ov.onclick = (ev) => { if (ev.target === ov) closeSheet(); };
  if (onMount) onMount(sheet);
}
function closeSheet() {
  const ov = $('overlay');
  ov.classList.remove('show');
  setTimeout(() => { ov.classList.add('hidden'); $('sheet').innerHTML = ''; }, 240);
  ov.onclick = null;
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

// ---------------- шапка ----------------
const ICON_PATHS = {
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
  homework: '<path d="M5 4h9l5 5v11H5z"/><path d="M14 4v5h5"/>',
  bell: '<path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  download: '<path d="M12 4v11"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 0-4H13a2 2 0 0 1 0-4h4a4 4 0 0 0 0-8z"/><circle cx="7.5" cy="10.5" r=".8"/><circle cx="10" cy="7" r=".8"/><circle cx="14.5" cy="7" r=".8"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0"/><path d="M16 5.5a3 3 0 0 1 0 5.6"/><path d="M17.5 20a5 5 0 0 0-2-4"/>',
  trash: '<path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 13h10l1-13"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r=".9"/>',
  logout: '<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4"/><path d="M6 12h9"/>',
};
function icon(name, size) {
  return '<svg class="icon" viewBox="0 0 24 24" width="' + (size || 22) + '" height="' + (size || 22) +
    '" aria-hidden="true">' + (ICON_PATHS[name] || '') + '</svg>';
}
function renderHeader() {
  const h = $('header');
  const r = S.route;
  const isTab = TABS.indexOf(r.screen) >= 0;
  const titles = {
    dairy: ['Дневник', 'учебная неделя'],
    schedule: ['Расписание', ''],
    marks: ['Оценки', ''],
    goals: ['Цели', 'личные цели по предметам'],
    events: ['События', 'афиша школы'],
    settings: ['Настройки', 'аккаунт и оформление'],
    appearance: ['Оформление', 'тема, фон и иконка'],
    notifications: ['Уведомления', 'оценки и напоминания'],
    export: ['Экспорт', 'оценки, дневник и расписание'],
    search: ['Поиск', 'предмет, тема, д/з или день недели'],
    subject: [r.title || 'Предмет', 'все оценки по предмету'],
    week: ['Итоги недели', 'с понедельника по воскресенье'],
    day: [r.title || 'Итоги дня', ''],
    critical: ['Критические предметы', ''],
  };
  const [title, sub] = titles[r.screen] || ['ЛинТех 28', ''];
  const actions = [];
  if (!isTab) actions.push('<button class="icon-btn" data-act="back" aria-label="Назад">' + icon('back', 20) + '</button>');
  if (isTab) {
    actions.push('<button class="icon-btn" data-act="refresh" aria-label="Обновить">' + icon('refresh', 20) + '</button>');
    actions.push('<button class="icon-btn bell" data-act="notifs" aria-label="Уведомления">' + icon('bell', 20) +
      (unreadNotifs() ? '<i class="badge">' + unreadNotifs() + '</i>' : '') + '</button>');
    actions.push('<button class="icon-btn" data-act="search" aria-label="Поиск">' + icon('search', 20) + '</button>');
  }
  actions.push('<button class="icon-btn" data-act="settings" aria-label="Настройки">' + icon('settings', 20) + '</button>');
  h.innerHTML =
    '<div style="flex:1;min-width:0"><h1>' + esc(title) + '</h1>' +
      (sub ? '<div class="sub" id="h-sub">' + esc(sub) + '</div>' : '<div class="sub" id="h-sub"></div>') +
    '</div><div class="h-actions">' + actions.join('') + '</div>';
  h.querySelectorAll('[data-act]').forEach((b) => {
    b.onclick = () => {
      const a = b.dataset.act;
      if (a === 'back') back();
      if (a === 'settings') go({ screen: 'settings', tab: r.tab || r.screen });
      if (a === 'search') openSearch();
      if (a === 'notifs') go({ screen: 'notifications', tab: r.tab || 'dairy', back: { screen: r.screen, tab: r.tab } });
      if (a === 'refresh') refreshCurrent();
    };
  });
}
function refreshCurrent() {
  const sc = S.route.screen;
  if (sc === 'dairy') S.diary.clear();
  if (sc === 'marks' || sc === 'subject' || sc === 'goals' || sc === 'critical') {
    S.subjects = null; S.subjectsAt = 0; Prefs.del('lt_marks_cache');
  }
  if (sc === 'schedule') { S.schedule = null; S.scheduleAt = 0; Prefs.del('lt_schedule_cache_v2'); }
  toast('Обновляю…');
  render();
}

function setSub(text, screen) {
  // Поздний ответ загрузки не должен переписывать шапку другого экрана.
  if (screen && S.route.screen !== screen) return;
  const s = $('h-sub');
  if (s) s.textContent = text;
}

// ---------------- навигация ----------------
function renderTabbar() {
  const bar = $('tabbar');
  const tab = S.route.tab || (TABS.indexOf(S.route.screen) >= 0 ? S.route.screen : 'dairy');
  const visible = TABS.indexOf(S.route.screen) >= 0;
  bar.style.display = visible ? 'flex' : 'none';
  bar.innerHTML = TABS.map((t) => {
    const names = { dairy: 'Дневник', schedule: 'Расписание', marks: 'Оценки', goals: 'Цели', events: 'События' };
    return '<button class="tab' + (t === tab ? ' on' : '') + '" data-tab="' + t + '">' +
      '<span class="ico">' + icon(t, 21) + '</span><span>' + names[t] + '</span></button>';
  }).join('');
  bar.querySelectorAll('[data-tab]').forEach((b) => {
    b.onclick = () => { S.weekOffset = S.weekOffset || 0; go({ screen: b.dataset.tab, tab: b.dataset.tab }); };
  });
}

function render() {
  renderHeader();
  renderTabbar();
  const content = $('content');
  content.innerHTML = '';
  const root = el('div', 'screen');
  content.appendChild(root);
  const r = S.route;
  const map = {
    dairy: screenDairy, schedule: screenSchedule, marks: screenMarks,
    goals: screenGoals, events: screenEvents, settings: screenSettings,
    subject: screenSubject, week: screenWeek, day: screenDay, critical: screenCritical,
    appearance: screenAppearance, notifications: screenNotifs, export: screenExport,
    search: screenSearchScreen,
  };
  (map[r.screen] || screenDairy)(root);
}

// ---------------- дневник ----------------
function screenDairy(root) {
  const offset = S.weekOffset || 0;
  const { monday, sunday } = Diary.weekRange(offset);
  const bar = el('div', 'weekbar');
  bar.innerHTML =
    '<button class="icon-btn" data-w="-1" aria-label="Предыдущая неделя">' + icon('left', 18) + '</button>' +
    '<div class="label">' + fmtDM(monday) + ' — ' + fmtDM(sunday) + '</div>' +
    (offset !== 0 ? '<button class="pill-btn" data-w="0">Сегодня</button>' : '') +
    '<button class="icon-btn" data-w="1" aria-label="Следующая неделя">' + icon('right', 18) + '</button>';
  root.appendChild(bar);
  bar.querySelectorAll('[data-w]').forEach((b) => {
    b.onclick = () => { S.weekOffset = Number(b.dataset.w) === 0 ? 0 : offset + Number(b.dataset.w); render(); };
  });

  const list = el('div');
  root.appendChild(list);
  list.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div>';

  (async () => {
    try {
      const entries = await loadWeek(offset);
      const byDay = new Map();
      for (let i = 0; i < 6; i++) {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        byDay.set(dayKey(d), { date: d, items: [] });
      }
      entries.forEach((e) => {
        const k = dayKey(e.date);
        if (byDay.has(k)) byDay.get(k).items.push(e);
      });
      let any = false;
      list.innerHTML = '';
      for (const { date, items } of byDay.values()) {
        if (!items.length) continue;
        any = true;
        const label = el('div', 'day-label');
        label.innerHTML = '<b>' + esc(DAYS_FULL[(date.getDay() + 6) % 7]) + '</b>' +
          '<span>' + date.getDate() + ' ' + MONTHS[date.getMonth()] + '</span>';
        const summary = el('button', 'pill-btn', 'Итоги');
        summary.style.marginLeft = 'auto';
        summary.onclick = () => go({ screen: 'day', date: date.getTime(), tab: 'dairy', back: { screen: 'dairy', tab: 'dairy' } });
        label.appendChild(summary);
        list.appendChild(label);
        const card = el('div', 'card');
        items.sort((a, b) => a.lessonNumber - b.lessonNumber);
        items.forEach((it) => {
          const done = isHwDone(it);
          const row = el('div', 'lesson tap');
          row.innerHTML =
            '<div class="lavatar" style="background:' + subjColor(it.subjectId) + '">' +
              esc(it.subjectName.trim().slice(0, 2)) + '</div>' +
            '<div class="lbody">' +
              '<div class="lsubj">' + esc(it.subjectName) +
                (lessonLabel(it.lessonNumber) ? '<span class="ln">' + lessonLabel(it.lessonNumber) + '</span>' : '') + '</div>' +
              (it.theme ? '<div class="ltheme">' + esc(it.theme) + '</div>' : '') +
              (it.homework ? '<div class="lhw">' + icon('homework', 11) + '<span>' + esc(it.homework) + '</span></div>' : '') +
              (it.teacherFio ? '<div class="lteacher">' + esc(it.teacherFio) + '</div>' : '') +
            '</div>' +
            (it.mark ? '<div class="mark ' + markClass(it.mark) + '">' + esc(it.mark) + '</div>' : '') +
            (it.homework ? '<button class="lcheck' + (done ? ' on' : '') + '" aria-label="' +
              (done ? 'Домашка сделана' : 'Отметить домашку') + '">' + icon('check', 18) + '</button>' : '');
          row.onclick = () => openLessonSheet(it);
          const check = row.querySelector('.lcheck');
          if (check) check.onclick = (ev) => {
            ev.stopPropagation();
            toggleHw(it);
            render();
          };
          card.appendChild(row);
        });
        list.appendChild(card);
      }
      if (!any) list.innerHTML = '<div class="empty">На этой неделе уроков нет</div>';
      setSub('неделя ' + fmtDM(monday) + ' — ' + fmtDM(sunday), 'dairy');
    } catch (e) {
      list.innerHTML = '<div class="card empty">Не удалось загрузить неделю<br><span class="muted">' + esc(e.message) + '</span></div>';
    }
  })();
}

function openLessonSheet(e) {
  const done = isHwDone(e);
  openSheet(
    '<h3>' + esc(e.subjectName) + '</h3>' +
    '<div class="sheet-sub">' + esc(fmtFull(new Date(e.date))) +
      (lessonLabel(e.lessonNumber) ? ' · ' + lessonLabel(e.lessonNumber) : '') + '</div>' +
    '<div class="sheet-block"><div class="lbl">Тема урока</div><div class="txt">' + esc(e.theme || 'Тема не указана') + '</div></div>' +
    (e.mark ? '<div class="sheet-block"><div class="lbl">Оценка за урок</div><div class="txt"><span class="mark ' + markClass(e.mark) + '" style="display:inline-grid">' + esc(e.mark) + '</span></div></div>' : '') +
    (e.markComment ? '<div class="sheet-block"><div class="lbl">За что оценка</div><div class="txt">' + esc(e.markComment) + '</div></div>' : '') +
    '<div class="sheet-block"><div class="lbl">Домашнее задание</div><div class="txt">' + esc(e.homework || 'Задано не было') + '</div>' +
      (e.homework ? '<label class="row-item" style="margin-top:10px;padding:12px 14px;border-radius:16px;background:rgba(120,126,160,.12)">' +
        '<input type="checkbox" id="hwDone" ' + (done ? 'checked' : '') + ' style="width:18px;height:18px;accent-color:var(--accent)">' +
        '<span class="ri-title">Домашка сделана</span></label>' : '') +
    '</div>' +
    '<div class="btn secondary" id="lsClose" style="margin-top:20px">Закрыть</div>',
    (sheet) => {
      $('lsClose').onclick = closeSheet;
      const cb = $('hwDone');
      if (cb) cb.onchange = () => { toggleHw(e); toast(cb.checked ? 'Домашка отмечена' : 'Отметка снята'); };
    }
  );
}

// ---------------- расписание ----------------
function screenSchedule(root) {
  const todayIdx = (new Date().getDay() + 6) % 7;
  const day = S.schedDay == null ? (todayIdx < 6 ? todayIdx : 0) : S.schedDay;
  const days = el('div', 'days');
  DAYS_SHORT.forEach((d, i) => {
    const b = el('button', 'day-tab' + (i === day ? ' on' : ''), d);
    b.onclick = () => { S.schedDay = i; render(); };
    days.appendChild(b);
  });
  root.appendChild(days);

  const list = el('div');
  root.appendChild(list);

  const cls = Prefs.get('lt_class_name', '');
  if (!cls) {
    list.innerHTML = '<div class="card empty"><div class="flag">🏫</div>Класс не выбран' +
      '<div style="margin-top:6px">Выбери класс, чтобы видеть уроки и звонки</div></div>';
    const pick = el('button', 'btn', 'Выбрать класс');
    pick.style.marginTop = '10px';
    pick.onclick = openClassSheet;
    list.appendChild(pick);
    setSub('класс не выбран', 'schedule');
    return;
  }

  list.innerHTML = '<div class="skeleton"></div>';
  const key = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'][day];

  (async () => {
    try {
      const data = await loadSchedule(false);
      const lessons = (((data.lessons || {})[cls] || {})[key] || []).slice().sort((a, b) => (a.n || 0) - (b.n || 0));
      const bells = ((day === 5 ? (data.bells || {}).saturday : (data.bells || {}).weekday) || []);
      list.innerHTML = '';
      if (!lessons.length) {
        list.innerHTML = '<div class="card empty">На ' + DAYS_FULL[day].toLowerCase() + ' уроков нет</div>';
        setSub('класс ' + cls + ' · ' + DAYS_FULL[day], 'schedule');
        return;
      }
      const card = el('div', 'card');
      lessons.forEach((x) => {
        const bell = bells.find((b) => Number(b.n) === Number(x.n));
        const row = el('div', 'sched-row');
        row.innerHTML =
          '<div class="time"><b>' + (bell ? esc(bell.start) + '–' + esc(bell.end) : (x.n || '') + ' урок') + '</b>' +
            (bell ? x.n + '-й урок' : '') + '</div>' +
          '<div style="flex:1;min-width:0"><div class="sched-subj">' + esc(x.subject || '') + '</div>' +
            '<div class="sched-meta">' + [x.teacher, x.room ? 'каб. ' + x.room : ''].filter(Boolean).map(esc).join(' · ') + '</div></div>';
        card.appendChild(row);
      });
      list.appendChild(card);
      setSub('класс ' + cls + ' · ' + DAYS_FULL[day], 'schedule');
    } catch (e) {
      list.innerHTML = '<div class="card empty">Расписание недоступно<br><span class="muted">' + esc(e.message) + '</span></div>';
    }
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
      hero.innerHTML = '<div class="caption">Общий средний балл</div>' +
        '<div class="value" style="color:' + gradeColor(overall) + '">' + fmt2(overall) + '</div>' +
        '<div class="note">' + subjects.length + ' предметов · ' + periodMarks.length + ' оценок</div>';
      load.appendChild(hero);

      load.appendChild(criticalBlock(subjects));

      const weekPill = el('button', 'pill-btn', 'Итоги недели →');
      weekPill.style.margin = '4px 0 14px';
      weekPill.onclick = () => go({ screen: 'week', tab: 'marks', back: { screen: 'marks', tab: 'marks' } });
      load.appendChild(weekPill);

      subjects.slice().sort((a, b) => a.subjectName.localeCompare(b.subjectName, 'ru'))
        .forEach((s) => load.appendChild(subjectCard(s)));
      setSub(subjects.length + ' предметов · ' + periodMarks.length + ' оценок', 'marks');
    } catch (e) {
      load.innerHTML = '<div class="card empty">Оценки не загрузились<br><span class="muted">' + esc(e.message) + '</span></div>';
    }
  })();
}

function criticalBlock(subjects) {
  const weak = subjects.map((s) => {
    const lessons = Diary.currentPeriodLessons(s);
    const twos = lessons.filter((m) => parseInt(m.mark, 10) <= 2).length;
    return { s, avg: Diary.weightedAverage(lessons), twos };
  }).filter((x) => (x.avg != null && x.avg < 3.5) || x.twos >= 3)
    .sort((a, b) => (a.avg == null ? 99 : a.avg) - (b.avg == null ? 99 : b.avg));

  const box = el('div', 'card critical');
  if (!weak.length) {
    box.innerHTML = '<div class="t">Всё под контролем</div><div class="s">Нет предметов со средним ниже 3,5</div>';
    return box;
  }
  box.innerHTML = '<div class="t">Требуют внимания</div><div class="s">' + weak.length + ' предмет(а) проседают</div>';
  const list = el('div', 'critical-list');
  weak.slice(0, 5).forEach(({ s, avg, twos }) => {
    const chip = el('div', 'critical-chip');
    chip.innerHTML = '<span>' + esc(s.subjectName) + '</span><b>' +
      (avg == null ? 'нет оценок' : fmt2(avg)) + (twos >= 3 ? ' · ' + twos + ' «2»' : '') + '</b>';
    chip.onclick = () => go({ screen: 'subject', id: s.subjectId, tab: 'marks', back: { screen: 'marks', tab: 'marks' } });
    list.appendChild(chip);
  });
  box.appendChild(list);
  if (weak.length > 5) {
    const more = el('button', 'pill-btn', 'Все критические →');
    more.style.marginTop = '10px';
    more.onclick = () => go({ screen: 'critical', tab: 'marks', back: { screen: 'marks', tab: 'marks' } });
    box.appendChild(more);
  }
  return box;
}

function subjectCard(s) {
  const card = el('div', 'card tap subject-card');
  const avg = Diary.currentPeriodAverage(s);
  const recent = s.marks.filter((m) => m.mark).sort((a, b) => a.date - b.date).slice(-20);
  let html =
    '<div class="subject-head">' +
      '<div class="avatar" style="background:' + subjColor(s.subjectId) + '">' + esc(s.subjectName.slice(0, 2)) + '</div>' +
      '<div style="min-width:0"><div class="subject-name">' + esc(s.subjectName) + '</div>' +
        (s.teacherName ? '<div class="teacher">' + esc(s.teacherName) + '</div>' : '') + '</div>' +
      (avg != null ? '<div class="avg-chip" style="color:' + gradeColor(avg) + ';background:rgba(120,126,160,.12)">' + fmt2(avg) + '</div>' : '') +
    '</div>';
  if (recent.length) {
    html += '<div class="chips">' + recent.map((m) =>
      '<span class="chip" style="color:' + markColor(m.mark) + ';background:rgba(120,126,160,.14)">' + esc(m.mark) + '</span>').join('') + '</div>';
  }
  html += '<div class="subj-avg">' + (avg == null ? 'Нет оценок за период' : 'Средний за период: <b style="color:' + gradeColor(avg) + '">' + fmt2(avg) + '</b>') + '</div>';
  card.innerHTML = html;
  card.onclick = () => go({ screen: 'subject', id: s.subjectId, tab: 'marks', back: { screen: 'marks', tab: 'marks' } });
  return card;
}

// ---------------- экран предмета ----------------
function screenSubject(root) {
  const s = (S.subjects || []).find((x) => x.subjectId === S.route.id);
  if (!s) {
    root.innerHTML = '<div class="card empty">Предмет не найден</div>';
    return;
  }
  S.route.title = s.subjectName;
  const avg = Diary.currentPeriodAverage(s);
  const card = el('div', 'card hero');
  card.innerHTML = '<div class="caption">Средний балл за период</div>' +
    '<div class="value" style="color:' + gradeColor(avg) + '">' + fmt2(avg) + '</div>' +
    '<div class="note">' + esc(s.teacherName || '') + '</div>';
  root.appendChild(card);

  const goalBtn = el('button', 'btn secondary', 'Поставить цель');
  goalBtn.style.marginBottom = '14px';
  goalBtn.onclick = () => openGoalSheet(s, 'YEAR');
  root.appendChild(goalBtn);

  const marks = s.marks.filter((m) => m.mark).sort((a, b) => a.date - b.date);
  if (!marks.length) {
    root.appendChild(el('div', 'card empty', 'Оценок по предмету пока нет'));
  } else {
    const card2 = el('div', 'card');
    marks.slice().reverse().forEach((m) => {
      const row = el('div', 'lesson');
      const d = m.date ? new Date(m.date) : null;
      row.innerHTML =
        '<div class="lbody"><div class="lsubj">' + esc(d ? d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3) : '') + '</div>' +
          '<div class="ltheme">' + esc(m.theme || '') + '</div>' +
          (m.comment ? '<div class="lhw">За что: ' + esc(m.comment) + '</div>' : '') + '</div>' +
        '<div class="mark ' + markClass(m.mark) + '">' + esc(m.mark) + '</div>';
      card2.appendChild(row);
    });
    root.appendChild(card2);
  }

  const totals = Object.entries(s.totalMarks || {}).sort((a, b) => a[0] - b[0]);
  if (totals.length) {
    const labels = { '360000': '1 четв.', '360001': '2 четв.', '360002': '3 четв.', '360003': '4 четв.', '360011': '1 полуг.', '360012': '2 полуг.' };
    root.appendChild(el('div', 'card', '<div class="muted">' +
      totals.map(([p, m]) => esc(labels[p] || ('Пер. ' + p)) + ': ' + esc(m)).join(' · ') + '</div>'));
  }
  setSub(s.subjectName, 'subject');
}

// ---------------- цели ----------------
function screenGoals(root) {
  const load = el('div');
  root.appendChild(load);

  (async () => {
    const goals = loadGoals();
    let subjects = [];
    try { subjects = await loadSubjects(false); } catch (e) {}
    const byId = {};
    subjects.forEach((s) => { byId[s.subjectId] = s; });

    load.innerHTML = '';
    load.appendChild(criticalBlock(subjects));

    if (!goals.length) {
      load.innerHTML += '<div class="card empty"><div class="flag">🚩</div><b>Целей пока нет</b>' +
        '<div style="margin-top:6px">Открой «Оценки» → предмет → «Поставить цель»</div></div>';
      setSub('личные цели по предметам', 'goals');
      return;
    }
    goals.sort((a, b) => a.subjectName.localeCompare(b.subjectName, 'ru')).forEach((g) => {
      const subject = byId[g.subjectId];
      const lessons = subject ? Diary.marksForPeriod(subject, g.periodKey) : [];
      const hint = subject ? Diary.hint(lessons, g) : 'Нет данных об оценках';
      const achieved = subject ? Diary.needed(lessons, g.targetMark, g.allowedMarks) === 0 : false;

      const card = el('div', 'card tap');
      card.innerHTML =
        '<div class="subject-head">' +
          '<div class="avatar" style="background:' + subjColor(g.subjectId) + '">' + esc(g.subjectName.slice(0, 2)) + '</div>' +
          '<div><div class="subject-name">' + esc(g.subjectName) + '</div>' +
            '<div class="goal-meta">' + esc(Diary.period(g.periodKey).label) + ' · цель «' + g.targetMark + '»</div></div>' +
          '<div class="goal-target" style="color:' + markColor(g.targetMark) + ';background:rgba(120,126,160,.14)">' + g.targetMark + '</div>' +
        '</div>' +
        '<div class="goal-hint' + (achieved ? ' ok' : '') + '"><span>' + esc(hint) + '</span><b>Изменить</b></div>';
      card.onclick = () => subject ? openGoalSheet(subject, g.periodKey) : go({ screen: 'marks', tab: 'goals' });
      load.appendChild(card);
    });
    setSub(goals.length + ' целей · следи за прогрессом', 'goals');
  })();
}

function openGoalSheet(subject, initialPeriodKey) {
  const existing = findGoal(subject.subjectId, initialPeriodKey || 'YEAR');
  const gs = {
    periodKey: initialPeriodKey || 'YEAR',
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
    let result, cls;
    if (!allowed.length) { result = 'Выбери хотя бы одну оценку'; cls = 'err'; }
    else if (need == null) { result = 'С такими оценками цель недостижима'; cls = 'err'; }
    else if (need === 0) { result = 'Цель уже достигнута'; cls = 'ok'; }
    else { result = 'Нужно ещё ' + need + ' оцен' + goalPlural(need) + ' «' + Math.max.apply(null, allowed) + '»'; cls = 'todo'; }

    openSheet(
      '<h3>Цель по предмету</h3>' +
      '<div class="sheet-sub">' + esc(subject.subjectName) + '</div>' +
      '<div class="sheet-block"><div class="lbl">Текущие оценки</div><div class="chips">' + chips + '</div>' +
        (lessons.length ? '<div class="subj-avg">Средний: <b>' + fmt2(avg) + '</b></div>' : '') + '</div>' +
      '<div class="sheet-block"><div class="lbl">За какой период</div>' +
        '<select class="field" id="gsPeriod">' + Diary.periods.map((p) =>
          '<option value="' + p.key + '"' + (p.key === gs.periodKey ? ' selected' : '') + '>' + esc(p.label) + '</option>').join('') + '</select></div>' +
      '<div class="sheet-block"><div class="lbl">Какую оценку хочешь</div><div class="row2">' +
        [5, 4, 3].map((m) => '<button class="pill-btn' + (gs.targetMark === m ? ' accent' : '') + '" data-target="' + m + '">' + m + '</button>').join('') +
      '</div></div>' +
      '<div class="sheet-block"><div class="lbl">Какими оценками набирать</div><div class="row2">' +
        [5, 4, 3, 2].map((m) => '<button class="pill-btn' + (gs.allowed.has(m) ? ' accent' : '') + '" data-allowed="' + m + '">' + m + '</button>').join('') +
      '</div><div class="muted" style="margin-top:6px">Можно выбрать несколько — посчитаем по лучшей</div></div>' +
      '<div class="card" style="margin-top:16px;text-align:center;font-weight:700;color:' +
        (cls === 'ok' ? 'var(--success)' : cls === 'err' ? 'var(--danger)' : 'var(--text)') + '">' + esc(result) + '</div>' +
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
          upsertGoal({
            subjectId: subject.subjectId,
            subjectName: subject.subjectName,
            periodKey: gs.periodKey,
            targetMark: gs.targetMark,
            allowedMarks: Array.from(gs.allowed).sort((a, b) => b - a),
          });
          closeSheet();
          toast('Цель сохранена');
          render();
        };
        const del = $('gsDelete');
        if (del) del.onclick = () => {
          removeGoal(subject.subjectId, gs.periodKey);
          closeSheet();
          toast('Цель удалена');
          render();
        };
      }
    );
  }
  paint();
}

// ---------------- итоги недели ----------------
function screenWeek(root) {
  const load = el('div');
  root.appendChild(load);
  load.innerHTML = '<div class="skeleton"></div>';

  (async () => {
    try {
      const subjects = await loadSubjects(false);
      const { monday, sunday } = Diary.weekRange(0);
      const from = monday.getTime(), to = sunday.getTime() + 86399999;
      const marks = [];
      subjects.forEach((s) => s.marks.forEach((m) => {
        const t = m.date ? new Date(m.date).getTime() : 0;
        if (m.mark && t >= from && t <= to) marks.push({ ...m, subjectName: s.subjectName, subjectId: s.subjectId });
      }));
      load.innerHTML = '';
      const avg = Diary.weightedAverage(marks);
      const hero = el('div', 'card hero');
      hero.innerHTML = '<div class="caption">Средний балл за неделю</div>' +
        '<div class="value" style="color:' + gradeColor(avg) + '">' + fmt2(avg) + '</div>' +
        '<div class="note">' + marks.length + ' оценок</div>';
      load.appendChild(hero);

      if (!marks.length) {
        load.appendChild(el('div', 'card empty', 'На этой неделе оценок не было'));
      } else {
        const best = {}, worst = {};
        marks.forEach((m) => {
          const n = parseInt(m.mark, 10);
          (best[m.subjectId] = best[m.subjectId] || []).push(n);
          (worst[m.subjectId] = worst[m.subjectId] || []).push(n);
        });
        const avgOf = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
        const ids = Object.keys(best);
        const bestId = ids.sort((a, b) => avgOf(best[b]) - avgOf(best[a]))[0];
        const worstId = ids.slice().sort((a, b) => avgOf(worst[a]) - avgOf(worst[b]))[0];
        const nameOf = (id) => (subjects.find((s) => String(s.subjectId) === String(id)) || {}).subjectName || '';
        const tiles = el('div', 'card');
        tiles.innerHTML =
          '<div class="lesson"><div class="lbody"><div class="lsubj">Лучший предмет</div>' +
            '<div class="ltheme">' + esc(nameOf(bestId)) + '</div></div>' +
            '<div class="mark m5">' + fmt2(avgOf(best[bestId])) + '</div></div>' +
          (worstId !== bestId ? '<div class="lesson"><div class="lbody"><div class="lsubj">Просел</div>' +
            '<div class="ltheme">' + esc(nameOf(worstId)) + '</div></div>' +
            '<div class="mark m2">' + fmt2(avgOf(worst[worstId])) + '</div></div>' : '');
        load.appendChild(tiles);

        const card = el('div', 'card');
        marks.sort((a, b) => new Date(a.date) - new Date(b.date)).forEach((m) => {
          const d = new Date(m.date);
          const row = el('div', 'lesson');
          row.innerHTML = '<div class="lbody"><div class="lsubj">' + esc(m.subjectName) + '</div>' +
            '<div class="ltheme">' + d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3) + '</div></div>' +
            '<div class="mark ' + markClass(m.mark) + '">' + esc(m.mark) + '</div>';
          card.appendChild(row);
        });
        load.appendChild(card);
      }
      setSub(fmtDM(monday) + ' — ' + fmtDM(sunday), 'week');
    } catch (e) {
      load.innerHTML = '<div class="card empty">Не удалось загрузить: ' + esc(e.message) + '</div>';
    }
  })();
}

// ---------------- итоги дня ----------------
function screenDay(root) {
  const date = new Date(S.route.date || Date.now());
  const { monday } = Diary.weekRange(0);
  const dayOffset = Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate()) - new Date(monday.getFullYear(), monday.getMonth(), monday.getDate())) / 86400000);
  const weekOffset = dayOffset >= 0 && dayOffset <= 6 ? 0 : Math.floor(dayOffset / 7);

  const load = el('div');
  root.appendChild(load);
  load.innerHTML = '<div class="skeleton"></div>';

  (async () => {
    try {
      const entries = (await loadWeek(weekOffset)).filter((e) => dayKey(e.date) === dayKey(date));
      load.innerHTML = '';
      const marks = entries.filter((e) => e.mark);
      const avg = Diary.average(marks.map((e) => parseInt(e.mark, 10)));
      const hero = el('div', 'card hero');
      hero.innerHTML = '<div class="caption">Средний балл за день</div>' +
        '<div class="value" style="color:' + gradeColor(avg) + '">' + fmt2(avg) + '</div>' +
        '<div class="note">' + fmtFull(date) + ' · ' + marks.length + ' оценок</div>';
      load.appendChild(hero);

      if (!marks.length) load.appendChild(el('div', 'card empty', 'Сегодня оценок не было'));

      const hw = entries.filter((e) => e.homework);
      const done = hw.filter(isHwDone).length;
      if (hw.length) {
        const card = el('div', 'card');
        card.innerHTML = '<div class="critical"><div class="t">Домашнее задание</div>' +
          '<div class="s">' + done + ' из ' + hw.length + ' выполнено</div></div>';
        hw.forEach((e) => {
          const row = el('label', 'lesson');
          row.style.cursor = 'pointer';
          row.innerHTML = '<input type="checkbox" ' + (isHwDone(e) ? 'checked' : '') + ' style="width:18px;height:18px;accent-color:var(--accent)">' +
            '<div class="lbody"><div class="lsubj">' + esc(e.subjectName) + '</div>' +
            '<div class="ltheme">' + esc(e.homework) + '</div></div>';
          row.querySelector('input').onchange = (ev) => {
            if (ev.target.checked !== isHwDone(e)) toggleHw(e);
            render();
          };
          card.appendChild(row);
        });
        load.appendChild(card);
      }
      setSub(fmtFull(date), 'day');
    } catch (e) {
      load.innerHTML = '<div class="card empty">Не удалось загрузить: ' + esc(e.message) + '</div>';
    }
  })();
}

// ---------------- критические предметы ----------------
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
      weak.forEach(({ s, avg, twos, total }) => {
        const reasons = [];
        if (avg != null && avg < 3.5) reasons.push('средний балл ' + fmt2(avg));
        if (twos >= 3) reasons.push(twos + ' «2»');
        const card = el('div', 'card tap');
        card.innerHTML = '<div class="subject-head">' +
          '<div class="avatar" style="background:' + subjColor(s.subjectId) + '">' + esc(s.subjectName.slice(0, 2)) + '</div>' +
          '<div><div class="subject-name">' + esc(s.subjectName) + '</div>' +
          '<div class="teacher">' + esc(reasons.join(' · ')) + ' · всего оценок: ' + total + '</div></div>' +
          '<div class="avg-chip" style="color:var(--danger);background:rgba(255,90,90,.12)">' + fmt2(avg) + '</div></div>' +
          '<div class="goal-hint"><span>Поставь цель и держи балл</span><b>Цель →</b></div>';
        card.onclick = () => openGoalSheet(s, 'YEAR');
        load.appendChild(card);
      });
      setSub(weak.length + ' требуют внимания', 'critical');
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
        load.innerHTML = '<div class="card empty"><div class="flag">🎈</div>Событий пока нет</div>';
        setSub('афиша школы', 'events');
        return;
      }
      events.forEach((ev) => {
        const card = el('div', 'card');
        const d = ev.date ? new Date(ev.date + 'T00:00:00') : null;
        card.innerHTML =
          '<div class="event-date">' + (d ? d.getDate() + ' ' + MONTHS[d.getMonth()] : esc(ev.date || '')) +
            (ev.time ? ' · ' + esc(ev.time) : '') + '</div>' +
          '<div class="event-title">' + esc(ev.title || '') + '</div>' +
          '<div class="event-text">' + (ev.text ? esc(ev.text) : (ev.content || '')) + '</div>' +
          (ev.url ? '<a class="event-link" href="' + esc(ev.url) + '" target="_blank" rel="noopener">Открыть →</a>' : '');
        load.appendChild(card);
      });
      setSub(events.length + ' событий', 'events');
    } catch (e) {
      load.innerHTML = '<div class="card empty">События не загрузились: ' + esc(e.message) + '</div>';
    }
  })();
}

// ---------------- настройки ----------------
function screenSettings(root) {
  const u = S.user;
  root.appendChild(el('div', 'section-title', 'Аккаунт'));
  const prof = el('div', 'card');
  prof.innerHTML = '<div class="subject-head">' +
    '<div class="avatar" style="background:linear-gradient(140deg,var(--accent),var(--accent2))">' + esc((u && u.fio || 'Л').slice(0, 1)) + '</div>' +
    '<div><div class="subject-name">' + esc(u ? u.fio : 'Ученик') + '</div>' +
    '<div class="teacher">' + esc(u && u.uchName ? u.uchName : 'ЛинТех 28') + '</div></div></div>';
  root.appendChild(prof);

  root.appendChild(el('div', 'section-title', 'Разделы'));
  const nav = el('div', 'card');
  const unread = unreadNotifs();
  nav.innerHTML =
    row('palette', 'Оформление', 'Тема, фон и иконка', '', 'appearance') +
    row('bell', 'Уведомления', unread ? unread + ' новых' : 'оценки и напоминания', '', 'notifications') +
    row('download', 'Экспорт', 'Оценки, дневник и расписание', '', 'export') +
    row('users', 'Класс', 'Для расписания и звонков', Prefs.get('lt_class_name', 'не выбран'), 'class');
  root.appendChild(nav);
  nav.querySelector('[data-act="appearance"]').onclick = () => go({ screen: 'appearance', tab: 'settings', back: { screen: 'settings', tab: 'marks' } });
  nav.querySelector('[data-act="notifications"]').onclick = () => go({ screen: 'notifications', tab: 'settings', back: { screen: 'settings', tab: 'marks' } });
  nav.querySelector('[data-act="export"]').onclick = () => go({ screen: 'export', tab: 'settings', back: { screen: 'settings', tab: 'marks' } });
  nav.querySelector('[data-act="class"]').onclick = openClassSheet;

  root.appendChild(el('div', 'section-title', 'Данные'));
  const dataCard = el('div', 'card');
  dataCard.innerHTML =
    row('trash', 'Очистить кэш', 'Загрузить данные заново', 'Очистить', 'clear') +
    row('refresh', 'Обновить оценки и расписание', 'Сбросить сохранённые данные', '', 'refresh');
  root.appendChild(dataCard);
  dataCard.querySelector('[data-act="clear"]').onclick = () => {
    S.diary.clear(); S.subjects = null; S.schedule = null;
    toast('Кэш очищен');
  };
  dataCard.querySelector('[data-act="refresh"]').onclick = () => {
    S.subjects = null; S.schedule = null; S.subjectsAt = 0; S.scheduleAt = 0;
    toast('Данные обновятся при открытии экранов');
  };

  root.appendChild(el('div', 'section-title', 'О приложении'));
  const about = el('div', 'card');
  about.innerHTML =
    row('info', 'Версия', '3.0.4 · ios26', '', '') +
    row('download', 'Релизы и APK', 'github.com/Bossbabos354/lintech-diary', '↗', 'releases') +
    row('logout', 'Выйти из аккаунта', '', '', 'logout');
  root.appendChild(about);
  about.querySelector('[data-act="releases"]').onclick = () =>
    window.open('https://github.com/Bossbabos354/lintech-diary/releases', '_blank');
  about.querySelector('[data-act="logout"]').onclick = logout;

  setSub(u ? u.fio : 'аккаунт и оформление', 'settings');
}

function openClassSheet() {
  (async () => {
    let classes = S.classes || [];
    if (!classes.length) {
      try { await loadBells(); classes = S.classes || []; } catch (e) {}
    }
    const current = Prefs.get('lt_class_name', '');
    openSheet(
      '<h3>Класс</h3><div class="sheet-sub">Нужен для расписания и звонков</div>' +
      '<div class="sheet-block"><div class="chips">' +
        (classes.length ? classes.map((c) =>
          '<button class="pill-btn' + (c === current ? ' accent' : '') + '" data-cls="' + esc(c) + '">' + esc(c) + '</button>').join('')
          : '<div class="muted">Список классов недоступен</div>') +
      '</div></div>',
      (sheet) => {
        sheet.querySelectorAll('[data-cls]').forEach((b) => {
          b.onclick = () => {
            Prefs.set('lt_class_name', b.dataset.cls);
            closeSheet();
            toast('Класс: ' + b.dataset.cls);
            render();
          };
        });
      }
    );
  })();
}

// ---------------- оформление ----------------
function screenAppearance(root) {
  const theme = Prefs.get(THEME_KEY, 'system');
  const bgPref = Prefs.get('lt_bg', 'auto');
  const iconPref = Prefs.get('lt_icon', 'new');

  root.appendChild(el('div', 'section-title', 'Тема'));
  const themeCard = el('div', 'card');
  themeCard.innerHTML = '<div class="segment">' +
    [['system', 'Системная'], ['light', 'Светлая'], ['dark', 'Тёмная'], ['zhan', 'Книжная']]
      .map(([k, l]) => '<button data-theme="' + k + '" class="' + (theme === k ? 'on' : '') + '">' + l + '</button>').join('') +
    '</div>';
  root.appendChild(themeCard);
  themeCard.querySelectorAll('[data-theme]').forEach((b) => {
    b.onclick = () => { setTheme(b.dataset.theme); render(); };
  });

  root.appendChild(el('div', 'section-title', 'Фон приложения'));
  const bgCard = el('div', 'card');
  bgCard.innerHTML = '<div class="row2">' +
    '<button class="bg-choice' + (bgPref !== 'photo' ? ' on' : '') + '" data-bg="gradient"><span class="bg-prev grad"></span>Градиент</button>' +
    '<button class="bg-choice' + (bgPref === 'photo' ? ' on' : '') + '" data-bg="photo"><span class="bg-prev photo"></span>Фотография</button>' +
    '</div>';
  root.appendChild(bgCard);
  bgCard.querySelectorAll('[data-bg]').forEach((b) => {
    b.onclick = () => { Prefs.set('lt_bg', b.dataset.bg); applyTheme(); render(); };
  });

  root.appendChild(el('div', 'section-title', 'Иконка'));
  const iconCard = el('div', 'card');
  iconCard.innerHTML = '<div class="row2">' +
    '<button class="bg-choice' + (iconPref === 'new' ? ' on' : '') + '" data-icon="new"><span class="app-ico new">28</span>Новая</button>' +
    '<button class="bg-choice' + (iconPref === 'old' ? ' on' : '') + '" data-icon="old"><span class="app-ico old">ЛТ</span>Старая</button>' +
    '</div><div class="muted" style="margin-top:10px">В браузере иконка меняет только оформление значка на этом экране.</div>';
  root.appendChild(iconCard);
  iconCard.querySelectorAll('[data-icon]').forEach((b) => {
    b.onclick = () => { Prefs.set('lt_icon', b.dataset.icon); render(); };
  });
  setSub('тема, фон и иконка', 'appearance');
}

// ---------------- уведомления ----------------
function screenNotifs(root) {
  const on = notifOn();
  root.appendChild(el('div', 'section-title', 'Настройки'));
  const cfg = el('div', 'card');
  cfg.innerHTML =
    '<label class="row-item"><div class="ri-body"><div class="ri-title">Уведомления</div>' +
      '<div class="ri-sub">Новые оценки и домашние задания</div></div>' +
      '<input type="checkbox" id="nOn" ' + (on ? 'checked' : '') + ' style="width:20px;height:20px;accent-color:var(--accent)"></label>' +
    '<div class="row-item"><div class="ri-body"><div class="ri-title">Тихие часы</div>' +
      '<div class="ri-sub">С ' + Prefs.get('lt_quiet_from', '22') + ':00 до ' + Prefs.get('lt_quiet_to', '7') + ':00</div></div></div>' +
    '<div class="row-item"><div class="ri-body"><div class="ri-title">Дайджест</div>' +
      '<div class="ri-sub">Сводка оценок за день</div></div>' +
      '<select class="field" id="nDigest" style="width:92px;padding:8px">' +
        Array.from({ length: 24 }, (_, h) => '<option value="' + h + '"' + (Number(Prefs.get('lt_digest', '19')) === h ? ' selected' : '') + '>' + (h < 10 ? '0' + h : h) + ':00</option>').join('') +
      '</select></div>';
  root.appendChild(cfg);
  $('nOn').onchange = (e) => {
    Prefs.set('lt_notif_on', e.target.checked ? '1' : '0');
    if (e.target.checked && window.Notification && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
    toast(e.target.checked ? 'Уведомления включены' : 'Уведомления выключены');
  };
  $('nDigest').onchange = (e) => Prefs.set('lt_digest', e.target.value);

  root.appendChild(el('div', 'section-title', 'Новые оценки'));
  const list = el('div', 'card');
  const items = loadNotifs();
  if (!items.length) {
    list.innerHTML = '<div class="empty" style="padding:26px 10px">Пока пусто</div>';
  } else {
    items.forEach((n) => {
      const rowEl = el('div', 'lesson tap');
      const time = new Date(n.at);
      rowEl.innerHTML = '<div class="lnum">' + icon('marks', 16) + '</div>' +
        '<div class="lbody"><div class="lsubj">' + esc(n.title) + '</div>' +
        '<div class="ltheme">' + esc(n.text) + '</div>' +
        '<div class="lhw">' + time.getDate() + ' ' + MONTHS[time.getMonth()].slice(0, 3) + ', ' +
          String(time.getHours()).padStart(2, '0') + ':' + String(time.getMinutes()).padStart(2, '0') + '</div></div>' +
        (n.read ? '' : '<span class="badge dot"></span>');
      rowEl.onclick = () => {
        saveNotifs(loadNotifs().map((x) => x.id === n.id ? { ...x, read: true } : x));
        if (n.subjectId) go({ screen: 'subject', id: n.subjectId, tab: 'marks', back: { screen: 'notifications', tab: 'marks' } });
        else render();
      };
      list.appendChild(rowEl);
    });
  }
  root.appendChild(list);
  const clear = el('button', 'btn danger', 'Очистить список');
  clear.style.marginTop = '8px';
  clear.onclick = () => { saveNotifs([]); render(); toast('Список очищен'); };
  root.appendChild(clear);

  if (on && window.Notification && Notification.permission === 'denied') {
    root.appendChild(el('div', 'muted', 'Браузер запретил уведомления в настройках сайта.'));
  }
  setSub(unreadNotifs() ? unreadNotifs() + ' новых' : 'оценки и напоминания', 'notifications');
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
function csvCell(v) {
  const s = String(v == null ? '' : v);
  return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function dd(d) {
  const x = new Date(d);
  const p = (n) => String(n).padStart(2, '0');
  return p(x.getDate()) + '.' + p(x.getMonth() + 1) + '.' + x.getFullYear();
}

function screenExport(root) {
  root.appendChild(el('div', 'section-title', 'Файлы'));
  const card = el('div', 'card');
  card.innerHTML =
    row('marks', 'Оценки', 'CSV: предмет, дата, оценка, вес', '', 'csvMarks') +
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
      const cls = Prefs.get('lt_class_name', '') || (data.classes || [])[0];
      if (!cls) throw new Error('Класс не выбран');
      const { monday } = Diary.weekRange(0);
      const pad = (n) => String(n).padStart(2, '0');
      const stamp = (d) => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
      const keys = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
      const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LinTech 28//RU'];
      keys.forEach((key, i) => {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        const bells = ((key === 'sat' ? (data.bells || {}).saturday : (data.bells || {}).weekday) || []);
        (((data.lessons || {})[cls] || {})[key] || []).forEach((x) => {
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
    download('lintech-goals.json', JSON.stringify(loadGoals(), null, 2), 'application/json');
    toast('Цели сохранены в файл');
  };
  setSub('оценки, дневник и расписание', 'export');
}

function row(ico, title, sub, value, act) {
  const icoHtml = ICON_PATHS[ico] ? icon(ico, 19) : esc(ico);
  return '<div class="row-item"' + (act ? ' data-act="' + act + '"' : '') + '>' +
    '<div class="ri-ico">' + icoHtml + '</div>' +
    '<div class="ri-body"><div class="ri-title">' + esc(title) + '</div>' +
      (sub ? '<div class="ri-sub">' + esc(sub) + '</div>' : '') + '</div>' +
    (value ? '<div class="ri-value">' + esc(value) + '</div>' : '') + '</div>';
}

function screenSettingsRefresh(root) {
  root.innerHTML = '';
  screenSettings(root);
}

function attachThemeButtons() {
  document.querySelectorAll('.segment [data-theme]').forEach((b) => {
    b.classList.toggle('on', b.dataset.theme === Prefs.get(THEME_KEY, 'system'));
  });
}

// ---------------- поиск ----------------
function openSearch() {
  const tab = S.route.tab || (TABS.indexOf(S.route.screen) >= 0 ? S.route.screen : 'dairy');
  S.search = null; // каждый раз как новое окно поиска
  go({ screen: 'search', tab, back: { screen: S.route.screen, tab } });
}

// ---------------- поиск (как в приложении) ----------------
const WEEKDAYS_RU = {
  'понедельник': 1, 'вторник': 2, 'среда': 3, 'четверг': 4, 'пятница': 5, 'суббота': 6, 'воскресенье': 0,
  'пн': 1, 'вт': 2, 'ср': 3, 'чт': 4, 'пт': 5, 'сб': 6, 'вс': 0,
};
// Нормализация текста для поиска: регистр, ё, неразрывные пробелы,
// двойные пробелы и знаки препинания не должны мешать совпадению.
function normText(v) {
  return String(v == null ? '' : v)
    .toLowerCase()
    .replace(/\u00a0|\u2007|\u202f/g, ' ')
    .replace(/\u00ad/g, '')
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function ymd(d) {
  const x = new Date(d);
  const p = (n) => String(n).padStart(2, '0');
  return x.getFullYear() + '-' + p(x.getMonth() + 1) + '-' + p(x.getDate());
}
function mondayOf(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const dow = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dow);
  return d;
}
function searchRanges() {
  const monday = mondayOf(new Date());
  const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
  const prevMon = new Date(monday); prevMon.setDate(monday.getDate() - 7);
  const prevSun = new Date(monday); prevSun.setDate(monday.getDate() - 1);
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const year = Prefs.uchYear() || schoolYearNow();
  const yearStart = new Date(year, 8, 1);
  const yearEnd = new Date(year + 1, 7, 31);
  return [
    { from: monday, to: sunday },
    { from: prevMon, to: prevSun },
    { from: monthStart, to: monthEnd },
    { from: yearStart, to: yearEnd },
  ];
}

// Журнал отдаёт пустоту, если в диапазон попала неделя без данных,
// поэтому широкий период грузим по неделям и пустые пропускаем.
async function fetchDairyByWeeks(from, to) {
  const weeks = [];
  let cur = mondayOf(from);
  const end = new Date(to);
  const guard = 60;
  while (cur <= end && weeks.length < guard) {
    weeks.push(new Date(cur));
    const next = new Date(cur);
    next.setDate(next.getDate() + 7);
    cur = next;
  }
  const cid = await ensureClass();
  const sid = Prefs.studentId();
  const results = [];
  const batch = 6;
  for (let i = 0; i < weeks.length; i += batch) {
    const part = await Promise.all(weeks.slice(i, i + batch).map(async (mon) => {
      const key = dayKey(mon);
      if (S.diary.has(key)) return S.diary.get(key);
      const sun = new Date(mon);
      sun.setDate(mon.getDate() + 6);
      sun.setHours(23, 59, 59, 999);
      let entries = [];
      try { entries = await Diary.getDairy(cid, sid, mon, sun); } catch (e) { entries = []; }
      S.diary.set(key, entries);
      return entries;
    }));
    part.forEach((arr) => results.push(...arr));
  }
  const a = new Date(from); a.setHours(0, 0, 0, 0);
  const b = new Date(to); b.setHours(23, 59, 59, 999);
  return results.filter((e) => e.date >= a && e.date <= b);
}

function screenSearchScreen(root) {
  const ranges = searchRanges();
  if (!S.search) {
    S.search = { q: '', quick: 0, from: ranges[0].from, to: ranges[0].to, results: [], searched: false, loading: false, error: null };
  }
  const st = S.search;

  const form = el('div', 'card');
  form.innerHTML =
    '<input class="field" id="sQuery" placeholder="Например: математика, среда или контрольная" value="' + esc(st.q) + '" autocomplete="off">' +
    '<button class="btn" id="sGo" style="margin-top:10px">Найти</button>';
  root.appendChild(form);

  const period = el('div', 'section-title');
  root.appendChild(period);

  const chips = el('div', 'chips');
  const chipLabels = ['Текущая неделя', 'Прошлая', 'Месяц', 'Учебный год'];
  chipLabels.forEach((label, i) => {
    const b = el('button', 'pill-btn' + (st.quick === i ? ' accent' : ''), label);
    b.onclick = () => {
      const r = ranges[i];
      st.quick = i;
      st.from = r.from;
      st.to = r.to;
      syncPeriod();
      if (st.q.trim()) runSearch();
    };
    chips.appendChild(b);
  });
  root.appendChild(chips);

  const dates = el('div', 'card');
  dates.innerHTML =
    '<div class="row2">' +
      '<label class="muted" style="font-size:11px;font-weight:800;letter-spacing:.6px">ОТ' +
        '<input class="field" type="date" id="sFrom" style="margin-top:6px" value="' + ymd(st.from) + '"></label>' +
      '<label class="muted" style="font-size:11px;font-weight:800;letter-spacing:.6px">ДО' +
        '<input class="field" type="date" id="sTo" style="margin-top:6px" value="' + ymd(st.to) + '"></label>' +
    '</div>';
  root.appendChild(dates);

  const results = el('div');
  root.appendChild(results);

  function syncPeriod() {
    period.textContent = 'Период · ' + fmtDM(new Date(st.from)) + ' — ' + fmtDM(new Date(st.to));
    const inputs = [['sFrom', st.from], ['sTo', st.to]];
    inputs.forEach(([id, val]) => {
      const elx = $(id);
      if (elx) elx.value = ymd(val);
    });
    chips.querySelectorAll('.pill-btn').forEach((b, i) => b.classList.toggle('accent', st.quick === i));
  }

  function entriesRows(entries) {
    const card = el('div', 'card');
    entries.forEach((e) => {
      const row = el('div', 'lesson tap');
      row.innerHTML =
        '<div class="lavatar" style="background:' + subjColor(e.subjectId) + '">' + esc((e.subjectName || '').trim().slice(0, 2)) + '</div>' +
        '<div class="lbody"><div class="lsubj">' + esc(e.subjectName) +
          (lessonLabel(e.lessonNumber) ? '<span class="ln">' + lessonLabel(e.lessonNumber) + '</span>' : '') + '</div>' +
          (e.theme ? '<div class="ltheme">' + esc(e.theme) + '</div>' : '') +
          (e.homework ? '<div class="lhw">' + icon('homework', 11) + '<span>' + esc(e.homework) + '</span></div>' : '') +
        '</div>' +
        (e.mark ? '<div class="mark ' + markClass(e.mark) + '">' + esc(e.mark) + '</div>' : '');
      row.onclick = () => openLessonSheet(e);
      card.appendChild(row);
    });
    return card;
  }

  function renderResults() {
    results.innerHTML = '';
    if (st.loading) {
      results.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div>';
      return;
    }
    if (st.error) {
      results.innerHTML = '<div class="card empty">Не удалось выполнить поиск<br><span class="muted">' + esc(st.error) + '</span></div>';
      return;
    }
    if (!st.searched) return;
    if (!st.results.length) {
      results.innerHTML = '<div class="card empty">Ничего не нашлось<br><span class="muted">Попробуй другое слово или выбери «Месяц» / «Учебный год».</span></div>';
      return;
    }
    const badge = el('div', 'muted');
    badge.style.margin = '12px 4px 8px';
    const n = st.results.length;
    const m10 = n % 10, m100 = n % 100;
    const word = (m10 === 1 && m100 !== 11) ? 'запись' : (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) ? 'записи' : 'записей';
    badge.textContent = n + ' ' + word;
    results.appendChild(badge);
    const groups = new Map();
    st.results.forEach((e) => {
      const k = dayKey(e.date);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(e);
    });
    groups.forEach((items) => {
      const d = new Date(items[0].date);
      const label = el('div', 'day-label');
      label.innerHTML = '<b>' + esc(DAYS_FULL[(d.getDay() + 6) % 7]) + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + '</b>';
      results.appendChild(label);
      results.appendChild(entriesRows(items));
    });
  }

  let searchToken = 0;
  async function runSearch() {
    const q = normText(st.q);
    if (!q) { toast('Введите предмет или день недели'); return; }
    const token = ++searchToken;
    st.loading = true;
    st.error = null;
    renderResults();
    try {
      const entries = await fetchDairyByWeeks(st.from, st.to);
      const wd = WEEKDAYS_RU[q];
      const found = entries
        .filter((e) => {
          const hay = normText([e.subjectName, e.theme, e.homework, e.teacherFio, e.markComment].join(' '));
          const tokens = q.split(' ').filter(Boolean);
          const textMatch = hay.indexOf(q) >= 0 || (tokens.length > 1 && tokens.every((t) => hay.indexOf(t) >= 0));
          const dayMatch = wd != null && new Date(e.date).getDay() === wd;
          return textMatch || dayMatch;
        })
        .sort((a, b) => new Date(a.date) - new Date(b.date));
      if (token !== searchToken) return; // устаревший ответ
      st.results = found;
      st.searched = true;
    } catch (e) {
      if (token !== searchToken) return;
      st.error = e.message;
    }
    st.loading = false;
    renderResults();
  }

  const input = $('sQuery');
  input.addEventListener('input', () => { st.q = input.value; });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') runSearch(); });
  $('sGo').onclick = runSearch;
  $('sFrom').onchange = (e) => {
    st.from = new Date(e.target.value + 'T00:00:00');
    if (st.to < st.from) st.to = st.from;
    st.quick = -1;
    syncPeriod();
    if (st.q.trim()) runSearch();
  };
  $('sTo').onchange = (e) => {
    st.to = new Date(e.target.value + 'T00:00:00');
    if (st.from > st.to) st.from = st.to;
    st.quick = -1;
    syncPeriod();
    if (st.q.trim()) runSearch();
  };

  syncPeriod();
  renderResults();
  input.focus();
  setSub('предмет, тема, д/з или день недели', 'search');
}

// ---------------- вход и запуск ----------------
function showLogin() {
  $('app').hidden = true;
  $('login').hidden = false;
  $('login').innerHTML =
    '<div class="logo-badge">28</div>' +
    '<h1>ЛинТех 28</h1>' +
    '<div class="sub">Электронный дневник школы №28</div>' +
    '<div class="card" style="padding:18px">' +
      '<label class="lbl" style="font-size:11px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:var(--text3)">Логин</label>' +
      '<input class="field" id="lgLogin" autocapitalize="none" autocomplete="username" placeholder="Логин">' +
      '<label class="lbl" style="display:block;margin-top:12px;font-size:11px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:var(--text3)">Пароль</label>' +
      '<input class="field" id="lgPass" type="password" autocomplete="current-password" placeholder="Пароль">' +
      '<button class="btn" id="lgBtn" style="margin-top:16px">Войти</button>' +
      '<div class="login-error" id="lgErr"></div>' +
    '</div>' +
    '<div class="muted" style="text-align:center;margin-top:14px">Данные берутся с сайта журнала через прокси</div>';

  const doLogin = async () => {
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
      Prefs.set('diary_login', login);
      Prefs.set('diary_password', pass);
      Prefs.setStudentId(res.studentId);
      Prefs.set('diary_user_id', String(res.userId));
      if (!Prefs.uchYear()) Prefs.setUchYear(schoolYearNow());
      S.user = { fio: res.fio, uchName: '' };
      showApp();
      // Профиль и год уточняем в фоне, чтобы не задерживать вход.
      Diary.getUserData().then((u) => { S.user = u; if (S.route.screen === 'settings') render(); }).catch(() => {});
      Diary.getUchYear().then((y) => Prefs.setUchYear(y)).catch(() => {});
    } catch (e) {
      err.textContent = e.message || 'Не удалось войти';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Войти';
    }
  };
  $('lgBtn').onclick = doLogin;
  $('lgPass').addEventListener('keydown', (e) => { if (e.key === 'Enter') doLogin(); });
}

function logout() {
  ['diary_login', 'diary_password', 'diary_student_id', 'diary_uch_year', 'diary_user_id', 'diary_class_id', 'diary_class_key']
    .forEach(Prefs.del);
  S.subjects = null; S.schedule = null; S.diary.clear(); S.user = null;
  showLogin();
}

function showApp() {
  $('login').hidden = true;
  $('app').hidden = false;
  S.route = { screen: 'dairy', tab: 'dairy' };
  S.weekOffset = 0;
  render();
  // Расписание грузим в фоне, чтобы вкладка открывалась мгновенно.
  setTimeout(() => { loadSchedule(false).catch(() => {}); }, 700);
}

async function boot() {
  applyTheme();
  const started = Date.now();
  const splash = $('splash');
  const hideSplash = () => {
    const left = Math.max(0, 1000 - (Date.now() - started));
    setTimeout(() => {
      splash.classList.add('out');
      setTimeout(() => splash.remove(), 420);
    }, left);
  };

  const line = $('splashLine');
  if (line) {
    const lines = ['Дневник', 'Оценки', 'Расписание', 'Цели', 'События'];
    let i = 0;
    setInterval(() => {
      if (!document.getElementById('splashLine')) return;
      line.textContent = lines[i++ % lines.length];
      line.classList.remove('in');
      void line.offsetWidth;
      line.classList.add('in');
    }, 240);
  }

  const login = Prefs.login();
  const pass = Prefs.password();
  if (!login || !pass) { hideSplash(); showLogin(); return; }

  // Сессия восстанавливается локально, экран показываем сразу —
  // сетевые данные догружаются под скелетонами.
  await Diary.restoreSession(login, pass);
  showApp();
  hideSplash();

  if (!Prefs.uchYear()) Prefs.setUchYear(schoolYearNow());
  Diary.getUchYear().then((y) => Prefs.setUchYear(y)).catch(() => {});
  Diary.getUserData().then((u) => {
    S.user = u;
    if (S.route.screen === 'settings') render();
  }).catch(() => {});
}

window.LT28 = {
  state: S, go, render, showApp, showLogin,
  setUser: (u) => { S.user = u; },
};

boot();
})();
