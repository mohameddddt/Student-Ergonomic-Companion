/*
 * Site shell: translation, header and footer, language switch, the
 * accessibility panel (Alt+A), speech, toasts and screen-reader
 * announcements. Pages register a render callback with Site.onLang() so
 * their dynamic content follows the language.
 *
 * Static text lives in the HTML in English and carries a data-i18n key;
 * French and Arabic come from js/strings.js. Missing keys fall back to
 * English, so a page never shows a raw key.
 */
(function () {
  'use strict';

  var Prefs = window.SECPrefs;
  var prefs = Prefs.current;
  var W = window.WebStrings;
  var C = window.ErgoContent;
  var icon = window.ErgoIcons.svg;
  var listeners = [];
  var ready = false;
  var liveEl;

  // ------------------------------------------------------------------ i18n
  function lookup(lang, key) {
    if (W[lang] && W[lang][key] !== undefined) return W[lang][key];
    if (C[lang] && C[lang][key] !== undefined) return C[lang][key];
    return undefined;
  }
  function t(key, vars) {
    var s = lookup(prefs.lang, key);
    if (s === undefined) s = lookup('en', key);
    if (s === undefined) s = key;
    if (typeof s === 'string' && vars) s = s.replace(/\{\{(\w+)\}\}/g, function (_, k) { return vars[k] !== undefined ? vars[k] : ''; });
    return s;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  // English text is kept from the HTML the first time a node is translated.
  function translateStatic(root) {
    var scope = root || document;
    scope.querySelectorAll('[data-i18n]').forEach(function (el) {
      if (el.__en === undefined) el.__en = el.textContent;
      var v = prefs.lang === 'en' ? undefined : lookup(prefs.lang, el.getAttribute('data-i18n'));
      el.textContent = v !== undefined ? v : el.__en;
    });
    scope.querySelectorAll('[data-i18n-html]').forEach(function (el) {
      if (el.__en === undefined) el.__en = el.innerHTML;
      var v = prefs.lang === 'en' ? undefined : lookup(prefs.lang, el.getAttribute('data-i18n-html'));
      el.innerHTML = v !== undefined ? v : el.__en;
    });
    scope.querySelectorAll('[data-i18n-attr]').forEach(function (el) {
      el.__enAttr = el.__enAttr || {};
      el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
        var parts = pair.split(':');
        var attr = parts[0].trim(), key = parts[1].trim();
        if (el.__enAttr[attr] === undefined) el.__enAttr[attr] = el.getAttribute(attr) || '';
        var v = prefs.lang === 'en' ? undefined : lookup(prefs.lang, key);
        el.setAttribute(attr, v !== undefined ? v : el.__enAttr[attr]);
      });
    });
    var titleKey = document.body.getAttribute('data-title');
    if (titleKey) document.title = t(titleKey) + ' · ' + t('brand.name');
  }

  // ---------------------------------------------------------------- header
  var NAV = [
    ['index.html', 'home', 'nav.home'],
    ['desk-check.html', 'desk', 'nav.desk'],
    ['posture.html', 'posture', 'nav.posture'],
    ['stretches.html', 'stretches', 'nav.stretches'],
    ['habits.html', 'habits', 'nav.habits'],
    ['help.html', 'help', 'nav.help']
  ];
  // The SomaTrack mascot. Decorative: the brand name next to it is the link text.
  var LOGO = '<img class="brand-mark" src="assets/visuals/logo.png?v=2" width="128" height="123" alt="">';
  var REPO = 'https://github.com/mohameddddt/Student-Ergonomic-Companion';

  // Language picker: a button that opens a styled listbox (a native <select>
  // popup cannot be themed). Arrow keys, Home/End, Enter/Space and Escape work.
  var LANGS = [['en', 'English', 'EN'], ['fr', 'Français', 'FR'], ['ar', 'العربية', 'ع']];
  function langMenu() {
    var cur = LANGS.filter(function (l) { return l[0] === prefs.lang; })[0] || LANGS[0];
    return '<div class="lang-menu">' +
      '<button type="button" class="lang-btn" id="lang-select" aria-haspopup="listbox" aria-expanded="false" aria-controls="lang-list" aria-label="' + esc(t('lang.label')) + ': ' + cur[1] + '">' +
      icon('globe', 'icon-sm') + '<span class="lang-name" lang="' + cur[0] + '">' + cur[1] + '</span><span class="lang-code" lang="' + cur[0] + '" aria-hidden="true">' + cur[2] + '</span>' +
      '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg></button>' +
      '<ul class="lang-list" id="lang-list" role="listbox" tabindex="-1" aria-label="' + esc(t('lang.label')) + '" hidden>' +
      LANGS.map(function (l) {
        var on = l[0] === prefs.lang;
        return '<li role="option" id="lang-opt-' + l[0] + '" data-lang="' + l[0] + '" lang="' + l[0] + '" aria-selected="' + on + '">' +
          '<span class="lang-code" aria-hidden="true">' + l[2] + '</span><span>' + l[1] + '</span>' + (on ? icon('check', 'icon-sm tick') : '') + '</li>';
      }).join('') + '</ul></div>';
  }

  function bindLangMenu() {
    var btn = document.getElementById('lang-select');
    var list = document.getElementById('lang-list');
    var opts = [].slice.call(list.querySelectorAll('[role="option"]'));
    var active = 0;
    function setActive(i) {
      active = (i + opts.length) % opts.length;
      opts.forEach(function (o, j) { o.classList.toggle('active', j === active); });
      list.setAttribute('aria-activedescendant', opts[active].id);
    }
    function open() {
      list.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      setActive(Math.max(0, opts.findIndex(function (o) { return o.getAttribute('aria-selected') === 'true'; })));
      list.focus();
      document.addEventListener('pointerdown', outside, true);
    }
    function close(refocus) {
      if (list.hidden) return;
      list.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      document.removeEventListener('pointerdown', outside, true);
      if (refocus) btn.focus();
    }
    function choose(i) {
      var lang = opts[i].getAttribute('data-lang');
      close(true);
      if (lang !== prefs.lang) setPref('lang', lang);
    }
    function outside(e) { if (!e.target.closest('.lang-menu')) close(false); }
    btn.addEventListener('click', function () { if (list.hidden) open(); else close(true); });
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); if (e.key === 'ArrowUp') setActive(opts.length - 1); }
    });
    list.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
      else if (e.key === 'End') { e.preventDefault(); setActive(opts.length - 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active); }
      else if (e.key === 'Escape') { e.preventDefault(); close(true); }
      else if (e.key === 'Tab') { close(false); }
    });
    list.addEventListener('focusout', function (e) { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('.lang-menu')) close(false); });
    opts.forEach(function (o, i) {
      o.addEventListener('pointermove', function () { if (active !== i) setActive(i); });
      o.addEventListener('click', function () { choose(i); });
    });
  }

  function renderHeader() {
    var page = document.body.getAttribute('data-page');
    var el = document.getElementById('site-header');
    if (!el) return;
    el.innerHTML = '<div class="container header-inner">' +
      '<a class="brand" href="index.html">' + LOGO + '<span class="brand-name">' + esc(t('brand.name')) + '</span></a>' +
      '<nav class="main-nav" id="main-nav" aria-label="' + esc(t('nav.label')) + '"><ul>' +
      NAV.map(function (n) {
        return '<li><a href="' + n[0] + '"' + (n[1] === page ? ' aria-current="page"' : '') + '>' + esc(t(n[2])) + '</a></li>';
      }).join('') + '<li><a href="../app/index.html">' + esc(t('nav.app')) + '</a></li></ul></nav>' +
      '<div class="header-tools">' +
      langMenu() +
      '<button type="button" class="icon-btn" id="a11y-open" aria-haspopup="dialog" aria-keyshortcuts="Alt+A" aria-label="' + esc(t('a11y.open')) + '" title="' + esc(t('a11y.open')) + ' (Alt+A)">' + icon('a11y') + '</button>' +
      '<a class="btn btn-primary header-cta" href="desk-check.html">' + esc(t('nav.cta')) + '</a>' +
      '<button type="button" class="icon-btn menu-btn" id="menu-btn" aria-expanded="false" aria-controls="main-nav" aria-label="' + esc(t('nav.menu')) + '">' + icon('menu') + '</button>' +
      '</div></div>';
    bindLangMenu();
    document.getElementById('a11y-open').addEventListener('click', openPanel);
    var menuBtn = document.getElementById('menu-btn');
    menuBtn.addEventListener('click', function () {
      var nav = document.getElementById('main-nav');
      var open = !nav.classList.contains('open');
      nav.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
    });
  }

  function renderFooter() {
    var el = document.getElementById('site-footer');
    if (!el) return;
    el.innerHTML = '<div class="container"><div class="footer-grid">' +
      '<div><a class="brand" href="index.html">' + LOGO + '<span class="brand-name">' + esc(t('brand.name')) + '</span></a>' +
      '<p class="muted" style="margin-top:1rem;max-width:22rem">' + esc(t('footer.about')) + '</p></div>' +
      '<nav aria-label="' + esc(t('footer.toolsNav')) + '"><h2>' + esc(t('footer.tools')) + '</h2><ul>' +
      NAV.slice(1, 5).map(function (n) { return '<li><a href="' + n[0] + '">' + esc(t(n[2])) + '</a></li>'; }).join('') +
      '<li><a href="../app/index.html">' + esc(t('nav.app')) + '</a></li></ul></nav>' +
      '<nav aria-label="' + esc(t('footer.infoNav')) + '"><h2>' + esc(t('footer.info')) + '</h2><ul>' +
      '<li><a href="help.html">' + esc(t('nav.help')) + '</a></li>' +
      '<li><a href="accessibility.html">' + esc(t('footer.a11y')) + '</a></li>' +
      '<li><a href="privacy.html">' + esc(t('footer.privacy')) + '</a></li></ul></nav>' +
      '<nav aria-label="' + esc(t('footer.project')) + '"><h2>' + esc(t('footer.project')) + '</h2><ul>' +
      '<li><a href="' + REPO + '">' + esc(t('footer.github')) + '</a></li>' +
      '<li><a href="' + REPO + '/tree/main/docs#readme">' + esc(t('footer.docs')) + '</a></li></ul></nav></div>' +
      '<div class="footer-bottom"><span>' + esc(t('footer.disclaimer')) + '</span><span>' + esc(t('footer.course')) + '</span></div></div>';
  }

  // ------------------------------------------------- accessibility panel
  var panel, panelReturn;

  function switchRow(key, label, hint) {
    var id = 'pref-' + key;
    return '<div class="setting"><div><span class="label" id="' + id + '-l">' + esc(t(label)) + '</span><span class="hint" id="' + id + '-h">' + esc(t(hint)) + '</span></div>' +
      '<button type="button" class="switch" role="switch" id="' + id + '" data-pref="' + key + '" aria-checked="' + !!prefs[key] + '" aria-labelledby="' + id + '-l" aria-describedby="' + id + '-h"></button></div>';
  }
  function radios(name, values, labels) {
    return '<div class="radio-row">' + values.map(function (v, i) {
      return '<label class="choice"><input type="radio" name="pref-' + name + '" value="' + v + '" data-pref-radio="' + name + '"' + (String(prefs[name]) === String(v) ? ' checked' : '') + '>' + esc(labels[i]) + '</label>';
    }).join('') + '</div>';
  }

  function buildPanel() {
    if (panel) panel.remove();
    panel = document.createElement('dialog');
    panel.className = 'a11y';
    panel.setAttribute('aria-labelledby', 'a11y-title');
    panel.innerHTML = '<div class="a11y-inner">' +
      '<div class="a11y-head"><h2 id="a11y-title">' + esc(t('a11y.title')) + '</h2>' +
      '<button type="button" class="icon-btn" data-close aria-label="' + esc(t('a11y.close')) + '">' + icon('x') + '</button></div>' +
      '<p class="small muted">' + esc(t('a11y.intro')) + '</p>' +
      '<fieldset class="plain"><legend>' + esc(t('a11y.size')) + '</legend>' + radios('scale', [100, 115, 130, 150], ['100%', '115%', '130%', '150%']) + '</fieldset>' +
      '<fieldset class="plain"><legend>' + esc(t('a11y.theme')) + '</legend>' + radios('theme', ['system', 'light', 'dark'], [t('a11y.themeSystem'), t('a11y.themeLight'), t('a11y.themeDark')]) + '</fieldset>' +
      switchRow('contrast', 'a11y.contrast', 'a11y.contrastHint') +
      switchRow('cvd', 'a11y.cvd', 'a11y.cvdHint') +
      switchRow('font', 'a11y.font', 'a11y.fontHint') +
      switchRow('underline', 'a11y.underline', 'a11y.underlineHint') +
      switchRow('motion', 'a11y.motion', 'a11y.motionHint') +
      switchRow('voice', 'a11y.voice', 'a11y.voiceHint') +
      '<button type="button" class="btn btn-secondary" style="margin-top:1.25rem;width:100%" data-reset>' + esc(t('a11y.reset')) + '</button>' +
      '<p class="small muted" style="margin-top:1rem">' + esc(t('a11y.shortcut')) + ' <a href="accessibility.html">' + esc(t('a11y.statement')) + '</a></p></div>';
    document.body.appendChild(panel);
    panel.addEventListener('click', function (e) {
      if (e.target === panel || e.target.closest('[data-close]')) { closePanel(); return; }
      var sw = e.target.closest('[data-pref]');
      if (sw) {
        var key = sw.getAttribute('data-pref');
        setPref(key, !prefs[key], true);
        sw.setAttribute('aria-checked', String(!!prefs[key]));
        if (key === 'voice' && prefs.voice) speak(t('a11y.voice') + ': ' + t('common.on'));
      }
      if (e.target.closest('[data-reset]')) {
        Object.keys(Prefs.DEFAULTS).forEach(function (k) { if (k !== 'lang') prefs[k] = Prefs.DEFAULTS[k]; });
        Prefs.save(prefs); Prefs.apply(prefs);
        buildPanel(); panel.showModal();
        announce(t('a11y.resetDone'));
      }
    });
    panel.addEventListener('change', function (e) {
      var name = e.target.getAttribute('data-pref-radio');
      if (!name) return;
      setPref(name, name === 'scale' ? Number(e.target.value) : e.target.value, true);
    });
    panel.addEventListener('close', function () { if (panelReturn) panelReturn.focus(); });
  }

  function openPanel() {
    panelReturn = document.activeElement;
    buildPanel();
    panel.showModal();
    var first = panel.querySelector('input:checked');
    if (first) first.focus();
  }
  function closePanel() { if (panel && panel.open) panel.close(); }

  function setPref(key, value, quiet) {
    prefs[key] = value;
    Prefs.save(prefs);
    Prefs.apply(prefs);
    if (key === 'lang') {
      renderAll();
      var sel = document.getElementById('lang-select');
      if (sel) sel.focus();
      announce(t('lang.changed'));
    } else if (!quiet) {
      renderAll();
    }
  }

  // ------------------------------------------------------- feedback helpers
  var SPEECH = { en: 'en-US', fr: 'fr-FR', ar: 'ar-DZ' };
  function speak(text, force) {
    if (!('speechSynthesis' in window)) return false;
    if (!force && !prefs.voice) return false;
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = SPEECH[prefs.lang];
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
    return true;
  }
  function stopSpeech() { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }
  function announce(msg) {
    if (!liveEl) return;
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
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 4000);
  }
  function beep() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      var ctx = new Ctx();
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; g.gain.value = 0.08;
      o.connect(g); g.connect(ctx.destination); o.start();
      setTimeout(function () { o.stop(); ctx.close(); }, 350);
    } catch (e) { /* no audio */ }
  }

  // ------------------------------------------------------------------ boot
  function renderAll() {
    renderHeader();
    renderFooter();
    translateStatic();
    listeners.forEach(function (fn) { fn(); });
  }

  function init() {
    liveEl = document.createElement('div');
    liveEl.className = 'sr-only';
    liveEl.setAttribute('aria-live', 'polite');
    liveEl.setAttribute('aria-atomic', 'true');
    document.body.appendChild(liveEl);
    // Fill decorative icon slots: <span data-icon="ruler"></span>
    document.querySelectorAll('[data-icon]').forEach(function (el) { el.innerHTML = icon(el.getAttribute('data-icon'), el.getAttribute('data-icon-class') || 'icon'); });
    ready = true;
    renderAll();
    document.addEventListener('keydown', function (e) {
      if (e.altKey && (e.key === 'a' || e.key === 'A')) { e.preventDefault(); if (panel && panel.open) closePanel(); else openPanel(); }
      if (e.key === 'Escape') {
        var nav = document.getElementById('main-nav');
        if (nav && nav.classList.contains('open')) { nav.classList.remove('open'); var b = document.getElementById('menu-btn'); b.setAttribute('aria-expanded', 'false'); b.focus(); }
      }
    });
    if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { Prefs.apply(prefs); });
  }

  window.Site = {
    t: t,
    esc: esc,
    icon: icon,
    prefs: prefs,
    lang: function () { return prefs.lang; },
    onLang: function (fn) { listeners.push(fn); if (ready) fn(); },
    translate: translateStatic,
    speak: speak,
    stopSpeech: stopSpeech,
    announce: announce,
    toast: toast,
    beep: beep,
    openPanel: openPanel
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
