/*
 * Stretches page: routine cards, a filterable library and a modal player.
 * ?routine=<id> opens a routine directly (used by the break timer).
 */
(function () {
  'use strict';

  var S = window.Site, X = window.ErgoStretches, H = window.ErgoHabits;
  var t = S.t, esc = S.esc, icon = S.icon;
  var filter = 'all';
  var player = null;     // ErgoStretches player
  var session = null;    // { title, ids, routine }
  var dialog = document.getElementById('player');

  function $(id) { return document.getElementById(id); }
  function duration(sec) { return sec >= 90 ? t('pl.minutes', { n: Math.round(sec / 60) }) : t('pl.secs', { n: sec }); }

  function renderRoutines() {
    $('routine-grid').innerHTML = Object.keys(X.ROUTINES).map(function (id) {
      var ids = X.ROUTINES[id];
      return '<div class="card routine-card"><div class="mini-figs" aria-hidden="true">' + ids.slice(0, 4).map(function (s) { return X.figure(s); }).join('') + '</div>' +
        '<h3>' + esc(t('rt.' + id + '.t')) + '</h3><p class="muted" style="margin:0">' + esc(t('rt.' + id + '.b')) + '</p>' +
        '<p class="row small" style="margin:0"><span class="tag brand">' + icon('coach', 'icon-sm') + esc(duration(X.routineSeconds(id))) + '</span><span class="tag">' + esc(t('pl.count', { n: ids.length })) + '</span></p>' +
        '<button type="button" class="btn btn-primary btn-sm" data-routine="' + id + '">' + icon('play', 'icon-sm') + '<span>' + esc(t('str.startRoutine')) + '</span><span class="sr-only">: ' + esc(t('rt.' + id + '.t')) + '</span></button></div>';
    }).join('');
  }

  function renderFilters() {
    var areas = ['all'].concat(X.AREAS);
    $('filters').innerHTML = areas.map(function (a) {
      return '<button type="button" class="filter" data-filter="' + a + '" aria-pressed="' + (filter === a) + '">' + esc(a === 'all' ? t('str.all') : t('area.' + a)) + '</button>';
    }).join('');
  }

  function renderLibrary() {
    var ids = Object.keys(X.STRETCHES).filter(function (id) { return filter === 'all' || X.STRETCHES[id].area === filter; });
    $('stretch-grid').innerHTML = ids.map(function (id) {
      var s = X.STRETCHES[id];
      return '<article class="card stretch-card">' + X.figure(id) +
        '<h3>' + esc(t('st.' + id + '.t')) + '</h3>' +
        '<p class="meta"><span class="tag brand">' + esc(t('area.' + s.area)) + '</span><span class="tag">' + esc(duration(s.sec)) + '</span></p>' +
        '<p class="muted">' + esc(t('st.' + id + '.b')) + '</p>' +
        '<button type="button" class="btn btn-secondary btn-sm" style="margin-top:auto;align-self:flex-start" data-stretch="' + id + '">' + icon('play', 'icon-sm') + '<span>' + esc(t('str.try')) + '</span><span class="sr-only">: ' + esc(t('st.' + id + '.t')) + '</span></button></article>';
    }).join('');
    $('filter-count').textContent = t('str.showing', { n: ids.length });
  }

  // ------------------------------------------------------------ player
  function stepText(id) { return t('st.' + id + '.t') + '. ' + t('st.' + id + '.b'); }

  function renderPlayer() {
    if (!session) return;
    var st = player.state;
    var id = player.current();
    var sec = X.STRETCHES[id].sec;
    $('player-title').textContent = session.title;
    if (st.done) {
      $('player-body').innerHTML = '<div class="bubble" style="margin:1.5rem auto 1rem;width:4rem;height:4rem">' + icon('award') + '</div>' +
        '<p style="font-size:1.375rem;font-weight:700" tabindex="-1" id="player-done">' + esc(t('pl.done')) + '</p>' +
        '<p class="muted">' + esc(t('str.doneHabit')) + '</p>' +
        '<div class="controls"><button type="button" class="btn btn-primary" data-act="close">' + esc(t('common.close')) + '</button>' +
        '<a class="btn btn-secondary" href="habits.html">' + esc(t('str.toHabits')) + '</a></div>';
      return;
    }
    $('player-body').innerHTML =
      '<p class="eyebrow" style="margin-top:0.75rem">' + esc(t('pl.stretchOf', { n: st.i + 1, total: st.ids.length })) + '</p>' +
      X.figure(id) +
      '<h3 style="font-size:1.5rem" id="player-step">' + esc(t('st.' + id + '.t')) + '</h3>' +
      '<p class="muted">' + esc(t('st.' + id + '.b')) + '</p>' +
      '<p class="count" role="timer" aria-live="off" aria-label="' + esc(t('str.secondsLeft', { n: st.left })) + '" id="player-count">' + st.left + '</p>' +
      '<div class="progress" aria-hidden="true"><span id="player-bar" style="width:' + ((sec - st.left) / sec * 100) + '%"></span></div>' +
      '<div class="controls">' +
      '<button type="button" class="icon-btn" data-act="prev" aria-label="' + esc(t('pl.prev')) + '"' + (st.i === 0 ? ' disabled' : '') + '>' + icon('back', 'icon flip') + '</button>' +
      '<button type="button" class="btn btn-primary" data-act="toggle" id="player-toggle">' + icon(st.running ? 'pause' : 'play', 'icon-sm') + esc(st.running ? t('pl.pause') : t('pl.resume')) + '</button>' +
      '<button type="button" class="icon-btn" data-act="next" aria-label="' + esc(t('pl.next')) + '">' + icon('next', 'icon flip') + '</button>' +
      '<button type="button" class="btn btn-ghost" data-act="read">' + icon('volume', 'icon-sm') + esc(t('common.readAloud')) + '</button></div>';
  }

  function tick() {
    var st = player.state, id = player.current(), sec = X.STRETCHES[id].sec;
    var c = $('player-count');
    if (c) { c.textContent = st.left; c.setAttribute('aria-label', t('str.secondsLeft', { n: st.left })); }
    var b = $('player-bar');
    if (b) b.style.width = ((sec - st.left) / sec * 100) + '%';
  }

  function open(title, ids, routine) {
    if (player) player.destroy();
    session = { title: title, ids: ids, routine: routine };
    player = X.createPlayer(ids, {
      onTick: tick,
      onStep: function (st, id) {
        renderPlayer();
        S.announce(t('pl.stretchOf', { n: st.i + 1, total: st.ids.length }) + ': ' + stepText(id));
        S.speak(stepText(id));
      },
      onDone: function () {
        // Eye routines count as eye breaks; everything else as a stretch.
        H.mark(session.routine === 'eyes' ? 'eyes' : 'stretch');
        if (ids.length > 1 && session.routine !== 'eyes') H.mark('breaks');
        renderPlayer();
        S.speak(t('pl.done'));
        var d = $('player-done');
        if (d) d.focus();
      }
    });
    renderPlayer();
    dialog.showModal();
    var tg = $('player-toggle');
    if (tg) tg.focus();
    S.speak(stepText(ids[0]));
  }

  function close() {
    if (player) { player.destroy(); player = null; }
    session = null;
    S.stopSpeech();
    if (dialog.open) dialog.close();
  }

  // ------------------------------------------------------------ wiring
  var returnFocus = null;
  document.addEventListener('click', function (e) {
    var r = e.target.closest('[data-routine]');
    if (r) { returnFocus = r; var id = r.getAttribute('data-routine'); open(t('rt.' + id + '.t'), X.ROUTINES[id], id); return; }
    var s = e.target.closest('[data-stretch]');
    if (s) { returnFocus = s; var sid = s.getAttribute('data-stretch'); open(t('st.' + sid + '.t'), [sid], null); return; }
    var f = e.target.closest('[data-filter]');
    if (f) { filter = f.getAttribute('data-filter'); renderFilters(); renderLibrary(); var nb = document.querySelector('[data-filter="' + filter + '"]'); if (nb) nb.focus(); return; }
    var a = e.target.closest('[data-act]');
    if (a && player) {
      var act = a.getAttribute('data-act');
      if (act === 'close') close();
      if (act === 'prev') player.prev();
      if (act === 'next') player.next();
      if (act === 'read') S.speak(stepText(player.current()), true);
      if (act === 'toggle') { player.toggle(); renderPlayer(); var tg = $('player-toggle'); if (tg) tg.focus(); }
    }
  });
  $('player-close').addEventListener('click', close);
  dialog.addEventListener('close', function () {
    if (player) { player.destroy(); player = null; }
    session = null;
    S.stopSpeech();
    if (returnFocus) returnFocus.focus();
  });

  S.onLang(function () { renderRoutines(); renderFilters(); renderLibrary(); renderPlayer(); });

  var q = new URLSearchParams(location.search).get('routine');
  if (q && X.ROUTINES[q]) setTimeout(function () { open(t('rt.' + q + '.t'), X.ROUTINES[q], q); }, 300);
})();
