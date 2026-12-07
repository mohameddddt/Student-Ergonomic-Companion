/*
 * Guided stretches: data, routines, animated SVG figures and a small player.
 * The figures are inline SVG animated with CSS (shared/figures.css). With
 * reduced motion on, each figure freezes on its key pose instead of moving.
 */
(function () {
  'use strict';

  // fig = which drawing and animation to use; sec = hold time.
  var STRETCHES = {
    neck_tilt: { area: 'neck', sec: 20, fig: 'neck' },
    chin_tuck: { area: 'neck', sec: 15, fig: 'chin' },
    shoulder_rolls: { area: 'shoulders', sec: 20, fig: 'shoulders' },
    overhead_reach: { area: 'shoulders', sec: 15, fig: 'reach' },
    chest_opener: { area: 'back', sec: 20, fig: 'chest' },
    seated_twist: { area: 'back', sec: 20, fig: 'twist' },
    wrist_stretch: { area: 'wrists', sec: 20, fig: 'wrist' },
    wrist_circles: { area: 'wrists', sec: 15, fig: 'circles' },
    eye_20: { area: 'eyes', sec: 20, fig: 'eye' },
    eye_blink: { area: 'eyes', sec: 15, fig: 'blink' },
    stand_walk: { area: 'body', sec: 30, fig: 'walk' }
  };

  var ROUTINES = {
    desk_break: ['neck_tilt', 'shoulder_rolls', 'chest_opener', 'wrist_stretch', 'seated_twist', 'eye_20'],
    neck_shoulders: ['chin_tuck', 'neck_tilt', 'shoulder_rolls', 'overhead_reach'],
    wrists: ['wrist_circles', 'wrist_stretch', 'shoulder_rolls'],
    eyes: ['eye_20', 'eye_blink'],
    energize: ['stand_walk', 'overhead_reach', 'seated_twist']
  };

  var AREAS = ['neck', 'shoulders', 'back', 'wrists', 'eyes', 'body'];

  function routineSeconds(id) {
    return ROUTINES[id].reduce(function (sum, s) { return sum + STRETCHES[s].sec; }, 0);
  }

  // ------------------------------------------------------------- figures
  var DESK = '<g class="fig-desk"><rect x="8" y="90" width="104" height="7" rx="3"/><path d="M16 97v19M104 97v19"/></g>';

  function seated() {
    return DESK +
      '<g class="fig-body">' +
      '<g class="torso-grp"><path d="M60 49V90"/>' +
      '<g class="shoulders"><path d="M41 51H79"/>' +
      '<g class="arm-l"><path d="M41 51l-6 21 10 16"/></g>' +
      '<g class="arm-r"><path d="M79 51l6 21-10 16"/></g></g>' +
      '<g class="head"><path d="M60 41v9"/><circle class="fill" cx="60" cy="28" r="12"/></g></g></g>';
  }

  function hand() {
    return '<g class="fig-body"><path d="M10 72h52"/>' +
      '<g class="hand"><path class="fill" d="M62 64h16a6 6 0 016 6v4a6 6 0 01-6 6H62z"/>' +
      '<path d="M84 66h16M84 71h18M84 76h16"/><path d="M70 64l8-8"/></g></g>' +
      '<g class="fig-desk"><path d="M10 96h100"/></g>';
  }

  function eye(blink) {
    return '<g class="fig-body"><path class="fill" d="M14 60s18-26 46-26 46 26 46 26-18 26-46 26S14 60 14 60z"/>' +
      '<circle cx="60" cy="60" r="11"/>' +
      (blink ? '<g class="lid"><path d="M14 60s18-26 46-26 46 26 46 26"/></g>' : '<g class="ray"><path d="M60 22v-12M88 30l8-8M32 30l-8-8"/></g>') +
      '</g>';
  }

  function standing() {
    return '<g class="fig-body"><g class="head"><circle class="fill" cx="60" cy="18" r="10"/></g><path d="M60 28v42"/>' +
      '<g class="arm-l"><path d="M60 36l-14 22"/></g><g class="arm-r"><path d="M60 36l14 22"/></g>' +
      '<g class="leg-l"><path d="M60 70l-10 40"/></g><g class="leg-r"><path d="M60 70l10 40"/></g></g>' +
      '<g class="fig-desk"><path d="M20 112h80"/></g>';
  }

  function figure(stretchId, extraClass) {
    var s = STRETCHES[stretchId];
    var f = s ? s.fig : 'neck';
    var body = f === 'wrist' || f === 'circles' ? hand() : f === 'eye' ? eye(false) : f === 'blink' ? eye(true) : f === 'walk' ? standing() : seated();
    return '<svg class="figure fig-' + f + (extraClass ? ' ' + extraClass : '') + '" viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + '</svg>';
  }

  // -------------------------------------------------------------- player
  // A routine player independent of any UI. Callbacks render the state.
  function createPlayer(ids, cb) {
    var st = { i: 0, left: STRETCHES[ids[0]].sec, running: true, ids: ids, done: false };
    var timer = setInterval(tick, 1000);

    function current() { return ids[st.i]; }
    function emit(kind) { if (cb[kind]) cb[kind](st, current()); }
    function tick() {
      if (!st.running || st.done) return;
      st.left -= 1;
      if (st.left <= 0) { next(); return; }
      emit('onTick');
    }
    function go(i) {
      st.i = i; st.left = STRETCHES[ids[i]].sec; st.running = true;
      emit('onStep');
    }
    function next() {
      if (st.i >= ids.length - 1) { finish(); return; }
      go(st.i + 1);
    }
    function prev() { if (st.i > 0) go(st.i - 1); }
    function finish() {
      st.done = true; st.running = false;
      clearInterval(timer);
      emit('onDone');
    }
    function toggle() { st.running = !st.running; emit('onTick'); return st.running; }
    function destroy() { clearInterval(timer); st.done = true; }

    return { state: st, next: next, prev: prev, toggle: toggle, destroy: destroy, current: current };
  }

  window.ErgoStretches = {
    STRETCHES: STRETCHES,
    ROUTINES: ROUTINES,
    AREAS: AREAS,
    routineSeconds: routineSeconds,
    figure: figure,
    createPlayer: createPlayer
  };
})();
