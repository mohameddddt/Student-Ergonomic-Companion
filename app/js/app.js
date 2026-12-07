/*
 * Student Ergonomic Companion (app): a dependency-free single-page app.
 * Screens are plain functions that return HTML; a hash router renders them
 * into #screen (#/name or #/name/param). Clicks go through one delegated
 * listener using data-action attributes. Everything is stored on the device.
 */
(function () {
  'use strict';

  var I18N = window.SECAppI18n;
  var SHARED = window.ErgoContent;
  var M = window.ErgoModel;
  var H = window.ErgoHabits;
  var X = window.ErgoStretches;
  var D = window.ErgoDesk;
  var P = window.ErgoPosture;
  var iconSvg = window.ErgoIcons.svg;
  var STORE_KEY = 'sec.app.v1';
  var DIAG_FOV = 78; // typical phone front camera, diagonal degrees

  var navLang = (navigator.language || 'en').slice(0, 2);
  var DEFAULT_SETTINGS = {
    lang: navLang === 'fr' || navLang === 'ar' ? navLang : 'en',
    scale: 100, theme: 'system', contrast: false, cvd: false, font: false, motion: false,
    voice: false, haptics: true, focusMin: 25
  };

  var state = loadState();
  var ui = { obStep: 0, wiz: null, chat: [], scanMode: 'posture', desk: freshDesk(), player: null, routineId: null };
  var screenEl, liveEl, tabbarEl;
  var scanner = null;

  function freshDesk() { return { step: 'intro', cam: null, live: null, answers: {}, report: null }; }

  // ---------------------------------------------------------------- storage
  function loadState() {
    var fresh = { settings: Object.assign({}, DEFAULT_SETTINGS), onboarded: false, profile: Object.assign({}, M.DEFAULT_PROFILE), history: [], breaks: [], postureUsed: false, timer: null };
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return fresh;
      var saved = JSON.parse(raw);
      saved.settings = Object.assign({}, DEFAULT_SETTINGS, saved.settings);
      saved.profile = Object.assign({}, M.DEFAULT_PROFILE, saved.profile);
      return Object.assign(fresh, saved);
    } catch (e) {
      return fresh;
    }
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* private mode: keep in memory */ }
  }

  // ------------------------------------------------------------------- i18n
  function lookup(lang, key) {
    if (I18N[lang] && I18N[lang][key] !== undefined) return I18N[lang][key];
    if (SHARED[lang] && SHARED[lang][key] !== undefined) return SHARED[lang][key];
    return undefined;
  }
  function t(key, vars) {
    var s = lookup(state.settings.lang, key);
    if (s === undefined) s = lookup('en', key);
    if (s === undefined) s = key;
    if (typeof s === 'string' && vars) s = s.replace(/\{\{(\w+)\}\}/g, function (_, k) { return vars[k] !== undefined ? vars[k] : ''; });
    return s;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function icon(name, cls) { return iconSvg(name, cls); }

  var SEV_ICON = { low: 'ok', moderate: 'info', high: 'warn', very_high: 'stop' };
  function sevChip(sev) { return '<span class="sev sev-' + sev + '">' + icon(SEV_ICON[sev], 'icon-sm') + esc(t('sev.' + sev)) + '</span>'; }
  var STATUS_ICON = { ok: 'ok', warn: 'warn', bad: 'stop', na: 'minusCircle' };
  function statusChip(st) { return '<span class="chip chip-' + st + '">' + icon(STATUS_ICON[st], 'icon-sm') + esc(t('status.' + st)) + '</span>'; }

  // ------------------------------------------------------- feedback helpers
  var SPEECH_LOCALE = { en: 'en-US', fr: 'fr-FR', ar: 'ar-DZ' };
  function speak(text, force) {
    if (!('speechSynthesis' in window)) return;
    if (!force && !state.settings.voice) return;
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = SPEECH_LOCALE[state.settings.lang];
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  }
  function stopSpeech() { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }
  function vibrate(pattern) { if (state.settings.haptics && navigator.vibrate) navigator.vibrate(pattern); }
  function announce(msg) {
    liveEl.textContent = '';
    setTimeout(function () { liveEl.textContent = msg; }, 60);
  }
  function toast(msg) {
    var old = document.querySelector('.toast');
    if (old) old.remove();
    var el = document.createElement('div');
    el.className = 'toast fade-in';
    el.setAttribute('role', 'status');
    el.textContent = msg;
    document.querySelector('.device').appendChild(el);
    setTimeout(function () { el.remove(); }, 3500);
  }
  function beep() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      var ctx = new Ctx();
      var o = ctx.createOscillator(); var g = ctx.createGain();
      o.frequency.value = 880; g.gain.value = 0.08;
      o.connect(g); g.connect(ctx.destination); o.start();
      setTimeout(function () { o.stop(); ctx.close(); }, 350);
    } catch (e) { /* audio not available */ }
  }

  // --------------------------------------------------------------- settings
  function applySettings() {
    var s = state.settings;
    var root = document.documentElement;
    var dark = s.theme === 'dark' || (s.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.lang = s.lang;
    root.dir = s.lang === 'ar' ? 'rtl' : 'ltr';
    root.style.setProperty('--scale', String(s.scale / 100));
    root.classList.toggle('dark', dark);
    root.classList.toggle('hc', s.contrast);
    root.classList.toggle('cvd', s.cvd);
    root.classList.toggle('readable', s.font);
    root.classList.toggle('reduce-motion', s.motion);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0b0f11' : '#f4f7f8');
  }

  // ------------------------------------------------------------------ dates
  function daysAgo(iso) {
    var a = new Date(); a.setHours(0, 0, 0, 0);
    var b = new Date(iso); b.setHours(0, 0, 0, 0);
    return Math.round((a - b) / 86400000);
  }
  function whenLabel(iso) {
    var n = daysAgo(iso);
    return n === 0 ? t('home.today') : n === 1 ? t('home.yesterday') : t('home.daysAgo', { n: n });
  }
  function breaksToday() {
    var k = H.dayKey();
    return state.breaks.filter(function (b) { return H.dayKey(b) === k; }).length;
  }
  function latest() { return state.history[state.history.length - 1] || null; }
  function scoreColor(v) { return v >= 70 ? 'var(--sev-low)' : v >= 45 ? 'var(--sev-moderate)' : 'var(--sev-high)'; }
  function ring(value, label, small, shown) {
    return '<div class="ring' + (small ? ' sm' : '') + '" style="--value:' + value + ';--color:' + scoreColor(value) + '" role="img" aria-label="' + esc(label + ': ' + (shown || value + ' ' + t('home.outOf'))) + '">' +
      '<div aria-hidden="true"><div class="value">' + (shown || value) + '</div>' + (small ? '' : '<div class="label">' + esc(label) + '</div>') + '</div></div>';
  }
  function topbar(title, backHref) {
    return '<div class="topbar">' +
      (backHref ? '<a class="icon-btn" href="' + backHref + '" aria-label="' + esc(t('common.back')) + '">' + icon('back', 'icon flip') + '</a>' : '') +
      '<h1 class="title" tabindex="-1">' + esc(title) + '</h1></div>';
  }

  // ============================================================== SCREENS
  var SCREENS = {};

  // ------------------------------------------------------------ onboarding
  SCREENS.welcome = function () {
    var step = ui.obStep;
    var arts = ['desk', 'shield', 'a11y'];
    var body = '';
    if (step === 2) {
      var s = state.settings;
      var aud = H.load().audience;
      body = '<div class="card stack" style="margin-top:1rem">' +
        '<fieldset class="options" style="gap:.5rem"><legend class="label" style="font-weight:700;margin-bottom:.5rem">' + esc(t('aud.q')) + '</legend>' + audienceRadios(aud) + '</fieldset>' +
        '<fieldset class="options" style="gap:.5rem;margin-top:1rem"><legend class="label" style="font-weight:700;margin-bottom:.5rem">' + esc(t('set.language')) + '</legend>' + langRadios() + '</fieldset>' +
        '<label for="ob-scale" style="font-weight:700;display:block;margin-top:1rem">' + esc(t('set.textSize')) + ' · <span data-scale-out>' + s.scale + '%</span></label>' +
        '<input id="ob-scale" type="range" min="100" max="150" step="10" value="' + s.scale + '" data-change="scale" aria-valuetext="' + s.scale + '%">' +
        switchRow('voice', t('set.voice'), t('set.voiceHint')) +
        switchRow('contrast', t('set.contrast'), t('set.contrastHint')) +
        '</div>';
    }
    return '<div class="onboarding fade-in">' +
      '<p class="eyebrow">' + esc(t('ob.step', { n: step + 1 })) + '</p>' +
      '<div class="art" aria-hidden="true" style="margin-top:.75rem">' + (step === 0 ? X.figure('overhead_reach') : icon(arts[step], 'icon')) + '</div>' +
      '<h1 class="title" tabindex="-1">' + esc(t('ob.s' + (step + 1) + '.title')) + '</h1>' +
      '<p class="subtitle">' + esc(t('ob.s' + (step + 1) + '.body')) + '</p>' + body +
      '<div class="spacer"></div>' +
      '<div class="dots" aria-hidden="true">' + [0, 1, 2].map(function (i) { return '<span class="' + (i === step ? 'on' : '') + '"></span>'; }).join('') + '</div>' +
      (step < 2
        ? '<button class="btn btn-primary btn-block" data-action="ob-next">' + esc(step === 0 ? t('ob.getStarted') : t('common.next')) + icon('next', 'icon flip') + '</button>' +
          '<button class="btn btn-ghost btn-block" data-action="ob-skip">' + esc(t('common.skip')) + '</button>'
        : '<button class="btn btn-primary btn-block" data-action="ob-finish">' + esc(t('ob.finish')) + '</button>' +
          '<button class="btn btn-ghost btn-block" data-action="ob-skip">' + esc(t('ob.later')) + '</button>') +
      '</div>';
  };

  // ------------------------------------------------------------------ home
  function tipCard(tip, withEyebrow) {
    var text = t('tip.' + tip.id + '.t') + '. ' + t('tip.' + tip.id + '.b');
    return '<div class="card tip-card">' + (withEyebrow ? '<p class="eyebrow row" style="gap:.375rem">' + icon('sparkle', 'icon-sm') + esc(t('home.tip')) + '</p>' : '') +
      '<h3 class="h3">' + esc(t('tip.' + tip.id + '.t')) + '</h3><p class="body">' + esc(t('tip.' + tip.id + '.b')) + '</p>' +
      '<p class="why">' + esc(t('why.' + tip.why, tip.vars)) + '</p>' +
      '<button class="btn btn-ghost" style="padding:0;min-height:2.75rem" data-action="speak" data-text="' + esc(text) + '">' + icon('volume', 'icon-sm') + esc(t('common.readAloud')) + '</button></div>';
  }

  SCREENS.home = function () {
    var h = new Date().getHours();
    var greet = h < 12 ? t('home.morning') : h < 18 ? t('home.afternoon') : t('home.evening');
    var last = latest();
    var shared = H.load();
    var out = '<p class="eyebrow">' + esc(new Date().toLocaleDateString(state.settings.lang, { weekday: 'long', day: 'numeric', month: 'long' })) + '</p>' +
      '<h1 class="title" tabindex="-1">' + esc(greet) + '</h1>';

    if (!last) {
      out += '<div class="card stack" style="margin-top:1rem"><h2 class="h2" style="margin:0">' + esc(t('home.empty.title')) + '</h2>' +
        '<p class="subtitle">' + esc(t('home.empty.body')) + '</p>' +
        '<a class="btn btn-primary btn-block" href="#/checkin">' + icon('checkin') + esc(t('home.empty.cta')) + '</a></div>';
    } else {
      out += '<div class="card" style="margin-top:1rem"><div class="row wrap">' + ring(last.ergo, t('home.score')) +
        '<div class="stack" style="min-width:0"><p class="small">' + esc(t('home.last', { when: whenLabel(last.date) })) + '</p>' +
        '<p class="eyebrow">' + esc(t('home.top')) + '</p><p style="font-weight:700">' + esc(t('tgt.' + last.top)) + '</p>' +
        sevChip(M.SEVERITIES[last.scores[last.top]]) + '</div></div>' +
        '<a class="btn btn-secondary btn-block" style="margin-top:1rem" href="#/results">' + esc(t('home.details')) + icon('next', 'icon-sm flip') + '</a></div>';
    }

    var done = H.doneToday(shared);
    var total = H.HABITS.length;
    out += '<a class="card row habit-summary" href="#/habits" style="margin-top:.75rem">' +
      ring(Math.round(done / total * 100), t('home.habits'), true, done + '/' + total) +
      '<span class="stack" style="flex:1;min-width:0"><strong>' + esc(t('home.habits')) + '</strong><span class="small">' + esc(t('home.habitsOpen')) + '</span></span>' + icon('next', 'icon-sm flip') + '</a>';

    if (state.timer && state.timer.running && state.timer.phase === 'focus') {
      out += '<a class="card row" href="#/coach" style="margin-top:.75rem;text-decoration:none;color:inherit">' + icon('coach') +
        '<span data-timer-text>' + esc(t('home.focus', { time: fmt(timerRemaining()) })) + '</span></a>';
    }

    out += '<h2 class="h2">' + esc(t('home.quick')) + '</h2><div class="grid-2">' +
      action('#/checkin', 'checkin', t('home.q.checkin')) + action('#/routine/desk_break', 'stretch', t('home.q.break')) +
      action('#/scan/desk', 'desk', t('home.q.desk')) + action('#/scan/posture', 'camera', t('home.q.posture')) + '</div>' +
      '<a class="action wide" href="#/assistant" style="margin-top:.75rem"><span class="bubble">' + icon('chat') + '</span>' + esc(t('home.q.assistant')) + '</a>';

    var tips = H.personalTips({ data: shared, risk: last ? last.top : null, limit: 1 });
    if (tips.length) out += '<div style="margin-top:.75rem">' + tipCard(tips[0], true) + '</div>';
    return out;
  };
  function action(href, ic, label) {
    return '<a class="action" href="' + href + '"><span class="bubble">' + icon(ic) + '</span>' + esc(label) + '</a>';
  }

  // --------------------------------------------------------------- check-in
  var QUESTIONS = {
    daily_sitting_hours: { type: 'num', min: 0, max: 18 },
    max_continuous_sitting: { type: 'num', min: 1, max: 12 },
    daily_screen_time: { type: 'num', min: 0, max: 20 },
    study_location: { opts: ['desk', 'library', 'bed', 'classroom', 'other'] },
    seat_type: { opts: ['ergonomic', 'wooden', 'plastic', 'sofa', 'stool', 'no_chair'] },
    screen_eye_level: { opts: ['yes', 'sometimes', 'no'] },
    study_posture: { opts: ['upright', 'slightly_slouched', 'heavily_slouched', 'lying'] },
    regular_breaks: { opts: ['30-60min', '60-120min', 'rarely', 'never'] },
    break_movement: { opts: ['yes', 'sometimes', 'stay_seated', 'no_breaks'] },
    input_method: { opts: ['mouse_keyboard', 'trackpad', 'tablet', 'desktop'] },
    lighting_conditions: { opts: ['natural', 'mixed', 'bright', 'dim'] },
    stress_level: { opts: ['low', 'moderate', 'high'] },
    sleep_duration: { opts: ['<5h', '5-6h', '6-7h', '7-8h', '>8h'] }
  };
  var QUICK = ['daily_sitting_hours', 'daily_screen_time', 'study_posture', 'regular_breaks', 'stress_level'];
  var FULL = Object.keys(QUESTIONS);

  SCREENS.checkin = function () {
    if (!ui.wiz) {
      return topbar(t('ci.title'), '#/home') +
        '<p class="subtitle">' + esc(t('ci.choose')) + '</p><div style="margin-top:1rem">' +
        '<button class="mode" data-action="ci-mode" data-mode="quick"><strong>' + esc(t('ci.quick')) + '</strong><span class="small">' + esc(t('ci.quickDesc')) + '</span></button>' +
        '<button class="mode" data-action="ci-mode" data-mode="full"><strong>' + esc(t('ci.full')) + '</strong><span class="small">' + esc(t('ci.fullDesc')) + '</span></button>' +
        '</div><p class="small" style="margin-top:1rem">' + esc(t('ci.keep')) + '</p>';
    }
    var w = ui.wiz;
    var list = w.mode === 'quick' ? QUICK : FULL;
    var field = list[w.i];
    var q = QUESTIONS[field];
    var pct = Math.round(((w.i + 1) / list.length) * 100);
    var value = w.draft[field];
    var control;
    if (q.type === 'num') {
      control = '<div class="stepper">' +
        '<button class="icon-btn" data-action="num" data-delta="-1" aria-label="' + esc(t('common.decrease')) + '">' + icon('minus') + '</button>' +
        '<output id="num-out" aria-live="polite">' + value + '<small>' + esc(t('common.hours')) + '</small></output>' +
        '<button class="icon-btn" data-action="num" data-delta="1" aria-label="' + esc(t('common.increase')) + '">' + icon('plus') + '</button></div>' +
        '<label class="sr-only" for="num-range">' + esc(t('q.' + field)) + '</label>' +
        '<input id="num-range" type="range" min="' + q.min + '" max="' + q.max + '" value="' + value + '" data-change="num" aria-valuetext="' + value + ' ' + esc(t('common.hours')) + '">';
    } else {
      control = '<fieldset class="options"><legend class="sr-only">' + esc(t('q.' + field)) + '</legend>' +
        q.opts.map(function (o) {
          return '<label class="option"><input type="radio" name="q" value="' + esc(o) + '"' + (o === value ? ' checked' : '') + '><span class="dot" aria-hidden="true"></span>' + esc(t('opt.' + field + '.' + o)) + '</label>';
        }).join('') + '</fieldset>';
    }
    return '<div class="topbar"><button class="icon-btn" data-action="ci-back" aria-label="' + esc(t('common.back')) + '">' + icon('back', 'icon flip') + '</button>' +
      '<div style="flex:1"><p class="small" id="ci-progress-label">' + esc(t('ci.progress', { n: w.i + 1, total: list.length })) + '</p>' +
      '<div class="progress" role="progressbar" aria-labelledby="ci-progress-label" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><span style="width:' + pct + '%"></span></div></div>' +
      '<button class="icon-btn" data-action="speak" data-text="' + esc(t('q.' + field)) + '" aria-label="' + esc(t('common.readAloud')) + '">' + icon('volume') + '</button></div>' +
      '<h1 class="question" tabindex="-1">' + esc(t('q.' + field)) + '</h1>' + control +
      '<div class="wizard-nav">' +
      (w.i < list.length - 1
        ? '<button class="btn btn-primary" data-action="ci-next">' + esc(t('common.next')) + icon('next', 'icon flip') + '</button>'
        : '<button class="btn btn-primary" data-action="ci-finish">' + esc(t('ci.finish')) + '</button>') +
      '</div>';
  };

  // ---------------------------------------------------------------- results
  var REGIONS = [
    { id: 'head', targets: ['headache_score', 'eye_strain_score'] },
    { id: 'neck', targets: ['neck_strain_score'] },
    { id: 'upper', targets: ['overall_discomfort_score'] },
    { id: 'lower', targets: ['back_pain_score'] },
    { id: 'hands', targets: ['wrist_pain_score', 'finger_numbness_score'] }
  ];
  function regionScore(r, scores) { return Math.max.apply(null, r.targets.map(function (x) { return scores[x]; })); }

  function bodyMap(scores) {
    var sev = {};
    REGIONS.forEach(function (r) { sev[r.id] = M.SEVERITIES[regionScore(r, scores)]; });
    function attrs(id) {
      var r = REGIONS.filter(function (x) { return x.id === id; })[0];
      var label = r.targets.map(function (x) { return t('tgt.' + x) + ': ' + t('sev.' + M.SEVERITIES[scores[x]]); }).join(', ');
      return ' class="region r-' + sev[id] + '" tabindex="0" role="button" data-action="region" data-region="' + id + '" aria-label="' + esc(label) + '"';
    }
    return '<svg viewBox="0 0 120 250" role="group" aria-label="' + esc(t('res.body')) + '">' +
      '<g fill="var(--surface-2)">' +
      '<rect x="18" y="66" width="12" height="70" rx="6"/><rect x="90" y="66" width="12" height="70" rx="6"/>' +
      '<rect x="38" y="150" width="18" height="92" rx="8"/><rect x="64" y="150" width="18" height="92" rx="8"/></g>' +
      '<circle cx="60" cy="26" r="20"' + attrs('head') + '/>' +
      '<rect x="51" y="46" width="18" height="14" rx="4"' + attrs('neck') + '/>' +
      '<path d="M30 62h60l-5 46H35z"' + attrs('upper') + '/>' +
      '<path d="M35 110h50l-3 42H38z"' + attrs('lower') + '/>' +
      '<g' + attrs('hands') + '><circle cx="24" cy="146" r="9"/><circle cx="96" cy="146" r="9"/></g>' +
      '</svg>';
  }

  SCREENS.results = function () {
    var last = latest();
    if (!last) { location.hash = '#/checkin'; return ''; }
    var recs = M.recommendations(last.profile, 3);
    var regionLegend = REGIONS.map(function (r) {
      return '<li>' + sevChip(M.SEVERITIES[regionScore(r, last.scores)]) + '<span>' + esc(r.targets.map(function (x) { return t('tgt.' + x); }).join(' / ')) + '</span></li>';
    }).join('');
    var out = topbar(t('res.title'), '#/home') +
      '<div class="card"><div class="row wrap">' + ring(last.ergo, t('home.score')) + '<div class="stack">' +
      '<p class="eyebrow">' + esc(t('home.top')) + '</p><p style="font-weight:700">' + esc(t('tgt.' + last.top)) + '</p>' +
      '<p class="small">' + esc(t('res.calc')) + '</p></div></div>' +
      '<button class="btn btn-secondary btn-block" style="margin-top:1rem" data-action="read-results">' + icon('volume') + esc(t('common.readAloud')) + '</button></div>' +
      '<h2 class="h2">' + esc(t('res.body')) + '</h2><div class="card"><div class="bodymap">' + bodyMap(last.scores) +
      '<ul class="legend">' + regionLegend + '</ul></div><p class="small" style="margin-top:.75rem">' + esc(t('res.tap')) + '</p></div>' +
      '<h2 class="h2">' + esc(t('res.areas')) + '</h2><div class="card"><ul class="risk-list">' +
      last.targets.map(function (x) { return '<li><span class="name">' + esc(t('tgt.' + x.target)) + '</span>' + sevChip(x.severity) + '</li>'; }).join('') +
      '</ul></div>' +
      '<h2 class="h2">' + esc(t('res.recs')) + '</h2>';
    if (!recs.length) {
      out += '<div class="card"><p>' + esc(t('res.none')) + '</p></div>';
    } else {
      out += recs.map(function (r, i) {
        return '<div class="card rec"><span class="num" aria-hidden="true">' + (i + 1) + '</span><div><h3>' + esc(t('rec.' + r.id + '.t')) + '</h3>' +
          '<p class="small" style="margin-top:.25rem">' + esc(t('rec.' + r.id + '.b')) + '</p><div class="tags">' +
          (r.gain > 0 ? '<span class="tag gain">' + esc(t('res.gain', { n: r.gain })) + '</span>' : '') +
          '<span class="tag">' + esc(t('res.improves', { list: r.improved.map(function (x) { return t('tgt.' + x); }).join(', ') })) + '</span></div></div></div>';
      }).join('');
    }
    out += '<p class="small" style="margin:1.25rem 0" role="note">' + esc(t('res.disclaimer')) + '</p>' +
      '<a class="btn btn-primary btn-block" href="#/routine/desk_break">' + icon('stretch') + esc(t('res.coach')) + '</a>' +
      '<a class="btn btn-ghost btn-block" href="#/home">' + esc(t('res.home')) + '</a>';
    return out;
  };

  function resultsSpeech(last) {
    var recs = M.recommendations(last.profile, 3);
    return [t('home.score') + ': ' + last.ergo + ' ' + t('home.outOf') + '.']
      .concat(last.targets.map(function (x) { return t('tgt.' + x.target) + ': ' + t('sev.' + x.severity) + '.'; }))
      .concat(recs.map(function (r, i) { return (i + 1) + '. ' + t('rec.' + r.id + '.t') + '. ' + t('rec.' + r.id + '.b'); }))
      .concat([t('res.disclaimer')]).join(' ');
  }

  // ----------------------------------------------------------------- habits
  var BADGES = [
    { id: 'first', test: function () { return state.history.length >= 1; } },
    { id: 'streak3', test: function (d) { return H.dayStreak(d) >= 3; } },
    { id: 'habits7', test: function (d) { return Object.keys(d.habits).some(function (k) { return d.habits[k].length >= H.HABITS.length; }); } },
    { id: 'breaks10', test: function () { return state.breaks.length >= 10; } },
    { id: 'desk', test: function (d) { return !!d.desk; } },
    { id: 'posture', test: function () { return state.postureUsed; } },
    { id: 'score80', test: function () { return state.history.some(function (h) { return h.ergo >= 80; }); } }
  ];

  function weekTable(d) {
    var days = H.daysBack(7);
    var lang = state.settings.lang;
    return '<table class="week"><caption class="sr-only">' + esc(t('hab.weekCaption')) + '</caption><thead><tr><th scope="col"><span class="sr-only">' + esc(t('hab.habit')) + '</span></th>' +
      days.map(function (k) {
        var date = new Date(k + 'T12:00:00');
        return '<th scope="col"><abbr title="' + esc(date.toLocaleDateString(lang, { weekday: 'long' })) + '">' + esc(date.toLocaleDateString(lang, { weekday: 'narrow' })) + '</abbr></th>';
      }).join('') + '</tr></thead><tbody>' +
      H.HABITS.map(function (h) {
        return '<tr><th scope="row"><span class="sr-only">' + esc(t('hb.' + h.id + '.t')) + '</span><span aria-hidden="true">' + icon(h.icon, 'icon-sm') + '</span></th>' + days.map(function (k) {
          var on = H.isDone(d, k, h.id);
          return '<td><span class="cell' + (on ? ' on' : '') + '">' + (on ? icon('check', 'icon-xs') : '') + '<span class="sr-only">' + esc(on ? t('hab.done') : t('hab.notDone')) + '</span></span></td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody></table>';
  }

  function scoreChart() {
    var recent = state.history.slice(-7);
    if (!recent.length) return '<p class="subtitle">' + esc(t('hab.chartEmpty')) + '</p>';
    var w = 300, h = 160, bw = w / 7;
    return '<svg class="chart" viewBox="0 0 ' + w + ' ' + (h + 20) + '" role="img" aria-label="' + esc(t('hab.chartAlt', { list: recent.map(function (x) { return x.ergo; }).join(', ') })) + '">' +
      recent.map(function (x, i) {
        var bh = Math.max(4, (x.ergo / 100) * (h - 20));
        var xPos = i * bw + bw * 0.2;
        return '<rect class="bar" x="' + xPos + '" y="' + (h - bh) + '" width="' + bw * 0.6 + '" height="' + bh + '" rx="6"/>' +
          '<text x="' + (xPos + bw * 0.3) + '" y="' + (h - bh - 6) + '" text-anchor="middle">' + x.ergo + '</text>' +
          '<text x="' + (xPos + bw * 0.3) + '" y="' + (h + 14) + '" text-anchor="middle">' + new Date(x.date).toLocaleDateString(state.settings.lang, { weekday: 'short' }) + '</text>';
      }).join('') + '</svg>';
  }

  SCREENS.habits = function () {
    var d = H.load();
    var today = H.dayKey();
    var done = H.doneToday(d);
    var last = latest();
    var tips = H.personalTips({ data: d, risk: last ? last.top : null, limit: 3 });
    return topbar(t('hab.title')) +
      '<div class="card"><div class="row between"><h2 class="h2" style="margin:0">' + esc(t('hab.today')) + '</h2><span class="tag gain">' + esc(t('hb.done', { n: done, total: H.HABITS.length })) + '</span></div>' +
      '<p class="small" style="margin:.375rem 0 .75rem">' + esc(t('hab.hint')) + '</p><ul class="habit-list">' +
      H.HABITS.map(function (h) {
        var on = H.isDone(d, today, h.id);
        var streak = H.habitStreak(d, h.id);
        return '<li><button class="habit" id="habit-' + h.id + '" data-action="habit" data-id="' + h.id + '" aria-pressed="' + on + '">' +
          '<span class="box" aria-hidden="true">' + icon('check', 'icon-sm') + '</span><span class="hicon" aria-hidden="true">' + icon(h.icon, 'icon-sm') + '</span>' +
          '<span class="name">' + esc(t('hb.' + h.id + '.t')) + '</span>' +
          (streak > 1 ? '<span class="streak">' + icon('flame', 'icon-xs') + streak + '<span class="sr-only"> ' + esc(t('hb.streak', { n: streak })) + '</span></span>' : '') + '</button></li>';
      }).join('') + '</ul><p class="small" style="margin-top:.75rem">' + esc(t('hb.auto')) + '</p></div>' +
      '<h2 class="h2">' + esc(t('hab.week')) + '</h2><div class="card">' + weekTable(d) + '</div>' +
      '<div class="card grid-3" style="margin-top:.75rem">' +
      '<div class="stat"><strong>' + H.dayStreak(d) + '</strong><span>' + esc(t('hab.streak')) + '</span></div>' +
      '<div class="stat"><strong>' + state.history.length + '</strong><span>' + esc(t('hab.checkins')) + '</span></div>' +
      '<div class="stat"><strong>' + state.breaks.length + '</strong><span>' + esc(t('hab.breaks')) + '</span></div></div>' +
      '<h2 class="h2">' + esc(t('hab.tips')) + '</h2>' + tips.map(function (tp) { return tipCard(tp, false); }).join('') +
      '<h2 class="h2">' + esc(t('hab.chart')) + '</h2><div class="card">' + scoreChart() +
      '<a class="btn btn-secondary btn-block" style="margin-top:.75rem" href="#/checkin">' + icon('checkin', 'icon-sm') + esc(t('hab.checkin')) + '</a></div>' +
      '<h2 class="h2">' + esc(t('hab.badges')) + '</h2><ul class="badges">' +
      BADGES.map(function (b) {
        var got = b.test(d);
        return '<li class="badge' + (got ? '' : ' locked') + '"><div class="medal">' + icon('award') + '</div><strong>' + esc(t('badge.' + b.id + '.t')) + '</strong><span>' + esc(got ? t('badge.' + b.id + '.b') : t('badge.locked') + ' · ' + t('badge.' + b.id + '.b')) + '</span></li>';
      }).join('') + '</ul>';
  };

  // ------------------------------------------------------------------ coach
  var BREAK_MIN = { 25: 5, 50: 10 };
  function fmt(ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }
  function timerTotal() { var tm = state.timer; return tm ? tm.total : state.settings.focusMin * 60000; }
  function timerRemaining() {
    var tm = state.timer;
    if (!tm) return state.settings.focusMin * 60000;
    return tm.running ? Math.max(0, tm.endAt - Date.now()) : tm.remaining;
  }

  SCREENS.coach = function () {
    var tm = state.timer;
    var running = tm && tm.running;
    var phase = tm ? tm.phase : 'focus';
    var C = 2 * Math.PI * 90;
    var frac = timerRemaining() / timerTotal();
    return topbar(t('coach.title')) +
      '<div class="card center"><p class="eyebrow">' + esc(phase === 'break' ? t('coach.breakNow') : t('coach.focus')) + '</p>' +
      '<div class="seg" role="group" aria-label="' + esc(t('set.focusLen')) + '" style="margin-top:.75rem">' +
      [25, 50].map(function (m) {
        return '<button data-action="preset" data-min="' + m + '" aria-pressed="' + (state.settings.focusMin === m) + '" aria-label="' + esc(t('coach.preset', { f: m, b: BREAK_MIN[m] })) + '"' + (running ? ' disabled' : '') + '>' + m + ' / ' + BREAK_MIN[m] + ' ' + esc(t('common.min')) + '</button>';
      }).join('') + '</div>' +
      '<div class="timer"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="track" cx="100" cy="100" r="90" fill="none" stroke-width="12"/>' +
      '<circle class="bar" data-timer-bar cx="100" cy="100" r="90" fill="none" stroke-width="12" stroke-dasharray="' + C + '" stroke-dashoffset="' + (C * (1 - frac)) + '"/></svg>' +
      '<div class="readout"><div><strong data-timer-clock role="timer" aria-live="off">' + fmt(timerRemaining()) + '</strong><div class="small">' + esc(t('coach.left')) + '</div></div></div></div>' +
      '<div class="row" style="justify-content:center">' +
      (running
        ? '<button class="btn btn-primary" id="timer-pause" data-action="timer-pause">' + icon('pause') + esc(t('coach.pause')) + '</button>'
        : '<button class="btn btn-primary" id="timer-start" data-action="timer-start">' + icon('play') + esc(tm && tm.remaining < tm.total ? t('coach.resume') : t('coach.start')) + '</button>') +
      '<button class="btn btn-secondary" id="timer-reset" data-action="timer-reset">' + icon('reset') + esc(t('coach.reset')) + '</button></div></div>' +
      '<h2 class="h2">' + esc(t('coach.routines')) + '</h2>' +
      Object.keys(X.ROUTINES).map(function (id) {
        var secs = X.routineSeconds(id);
        return '<div class="card routine"><div class="mini" aria-hidden="true">' + X.figure(X.ROUTINES[id][0]) + '</div>' +
          '<div class="info"><h3>' + esc(t('rt.' + id + '.t')) + '</h3><p class="small">' + esc(t('rt.' + id + '.b')) + '</p>' +
          '<p class="small"><strong>' + esc(secs >= 90 ? t('pl.minutes', { n: Math.round(secs / 60) }) : t('pl.secs', { n: secs })) + '</strong> · ' + esc(t('pl.count', { n: X.ROUTINES[id].length })) + '</p>' +
          '<a class="btn btn-primary btn-sm" href="#/routine/' + id + '">' + icon('play', 'icon-sm') + '<span>' + esc(t('coach.startRoutine')) + '</span><span class="sr-only">: ' + esc(t('rt.' + id + '.t')) + '</span></a></div></div>';
      }).join('') +
      '<p class="small center" style="margin-top:1rem">' + esc(t('coach.breaksToday', { n: breaksToday() })) + '</p>';
  };

  function tickTimer() {
    var tm = state.timer;
    if (tm && tm.running && Date.now() >= tm.endAt) {
      if (tm.phase === 'focus') {
        var bm = BREAK_MIN[state.settings.focusMin] || 5;
        state.timer = { phase: 'break', running: true, total: bm * 60000, endAt: Date.now() + bm * 60000, remaining: bm * 60000 };
        H.mark('breaks');
        notifyBreak();
      } else {
        state.timer = null;
        vibrate([200, 100, 200]);
        beep();
        toast(t('coach.finished'));
      }
      save();
      if (currentRoute() === 'coach' || currentRoute() === 'home') render(true);
      return;
    }
    var clock = document.querySelector('[data-timer-clock]');
    if (clock) clock.textContent = fmt(timerRemaining());
    var bar = document.querySelector('[data-timer-bar]');
    if (bar) bar.setAttribute('stroke-dashoffset', String(2 * Math.PI * 90 * (1 - timerRemaining() / timerTotal())));
    var txt = document.querySelector('[data-timer-text]');
    if (txt) txt.textContent = t('home.focus', { time: fmt(timerRemaining()) });
  }

  function notifyBreak() {
    vibrate([300, 150, 300, 150, 300]);
    beep();
    toast(t('coach.breakNow') + ' ' + t('coach.breakBody'));
    speak(t('coach.breakNow') + ' ' + t('coach.breakBody'), true);
    if ('Notification' in window && Notification.permission === 'granted') {
      var opts = { body: t('coach.breakBody'), icon: 'icons/icon-192.png', tag: 'sec-break' };
      if (navigator.serviceWorker && navigator.serviceWorker.ready && location.protocol.indexOf('http') === 0) {
        navigator.serviceWorker.ready.then(function (reg) { reg.showNotification(t('coach.notifyTitle'), opts); });
      } else {
        try { new Notification(t('coach.notifyTitle'), opts); } catch (e) { /* not allowed here */ }
      }
    }
  }

  // ---------------------------------------------------------------- routine
  function stepText(id) { return t('st.' + id + '.t') + '. ' + t('st.' + id + '.b'); }

  SCREENS.routine = function () {
    var id = ui.routineId || 'desk_break';
    var p = ui.player;
    var title = t('rt.' + id + '.t');
    if (p && p.state.done) {
      return topbar(title, '#/coach') + '<div class="card center"><div class="art-sm" aria-hidden="true">' + icon('award') + '</div>' +
        '<h2 class="title" style="font-size:1.5rem" tabindex="-1" id="routine-done">' + esc(t('pl.done')) + '</h2>' +
        '<p class="subtitle">' + esc(t('hb.auto')) + '</p>' +
        '<a class="btn btn-primary btn-block" style="margin-top:1rem" href="#/coach">' + esc(t('common.continue')) + '</a>' +
        '<a class="btn btn-ghost btn-block" href="#/habits">' + esc(t('home.habitsOpen')) + '</a></div>';
    }
    var st = p.state;
    var sid = st.ids[st.i];
    var sec = X.STRETCHES[sid].sec;
    return topbar(title, '#/coach') +
      '<div class="card center"><p class="eyebrow">' + esc(t('pl.stretchOf', { n: st.i + 1, total: st.ids.length })) + '</p>' +
      X.figure(sid) + '<h2 class="title" style="font-size:1.5rem">' + esc(t('st.' + sid + '.t')) + '</h2>' +
      '<p class="subtitle">' + esc(t('st.' + sid + '.b')) + '</p>' +
      '<p class="count" data-routine-left role="timer" aria-live="off">' + st.left + '</p>' +
      '<div class="progress" aria-hidden="true"><span data-routine-bar style="width:' + ((sec - st.left) / sec * 100) + '%"></span></div>' +
      '<div class="row" style="justify-content:center;margin-top:1rem">' +
      '<button class="icon-btn" id="r-prev" data-action="routine-prev" aria-label="' + esc(t('pl.prev')) + '"' + (st.i === 0 ? ' disabled' : '') + '>' + icon('back', 'icon flip') + '</button>' +
      '<button class="btn btn-primary" id="r-toggle" data-action="routine-toggle">' + (st.running ? icon('pause') + esc(t('pl.pause')) : icon('play') + esc(t('pl.resume'))) + '</button>' +
      '<button class="icon-btn" id="r-next" data-action="routine-next" aria-label="' + esc(t('pl.next')) + '">' + icon('next', 'icon flip') + '</button></div>' +
      '<button class="btn btn-ghost" data-action="speak" data-text="' + esc(stepText(sid)) + '">' + icon('volume', 'icon-sm') + esc(t('common.readAloud')) + '</button></div>';
  };

  function startRoutine(id) {
    if (ui.player) ui.player.destroy();
    ui.routineId = id;
    ui.player = X.createPlayer(X.ROUTINES[id], {
      onTick: function (st, sid) {
        var el = document.querySelector('[data-routine-left]');
        if (el) el.textContent = st.left;
        var bar = document.querySelector('[data-routine-bar]');
        if (bar) bar.style.width = ((X.STRETCHES[sid].sec - st.left) / X.STRETCHES[sid].sec * 100) + '%';
        if (st.running && st.left <= 3) vibrate(40);
      },
      onStep: function (st, sid) {
        vibrate(120);
        render(true);
        announce(t('pl.stretchOf', { n: st.i + 1, total: st.ids.length }) + ': ' + stepText(sid));
        speak(stepText(sid));
      },
      onDone: function () {
        state.breaks.push(new Date().toISOString());
        save();
        H.mark(id === 'eyes' ? 'eyes' : 'stretch');
        vibrate([100, 60, 100]);
        speak(t('pl.done'));
        render(false);
        var d = document.getElementById('routine-done');
        if (d) d.focus();
        announce(t('pl.done'));
      }
    });
    speak(stepText(X.ROUTINES[id][0]));
  }

  // ------------------------------------------------------------- AR checks
  SCREENS.scan = function () {
    var mode = ui.scanMode;
    var out = topbar(t('scan.title')) + '<p class="subtitle" style="margin-bottom:1rem">' + esc(t('scan.subtitle')) + '</p>' +
      '<div class="seg seg-3" role="group" aria-label="' + esc(t('scan.modes')) + '">' +
      ['posture', 'desk', 'phone'].map(function (m) {
        return '<button id="mode-' + m + '" data-action="scan-mode" data-mode="' + m + '" aria-pressed="' + (mode === m) + '">' + esc(t('scan.' + m)) + '</button>';
      }).join('') + '</div>';
    if (mode === 'posture') out += postureView();
    else if (mode === 'desk') out += deskView();
    else out += phoneView();
    return out;
  };

  function postureView() {
    return '<div class="camera" style="margin-top:1rem"><video id="pos-video" playsinline muted></video><canvas id="pos-canvas" class="mirror"></canvas>' +
      '<svg class="guide" id="pos-guide" viewBox="0 0 300 400" aria-hidden="true" style="display:none"><g fill="none" stroke="#7dff9b" stroke-width="3" stroke-dasharray="8 6" opacity=".85">' +
      '<ellipse cx="150" cy="130" rx="55" ry="68"/><path d="M60 300c10-50 50-80 90-80s80 30 90 80"/><line x1="40" y1="250" x2="260" y2="250"/></g></svg>' +
      '<div class="placeholder" id="pos-placeholder"><div>' + icon('camera') + '<p style="margin-top:.5rem">' + esc(t('pos.privacy')) + '</p></div></div>' +
      '<div class="status top score-badge" id="pos-score" aria-hidden="true" hidden></div>' +
      '<div class="status" id="pos-status" role="status" aria-live="polite" hidden></div></div>' +
      '<div class="row wrap" style="margin-top:.75rem">' +
      '<button class="btn btn-primary" style="flex:1 1 10rem" data-action="pos-start" id="pos-start">' + icon(P.isRunning() ? 'x' : 'camera') + esc(P.isRunning() ? t('pos.stop') : t('pos.start')) + '</button>' +
      '<button class="btn btn-secondary" data-action="pos-calibrate" id="pos-calibrate" disabled>' + esc(t('pos.calibrate')) + '</button></div>' +
      '<p class="small" id="pos-hint" style="margin-top:.5rem">' + esc(t('pos.calibrateHint')) + '</p>' +
      '<div class="card" style="margin-top:1rem"><ul class="legend">' + t('pos.guide').map(function (g) { return '<li>' + icon('ok', 'icon-sm') + esc(g) + '</li>'; }).join('') + '</ul></div>';
  }

  function phoneView() {
    return '<div class="card center" style="margin-top:1rem">' + icon('phone') + '<h2 class="h2" style="margin-top:.5rem">' + esc(t('pos.phoneTitle')) + '</h2>' +
      '<p class="subtitle">' + esc(t('pos.phoneBody')) + '</p>' +
      '<p class="count" id="tilt-angle" aria-live="polite">–</p>' +
      '<div class="level" aria-hidden="true"><span id="tilt-bar" style="width:0%"></span></div>' +
      '<p id="tilt-status" role="status" aria-live="polite" style="font-weight:700;margin-top:1rem"></p>' +
      '<button class="btn btn-primary btn-block" style="margin-top:1rem" data-action="tilt-start">' + esc(t('pos.phoneStart')) + '</button></div>';
  }

  // Desk check: intro -> scan -> questions -> report (shared/deskcheck.js).
  var NORMAL = { too_close: 'close', too_low: 'low' };

  function deskItemText(id, code, m) {
    var s = t('dk.' + id + '.r.' + code);
    if (id === 'distance' && m) s += ' (≈ ' + m.distance + ' cm)';
    return s;
  }

  function deskLiveList() {
    var src = ui.desk.cam || ui.desk.live;
    return D.CAMERA_ITEMS.map(function (id) {
      var code = src && src.codes[id];
      return '<li><span class="ico" aria-hidden="true">' + icon(D.ICON[id], 'icon-sm') + '</span><span class="txt"><strong>' + esc(t('dk.' + id + '.t')) + '</strong><span>' +
        esc(code ? deskItemText(id, code, src.m) : t('desk.pending')) + '</span></span>' + statusChip(D.statusOf(code)) + '</li>';
    }).join('');
  }

  function deskQuestion(id) {
    var cam = ui.desk.cam;
    var camCode = cam && cam.codes[id];
    var chosen = ui.desk.answers[id] !== undefined ? ui.desk.answers[id] : camCode ? (NORMAL[camCode] || camCode) : null;
    return '<fieldset class="options desk-q"><legend class="qlabel">' + icon(D.ICON[id], 'icon-sm') + esc(t('dk.q.' + id)) + '</legend>' +
      (camCode ? '<p class="small measured">' + icon('camera', 'icon-sm') + esc(t('dk.measured') + ': ' + deskItemText(id, camCode, cam.m)) + '</p>' : '') +
      D.OPTIONS[id].map(function (code) {
        return '<label class="option"><input type="radio" name="dq-' + id + '" value="' + code + '"' + (chosen === code ? ' checked' : '') + '><span class="dot" aria-hidden="true"></span>' + esc(t('dk.o.' + id + '.' + code)) + '</label>';
      }).join('') + '</fieldset>';
  }

  function deskView() {
    var dk = ui.desk;
    if (dk.step === 'scan') {
      return '<div class="camera" style="margin-top:1rem"><video id="dk-video" playsinline muted></video><canvas id="dk-canvas"></canvas>' +
        '<div class="placeholder" id="dk-placeholder"><div>' + icon('camera') + '<p style="margin-top:.5rem">' + esc(t('desk.waiting')) + '</p></div></div>' +
        '<div class="status top" id="dk-status" role="status" hidden></div></div>' +
        '<p class="small" id="dk-progress-label" style="margin-top:.75rem">' + esc(t('desk.progress')) + '</p>' +
        '<div class="progress" id="dk-progress" role="progressbar" aria-labelledby="dk-progress-label" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span style="width:0%"></span></div>' +
        '<div class="card" style="margin-top:.75rem"><ul class="result-list" id="dk-live">' + deskLiveList() + '</ul></div>' +
        '<div class="wizard-nav"><button class="icon-btn" data-action="desk-back" aria-label="' + esc(t('common.back')) + '">' + icon('back', 'icon flip') + '</button>' +
        '<button class="btn btn-secondary" data-action="desk-again">' + esc(t('desk.again')) + '</button>' +
        '<button class="btn btn-primary" id="desk-continue" data-action="desk-questions">' + esc(t('common.continue')) + '</button></div>';
    }
    if (dk.step === 'questions') {
      var shoulders = dk.cam && dk.cam.codes.shoulders;
      return '<form id="desk-form" style="margin-top:1rem"><h2 class="h2" style="margin-top:0" tabindex="-1" id="desk-q-title">' + esc(t('desk.questions')) + '</h2>' +
        '<p class="small">' + esc(t('desk.questionsHint')) + '</p>' +
        '<h3 class="group">' + esc(t('desk.screenGroup')) + '</h3>' + D.ASKABLE.map(deskQuestion).join('') +
        (shoulders ? '<p class="small measured">' + icon('camera', 'icon-sm') + esc(t('dk.shoulders.t') + ': ' + t('dk.shoulders.r.' + shoulders)) + '</p>' : '') +
        '<h3 class="group">' + esc(t('desk.bodyGroup')) + '</h3>' + D.MANUAL_ITEMS.map(deskQuestion).join('') +
        '<p class="small" id="desk-error" role="alert" style="color:var(--sev-high);font-weight:700"></p>' +
        '<div class="wizard-nav"><button type="button" class="icon-btn" data-action="desk-back" aria-label="' + esc(t('common.back')) + '">' + icon('back', 'icon flip') + '</button>' +
        '<button type="submit" class="btn btn-primary">' + esc(t('desk.submit')) + '</button></div></form>';
    }
    if (dk.step === 'report' && dk.report) {
      var rep = dk.report;
      var counts = { ok: 0, warn: 0, bad: 0 };
      Object.keys(rep.items).forEach(function (id) { var s = rep.items[id].status; if (counts[s] !== undefined) counts[s]++; });
      var fx = D.fixes(rep).slice(0, 3);
      var color = rep.grade === 'good' ? 'var(--sev-low)' : rep.grade === 'ok' ? 'var(--sev-moderate)' : 'var(--sev-high)';
      return '<div class="card" style="margin-top:1rem"><div class="row wrap">' +
        '<div class="ring" style="--value:' + rep.score + ';--color:' + color + '" role="img" aria-label="' + esc(t('dk.score') + ': ' + rep.score + ' / 100') + '"><div aria-hidden="true"><div class="value">' + rep.score + '</div><div class="label">' + esc(t('dk.score')) + '</div></div></div>' +
        '<div class="stack" style="min-width:0;flex:1"><h2 class="h2" style="margin:0" tabindex="-1" id="desk-report-title">' + esc(t('desk.report')) + '</h2>' +
        '<p style="font-weight:700">' + esc(t('dk.grade.' + rep.grade)) + '</p><p class="small">' + esc(t('desk.summary', counts)) + '</p></div></div>' +
        '<button class="btn btn-secondary btn-block" style="margin-top:1rem" data-action="desk-read">' + icon('volume') + esc(t('common.readAloud')) + '</button></div>' +
        '<h2 class="h2">' + esc(t('desk.fixes')) + '</h2>' +
        (fx.length ? fx.map(function (f, i) {
          return '<div class="card rec"><span class="num" aria-hidden="true">' + (i + 1) + '</span><div><h3>' + esc(t('dk.' + f.id + '.t')) + ': ' + esc(t('dk.' + f.id + '.r.' + f.code)) + '</h3><p class="small" style="margin-top:.25rem">' + esc(t(f.fix)) + '</p></div></div>';
        }).join('') : '<div class="card"><p>' + esc(t('desk.none')) + '</p></div>') +
        '<h2 class="h2">' + esc(t('desk.all')) + '</h2><div class="card"><ul class="result-list">' +
        D.CAMERA_ITEMS.concat(D.MANUAL_ITEMS).map(function (id) {
          var it = rep.items[id];
          var text = it.code ? t('dk.' + id + '.r.' + it.code) + (it.value ? ' (≈ ' + it.value + ' cm)' : '') : t('desk.notAnswered');
          return '<li><span class="ico" aria-hidden="true">' + icon(D.ICON[id], 'icon-sm') + '</span><span class="txt"><strong>' + esc(t('dk.' + id + '.t')) + '</strong><span>' + esc(text) + '</span>' +
            (it.code ? '<span class="src">' + esc(it.source === 'camera' ? t('dk.measured') : t('dk.selfReported')) + '</span>' : '') + '</span>' + statusChip(it.status) + '</li>';
        }).join('') + '</ul></div>' +
        '<a class="btn btn-primary btn-block" style="margin-top:1rem" href="#/habits">' + icon('sparkle') + esc(t('desk.tips')) + '</a>' +
        '<button class="btn btn-ghost btn-block" data-action="desk-redo">' + esc(t('desk.redo')) + '</button>';
    }
    // intro
    var last = H.load().desk;
    return '<div class="card" style="margin-top:1rem"><div class="art-sm" aria-hidden="true">' + icon('desk') + '</div>' +
      '<p style="line-height:1.55">' + esc(t('desk.intro')) + '</p>' +
      '<p class="small measured">' + icon('shield', 'icon-sm') + esc(t('pos.privacy')) + '</p>' +
      '<button class="btn btn-primary btn-block" style="margin-top:1rem" data-action="desk-start">' + icon('scan') + esc(t('desk.start')) + '</button>' +
      '<button class="btn btn-secondary btn-block" style="margin-top:.5rem" data-action="desk-nocam">' + esc(t('desk.noCam')) + '</button></div>' +
      (last ? '<div class="card row" style="margin-top:.75rem"><span style="flex:1">' + esc(t('desk.last', { score: last.score, when: whenLabel(last.date) })) + '</span>' +
        '<button class="btn btn-ghost" data-action="desk-last">' + esc(t('desk.see')) + '</button></div>' : '');
  }

  function stopScanner() { if (scanner) { scanner.stop(); scanner = null; } }

  function startScanner() {
    var video = document.getElementById('dk-video');
    if (!video || scanner) return;
    var lastLive = 0;
    function status(text, kind) {
      var el = document.getElementById('dk-status');
      if (!el) return;
      el.hidden = false;
      var cls = 'status top' + (kind ? ' ' + kind : '');
      if (el.className !== cls) el.className = cls;
      if (el.textContent !== text) el.textContent = text; // live region: write only on change
    }
    function progress(frac) {
      var el = document.getElementById('dk-progress');
      if (!el) return;
      var pct = Math.round(Math.min(1, frac) * 100);
      el.setAttribute('aria-valuenow', String(pct));
      el.firstElementChild.style.width = pct + '%';
    }
    function refresh() { var el = document.getElementById('dk-live'); if (el) el.innerHTML = deskLiveList(); }
    scanner = D.createScanner({
      video: video, canvas: document.getElementById('dk-canvas'), diagFov: DIAG_FOV, t: t,
      onStatus: function (kind, frac) {
        if (kind === 'loading') { var ph = document.getElementById('dk-placeholder'); if (ph) ph.hidden = true; status(t('pos.loading')); }
        if (kind === 'noface') status(t('dk.live.noFace'), 'bad');
        if (kind === 'measuring' && !ui.desk.cam) { status(t('dk.live.hold')); progress(frac); }
        if (kind === 'error') { status(t('pos.cameraError'), 'bad'); announce(t('pos.cameraError')); }
        if (kind === 'nomodel') { status(t('desk.nomodel'), 'bad'); announce(t('desk.nomodel')); }
      },
      onLive: function (m, codes) {
        ui.desk.live = { m: m, codes: codes };
        if (Date.now() - lastLive > 300) { lastLive = Date.now(); refresh(); }
      },
      onResult: function (m, codes) {
        ui.desk.cam = { m: m, codes: codes };
        progress(1);
        status(t('dk.live.done'), 'good');
        refresh();
        vibrate([60, 40, 60]);
        announce(t('dk.live.done'));
        speak(t('dk.live.done'));
      }
    });
    scanner.start();
  }

  function deskSubmit() {
    var dk = ui.desk;
    D.ASKABLE.concat(D.MANUAL_ITEMS).forEach(function (id) {
      var el = screenEl.querySelector('input[name="dq-' + id + '"]:checked');
      if (el) dk.answers[id] = el.value;
    });
    if (!Object.keys(dk.answers).length) {
      document.getElementById('desk-error').textContent = t('desk.error');
      return;
    }
    var input = {};
    Object.keys(dk.answers).forEach(function (id) {
      var code = dk.answers[id];
      var camCode = dk.cam && dk.cam.codes[id];
      // Keep the camera's finer result when the student confirmed it.
      if (camCode && (NORMAL[camCode] || camCode) === code) input[id] = { code: camCode, source: 'camera', value: id === 'distance' ? dk.cam.m.distance : undefined };
      else input[id] = { code: code, source: 'self' };
    });
    if (dk.cam && dk.cam.codes.shoulders) input.shoulders = { code: dk.cam.codes.shoulders, source: 'camera' };
    dk.report = D.report(input);
    H.update(function (d) { d.desk = dk.report; });
    dk.step = 'report';
    vibrate([60, 40, 60]);
    render(false);
    focusFirst('#desk-report-title');
    announce(t('dk.score') + ': ' + dk.report.score + ' / 100. ' + t('dk.grade.' + dk.report.grade));
  }

  function deskSpeech(rep) {
    return [t('dk.score') + ': ' + rep.score + ' / 100. ' + t('dk.grade.' + rep.grade) + '.']
      .concat(D.fixes(rep).slice(0, 3).map(function (f, i) { return (i + 1) + '. ' + t('dk.' + f.id + '.t') + ': ' + t(f.fix); })).join(' ');
  }

  // --------------------------------------------------------------- assistant
  SCREENS.assistant = function () {
    if (!ui.chat.length) ui.chat.push({ who: 'bot', text: t('as.intro') });
    var hasMic = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    return topbar(t('as.title'), '#/home') +
      '<div class="chat" id="chat" role="log" aria-live="polite" aria-label="' + esc(t('as.title')) + '">' +
      ui.chat.map(function (m) { return '<div class="msg ' + m.who + '"><span class="sr-only">' + esc(m.who === 'bot' ? t('as.bot') : t('as.you')) + ': </span>' + esc(m.text) + '</div>'; }).join('') + '</div>' +
      '<div class="chips">' + t('as.suggest').map(function (s) { return '<button class="chip" data-action="ask" data-text="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</div>' +
      '<form class="composer" data-action-submit="ask-form"><label class="sr-only" for="ask-input">' + esc(t('as.placeholder')) + '</label>' +
      '<input id="ask-input" autocomplete="off" placeholder="' + esc(t('as.placeholder')) + '">' +
      (hasMic ? '<button type="button" class="icon-btn" data-action="ask-voice" aria-label="' + esc(t('as.voice')) + '">' + icon('mic') + '</button>' : '') +
      '<button type="submit" class="icon-btn send" aria-label="' + esc(t('as.send')) + '">' + icon('send', 'icon flip') + '</button></form>';
  };
  function ask(text) {
    if (!text.trim()) return;
    ui.chat.push({ who: 'user', text: text.trim() });
    var r = window.ErgoAssistant.reply(text, state.settings.lang);
    ui.chat.push({ who: 'bot', text: r.text });
    render(false);
    var chat = document.getElementById('chat');
    if (chat && chat.lastElementChild) chat.lastElementChild.scrollIntoView({ block: 'end' });
    var input = document.getElementById('ask-input');
    if (input) input.focus();
    speak(r.text);
  }

  // ---------------------------------------------------------------- settings
  function switchRow(key, label, hint) {
    var id = 'sw-' + key;
    return '<div class="setting"><div><span class="label" id="' + id + '-l">' + esc(label) + '</span>' + (hint ? '<p class="small" id="' + id + '-h">' + esc(hint) + '</p>' : '') + '</div>' +
      '<button class="switch" role="switch" id="' + id + '" aria-checked="' + !!state.settings[key] + '" aria-labelledby="' + id + '-l"' + (hint ? ' aria-describedby="' + id + '-h"' : '') + ' data-action="toggle" data-key="' + key + '"></button></div>';
  }
  function langRadios() {
    return '<div class="radio-row">' + [['en', 'English'], ['fr', 'Français'], ['ar', 'العربية']].map(function (l) {
      return '<label class="option" lang="' + l[0] + '"><input type="radio" name="lang" value="' + l[0] + '" data-change="lang"' + (state.settings.lang === l[0] ? ' checked' : '') + '>' + l[1] + '</label>';
    }).join('') + '</div>';
  }
  function audienceRadios(current) {
    return ['middle', 'high', 'uni'].map(function (a) {
      return '<label class="option"><input type="radio" name="audience" value="' + a + '" data-change="audience"' + (current === a ? ' checked' : '') + '><span class="dot" aria-hidden="true"></span>' + esc(t('aud.' + a)) + '</label>';
    }).join('');
  }

  SCREENS.settings = function () {
    var s = state.settings;
    function radios(name, values, labelPrefix) {
      return '<div class="radio-row">' + values.map(function (v) {
        return '<label class="option"><input type="radio" name="' + name + '" value="' + v + '" data-change="' + name + '"' + (String(s[name]) === String(v) ? ' checked' : '') + '>' + esc(t(labelPrefix + v)) + '</label>';
      }).join('') + '</div>';
    }
    return topbar(t('set.title')) +
      '<h2 class="h2">' + esc(t('set.language')) + '</h2><div class="card"><fieldset class="options" style="gap:0"><legend class="sr-only">' + esc(t('set.language')) + '</legend>' + langRadios() + '</fieldset></div>' +
      '<h2 class="h2">' + esc(t('set.level')) + '</h2><div class="card"><fieldset class="options"><legend class="sr-only">' + esc(t('set.level')) + '</legend>' + audienceRadios(H.load().audience) + '</fieldset></div>' +
      '<h2 class="h2">' + esc(t('set.display')) + '</h2><div class="card">' +
      '<label for="set-scale" class="label" style="font-weight:600">' + esc(t('set.textSize')) + ' · <span data-scale-out>' + s.scale + '%</span></label>' +
      '<input id="set-scale" type="range" min="100" max="150" step="10" value="' + s.scale + '" data-change="scale" aria-valuetext="' + s.scale + '%">' +
      '<fieldset class="options" style="margin-top:.75rem"><legend class="label" style="font-weight:600;margin-bottom:.5rem">' + esc(t('set.theme')) + '</legend>' + radios('theme', ['system', 'light', 'dark'], 'set.theme.') + '</fieldset>' +
      switchRow('contrast', t('set.contrast'), t('set.contrastHint')) +
      switchRow('cvd', t('set.cvd'), t('set.cvdHint')) +
      switchRow('font', t('set.font'), t('set.fontHint')) +
      switchRow('motion', t('set.motion'), t('set.motionHint')) + '</div>' +
      '<h2 class="h2">' + esc(t('set.assist')) + '</h2><div class="card">' +
      switchRow('voice', t('set.voice'), t('set.voiceHint')) +
      switchRow('haptics', t('set.haptics'), t('set.hapticsHint')) + '</div>' +
      '<h2 class="h2">' + esc(t('set.reminders')) + '</h2><div class="card">' +
      '<div class="setting"><label for="set-focus">' + esc(t('set.focusLen')) + '</label><select id="set-focus" class="field" style="width:auto" data-change="focusMin">' +
      [25, 50].map(function (m) { return '<option value="' + m + '"' + (s.focusMin === m ? ' selected' : '') + '>' + m + ' ' + esc(t('common.min')) + '</option>'; }).join('') + '</select></div>' +
      ('Notification' in window ? '<button class="btn btn-secondary btn-block" data-action="notify">' + icon('bell') + esc(t('set.notify')) + '</button>' : '') + '</div>' +
      '<h2 class="h2">' + esc(t('set.data')) + '</h2><div class="card stack">' +
      '<button class="btn btn-secondary btn-block" data-action="export">' + icon('download') + esc(t('set.export')) + '</button>' +
      '<button class="btn btn-secondary btn-block" data-action="replay-ob">' + esc(t('set.onboarding')) + '</button>' +
      '<button class="btn btn-danger btn-block" data-action="reset">' + icon('trash') + esc(t('set.reset')) + '</button></div>' +
      '<h2 class="h2">' + esc(t('set.about')) + '</h2><div class="card stack"><p class="small">' + esc(t('set.aboutBody')) + '</p>' +
      '<a class="btn btn-ghost" style="padding:0;justify-content:flex-start" href="../website/index.html">' + icon('globe', 'icon-sm') + esc(t('set.website')) + '</a></div>';
  };

  // =============================================================== ROUTER
  var NAV = [['home', 'home'], ['habits', 'habits'], ['coach', 'coach'], ['scan', 'scan'], ['settings', 'settings']];
  var TAB_FOR = { results: 'home', checkin: 'home', assistant: 'home', routine: 'coach' };

  function routeParts() { return (location.hash || '').replace(/^#\/?/, '').split('/'); }
  function currentRoute() {
    var r = routeParts()[0] || (state.onboarded ? 'home' : 'welcome');
    return SCREENS[r] ? r : 'home';
  }
  function routeParam() { return routeParts()[1] || null; }

  function renderTabbar(route) {
    var active = TAB_FOR[route] || route;
    tabbarEl.hidden = route === 'welcome';
    tabbarEl.innerHTML = NAV.map(function (n) {
      return '<a class="tab" href="#/' + n[0] + '"' + (active === n[0] ? ' aria-current="page"' : '') + '>' + icon(n[1]) + '<span>' + esc(t('nav.' + n[0])) + '</span></a>';
    }).join('');
    tabbarEl.setAttribute('aria-label', t('nav.label'));
  }

  function focusFirst(sel) { var el = screenEl.querySelector(sel); if (el) el.focus(); }

  var lastRoute = null;
  var lastParam = null;
  function render(keepFocus) {
    var route = currentRoute();
    var param = routeParam();
    var changed = route !== lastRoute || (route === 'routine' && param !== lastParam);
    if (changed && lastRoute === 'scan') { P.stop(); stopTilt(); stopScanner(); }
    if (changed && lastRoute === 'routine' && ui.player) { ui.player.destroy(); ui.player = null; ui.routineId = null; }
    if (changed) stopSpeech();
    // Deep links: #/routine/<id> and #/scan/<mode>.
    if (route === 'routine') {
      var rid = X.ROUTINES[param] ? param : 'desk_break';
      if (!ui.player || ui.routineId !== rid) startRoutine(rid);
    }
    if (route === 'scan' && (param === 'desk' || param === 'posture' || param === 'phone')) ui.scanMode = param;

    var activeId = keepFocus && document.activeElement ? document.activeElement.id : null;
    screenEl.innerHTML = SCREENS[route]();
    renderTabbar(route);

    if (changed) {
      screenEl.scrollTop = 0;
      var heading = screenEl.querySelector('h1');
      if (heading) heading.focus({ preventScroll: true });
      announce(t('sr.screen', { name: heading ? heading.textContent : '' }));
      if (route === 'checkin' && ui.wiz) speak(t('q.' + (ui.wiz.mode === 'quick' ? QUICK : FULL)[ui.wiz.i]));
    } else if (activeId) {
      var el = document.getElementById(activeId);
      if (el) el.focus({ preventScroll: true });
    }
    if (route === 'scan' && ui.scanMode === 'desk' && ui.desk.step === 'scan') startScanner();
    lastRoute = route;
    lastParam = param;
  }

  // ============================================================== ACTIONS
  function setSetting(key, value) {
    state.settings[key] = value;
    save();
    applySettings();
  }

  var tiltHandler = null;
  function stopTilt() {
    if (tiltHandler) window.removeEventListener('deviceorientation', tiltHandler);
    tiltHandler = null;
  }
  function startTilt() {
    var status = document.getElementById('tilt-status');
    if (!('DeviceOrientationEvent' in window)) { status.textContent = t('pos.phoneUnsupported'); return; }
    var begin = function () {
      var lastGood = null;
      var received = false;
      tiltHandler = function (e) {
        if (e.beta === null) return;
        received = true;
        // beta: 0 = phone flat, 90 = upright. Reading posture is healthier above ~50°.
        var angle = Math.round(Math.max(0, Math.min(90, Math.abs(e.beta))));
        var good = angle >= 50;
        var a = document.getElementById('tilt-angle');
        var bar = document.getElementById('tilt-bar');
        if (!a) return;
        a.textContent = t('pos.angle', { n: angle });
        bar.style.width = (angle / 90 * 100) + '%';
        bar.style.background = good ? 'var(--sev-low)' : 'var(--sev-high)';
        if (good !== lastGood) {
          document.getElementById('tilt-status').textContent = good ? t('pos.phoneGood') : t('pos.phoneBad');
          if (!good) vibrate(80);
          lastGood = good;
        }
      };
      window.addEventListener('deviceorientation', tiltHandler);
      state.postureUsed = true; save();
      setTimeout(function () { if (!received && document.getElementById('tilt-status')) document.getElementById('tilt-status').textContent = t('pos.phoneUnsupported'); }, 2500);
    };
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().then(function (p) { if (p === 'granted') begin(); else status.textContent = t('pos.phoneUnsupported'); }).catch(function () { status.textContent = t('pos.phoneUnsupported'); });
    } else {
      begin();
    }
  }

  function finishCheckin() {
    var draft = ui.wiz.draft;
    draft.max_continuous_sitting = Math.min(draft.max_continuous_sitting, Math.max(1, draft.daily_sitting_hours));
    // Keep the study-location and seat answers consistent with the model's vocabulary.
    if (draft.study_location === 'bed' && draft.seat_type === 'ergonomic') draft.seat_type = 'no_chair';
    var result = M.predict(draft);
    state.profile = draft;
    state.history.push({ date: new Date().toISOString(), ergo: result.ergo, scores: result.scores, targets: result.targets, top: result.top, profile: draft });
    if (state.history.length > 60) state.history.shift();
    // Answers that match a tracked habit tick it for today.
    if (draft.screen_eye_level === 'yes') H.mark('screen');
    if (draft.study_location === 'desk' || draft.study_location === 'library' || draft.study_location === 'classroom') H.mark('desk');
    if (draft.sleep_duration === '7-8h' || draft.sleep_duration === '>8h') H.mark('sleep');
    ui.wiz = null;
    save();
    vibrate([60, 40, 60]);
    location.hash = '#/results';
    var last = latest();
    if (state.settings.voice) setTimeout(function () { speak(resultsSpeech(last)); }, 400);
  }

  function focusAfter(sel) { var b = screenEl.querySelector(sel); if (b) b.focus(); }

  var ACTIONS = {
    'ob-next': function () { ui.obStep = Math.min(2, ui.obStep + 1); lastRoute = null; render(false); },
    'ob-skip': function () { state.onboarded = true; save(); location.hash = '#/home'; },
    'ob-finish': function () { state.onboarded = true; save(); location.hash = '#/checkin'; },
    'speak': function (el) { speak(el.getAttribute('data-text'), true); },
    'ci-mode': function (el) {
      ui.wiz = { mode: el.getAttribute('data-mode'), i: 0, draft: Object.assign({}, state.profile) };
      lastRoute = null; render(false);
    },
    'ci-back': function () {
      if (!ui.wiz || ui.wiz.i === 0) { ui.wiz = null; } else { storeAnswer(); ui.wiz.i -= 1; }
      lastRoute = null; render(false);
    },
    'ci-next': function () { storeAnswer(); ui.wiz.i += 1; vibrate(20); lastRoute = null; render(false); },
    'ci-finish': function () { storeAnswer(); finishCheckin(); },
    'num': function (el) {
      var w = ui.wiz; var field = (w.mode === 'quick' ? QUICK : FULL)[w.i]; var q = QUESTIONS[field];
      var v = Math.max(q.min, Math.min(q.max, w.draft[field] + Number(el.getAttribute('data-delta'))));
      w.draft[field] = v; updateNum(v); vibrate(10);
    },
    'region': function (el) { openRegion(el.getAttribute('data-region')); },
    'read-results': function () { speak(resultsSpeech(latest()), true); },
    'habit': function (el) {
      var id = el.getAttribute('data-id');
      var now = H.toggle(id);
      vibrate(now ? [30, 30, 30] : 15);
      render(true);
      announce(t('hb.' + id + '.t') + ': ' + (now ? t('hab.done') : t('hab.notDone')));
    },
    'preset': function (el) {
      var min = el.getAttribute('data-min');
      setSetting('focusMin', Number(min)); state.timer = null; save(); render(false);
      focusAfter('[data-min="' + min + '"]');
    },
    'timer-start': function () {
      var tm = state.timer;
      var remaining = tm ? tm.remaining : state.settings.focusMin * 60000;
      var total = tm ? tm.total : remaining;
      state.timer = { phase: tm ? tm.phase : 'focus', running: true, total: total, remaining: remaining, endAt: Date.now() + remaining };
      save(); vibrate(30); render(false);
      focusAfter('#timer-pause');
    },
    'timer-pause': function () {
      var tm = state.timer; tm.remaining = Math.max(0, tm.endAt - Date.now()); tm.running = false;
      save(); render(false);
      focusAfter('#timer-start');
    },
    'timer-reset': function () { state.timer = null; save(); render(false); focusAfter('#timer-reset'); },
    'routine-toggle': function () { ui.player.toggle(); render(true); },
    'routine-next': function () { ui.player.next(); },
    'routine-prev': function () { ui.player.prev(); },
    'scan-mode': function (el) {
      P.stop(); stopTilt(); stopScanner();
      ui.scanMode = el.getAttribute('data-mode');
      if (routeParam()) { history.replaceState(null, '', '#/scan'); lastParam = null; }
      render(false);
      focusAfter('#mode-' + ui.scanMode);
    },
    'pos-start': function (el) {
      if (P.isRunning()) { P.stop(); el.innerHTML = icon('camera') + esc(t('pos.start')); document.getElementById('pos-calibrate').disabled = true; return; }
      state.postureUsed = true; save();
      el.innerHTML = icon('x') + esc(t('pos.stop'));
      P.start({
        video: document.getElementById('pos-video'),
        canvas: document.getElementById('pos-canvas'),
        guide: document.getElementById('pos-guide'),
        placeholder: document.getElementById('pos-placeholder'),
        status: document.getElementById('pos-status'),
        scoreEl: document.getElementById('pos-score'),
        calibrateBtn: document.getElementById('pos-calibrate'),
        hint: document.getElementById('pos-hint'),
        t: t, speak: speak, vibrate: vibrate
      }).then(function (ok) { if (!ok) { var b = document.getElementById('pos-start'); if (b) b.innerHTML = icon('camera') + esc(t('pos.start')); } });
    },
    'pos-calibrate': function () { P.calibrate(); },
    'tilt-start': function () { startTilt(); },
    'desk-start': function () { ui.desk = freshDesk(); ui.desk.step = 'scan'; render(false); focusAfter('#desk-continue'); },
    'desk-nocam': function () { ui.desk = freshDesk(); ui.desk.step = 'questions'; render(false); focusFirst('#desk-q-title'); },
    'desk-again': function () { if (scanner) { scanner.remeasure(); ui.desk.cam = null; } else { startScanner(); } announce(t('dk.live.hold')); },
    'desk-questions': function () { stopScanner(); ui.desk.step = 'questions'; render(false); focusFirst('#desk-q-title'); },
    'desk-back': function () {
      stopScanner();
      ui.desk.step = ui.desk.step === 'questions' && ui.desk.cam ? 'scan' : 'intro';
      render(false);
      focusAfter('#mode-desk');
    },
    'desk-last': function () { ui.desk = freshDesk(); ui.desk.report = H.load().desk; ui.desk.step = 'report'; render(false); focusFirst('#desk-report-title'); },
    'desk-redo': function () { ui.desk = freshDesk(); render(false); focusAfter('[data-action="desk-start"]'); },
    'desk-read': function () { speak(deskSpeech(ui.desk.report), true); },
    'ask': function (el) { ask(el.getAttribute('data-text')); },
    'ask-voice': function (el) {
      var R = window.SpeechRecognition || window.webkitSpeechRecognition;
      var rec = new R();
      rec.lang = SPEECH_LOCALE[state.settings.lang];
      rec.onresult = function (e) { ask(e.results[0][0].transcript); };
      rec.onerror = function () { toast(t('as.voiceError')); };
      el.setAttribute('aria-pressed', 'true');
      rec.onend = function () { el.setAttribute('aria-pressed', 'false'); };
      rec.start();
      vibrate(30);
    },
    'toggle': function (el) {
      var key = el.getAttribute('data-key');
      setSetting(key, !state.settings[key]);
      el.setAttribute('aria-checked', String(state.settings[key]));
      vibrate(15);
      if (key === 'voice' && state.settings.voice) speak(t('set.voice') + ': ' + t('common.on'));
    },
    'notify': function () {
      Notification.requestPermission().then(function (p) { toast(p === 'granted' ? t('set.notifyYes') : t('set.notifyNo')); });
    },
    'export': function () {
      var blob = new Blob([JSON.stringify({ app: state, shared: H.load() }, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'ergo-companion-data.json';
      document.body.appendChild(a); a.click(); a.remove();
    },
    'replay-ob': function () { ui.obStep = 0; location.hash = '#/welcome'; },
    'reset': function () {
      if (!window.confirm(t('set.resetConfirm'))) return;
      try { localStorage.removeItem(STORE_KEY); localStorage.removeItem(H.KEY); } catch (e) { /* ignore */ }
      state = loadState(); ui.obStep = 0; ui.desk = freshDesk(); applySettings(); location.hash = '#/welcome'; render(false);
    },
    'close-sheet': function () { closeSheet(); }
  };

  function storeAnswer() {
    var w = ui.wiz; var field = (w.mode === 'quick' ? QUICK : FULL)[w.i];
    if (QUESTIONS[field].type === 'num') return;
    var checked = screenEl.querySelector('input[name="q"]:checked');
    if (checked) w.draft[field] = checked.value;
  }
  function updateNum(v) {
    var out = document.getElementById('num-out');
    if (out) out.innerHTML = v + '<small>' + esc(t('common.hours')) + '</small>';
    var range = document.getElementById('num-range');
    if (range) { range.value = v; range.setAttribute('aria-valuetext', v + ' ' + t('common.hours')); }
  }

  var sheetReturnFocus = null;
  function openRegion(id) {
    var last = latest();
    var r = REGIONS.filter(function (x) { return x.id === id; })[0];
    sheetReturnFocus = document.activeElement;
    var html = '<div class="sheet-backdrop" data-action="close-sheet"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" data-stop>' +
      '<div class="grab" aria-hidden="true"></div>' +
      r.targets.map(function (x, i) {
        return '<h2 ' + (i === 0 ? 'id="sheet-title" ' : '') + 'class="h2 row between" style="margin-top:' + (i ? '1.25rem' : '0') + '">' + esc(t('tgt.' + x)) + sevChip(M.SEVERITIES[last.scores[x]]) + '</h2>' +
          '<p class="subtitle">' + esc(t('res.why.' + x)) + '</p>';
      }).join('') +
      '<button class="btn btn-primary btn-block" style="margin-top:1.25rem" data-action="close-sheet">' + esc(t('common.close')) + '</button></div></div>';
    var wrap = document.createElement('div');
    wrap.innerHTML = html;
    var node = wrap.firstChild;
    document.querySelector('.device').appendChild(node);
    node.querySelector('.btn').focus();
  }
  function closeSheet() {
    var s = document.querySelector('.sheet-backdrop');
    if (!s) return;
    s.remove();
    if (sheetReturnFocus) sheetReturnFocus.focus();
  }

  // ============================================================== WIRING
  function onClick(e) {
    var target = e.target.closest('[data-action]');
    if (!target) return;
    if (target.classList.contains('sheet-backdrop') && e.target.closest('[data-stop]') && !e.target.closest('.btn')) return;
    var fn = ACTIONS[target.getAttribute('data-action')];
    if (fn) { e.preventDefault(); fn(target, e); }
  }
  function onKey(e) {
    // SVG regions act as buttons for keyboard users.
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[role="button"][data-action]')) {
      e.preventDefault();
      onClick({ target: e.target, preventDefault: function () {} });
    }
    if (e.key === 'Escape') closeSheet();
  }
  function onChange(e) {
    var el = e.target;
    var key = el.getAttribute('data-change');
    if (!key) return;
    if (key === 'scale') {
      setSetting('scale', Number(el.value));
      el.setAttribute('aria-valuetext', el.value + '%');
      Array.prototype.forEach.call(document.querySelectorAll('[data-scale-out]'), function (n) { n.textContent = el.value + '%'; });
    } else if (key === 'lang') {
      setSetting('lang', el.value);
      ui.chat = [];
      render(true);
      var radio = screenEl.querySelector('input[name="lang"][value="' + el.value + '"]');
      if (radio) radio.focus();
      announce(t('set.language') + ': ' + el.parentNode.textContent);
    } else if (key === 'audience') {
      H.update(function (d) { d.audience = el.value; });
    } else if (key === 'theme') {
      setSetting('theme', el.value);
    } else if (key === 'focusMin') {
      setSetting('focusMin', Number(el.value)); state.timer = null; save();
    } else if (key === 'num') {
      var w = ui.wiz; var field = (w.mode === 'quick' ? QUICK : FULL)[w.i];
      w.draft[field] = Number(el.value); updateNum(Number(el.value));
    }
  }
  function onSubmit(e) {
    if (e.target.getAttribute('data-action-submit') === 'ask-form') {
      e.preventDefault();
      ask(document.getElementById('ask-input').value);
    } else if (e.target.id === 'desk-form') {
      e.preventDefault();
      deskSubmit();
    }
  }

  // ?demo=1 seeds a week of sample check-ins, breaks and habits (for usability
  // tests and the video). ?lang=fr|ar and ?theme=dark|light can be combined.
  function applyUrlOptions() {
    var params = new URLSearchParams(location.search);
    if (params.get('lang') && I18N[params.get('lang')]) state.settings.lang = params.get('lang');
    if (params.get('theme')) state.settings.theme = params.get('theme');
    if (params.get('demo') && !state.history.length) {
      var profiles = [
        { daily_sitting_hours: 9, daily_screen_time: 10, study_posture: 'heavily_slouched', regular_breaks: 'rarely', screen_eye_level: 'no', seat_type: 'no_chair', study_location: 'bed', stress_level: 'high', sleep_duration: '5-6h' },
        { daily_sitting_hours: 8, daily_screen_time: 9, study_posture: 'heavily_slouched', regular_breaks: 'rarely', screen_eye_level: 'no', seat_type: 'wooden', stress_level: 'high', sleep_duration: '5-6h' },
        { daily_sitting_hours: 8, daily_screen_time: 8, study_posture: 'slightly_slouched', regular_breaks: '60-120min', screen_eye_level: 'no', seat_type: 'wooden', stress_level: 'high' },
        { daily_sitting_hours: 7, daily_screen_time: 7, study_posture: 'slightly_slouched', regular_breaks: '60-120min', screen_eye_level: 'sometimes', seat_type: 'wooden' },
        { daily_sitting_hours: 7, daily_screen_time: 6, study_posture: 'slightly_slouched', regular_breaks: '30-60min', screen_eye_level: 'yes', seat_type: 'wooden', break_movement: 'yes' },
        { daily_sitting_hours: 6, daily_screen_time: 6, study_posture: 'upright', regular_breaks: '30-60min', screen_eye_level: 'yes', seat_type: 'wooden', break_movement: 'yes' },
        { daily_sitting_hours: 6, daily_screen_time: 7, study_posture: 'slightly_slouched', regular_breaks: '60-120min', screen_eye_level: 'yes', seat_type: 'wooden', input_method: 'trackpad' }
      ];
      var habits = [['water'], ['water', 'sleep'], ['screen', 'water', 'breaks'], ['screen', 'breaks', 'stretch', 'water'],
        ['screen', 'breaks', 'stretch', 'eyes', 'water'], ['screen', 'breaks', 'stretch', 'eyes', 'desk', 'water'], ['screen', 'breaks', 'water', 'desk']];
      var shared = H.load();
      profiles.forEach(function (p, i) {
        var date = new Date(); date.setDate(date.getDate() - (6 - i)); date.setHours(18, 0, 0, 0);
        var profile = Object.assign({}, M.DEFAULT_PROFILE, p);
        var r = M.predict(profile);
        state.history.push({ date: date.toISOString(), ergo: r.ergo, scores: r.scores, targets: r.targets, top: r.top, profile: profile });
        state.breaks.push(date.toISOString());
        shared.habits[H.dayKey(date)] = habits[i];
      });
      if (!shared.audience) shared.audience = 'uni';
      H.save(shared);
      state.profile = state.history[state.history.length - 1].profile;
    }
    if (params.get('demo')) state.onboarded = true;
    if (params.toString()) save();
  }

  function init() {
    applyUrlOptions();
    screenEl = document.getElementById('screen');
    liveEl = document.getElementById('sr-live');
    tabbarEl = document.getElementById('tabbar');
    applySettings();
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    document.addEventListener('change', onChange);
    document.addEventListener('input', function (e) { var k = e.target.getAttribute('data-change'); if (k === 'scale' || k === 'num') onChange(e); });
    document.addEventListener('submit', onSubmit);
    window.addEventListener('hashchange', function () { render(false); });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applySettings);
    setInterval(tickTimer, 1000);
    if (!location.hash) location.hash = state.onboarded ? '#/home' : '#/welcome';
    render(false);
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline cache is optional */ });
    }
  }

  window.SECApp = { t: t };
  document.addEventListener('DOMContentLoaded', init);
})();
