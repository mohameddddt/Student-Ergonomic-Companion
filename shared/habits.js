/*
 * Habit tracking and personalised tips, shared by the website and the app.
 *
 * Both surfaces read and write the same localStorage record, so on one device
 * the website and the app show the same habits, desk-check result and
 * audience. Nothing leaves the device.
 */
(function () {
  'use strict';

  var KEY = 'sec.shared.v1';

  var HABITS = [
    { id: 'screen', icon: 'monitor' },
    { id: 'breaks', icon: 'coach' },
    { id: 'stretch', icon: 'stretch' },
    { id: 'eyes', icon: 'eye' },
    { id: 'desk', icon: 'desk' },
    { id: 'water', icon: 'water' },
    { id: 'sleep', icon: 'moon' }
  ];

  // ---------------------------------------------------------------- store
  function empty() { return { habits: {}, desk: null, audience: null }; }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return empty();
      var d = JSON.parse(raw);
      return { habits: d.habits || {}, desk: d.desk || null, audience: d.audience || null };
    } catch (e) {
      return empty();
    }
  }

  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* private mode: memory only */ }
  }

  function update(fn) {
    var d = load();
    fn(d);
    save(d);
    return d;
  }

  // ---------------------------------------------------------------- dates
  function dayKey(date) {
    var d = date ? new Date(date) : new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function daysBack(n) {
    var out = [];
    for (var i = n - 1; i >= 0; i--) { var d = new Date(); d.setDate(d.getDate() - i); out.push(dayKey(d)); }
    return out;
  }

  // --------------------------------------------------------------- habits
  function isDone(d, day, id) { return (d.habits[day] || []).indexOf(id) >= 0; }

  function setDone(d, day, id, done) {
    var list = (d.habits[day] || []).filter(function (x) { return x !== id; });
    if (done) list.push(id);
    d.habits[day] = list;
  }

  function toggle(id, day) {
    var k = day || dayKey();
    var now;
    update(function (d) { now = !isDone(d, k, id); setDone(d, k, id, now); });
    return now;
  }

  // Called by timers and routines: ticks a habit for today, never unticks it.
  function mark(id) { update(function (d) { setDone(d, dayKey(), id, true); }); }

  function doneToday(d) { return (d.habits[dayKey()] || []).length; }

  function last7(d, id) { return daysBack(7).map(function (k) { return isDone(d, k, id); }); }

  function streakOf(test) {
    var count = 0;
    var date = new Date();
    if (!test(dayKey(date))) date.setDate(date.getDate() - 1);
    while (test(dayKey(date))) { count++; date.setDate(date.getDate() - 1); }
    return count;
  }
  // A "good day" means at least 4 of the 7 habits.
  function dayStreak(d) { return streakOf(function (k) { return (d.habits[k] || []).length >= 4; }); }
  function habitStreak(d, id) { return streakOf(function (k) { return isDone(d, k, id); }); }

  // Days tracked in the last week (since the first logged day), so a new
  // user is not told they "missed" days before they started.
  function trackedDays(d) {
    var keys = Object.keys(d.habits).filter(function (k) { return d.habits[k].length; }).sort();
    if (!keys.length) return [];
    return daysBack(7).filter(function (k) { return k >= keys[0]; });
  }

  // ----------------------------------------------------------------- tips
  var DESK_TIP = { distance: 'arm_length', height: 'screen_books', light: 'light_side', glare: 'light_side', chair: 'chair_towel',
    place: 'desk_not_bed', feet: 'feet_support', elbows: 'elbows_keyboard', keyboard: 'external_keyboard', shoulders: 'chair_towel' };
  var HABIT_TIP = { screen: 'screen_books', breaks: 'break_timer', stretch: 'move_breaks', eyes: 'eyes_202020', desk: 'desk_not_bed', water: 'water_bottle', sleep: 'sleep_routine' };
  var RISK_TIP = { back_pain_score: 'chair_towel', neck_strain_score: 'screen_books', headache_score: 'stress_breathing', wrist_pain_score: 'external_mouse',
    eye_strain_score: 'eyes_202020', finger_numbness_score: 'external_mouse', overall_discomfort_score: 'move_breaks' };
  var AUDIENCE_TIPS = { middle: ['backpack', 'short_sessions'], high: ['backpack', 'short_sessions'], uni: ['library_chair'] };
  var ALL_TIPS = ['screen_books', 'arm_length', 'eyes_202020', 'move_breaks', 'chair_towel', 'light_side', 'phone_eye_level', 'feet_support',
    'external_mouse', 'water_bottle', 'break_timer', 'desk_not_bed', 'elbows_keyboard', 'sleep_routine', 'stress_breathing'];

  /*
   * Ranks tips for this student. Each tip says why it was chosen, so the
   * advice is explainable (heuristic H10 / recognition over recall).
   *   opts.risk  top-risk target from the app's check-in (optional)
   *   opts.limit number of tips (default 3)
   */
  function personalTips(opts) {
    opts = opts || {};
    var d = opts.data || load();
    var limit = opts.limit || 3;
    // Candidates by source, best first. Each source is capped on a first
    // pass so one weak area (e.g. many desk problems) cannot hide the others.
    var sources = { desk: [], habit: [], risk: [], audience: [], general: [] };
    var CAP = { desk: 2, habit: 2, risk: 1, audience: 1, general: limit };

    // 1. Problems found by the desk check (worst first).
    if (d.desk && d.desk.items) {
      ['bad', 'warn'].forEach(function (level) {
        Object.keys(d.desk.items).forEach(function (item) {
          if (d.desk.items[item].status === level && DESK_TIP[item]) sources.desk.push({ id: DESK_TIP[item], why: 'desk' });
        });
      });
    }
    // 2. Habits missed on most tracked days.
    var tracked = trackedDays(d);
    if (tracked.length >= 3) {
      HABITS.map(function (h) {
        var missed = tracked.filter(function (k) { return !isDone(d, k, h.id); }).length;
        return { id: h.id, missed: missed };
      }).filter(function (x) { return x.missed / tracked.length >= 0.5; })
        .sort(function (a, b) { return b.missed - a.missed; })
        .forEach(function (x) { sources.habit.push({ id: HABIT_TIP[x.id], why: 'habit', vars: { n: x.missed } }); });
    }
    // 3. The app check-in's top risk.
    if (opts.risk && RISK_TIP[opts.risk]) sources.risk.push({ id: RISK_TIP[opts.risk], why: 'risk' });
    // 4. Audience-specific advice.
    var aud = d.audience;
    if (aud && AUDIENCE_TIPS[aud]) AUDIENCE_TIPS[aud].forEach(function (id) { sources.audience.push({ id: id, why: aud === 'uni' ? 'uni' : 'school' }); });
    // 5. General tips, rotated by day so the list never feels stale.
    var start = new Date().getDate() % ALL_TIPS.length;
    for (var i = 0; i < ALL_TIPS.length; i++) sources.general.push({ id: ALL_TIPS[(start + i) % ALL_TIPS.length], why: 'general' });

    var out = [];
    var seen = {};
    function take(c) {
      if (out.length >= limit || seen[c.id]) return false;
      seen[c.id] = true;
      out.push({ id: c.id, why: c.why, vars: c.vars || {} });
      return true;
    }
    // First pass, round-robin: one tip from each source in turn (up to its
    // cap), so the list mixes desk, habit, risk and school-level advice.
    var ORDER = ['desk', 'habit', 'risk', 'audience', 'general'];
    var pos = { desk: 0, habit: 0, risk: 0, audience: 0, general: 0 };
    var count = { desk: 0, habit: 0, risk: 0, audience: 0, general: 0 };
    var progress = true;
    while (out.length < limit && progress) {
      progress = false;
      ORDER.slice(0, 4).forEach(function (src) {
        if (count[src] >= CAP[src]) return;
        while (pos[src] < sources[src].length) {
          if (take(sources[src][pos[src]++])) { count[src]++; progress = true; break; }
        }
      });
    }
    // Second pass: fill any free slots with the remaining personal tips.
    ORDER.forEach(function (src) { sources[src].forEach(take); });
    return out;
  }

  window.ErgoHabits = {
    KEY: KEY,
    HABITS: HABITS,
    load: load,
    save: save,
    update: update,
    dayKey: dayKey,
    daysBack: daysBack,
    isDone: isDone,
    toggle: toggle,
    mark: mark,
    doneToday: doneToday,
    last7: last7,
    dayStreak: dayStreak,
    habitStreak: habitStreak,
    personalTips: personalTips
  };
})();
