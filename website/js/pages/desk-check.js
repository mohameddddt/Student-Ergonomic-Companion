/*
 * AR desk-check page: prepare -> live AR scan -> checklist -> report.
 * Measurement and scoring live in shared/deskcheck.js; this file is the UI.
 */
(function () {
  'use strict';

  var S = window.Site, D = window.ErgoDesk, H = window.ErgoHabits;
  var t = S.t, esc = S.esc, icon = S.icon;
  var DIAG_FOV = 75; // typical laptop webcam, diagonal degrees

  var step = 1;
  var scanner = null;
  var cam = null;        // { m, codes } once the scan has a result
  var live = null;       // latest live codes, for the live list
  var answers = {};      // item -> code chosen in the checklist
  var report = null;
  var lastLiveRender = 0;

  var NORMAL = { too_close: 'close', too_low: 'low' };
  var STATUS_ICON = { ok: 'ok', warn: 'warn', bad: 'stop', na: 'minusCircle' };

  function chip(status) {
    return '<span class="chip chip-' + status + '">' + icon(STATUS_ICON[status], 'icon-sm') + esc(t('status.' + status)) + '</span>';
  }
  function $(id) { return document.getElementById(id); }

  // ------------------------------------------------------------- steps
  function go(n, initial) {
    step = n;
    for (var i = 1; i <= 4; i++) $('step-' + i).hidden = i !== n;
    document.querySelectorAll('#stepper li').forEach(function (li) {
      var s = Number(li.getAttribute('data-step'));
      if (s === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      li.classList.toggle('done', s < n);
    });
    if (n !== 2 && scanner) { scanner.stop(); scanner = null; }
    if (n === 3) renderQuestions();
    if (n === 4) renderReport();
    if (initial) return;
    var h = $('step-' + n).querySelector('h2');
    if (h) { h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    S.announce(t('desk.stepAnnounce', { n: n, name: t('desk.s' + n) }));
  }

  // -------------------------------------------------------------- scan
  function setStatus(text, kind) {
    var el = $('dk-status');
    el.hidden = false;
    var cls = 'status top' + (kind ? ' ' + kind : '');
    if (el.className !== cls) el.className = cls;
    if (el.textContent !== text) el.textContent = text; // live region: write only on change
  }
  function setProgress(frac) {
    var pct = Math.round(Math.min(1, frac) * 100);
    var bar = $('dk-progress');
    bar.setAttribute('aria-valuenow', String(pct));
    bar.firstElementChild.style.width = pct + '%';
  }

  function startScan() {
    go(2);
    cam = null; live = null;
    setProgress(0);
    renderLive();
    $('dk-placeholder').hidden = false;
    scanner = D.createScanner({
      video: $('dk-video'),
      canvas: $('dk-canvas'),
      diagFov: DIAG_FOV,
      t: t,
      onStatus: function (kind, frac) {
        if (kind === 'loading') { $('dk-placeholder').hidden = true; setStatus(t('pos.loading')); }
        if (kind === 'noface') setStatus(t('dk.live.noFace'), 'bad');
        if (kind === 'measuring' && !cam) { setStatus(t('dk.live.hold')); setProgress(frac); }
        if (kind === 'error') { setStatus(t('pos.cameraError'), 'bad'); S.announce(t('pos.cameraError')); }
        if (kind === 'nomodel') { setStatus(t('desk.scan.nomodel'), 'bad'); S.announce(t('desk.scan.nomodel')); }
      },
      onLive: function (m, codes) {
        live = { m: m, codes: codes };
        var now = Date.now();
        if (now - lastLiveRender > 300) { lastLiveRender = now; renderLive(); }
      },
      onResult: function (m, codes) {
        cam = { m: m, codes: codes };
        setProgress(1);
        setStatus(t('dk.live.done'), 'good');
        S.announce(t('dk.live.done') + ' ' + summaryText(codes, m));
        S.speak(t('dk.live.done'));
        renderLive();
      }
    });
    scanner.start();
  }

  function itemText(id, code, m) {
    var s = t('dk.' + id + '.r.' + code);
    if (id === 'distance' && m) s += ' (≈ ' + m.distance + ' cm)';
    return s;
  }
  function summaryText(codes, m) {
    return D.CAMERA_ITEMS.filter(function (id) { return codes[id]; }).map(function (id) { return t('dk.' + id + '.t') + ': ' + itemText(id, codes[id], m) + '.'; }).join(' ');
  }

  function renderLive() {
    var src = cam || live;
    $('dk-live').innerHTML = D.CAMERA_ITEMS.map(function (id) {
      var code = src && src.codes[id];
      var status = D.statusOf(code);
      return '<li><span class="bubble" style="margin:0;width:2.5rem;height:2.5rem">' + icon(D.ICON[id], 'icon-sm') + '</span>' +
        '<span class="what"><strong>' + esc(t('dk.' + id + '.t')) + '</strong><span>' + esc(code ? itemText(id, code, src.m) : t('desk.scan.pending')) + '</span></span>' + chip(status) + '</li>';
    }).join('');
  }

  // --------------------------------------------------------- checklist
  function question(id) {
    var camCode = cam && cam.codes[id];
    var chosen = answers[id] !== undefined ? answers[id] : camCode ? (NORMAL[camCode] || camCode) : null;
    return '<fieldset class="question"><legend>' + icon(D.ICON[id], 'icon') + esc(t('dk.q.' + id)) + '</legend>' +
      (camCode ? '<p class="measured-note">' + icon('camera', 'icon-sm') + esc(t('dk.measured') + ': ' + itemText(id, camCode, cam.m)) + '</p>' : '') +
      '<div class="choices">' + D.OPTIONS[id].map(function (code) {
        return '<label class="choice"><input type="radio" name="q-' + id + '" value="' + code + '"' + (chosen === code ? ' checked' : '') + '><span class="dot" aria-hidden="true"></span>' + esc(t('dk.o.' + id + '.' + code)) + '</label>';
      }).join('') + '</div></fieldset>';
  }

  function renderQuestions() {
    var html = '<h3>' + esc(t('desk.list.screen')) + '</h3>' + D.ASKABLE.map(question).join('');
    if (cam && cam.codes.shoulders) {
      html += '<p class="measured-note" style="margin:-0.5rem 0 1.5rem">' + icon('camera', 'icon-sm') + esc(t('dk.shoulders.t') + ': ' + t('dk.shoulders.r.' + cam.codes.shoulders)) + '</p>';
    }
    html += '<h3>' + esc(t('desk.list.body')) + '</h3>' + D.MANUAL_ITEMS.map(question).join('');
    $('dk-questions').innerHTML = html;
  }

  function readAnswers() {
    D.ASKABLE.concat(D.MANUAL_ITEMS).forEach(function (id) {
      var el = document.querySelector('input[name="q-' + id + '"]:checked');
      if (el) answers[id] = el.value;
    });
  }

  function buildReport() {
    var input = {};
    D.ASKABLE.concat(D.MANUAL_ITEMS).forEach(function (id) {
      var code = answers[id];
      if (!code) return;
      var camCode = cam && cam.codes[id];
      // Keep the camera's finer result when the student confirmed it.
      if (camCode && (NORMAL[camCode] || camCode) === code) input[id] = { code: camCode, source: 'camera', value: id === 'distance' ? cam.m.distance : undefined };
      else input[id] = { code: code, source: 'self' };
    });
    if (cam && cam.codes.shoulders) input.shoulders = { code: cam.codes.shoulders, source: 'camera' };
    return D.report(input);
  }

  // ------------------------------------------------------------ report
  function scoreColor(grade) { return grade === 'good' ? 'var(--ok)' : grade === 'ok' ? 'var(--warn)' : 'var(--bad)'; }

  function reportSpeech(rep) {
    var fx = D.fixes(rep).slice(0, 5);
    return [t('dk.score') + ': ' + rep.score + ' / 100. ' + t('dk.grade.' + rep.grade) + '.']
      .concat(fx.map(function (f, i) { return (i + 1) + '. ' + t('dk.' + f.id + '.t') + ': ' + t(f.fix); })).join(' ');
  }

  function renderReport() {
    if (!report) return;
    var rep = report;
    var counts = { ok: 0, warn: 0, bad: 0 };
    Object.keys(rep.items).forEach(function (id) { var s = rep.items[id].status; if (counts[s] !== undefined) counts[s]++; });
    var fx = D.fixes(rep).slice(0, 5);
    var order = D.CAMERA_ITEMS.concat(D.MANUAL_ITEMS);
    $('dk-report').innerHTML =
      '<div class="card score-card">' +
      '<div class="ring" style="--value:' + rep.score + ';--color:' + scoreColor(rep.grade) + '" role="img" aria-label="' + esc(t('dk.score') + ': ' + rep.score + ' / 100') + '"><div aria-hidden="true"><div class="value">' + rep.score + '</div><div class="label">' + esc(t('dk.score')) + '</div></div></div>' +
      '<div style="flex:1;min-width:15rem"><h2 tabindex="-1">' + esc(t('desk.rep.title')) + '</h2>' +
      '<p style="font-size:1.25rem;font-weight:600;margin-bottom:0.25rem">' + esc(t('dk.grade.' + rep.grade)) + '</p>' +
      '<p class="muted">' + esc(t('desk.rep.summary', counts)) + '</p>' +
      '<div class="row no-print">' +
      '<button type="button" class="btn btn-secondary btn-sm" id="rep-read">' + icon('volume', 'icon-sm') + esc(t('common.readAloud')) + '</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="rep-print">' + icon('print', 'icon-sm') + esc(t('desk.rep.print')) + '</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" id="rep-again">' + icon('reset', 'icon-sm') + esc(t('desk.rep.again')) + '</button></div></div></div>' +
      '<div class="two-col" style="margin-top:1.25rem">' +
      '<div class="card"><h3>' + esc(t('desk.rep.fixes')) + '</h3>' +
      (fx.length ? '<ol class="fix-list">' + fx.map(function (f) {
        return '<li><div><strong>' + esc(t('dk.' + f.id + '.t')) + ': ' + esc(t('dk.' + f.id + '.r.' + f.code)) + '</strong><span class="muted">' + esc(t(f.fix)) + '</span></div></li>';
      }).join('') + '</ol>' : '<p>' + esc(t('desk.rep.none')) + '</p>') + '</div>' +
      '<div class="card"><h3>' + esc(t('desk.rep.all')) + '</h3><ul class="result-list">' + order.map(function (id) {
        var it = rep.items[id];
        var text = it.code ? t('dk.' + id + '.r.' + it.code) + (it.value ? ' (≈ ' + it.value + ' cm)' : '') : t('desk.rep.notAnswered');
        var src = it.code ? (it.source === 'camera' ? t('dk.measured') : t('dk.selfReported')) : '';
        return '<li><span class="ico">' + icon(D.ICON[id], 'icon') + '</span><span class="txt"><strong>' + esc(t('dk.' + id + '.t')) + '</strong><span>' + esc(text) + '</span>' + (src ? '<span class="src">' + esc(src) + '</span>' : '') + '</span>' + chip(it.status) + '</li>';
      }).join('') + '</ul></div></div>' +
      '<div class="notice no-print" style="margin-top:1.25rem"><span data-icon-slot>' + icon('sparkle') + '</span><p>' + esc(t('desk.rep.saved')) + ' <a href="habits.html#tips-title">' + esc(t('desk.rep.tipsLink')) + '</a></p></div>' +
      '<p class="disclaimer" style="margin-top:1.25rem" role="note">' + esc(t('disclaimer')) + '</p>';
    $('rep-read').addEventListener('click', function () { if (!S.speak(reportSpeech(rep), true)) S.toast(t('common.noSpeech')); });
    $('rep-print').addEventListener('click', function () { window.print(); });
    $('rep-again').addEventListener('click', function () { answers = {}; cam = null; report = null; go(1); });
  }

  // -------------------------------------------------------------- wiring
  function init() {
    $('start-scan').addEventListener('click', startScan);
    $('skip-scan').addEventListener('click', function () { cam = null; go(3); });
    $('scan-back').addEventListener('click', function () { go(1); });
    $('remeasure').addEventListener('click', function () {
      if (scanner) { scanner.remeasure(); cam = null; setProgress(0); renderLive(); S.announce(t('dk.live.hold')); }
      else startScan();
    });
    $('to-checklist').addEventListener('click', function () { go(3); });
    $('list-back').addEventListener('click', function () { readAnswers(); go(1); });
    $('dk-form').addEventListener('submit', function (e) {
      e.preventDefault();
      readAnswers();
      if (!Object.keys(answers).length) { $('dk-form-error').textContent = t('desk.list.error'); return; }
      $('dk-form-error').textContent = '';
      report = buildReport();
      H.update(function (d) { d.desk = report; });
      go(4);
    });
    S.onLang(function () {
      if (step === 2) renderLive();
      if (step === 3) { readAnswers(); renderQuestions(); }
      if (step === 4) renderReport();
    });
    // The first load keeps focus at the top of the page for keyboard users.
    go(1, true);
  }

  init();
})();
