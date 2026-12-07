/*
 * Real-time posture monitor (augmented reality).
 * Tracks ears, nose and shoulders with ErgoPose and compares them with a
 * calibration taken while the student sits upright. An AR skeleton and an
 * "ideal shoulder level" line are drawn over the mirrored camera feed.
 * Alerts are multimodal (banner, voice, vibration) and rate-limited.
 */
(function () {
  'use strict';

  var P = window.ErgoPose;
  var LM = P.LM;

  var opts = null;
  var landmarker = null;
  var stream = null;
  var raf = 0;
  var running = false;
  var lastVideoTime = -1;
  var smooth = null;
  var baseline = null;
  var current = null;
  var shownState = null;
  var pendingState = null;
  var pendingSince = 0;
  var lastSpoken = 0;
  var stats = null;
  var lastFrameAt = 0;

  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  function measure(lm) {
    var ls = lm[LM.L_SH], rs = lm[LM.R_SH];
    if (!P.visible(ls) || !P.visible(rs)) return null;
    var sw = dist(ls, rs);
    if (sw < 0.05) return null;
    var mid = { x: (ls.x + rs.x) / 2, y: (ls.y + rs.y) / 2 };
    var tilt = Math.atan2(rs.y - ls.y, rs.x - ls.x) * 180 / Math.PI;
    if (tilt > 90) tilt -= 180;
    if (tilt < -90) tilt += 180;
    return {
      neck: (mid.y - lm[LM.NOSE].y) / sw,     // drops when the head moves forward/down
      tilt: tilt,                              // shoulder line angle in degrees
      size: dist(lm[LM.L_EAR], lm[LM.R_EAR])   // grows when leaning toward the screen
    };
  }

  function ema(prev, next, k) {
    if (!prev) return next;
    return { neck: prev.neck + k * (next.neck - prev.neck), tilt: prev.tilt + k * (next.tilt - prev.tilt), size: prev.size + k * (next.size - prev.size) };
  }

  function judge(m) {
    if (!m) return 'none';
    if (!baseline) return 'uncalibrated';
    if (m.size > baseline.size * 1.3) return 'close';
    if (m.neck < baseline.neck * 0.8) return 'slouch';
    if (Math.abs(m.tilt - baseline.tilt) > 7) return 'tilt';
    return 'good';
  }

  function scoreOf(m) {
    if (!m || !baseline) return null;
    var neckPenalty = Math.max(0, (baseline.neck - m.neck) / baseline.neck) * 200;
    var tiltPenalty = Math.max(0, Math.abs(m.tilt - baseline.tilt) - 2) * 4;
    var closePenalty = Math.max(0, m.size / baseline.size - 1.1) * 150;
    return Math.max(0, Math.min(100, Math.round(100 - neckPenalty - tiltPenalty - closePenalty)));
  }

  var BAD = { slouch: true, tilt: true, close: true };

  // The status element is a live region: it is only rewritten when the
  // message changes, so screen readers are not flooded every frame. The
  // changing score goes to a separate, aria-hidden badge.
  var lastText = null;
  function setText(text, cls) {
    var el = opts.status;
    el.hidden = false;
    if (el.className !== cls) el.className = cls;
    if (text !== lastText) { el.textContent = text; lastText = text; }
  }

  function showStatus(stateName, score) {
    var t = opts.t;
    var text = {
      none: t('pos.noPerson'),
      uncalibrated: t('pos.calibrateHint'),
      good: t('pos.good'),
      slouch: t('pos.slouch'),
      tilt: t('pos.tilt'),
      close: t('pos.close')
    }[stateName];
    setText(text, 'status' + (stateName === 'good' ? ' good' : BAD[stateName] ? ' bad' : ''));
    if (opts.scoreEl) {
      var has = score !== null && score !== undefined;
      opts.scoreEl.hidden = !has;
      if (has) opts.scoreEl.textContent = t('pos.score') + ' ' + score;
    }
  }

  function draw(lm, stateName) {
    var c = opts.canvas;
    var v = opts.video;
    if (c.width !== v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; }
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    if (!lm) return;
    var color = stateName === 'good' ? '#30d158' : stateName === 'uncalibrated' ? '#ffffff' : '#ff453a';
    var p = function (i) { return { x: lm[i].x * c.width, y: lm[i].y * c.height }; };
    ctx.lineWidth = Math.max(3, c.width / 160);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    var line = function (a, b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); };
    var ls = p(LM.L_SH), rs = p(LM.R_SH), le = p(LM.L_EAR), re = p(LM.R_EAR), n = p(LM.NOSE);
    line(ls, rs);
    line(le, ls);
    line(re, rs);
    var mid = { x: (ls.x + rs.x) / 2, y: (ls.y + rs.y) / 2 };
    ctx.setLineDash([8, 8]);
    line(mid, n);
    ctx.setLineDash([]);
    [ls, rs, le, re, n].forEach(function (pt) { ctx.beginPath(); ctx.arc(pt.x, pt.y, ctx.lineWidth * 1.6, 0, Math.PI * 2); ctx.fill(); });
    // Calibrated shoulder level, drawn as an AR reference line.
    if (baseline && baseline.shoulderY) {
      ctx.strokeStyle = 'rgba(125,255,155,0.75)';
      ctx.setLineDash([12, 10]);
      line({ x: 0, y: baseline.shoulderY * c.height }, { x: c.width, y: baseline.shoulderY * c.height });
      ctx.setLineDash([]);
    }
  }

  function loop() {
    if (!running) return;
    var v = opts.video;
    if (v.readyState >= 2 && v.currentTime !== lastVideoTime) {
      lastVideoTime = v.currentTime;
      var lm = P.detect(landmarker, v);
      var m = lm ? measure(lm) : null;
      smooth = m ? ema(smooth, m, 0.25) : null;
      current = smooth ? Object.assign({}, smooth, { shoulderY: (lm[LM.L_SH].y + lm[LM.R_SH].y) / 2 }) : null;
      var st = judge(smooth);
      draw(lm, st);
      var now = Date.now();
      // Session statistics count only calibrated time with a person in view.
      if (baseline && lastFrameAt && (st === 'good' || BAD[st])) {
        var dt = Math.min(1000, now - lastFrameAt);
        stats.tracked += dt;
        if (st === 'good') stats.good += dt;
      }
      lastFrameAt = now;
      // Report a new state only after it persists for 1.2 s (no flicker).
      if (st !== pendingState) { pendingState = st; pendingSince = now; }
      if (st !== shownState && now - pendingSince > 1200) {
        shownState = st;
        if (BAD[st] && now - lastSpoken > 6000) {
          stats.alerts += 1;
          opts.vibrate([120, 80, 120]);
          opts.speak(opts.t('pos.' + st));
          lastSpoken = now;
        }
        if (opts.onState) opts.onState(st, getStats());
      }
      showStatus(shownState || st, scoreOf(smooth));
    }
    raf = requestAnimationFrame(loop);
  }

  function guideMode(message) {
    if (opts.guide) opts.guide.style.display = 'block';
    setText(message, 'status');
    opts.calibrateBtn.disabled = true;
  }

  function start(o) {
    opts = o;
    baseline = null; smooth = null; shownState = null; pendingState = null; lastFrameAt = 0; lastText = null;
    stats = { good: 0, tracked: 0, alerts: 0, startedAt: Date.now() };
    if (!P.hasCamera()) {
      setText(opts.t('pos.cameraError'), 'status bad');
      return Promise.resolve(false);
    }
    running = true;
    return P.openCamera(opts.video)
      .then(function (s) {
        if (!running) { P.stopStream(s); return false; }
        stream = s;
        if (opts.placeholder) opts.placeholder.hidden = true;
        setText(opts.t('pos.loading'), 'status');
        return P.load().then(function (pl) {
          if (!running) return false;
          landmarker = pl;
          opts.calibrateBtn.disabled = false;
          loop();
          return true;
        }).catch(function () {
          guideMode(opts.t('pos.guideMode'));
          return true;
        });
      })
      .catch(function () {
        running = false;
        setText(opts.t('pos.cameraError'), 'status bad');
        return false;
      });
  }

  function calibrate() {
    if (!current) return false;
    baseline = { neck: current.neck, tilt: current.tilt, size: current.size, shoulderY: current.shoulderY };
    shownState = null;
    if (opts.hint) opts.hint.textContent = opts.t('pos.calibrated');
    opts.speak(opts.t('pos.calibrated'), true);
    opts.vibrate(60);
    return true;
  }

  function getStats() {
    if (!stats) return null;
    return { goodPct: stats.tracked ? Math.round(stats.good / stats.tracked * 100) : null, minutes: Math.round(stats.tracked / 60000), alerts: stats.alerts };
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    P.stopStream(stream);
    stream = null;
    if (opts && opts.canvas) {
      var ctx = opts.canvas.getContext('2d');
      ctx.clearRect(0, 0, opts.canvas.width, opts.canvas.height);
    }
    if (opts && opts.scoreEl) opts.scoreEl.hidden = true;
  }

  window.ErgoPosture = { start: start, stop: stop, calibrate: calibrate, stats: getStats, isRunning: function () { return running; }, isCalibrated: function () { return !!baseline; } };
})();
