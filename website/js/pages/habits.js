/*
 * Habits page: daily habit checklist with a 7-day grid, a focus timer that
 * turns into a stretch break, and personalised tips.
 */
(function () {
  'use strict';

  var S = window.Site, H = window.ErgoHabits;
  var t = S.t, esc = S.esc, icon = S.icon;
  var TIMER_KEY = 'sec.web.timer';
  var BREAK = { 25: 5, 50: 10 };
  var C = 2 * Math.PI * 90;

  function $(id) { return document.getElementById(id); }

  // ------------------------------------------------------------ habits
  function renderHabits() {
    var d = H.load();
    var today = H.dayKey();
    $('habit-list').innerHTML = H.HABITS.map(function (h) {
      var done = H.isDone(d, today, h.id);
      var streak = H.habitStreak(d, h.id);
      return '<li><button type="button" class="habit" data-habit="' + h.id + '" aria-pressed="' + done + '">' +
        '<span class="box" aria-hidden="true">' + icon('check', 'icon-sm') + '</span>' +
        '<span class="hicon" aria-hidden="true">' + icon(h.icon, 'icon-sm') + '</span>' +
        '<span>' + esc(t('hb.' + h.id + '.t')) + '</span>' +
        (streak > 1 ? '<span class="streak">' + icon('flame', 'icon-sm') + ' ' + esc(t('hb.streak', { n: streak })) + '</span>' : '') +
        '</button></li>';
    }).join('');
    var n = H.doneToday(d);
    var ds = H.dayStreak(d);
    $('today-count').textContent = t('hb.done', { n: n, total: H.HABITS.length }) + (ds > 0 ? ' · ' + t('hb.streak', { n: ds }) : '');
    $('habit-auto').textContent = t('hb.auto');
    renderWeek(d);
  }

  function renderWeek(d) {
    var days = H.daysBack(7);
    var lang = S.lang();
    var head = '<caption class="sr-only">' + esc(t('hab.weekCaption')) + '</caption><thead><tr><th scope="col"><span class="sr-only">' + esc(t('hab.habit')) + '</span></th>' + days.map(function (k) {
      var date = new Date(k + 'T12:00:00');
      return '<th scope="col"><abbr title="' + esc(date.toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long' })) + '">' + esc(date.toLocaleDateString(lang, { weekday: 'narrow' })) + '</abbr></th>';
    }).join('') + '</tr></thead>';
    var body = '<tbody>' + H.HABITS.map(function (h) {
      return '<tr><th scope="row">' + esc(t('hb.' + h.id + '.t')) + '</th>' + days.map(function (k) {
        var on = H.isDone(d, k, h.id);
        return '<td><span class="cell' + (on ? ' on' : '') + '">' + (on ? icon('check', 'icon-sm') : '') + '<span class="sr-only">' + esc(on ? t('hab.done') : t('hab.notDone')) + '</span></span></td>';
      }).join('') + '</tr>';
    }).join('') + '</tbody>';
    $('week').innerHTML = head + body;
  }

  // ------------------------------------------------------------- timer
  function loadTimer() {
    try { return JSON.parse(localStorage.getItem(TIMER_KEY)) || null; } catch (e) { return null; }
  }
  function saveTimer() { try { localStorage.setItem(TIMER_KEY, JSON.stringify(timer)); } catch (e) { /* ignore */ } }
  var timer = loadTimer() || { phase: 'focus', running: false, focusMin: 25, total: 25 * 60000, remaining: 25 * 60000, endAt: 0 };

  function remaining() { return timer.running ? Math.max(0, timer.endAt - Date.now()) : timer.remaining; }
  function fmt(ms) { var s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

  function renderTimer() {
    $('presets').innerHTML = [25, 50].map(function (m) {
      return '<button type="button" data-preset="' + m + '" aria-pressed="' + (timer.focusMin === m) + '"' + (timer.running ? ' disabled' : '') + '>' + esc(t('hab.preset', { f: m, b: BREAK[m] })) + '</button>';
    }).join('');
    $('timer-phase').textContent = timer.phase === 'break' ? t('hab.breakPhase') : t('hab.focusPhase');
    var started = timer.remaining < timer.total || timer.running;
    $('timer-controls').innerHTML =
      (timer.running
        ? '<button type="button" class="btn btn-primary" id="t-pause">' + icon('pause', 'icon-sm') + esc(t('pl.pause')) + '</button>'
        : '<button type="button" class="btn btn-primary" id="t-start">' + icon('play', 'icon-sm') + esc(started ? t('pl.resume') : timer.phase === 'break' ? t('hab.startBreak') : t('hab.start')) + '</button>') +
      '<button type="button" class="btn btn-secondary" id="t-reset">' + icon('reset', 'icon-sm') + esc(t('hab.timerReset')) + '</button>' +
      (timer.phase === 'break' ? '<a class="btn btn-secondary" href="stretches.html?routine=desk_break">' + icon('stretch', 'icon-sm') + esc(t('hab.doBreak')) + '</a>' : '');
    tickTimer();
  }

  function tickTimer() {
    if (timer.running && Date.now() >= timer.endAt) { phaseEnd(); return; }
    $('timer-clock').textContent = fmt(remaining());
    $('timer-bar').setAttribute('stroke-dashoffset', String(C * (1 - remaining() / timer.total)));
  }

  function phaseEnd() {
    S.beep();
    if (timer.phase === 'focus') {
      H.mark('breaks');
      var b = (BREAK[timer.focusMin] || 5) * 60000;
      timer = { phase: 'break', running: true, focusMin: timer.focusMin, total: b, remaining: b, endAt: Date.now() + b };
      notify(t('hab.breakTitle'), t('hab.breakBody'));
      renderHabits();
    } else {
      timer = { phase: 'focus', running: false, focusMin: timer.focusMin, total: timer.focusMin * 60000, remaining: timer.focusMin * 60000, endAt: 0 };
      notify(t('hab.breakOverTitle'), t('hab.breakOverBody'));
    }
    saveTimer();
    renderTimer();
  }

  function notify(title, body) {
    S.toast(title + ' ' + body);
    S.announce(title + ' ' + body);
    S.speak(title + ' ' + body, true);
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification(title, { body: body, icon: 'assets/favicon.png', tag: 'sec-break' }); } catch (e) { /* not allowed */ }
    }
  }

  function onTimerClick(e) {
    var id = e.target.closest('button') && e.target.closest('button').id;
    var preset = e.target.closest('[data-preset]');
    if (preset) {
      var m = Number(preset.getAttribute('data-preset'));
      timer = { phase: 'focus', running: false, focusMin: m, total: m * 60000, remaining: m * 60000, endAt: 0 };
      saveTimer(); renderTimer();
      var nb = document.querySelector('[data-preset="' + m + '"]'); if (nb) nb.focus();
      return;
    }
    if (id === 't-start') {
      timer.running = true; timer.endAt = Date.now() + timer.remaining;
      saveTimer(); renderTimer(); $('t-pause').focus();
      S.announce(t('hab.started', { time: fmt(timer.remaining) }));
    } else if (id === 't-pause') {
      timer.remaining = remaining(); timer.running = false;
      saveTimer(); renderTimer(); $('t-start').focus();
    } else if (id === 't-reset') {
      timer = { phase: 'focus', running: false, focusMin: timer.focusMin, total: timer.focusMin * 60000, remaining: timer.focusMin * 60000, endAt: 0 };
      saveTimer(); renderTimer(); $('t-reset').focus();
    }
  }

  // -------------------------------------------------------------- tips
  // Each tip gets a topic icon, and its reason a small labelled badge.
  var TIP_ICON = { screen_books: 'monitor', arm_length: 'ruler', eyes_202020: 'eye', move_breaks: 'stretch', chair_towel: 'chair', light_side: 'sun',
    phone_eye_level: 'phone', feet_support: 'feet', external_mouse: 'hand', external_keyboard: 'keyboard', water_bottle: 'water', break_timer: 'bell',
    desk_not_bed: 'bed', elbows_keyboard: 'elbow', sleep_routine: 'moon', stress_breathing: 'heart', backpack: 'book', short_sessions: 'calendar', library_chair: 'grad' };
  var WHY_ICON = { desk: 'scan', habit: 'calendar', risk: 'warn', school: 'grad', uni: 'grad', general: 'sparkle' };
  function renderTips() {
    var d = H.load();
    $('audience').innerHTML = ['middle', 'high', 'uni'].map(function (a) {
      return '<label class="choice"><input type="radio" name="audience" value="' + a + '"' + (d.audience === a ? ' checked' : '') + '><span class="dot" aria-hidden="true"></span>' + esc(t('aud.' + a)) + '</label>';
    }).join('');
    var tips = H.personalTips({ data: d, limit: 4 });
    $('tip-list').innerHTML = tips.map(function (tp) {
      return '<li class="tip"><div class="tip-top"><span class="tip-ic">' + icon(TIP_ICON[tp.id] || 'sparkle') + '</span>' +
        '<span class="why why-' + tp.why + '">' + icon(WHY_ICON[tp.why] || 'sparkle', 'icon-sm') + esc(t('why.' + tp.why, tp.vars)) + '</span></div>' +
        '<h3>' + esc(t('tip.' + tp.id + '.t')) + '</h3><p>' + esc(t('tip.' + tp.id + '.b')) + '</p></li>';
    }).join('');
    $('tip-note').innerHTML = d.desk ? '' : '<div class="notice" style="margin-top:1rem">' + icon('scan') + '<p>' + esc(t('hab.noDesk')) + ' <a href="desk-check.html">' + esc(t('home.cta')) + '</a></p></div>';
  }

  // ------------------------------------------------------------ wiring
  document.addEventListener('click', function (e) {
    var hb = e.target.closest('[data-habit]');
    if (hb) {
      var id = hb.getAttribute('data-habit');
      var now = H.toggle(id);
      renderHabits(); renderTips();
      var nb = document.querySelector('[data-habit="' + id + '"]'); if (nb) nb.focus();
      S.announce(t('hb.' + id + '.t') + ': ' + (now ? t('hab.done') : t('hab.notDone')));
    }
  });
  $('timer-controls').addEventListener('click', onTimerClick);
  $('presets').addEventListener('click', onTimerClick);
  $('audience').addEventListener('change', function (e) {
    H.update(function (d) { d.audience = e.target.value; });
    renderTips();
    var nb = document.querySelector('input[name="audience"][value="' + e.target.value + '"]'); if (nb) nb.focus();
  });
  $('notify-btn').addEventListener('click', function () {
    if (!('Notification' in window)) { S.toast(t('hab.notifyNo')); return; }
    Notification.requestPermission().then(function (p) { S.toast(p === 'granted' ? t('hab.notifyYes') : t('hab.notifyNo')); });
  });
  $('reset-habits').addEventListener('click', function () {
    if (!window.confirm(t('hab.resetConfirm'))) return;
    H.update(function (d) { d.habits = {}; });
    renderHabits(); renderTips();
    S.announce(t('hab.resetDone'));
  });
  setInterval(tickTimer, 1000);
  S.onLang(function () { renderHabits(); renderTimer(); renderTips(); });
})();
