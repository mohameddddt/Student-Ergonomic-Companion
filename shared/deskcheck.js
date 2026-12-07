/*
 * AR desk-setup check.
 *
 * The camera sits at the top of the screen (laptop webcam, or a phone stood
 * where the screen is). From the pose landmarks we estimate:
 *   - viewing distance, from the pixel distance between the eyes
 *     (average adult interpupillary distance 6.3 cm, pinhole camera model);
 *   - screen height, from the angle between the eyes and the camera axis
 *     (accurate when the screen is upright, as the instructions ask);
 *   - shoulder level and whether the screen is straight ahead;
 *   - lighting, from the brightness of the face versus the background.
 * Everything the camera cannot see (chair, feet, elbows...) is asked as a
 * short checklist. Camera results are estimates and the student can correct
 * every one of them before the report.
 *
 * The measurement and scoring functions are pure, so they are unit-tested in
 * tools/test_shared.mjs without a camera.
 */
(function () {
  'use strict';

  var IPD_CM = 6.3;

  var CAMERA_ITEMS = ['distance', 'height', 'shoulders', 'centered', 'light'];
  var MANUAL_ITEMS = ['chair', 'place', 'feet', 'elbows', 'keyboard', 'glare'];
  // Camera items that can also be answered by hand (no camera, or correction).
  var ASKABLE = ['distance', 'height', 'centered', 'light'];

  var OPTIONS = {
    distance: ['ok', 'close', 'far'],
    height: ['ok', 'low', 'high'],
    centered: ['ok', 'off'],
    light: ['ok', 'dim', 'backlit'],
    chair: ['ok', 'partly', 'no'],
    place: ['ok', 'sofa', 'bed'],
    feet: ['ok', 'dangling', 'tucked'],
    elbows: ['ok', 'high', 'low'],
    keyboard: ['ok', 'laptop', 'tablet'],
    glare: ['ok', 'some', 'lots']
  };

  var ICON = { distance: 'ruler', height: 'monitor', shoulders: 'elbow', centered: 'eye', light: 'sun', chair: 'chair', place: 'desk', feet: 'feet', elbows: 'elbow', keyboard: 'keyboard', glare: 'sun' };

  var STATUS = {
    ok: 'ok', close: 'warn', too_close: 'bad', far: 'warn', low: 'warn', too_low: 'bad', high: 'warn', uneven: 'warn', off: 'warn',
    dim: 'warn', backlit: 'warn', partly: 'warn', no: 'bad', sofa: 'warn', bed: 'bad', dangling: 'warn', tucked: 'warn',
    laptop: 'warn', tablet: 'warn', some: 'warn', lots: 'bad'
  };
  var FIX_ALIAS = { too_close: 'close', too_low: 'low', lots: 'some', partly: 'no' };

  function statusOf(code) { return code ? (STATUS[code] || 'warn') : 'na'; }
  function fixKey(item, code) { return 'dk.fix.' + item + '.' + (FIX_ALIAS[code] || code); }

  // ----------------------------------------------------------- measurement
  function focalPx(width, fovDeg) { return (width / 2) / Math.tan((fovDeg * Math.PI / 180) / 2); }

  // Cameras are specified by their diagonal field of view; the horizontal
  // one depends on the frame shape (a phone in portrait sees a narrower
  // width than a laptop webcam in landscape).
  function hfovFromDiag(diagDeg, w, h) {
    var half = Math.tan((diagDeg * Math.PI / 180) / 2) * w / Math.hypot(w, h);
    return 2 * Math.atan(half) * 180 / Math.PI;
  }

  /*
   * lm: MediaPipe pose landmarks (normalised 0..1). w, h: frame size in px.
   * fov: horizontal field of view of the camera in degrees.
   */
  function measure(lm, w, h, fov) {
    var le = lm[2], re = lm[5];
    if (!le || !re) return null;
    var eyePx = Math.hypot((le.x - re.x) * w, (le.y - re.y) * h);
    if (eyePx < 4) return null;
    var f = focalPx(w, fov);
    var eyeY = (le.y + re.y) / 2;
    var out = {
      distance: Math.round(IPD_CM * f / eyePx),
      // Positive angle: eyes above the camera axis, i.e. the screen is low.
      angle: Math.round(Math.atan(((0.5 - eyeY) * h) / f) * 180 / Math.PI * 10) / 10,
      offset: Math.abs((le.x + re.x) / 2 - 0.5),
      tilt: null,
      eyeY: eyeY
    };
    var ls = lm[11], rs = lm[12];
    if (ls && rs && (ls.visibility === undefined || (ls.visibility >= 0.5 && rs.visibility >= 0.5))) {
      var tilt = Math.atan2((rs.y - ls.y) * h, (rs.x - ls.x) * w) * 180 / Math.PI;
      if (tilt > 90) tilt -= 180;
      if (tilt < -90) tilt += 180;
      out.tilt = Math.round(tilt * 10) / 10;
    }
    return out;
  }

  function classify(m) {
    var r = {};
    r.distance = m.distance < 35 ? 'too_close' : m.distance < 48 ? 'close' : m.distance > 90 ? 'far' : 'ok';
    r.height = m.angle > 20 ? 'too_low' : m.angle > 10 ? 'low' : m.angle < -6 ? 'high' : 'ok';
    r.centered = m.offset > 0.18 ? 'off' : 'ok';
    if (m.tilt !== null && m.tilt !== undefined) r.shoulders = Math.abs(m.tilt) > 6 ? 'uneven' : 'ok';
    if (m.light) r.light = m.light;
    return r;
  }

  // Brightness (0-255) of the face box versus the rest of the frame.
  function lighting(faceMean, bgMean) {
    if (faceMean < 60) return 'dim';
    if (bgMean - faceMean > 45 && bgMean > 150) return 'backlit';
    return 'ok';
  }

  function median(values) {
    var v = values.filter(function (x) { return x !== null && x !== undefined; }).sort(function (a, b) { return a - b; });
    if (!v.length) return null;
    var mid = Math.floor(v.length / 2);
    return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
  }

  // Combines ~3 s of samples into one robust measurement.
  function summarise(samples) {
    var m = {
      distance: Math.round(median(samples.map(function (s) { return s.distance; }))),
      angle: median(samples.map(function (s) { return s.angle; })),
      offset: median(samples.map(function (s) { return s.offset; })),
      tilt: median(samples.map(function (s) { return s.tilt; }))
    };
    var lights = {};
    samples.forEach(function (s) { if (s.light) lights[s.light] = (lights[s.light] || 0) + 1; });
    var best = Object.keys(lights).sort(function (a, b) { return lights[b] - lights[a]; })[0];
    if (best) m.light = best;
    return m;
  }

  // ---------------------------------------------------------------- report
  /*
   * answers: { item: { code, source: 'camera'|'self', value? } }
   * Returns { score, grade, items: { item: { code, status, source, value } } }
   */
  function report(answers) {
    var items = {};
    var sum = 0, n = 0;
    CAMERA_ITEMS.concat(MANUAL_ITEMS).forEach(function (id) {
      var a = answers[id];
      if (!a || !a.code) { items[id] = { code: null, status: 'na' }; return; }
      var st = statusOf(a.code);
      items[id] = { code: a.code, status: st, source: a.source || 'self', value: a.value };
      sum += st === 'ok' ? 1 : st === 'warn' ? 0.5 : 0;
      n += 1;
    });
    var score = n ? Math.round(sum / n * 100) : 0;
    return { score: score, grade: score >= 80 ? 'good' : score >= 55 ? 'ok' : 'poor', items: items, date: new Date().toISOString() };
  }

  // Items that need attention, worst first.
  function fixes(rep) {
    var order = { bad: 0, warn: 1 };
    return Object.keys(rep.items)
      .filter(function (id) { return rep.items[id].status === 'bad' || rep.items[id].status === 'warn'; })
      .sort(function (a, b) { return order[rep.items[a].status] - order[rep.items[b].status]; })
      .map(function (id) { return { id: id, code: rep.items[id].code, status: rep.items[id].status, fix: fixKey(id, rep.items[id].code) }; });
  }

  // ---------------------------------------------------------------- scanner
  /*
   * Live AR scanner.
   *   o.video, o.canvas  elements (the canvas must NOT be CSS-mirrored)
   *   o.diagFov          camera diagonal field of view (deg)
   *   o.t                translate function
   *   o.onLive(m, codes) every frame with a face
   *   o.onStatus(kind)   'loading' | 'noface' | 'measuring' | 'error' | 'nomodel'
   *   o.onResult(m, codes) once ~3 s of steady samples are collected
   */
  function createScanner(o) {
    var P = window.ErgoPose;
    var stream = null, landmarker = null, raf = 0, running = false, lastTime = -1;
    var samples = [], resultSent = false;
    var probe = document.createElement('canvas');
    probe.width = 40; probe.height = 30;
    var probeCtx = probe.getContext('2d', { willReadFrequently: true });

    function brightness(lm) {
      var v = o.video;
      probeCtx.drawImage(v, 0, 0, probe.width, probe.height);
      var data = probeCtx.getImageData(0, 0, probe.width, probe.height).data;
      // Face box from eyes, ears and nose, padded.
      var xs = [lm[0].x, lm[7].x, lm[8].x], ys = [lm[2].y, lm[5].y, lm[0].y];
      var x0 = Math.max(0, Math.min.apply(null, xs) - 0.05), x1 = Math.min(1, Math.max.apply(null, xs) + 0.05);
      var y0 = Math.max(0, Math.min.apply(null, ys) - 0.12), y1 = Math.min(1, Math.max.apply(null, ys) + 0.12);
      var fs = 0, fn = 0, bs = 0, bn = 0;
      for (var y = 0; y < probe.height; y++) {
        for (var x = 0; x < probe.width; x++) {
          var i = (y * probe.width + x) * 4;
          var luma = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
          var nx = (x + 0.5) / probe.width, ny = (y + 0.5) / probe.height;
          if (nx >= x0 && nx <= x1 && ny >= y0 && ny <= y1) { fs += luma; fn++; } else { bs += luma; bn++; }
        }
      }
      return lighting(fn ? fs / fn : 0, bn ? bs / bn : 0);
    }

    function draw(lm, m, codes) {
      var c = o.canvas, v = o.video;
      if (c.width !== v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; }
      var W = c.width, H = c.height;
      var ctx = c.getContext('2d');
      ctx.clearRect(0, 0, W, H);
      if (!lm) return;
      var X = function (nx) { return (1 - nx) * W; }; // mirror to match the video
      var fs = Math.max(12, Math.round(W / 34));
      var col = { ok: '#30d158', warn: '#ffd60a', bad: '#ff453a' };
      ctx.font = '700 ' + fs + 'px system-ui, sans-serif';
      ctx.lineWidth = Math.max(2, W / 220);
      function label(text, x, y, color, align) {
        ctx.textAlign = align || 'left';
        var tw = ctx.measureText(text).width;
        var bx = align === 'right' ? x - tw - 8 : align === 'center' ? x - tw / 2 - 8 : x - 8;
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(bx, y - fs, tw + 16, fs * 1.45);
        ctx.fillStyle = color;
        ctx.fillText(text, x, y + fs * 0.12);
      }
      // 1. Camera axis = top of the screen.
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();
      ctx.setLineDash([]);
      label(o.t('dk.ar.top'), 12, H / 2 - 8, '#ffffff');
      // 2. Eye level, coloured by the screen-height result.
      var ey = m.eyeY * H;
      var hc = col[statusOf(codes.height)] || col.ok;
      ctx.strokeStyle = hc;
      ctx.beginPath(); ctx.moveTo(X(lm[7].x) + 30, ey); ctx.lineTo(X(lm[8].x) - 30, ey); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(W - 40, ey); ctx.lineTo(W - 40, H / 2); ctx.stroke();
      [ey, H / 2].forEach(function (yy) { ctx.beginPath(); ctx.arc(W - 40, yy, ctx.lineWidth * 2.5, 0, Math.PI * 2); ctx.fillStyle = hc; ctx.fill(); });
      label(o.t('dk.ar.eye'), W - 56, ey - 8, hc, 'right');
      // 3. Shoulder line.
      if (codes.shoulders) {
        ctx.strokeStyle = col[statusOf(codes.shoulders)];
        ctx.beginPath(); ctx.moveTo(X(lm[11].x), lm[11].y * H); ctx.lineTo(X(lm[12].x), lm[12].y * H); ctx.stroke();
      }
      // 4. Distance gauge: 20-110 cm, ideal zone 48-90 cm.
      var gx = W * 0.1, gw = W * 0.8, gy = H - fs * 2.2, gh = fs * 0.6;
      var pos = function (cm) { return gx + Math.max(0, Math.min(1, (cm - 20) / 90)) * gw; };
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(gx - 6, gy - fs * 1.6, gw + 12, gh + fs * 1.9);
      ctx.fillStyle = col.bad; ctx.fillRect(gx, gy, pos(35) - gx, gh);
      ctx.fillStyle = col.warn; ctx.fillRect(pos(35), gy, pos(48) - pos(35), gh);
      ctx.fillStyle = col.ok; ctx.fillRect(pos(48), gy, pos(90) - pos(48), gh);
      ctx.fillStyle = col.warn; ctx.fillRect(pos(90), gy, gx + gw - pos(90), gh);
      var mx = pos(m.distance);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(mx, gy - 2); ctx.lineTo(mx - 8, gy - 14); ctx.lineTo(mx + 8, gy - 14); ctx.fill();
      ctx.textAlign = 'center'; ctx.fillText(o.t('dk.live.distance', { n: m.distance }), mx, gy - fs * 0.75);
    }

    function loop() {
      if (!running) return;
      var v = o.video;
      if (v.readyState >= 2 && v.currentTime !== lastTime) {
        lastTime = v.currentTime;
        var lm = P.detect(landmarker, v);
        var m = lm ? measure(lm, v.videoWidth, v.videoHeight, hfovFromDiag(o.diagFov, v.videoWidth, v.videoHeight)) : null;
        if (m) {
          m.light = brightness(lm);
          var codes = classify(m);
          draw(lm, m, codes);
          if (o.onLive) o.onLive(m, codes);
          if (!resultSent) {
            samples.push(m);
            if (o.onStatus) o.onStatus('measuring', samples.length / 45);
            if (samples.length >= 45) {
              resultSent = true;
              var s = summarise(samples);
              if (o.onResult) o.onResult(s, classify(s));
            }
          }
        } else {
          draw(null);
          samples = samples.slice(-10); // a lost face restarts most of the window
          if (o.onStatus) o.onStatus('noface');
        }
      }
      raf = requestAnimationFrame(loop);
    }

    function start() {
      if (!P.hasCamera()) { if (o.onStatus) o.onStatus('error'); return Promise.resolve(false); }
      running = true; samples = []; resultSent = false;
      return P.openCamera(o.video).then(function (s) {
        if (!running) { P.stopStream(s); return false; }
        stream = s;
        if (o.onStatus) o.onStatus('loading');
        return P.load().then(function (pl) {
          if (!running) return false;
          landmarker = pl;
          loop();
          return true;
        }).catch(function () { if (o.onStatus) o.onStatus('nomodel'); return false; });
      }).catch(function () {
        running = false;
        if (o.onStatus) o.onStatus('error');
        return false;
      });
    }

    function remeasure() { samples = []; resultSent = false; }

    function stop() {
      running = false;
      cancelAnimationFrame(raf);
      P.stopStream(stream);
      stream = null;
      var ctx = o.canvas.getContext('2d');
      ctx.clearRect(0, 0, o.canvas.width, o.canvas.height);
    }

    return { start: start, stop: stop, remeasure: remeasure, isRunning: function () { return running; } };
  }

  window.ErgoDesk = {
    CAMERA_ITEMS: CAMERA_ITEMS,
    MANUAL_ITEMS: MANUAL_ITEMS,
    ASKABLE: ASKABLE,
    OPTIONS: OPTIONS,
    ICON: ICON,
    statusOf: statusOf,
    fixKey: fixKey,
    measure: measure,
    hfovFromDiag: hfovFromDiag,
    classify: classify,
    lighting: lighting,
    summarise: summarise,
    report: report,
    fixes: fixes,
    createScanner: createScanner
  };
})();
