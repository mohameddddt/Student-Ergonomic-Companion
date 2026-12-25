/*
 * Applies the visitor's display preferences before the page paints, so there
 * is no flash of the wrong theme, size or direction. Loaded in <head>.
 * Copy of website/js/prefs.js, kept as a classic script so it runs before paint.
 * URL options for demos and tests: ?lang=en|fr|ar  ?theme=light|dark
 */
(function () {
  'use strict';

  var KEY = 'sec.web.prefs';
  var nav = (navigator.language || 'en').slice(0, 2);
  var DEFAULTS = { lang: nav === 'fr' || nav === 'ar' ? nav : 'en', scale: 100, theme: 'system', contrast: false, cvd: false, font: false, motion: false, underline: false, voice: false };

  function load() {
    var p = {};
    try { p = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { p = {}; }
    var out = {};
    Object.keys(DEFAULTS).forEach(function (k) { out[k] = p[k] !== undefined ? p[k] : DEFAULTS[k]; });
    var q = new URLSearchParams(location.search);
    if (['en', 'fr', 'ar'].indexOf(q.get('lang')) >= 0) out.lang = q.get('lang');
    if (['light', 'dark', 'system'].indexOf(q.get('theme')) >= 0) out.theme = q.get('theme');
    return out;
  }

  function save(p) {
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* private mode */ }
  }

  function apply(p) {
    var root = document.documentElement;
    var dark = p.theme === 'dark' || (p.theme === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root.lang = p.lang;
    root.dir = p.lang === 'ar' ? 'rtl' : 'ltr';
    root.style.setProperty('--scale', String(p.scale / 100));
    root.classList.toggle('dark', !!dark);
    root.classList.toggle('hc', !!p.contrast);
    root.classList.toggle('cvd', !!p.cvd);
    root.classList.toggle('readable', !!p.font);
    root.classList.toggle('reduce-motion', !!p.motion);
    root.classList.toggle('underline', !!p.underline);
  }

  var prefs = load();
  apply(prefs);
  window.SECPrefs = { KEY: KEY, DEFAULTS: DEFAULTS, load: load, save: save, apply: apply, current: prefs };
})();
