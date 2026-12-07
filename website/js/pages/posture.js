/* Real-time posture page: wires shared/posture.js to the page controls. */
(function () {
  'use strict';

  var S = window.Site, P = window.ErgoPosture;
  var t = S.t, esc = S.esc, icon = S.icon;
  var alerts = { sound: true, voice: false };
  var statsTimer = 0;

  function $(id) { return document.getElementById(id); }

  function renderStats() {
    var st = P.stats();
    var good = st && st.goodPct !== null ? st.goodPct + '%' : '–';
    $('pos-stats').innerHTML =
      '<div><strong>' + good + '</strong><span>' + esc(t('post.goodTime')) + '</span></div>' +
      '<div><strong>' + (st ? st.minutes : 0) + '</strong><span>' + esc(t('post.minutes')) + '</span></div>' +
      '<div><strong>' + (st ? st.alerts : 0) + '</strong><span>' + esc(t('post.alertCount')) + '</span></div>';
  }

  function setStartLabel(running) {
    $('pos-start').innerHTML = icon(running ? 'x' : 'camera') + '<span>' + esc(t(running ? 'post.stop' : 'post.start')) + '</span>';
  }

  function start() {
    if (P.isRunning()) {
      P.stop();
      clearInterval(statsTimer);
      $('pos-calibrate').disabled = true;
      setStartLabel(false);
      return;
    }
    setStartLabel(true);
    P.start({
      video: $('pos-video'),
      canvas: $('pos-canvas'),
      guide: $('pos-guide'),
      placeholder: $('pos-placeholder'),
      status: $('pos-status'),
      scoreEl: $('pos-score'),
      calibrateBtn: $('pos-calibrate'),
      hint: $('pos-hint'),
      t: t,
      speak: function (text, force) { if (force || alerts.voice) S.speak(text, true); },
      vibrate: function (p) { if (navigator.vibrate) navigator.vibrate(p); },
      onState: function (state) { if (alerts.sound && (state === 'slouch' || state === 'tilt' || state === 'close')) S.beep(); }
    }).then(function (ok) { if (!ok) setStartLabel(false); });
    clearInterval(statsTimer);
    statsTimer = setInterval(renderStats, 2000);
  }

  function toggle(id, key) {
    $(id).addEventListener('click', function () {
      alerts[key] = !alerts[key];
      $(id).setAttribute('aria-checked', String(alerts[key]));
    });
  }

  $('pos-start').addEventListener('click', start);
  $('pos-calibrate').addEventListener('click', function () { if (P.calibrate()) renderStats(); });
  toggle('al-sound', 'sound');
  toggle('al-voice', 'voice');
  alerts.voice = !!S.prefs.voice;
  $('al-voice').setAttribute('aria-checked', String(alerts.voice));
  window.addEventListener('pagehide', function () { if (P.isRunning()) P.stop(); });
  S.onLang(function () { renderStats(); setStartLabel(P.isRunning()); });
})();
