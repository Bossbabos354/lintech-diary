/* ЛинТех 28 — состояние, настройки и вычисления.
   Повторяет Prefs, GoalMath и кэши Android-приложения. */
(function () {
  'use strict';

  const KEYS = {
    login: 'diary_login',
    password: 'diary_password',
    studentId: 'diary_student_id',
    uchYear: 'diary_uch_year',
    classId: 'diary_class_id',
    classKey: 'diary_class_key',
    className: 'lt_class_name',
    theme: 'diary_theme',
    background: 'lt_bg',
    icon: 'lt_icon',
    goals: 'diary_goals',
    hw: 'diary_hw',
    notifs: 'lt_notifs',
    seenMarks: 'lt_seen_marks',
    notifOn: 'lt_notif_on',
    quietFrom: 'lt_quiet_from',
    quietTo: 'lt_quiet_to',
    digest: 'lt_digest',
    marksCache: 'lt_marks_cache',
    diaryCache: 'lt_diary_cache',
    scheduleCache: 'lt_schedule_cache_v3',
    comments: 'lt_mark_comments',
    haptics: 'lt_haptics',
    hiddenSubjects: 'lt_hidden_subjects',
    favSubjects: 'lt_fav_subjects',
    reminder: 'lt_reminder',
    lastReminder: 'lt_last_reminder',
    hwTomorrow: 'lt_hw_tomorrow',
    hwAuto: 'lt_hw_auto',
    hwIntro: 'lt_hw_intro_seen',
    pwaDismissed: 'lt_pwa_dismissed_at',
    pwaInstalled: 'lt_pwa_installed',
    newYear: 'lt_new_year',
  };

  const Store = {
    KEYS,

    get(key, fallback) {
      try {
        const v = localStorage.getItem(key);
        return v == null ? fallback : v;
      } catch (e) { return fallback; }
    },
    set(key, value) { try { localStorage.setItem(key, String(value)); } catch (e) {} },
    del(key) { try { localStorage.removeItem(key); } catch (e) {} },

    getJson(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) { return fallback; }
    },
    setJson(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} },

    // ---- аккаунт ----
    login: () => Store.get(KEYS.login, ''),
    password: () => Store.get(KEYS.password, ''),
    studentId: () => Number(Store.get(KEYS.studentId, -1)),
    setStudentId: (v) => Store.set(KEYS.studentId, v),
    uchYear: () => Number(Store.get(KEYS.uchYear, 0)),
    setUchYear: (v) => Store.set(KEYS.uchYear, v),
    classId: () => Number(Store.get(KEYS.classId, -1)),
    setClassId: (v) => Store.set(KEYS.classId, v),
    className: () => Store.get(KEYS.className, ''),

    clearAccount() {
      [KEYS.login, KEYS.password, KEYS.studentId, KEYS.uchYear, KEYS.classId,
        KEYS.classKey, KEYS.className].forEach(Store.del);
    },

    // ---- тема и оформление ----
    themeRaw: () => Store.get(KEYS.theme, 'system'),
    setTheme: (t) => Store.set(KEYS.theme, t),
    background: () => Store.get(KEYS.background, 'auto'),
    setBackground: (v) => Store.set(KEYS.background, v),
    icon: () => Store.get(KEYS.icon, 'new'),
    setIcon: (v) => Store.set(KEYS.icon, v),

    // ---- цели ----
    goals: () => {
      const list = Store.getJson(KEYS.goals, []);
      return Array.isArray(list) ? list : [];
    },
    saveGoals: (list) => Store.setJson(KEYS.goals, list),
    findGoal: (subjectId, periodKey) =>
      Store.goals().find((g) => g.subjectId === subjectId && g.periodKey === periodKey) || null,
    upsertGoal(goal) {
      const list = Store.goals().filter((g) => !(g.subjectId === goal.subjectId && g.periodKey === goal.periodKey));
      list.push(goal);
      Store.saveGoals(list);
    },
    removeGoal(subjectId, periodKey) {
      Store.saveGoals(Store.goals().filter((g) => !(g.subjectId === subjectId && g.periodKey === periodKey)));
    },

    // ---- домашка ----
    hwKey(entry) {
      return dateKey(entry.date) + '_' + entry.lessonNumber + '_' + entry.subjectId;
    },
    hwDone() { return Store.getJson(KEYS.hw, {}); },
    isHwDone(entry) { return !!Store.hwDone()[Store.hwKey(entry)]; },
    toggleHw(entry) {
      const all = Store.hwDone();
      const key = Store.hwKey(entry);
      if (all[key]) delete all[key]; else all[key] = 1;
      Store.setJson(KEYS.hw, all);
    },

    // ---- домашка на завтра ----
    hwTomorrow: () => Store.getJson(KEYS.hwTomorrow, null),
    setHwTomorrow: (data) => {
      if (data) Store.setJson(KEYS.hwTomorrow, data);
      else Store.del(KEYS.hwTomorrow);
    },
    hwAuto: () => Store.get(KEYS.hwAuto, '0') === '1',
    setHwAuto: (v) => Store.set(KEYS.hwAuto, v ? '1' : '0'),
    hwIntroSeen: () => Store.get(KEYS.hwIntro, '0') === '1',
    setHwIntroSeen: () => Store.set(KEYS.hwIntro, '1'),

    // ---- установка PWA ----
    pwaDismissedAt: () => Number(Store.get(KEYS.pwaDismissed, '0')) || 0,
    setPwaDismissed: () => Store.set(KEYS.pwaDismissed, Date.now()),
    pwaInstalled: () => Store.get(KEYS.pwaInstalled, '0') === '1',
    setPwaInstalled: () => Store.set(KEYS.pwaInstalled, '1'),

    // ---- новогоднее оформление ----
    newYearOn: () => Store.get(KEYS.newYear, '1') === '1',
    setNewYear: (v) => Store.set(KEYS.newYear, v ? '1' : '0'),

    // ---- комментарии к оценкам ----
    comments() { return Store.getJson(KEYS.comments, {}); },
    commentFor(subjectId, lessonId) {
      return Store.comments()[subjectId + '|' + lessonId] || '';
    },
    setComment(subjectId, lessonId, text) {
      const all = Store.comments();
      const key = subjectId + '|' + lessonId;
      if (text) all[key] = text; else delete all[key];
      Store.setJson(KEYS.comments, all);
    },

    // ---- тактильная отдача и предметы ----
    hapticsOn: () => Store.get(KEYS.haptics, '1') === '1',
    setHaptics: (v) => Store.set(KEYS.haptics, v ? '1' : '0'),
    hiddenSubjects: () => {
      const a = Store.getJson(KEYS.hiddenSubjects, []);
      return Array.isArray(a) ? a.map(String) : [];
    },
    isSubjectHidden: (id) => Store.hiddenSubjects().indexOf(String(id)) >= 0,
    toggleSubjectHidden(id) {
      const key = String(id);
      const list = Store.hiddenSubjects().filter((x) => x !== key);
      if (list.length === Store.hiddenSubjects().length) list.push(key);
      Store.setJson(KEYS.hiddenSubjects, list);
    },
    favSubjects: () => {
      const a = Store.getJson(KEYS.favSubjects, []);
      return Array.isArray(a) ? a.map(String) : [];
    },
    isSubjectFav: (id) => Store.favSubjects().indexOf(String(id)) >= 0,
    toggleSubjectFav(id) {
      const key = String(id);
      const list = Store.favSubjects().filter((x) => x !== key);
      if (list.length === Store.favSubjects().length) list.push(key);
      Store.setJson(KEYS.favSubjects, list);
    },
    reminderTime: () => Store.get(KEYS.reminder, '19:00'),
    setReminderTime: (v) => Store.set(KEYS.reminder, v),

    // ---- уведомления ----
    notifOn: () => Store.get(KEYS.notifOn, '1') === '1',
    notifs: () => {
      const a = Store.getJson(KEYS.notifs, []);
      return Array.isArray(a) ? a : [];
    },
    saveNotifs: (list) => Store.setJson(KEYS.notifs, list.slice(0, 120)),
    unreadNotifs: () => Store.notifs().filter((n) => !n.read).length,
  };

  // ---------------- даты ----------------
  const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3));
  const DAYS_FULL = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
  const DAYS_TITLE = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
  const DAYS_SHORT = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

  function dateKey(d) {
    const x = new Date(d);
    return x.getFullYear() + '-' + (x.getMonth() + 1) + '-' + x.getDate();
  }
  function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
  function mondayOf(d) {
    const x = startOfDay(d);
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return x;
  }
  function shortDate(d) {
    const x = new Date(d);
    return x.getDate() + ' ' + MONTHS_SHORT[x.getMonth()];
  }
  function fullDate(d) {
    const x = new Date(d);
    return DAYS_TITLE[x.getDay()] + ', ' + x.getDate() + ' ' + MONTHS[x.getMonth()];
  }
  function schoolYearNow() {
    const n = new Date();
    return n.getMonth() >= 8 ? n.getFullYear() : n.getFullYear() - 1;
  }
  function sameDay(a, b) { return dateKey(a) === dateKey(b); }

  // ---------------- вычисления оценок ----------------
  function weightOf(m) {
    const w = Number(m && m.weight);
    return w > 0 ? w : 1;
  }
  function weightedAverage(list) {
    let sum = 0;
    let total = 0;
    (list || []).forEach((m) => {
      const n = parseInt(m.mark, 10);
      if (isNaN(n)) return;
      const w = weightOf(m);
      sum += n * w;
      total += w;
    });
    return total ? sum / total : null;
  }
  function average(nums) {
    const ok = (nums || []).filter((n) => typeof n === 'number' && !isNaN(n));
    return ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null;
  }
  function threshold(target) {
    return target === 5 ? 4.5 : target === 4 ? 3.5 : target === 3 ? 2.5 : 1.5;
  }
  function needed(lessons, target, allowed) {
    if (!allowed || !allowed.length) return null;
    const t = threshold(target);
    let sum = 0;
    let total = 0;
    (lessons || []).forEach((m) => {
      const n = parseInt(m.mark, 10);
      if (isNaN(n)) return;
      const w = weightOf(m);
      sum += n * w;
      total += w;
    });
    if (total > 0 && sum / total >= t) return 0;
    if (total === 0 && t <= 0) return 0;
    const best = Math.max.apply(null, allowed);
    if (best < t) return null;
    return Math.max(1, Math.ceil((t * total - sum) / (best - t)));
  }
  function plural(n, one, few, many) {
    const a = Math.abs(n) % 100;
    const b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b > 1 && b < 5) return few;
    if (b === 1) return one;
    return many;
  }

  // нормализация текста для поиска
  function normText(v) {
    return String(v == null ? '' : v)
      .toLowerCase()
      .replace(/[\u00a0\u2007\u202f]/g, ' ')
      .replace(/\u00ad/g, '')
      .replace(/ё/g, 'е')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  }

  window.Store = Store;
  window.U = {
    MONTHS, MONTHS_SHORT, DAYS_FULL, DAYS_TITLE, DAYS_SHORT,
    dateKey, startOfDay, mondayOf, shortDate, fullDate, schoolYearNow, sameDay,
    weightOf, weightedAverage, average, threshold, needed, plural, normText,
  };
})();
