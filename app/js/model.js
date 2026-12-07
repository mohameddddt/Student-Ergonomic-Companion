/*
 * On-device risk model for the daily check-in.
 * Deterministic rules derived from our survey of 541 students (the earlier
 * SomaTrack study): each rule raises the estimated risk of one of seven
 * study-related complaints on a 0-3 scale. The Ergo Score summarises them
 * (100 = no risk). Recommendations are counterfactual: each candidate habit
 * change is re-scored and kept only if it lowers the estimated risk.
 * Everything runs offline on the device.
 */
(function () {
  'use strict';

  var TARGETS = [
    'back_pain_score',
    'neck_strain_score',
    'headache_score',
    'wrist_pain_score',
    'eye_strain_score',
    'finger_numbness_score',
    'overall_discomfort_score'
  ];

  var WEIGHTS = {
    overall_discomfort_score: 1.4,
    back_pain_score: 1.2,
    neck_strain_score: 1.2,
    eye_strain_score: 1.0,
    wrist_pain_score: 0.9,
    headache_score: 0.8,
    finger_numbness_score: 0.8
  };

  var SEVERITIES = ['low', 'moderate', 'high', 'very_high'];

  // Starting profile (survey medians); the check-in edits a subset.
  var DEFAULT_PROFILE = {
    daily_sitting_hours: 6,
    study_days_per_week: 5,
    max_continuous_sitting: 3,
    regular_breaks: '60-120min',
    break_duration: '5-10min',
    break_movement: 'sometimes',
    daily_water_intake: '1-1.5L',
    caffeine_frequency: '1-2_per_week',
    daily_screen_time: 6,
    stress_level: 'moderate',
    study_location: 'desk',
    seat_type: 'wooden',
    input_method: 'trackpad',
    study_posture: 'slightly_slouched',
    leaning_back: 'sometimes',
    screen_eye_level: 'sometimes',
    preexisting_conditions: 'no',
    backpack_weight: 'normal',
    lighting_conditions: 'mixed',
    sleep_duration: '6-7h',
    age: 20,
    gender: 'unknown'
  };

  function clamp(v) { return Math.max(0, Math.min(3, v)); }
  function b(cond) { return cond ? 1 : 0; }

  function base(f) {
    var s = b(f.daily_sitting_hours >= 6) + b(f.max_continuous_sitting >= 3) + b(f.regular_breaks === 'rarely' || f.regular_breaks === 'never');
    return Math.min(s, 2);
  }

  function lyingOrSlouched(f) { return f.study_posture === 'lying' || f.study_posture === 'heavily_slouched'; }

  function predict(f) {
    var scores = {
      back_pain_score: clamp(base(f) + b(lyingOrSlouched(f)) + b(['no_chair', 'stool', 'sofa'].indexOf(f.seat_type) >= 0)),
      neck_strain_score: clamp(base(f) + b(f.screen_eye_level === 'no') + b(lyingOrSlouched(f))),
      headache_score: clamp(b(f.daily_screen_time >= 6) + b(f.stress_level === 'high') + b(f.lighting_conditions === 'dim')),
      wrist_pain_score: clamp(b(f.input_method === 'trackpad') + b(f.daily_screen_time >= 6) + b(f.break_movement === 'stay_seated' || f.break_movement === 'no_breaks')),
      eye_strain_score: clamp(b(f.daily_screen_time >= 6) + b(f.screen_eye_level === 'no') + b(f.lighting_conditions === 'dim' || f.lighting_conditions === 'bright')),
      finger_numbness_score: clamp(b(f.input_method === 'trackpad') + b(f.max_continuous_sitting >= 3) + b(f.preexisting_conditions === 'wrist')),
      overall_discomfort_score: clamp(base(f) + b(f.stress_level === 'high') + b(f.sleep_duration === '<5h' || f.sleep_duration === '5-6h'))
    };
    return buildResult(scores);
  }

  function buildResult(scores) {
    var targets = TARGETS.map(function (t) {
      return { target: t, score: scores[t], severity: SEVERITIES[scores[t]] };
    });
    var top = targets.reduce(function (a, c) { return c.score > a.score ? c : a; }, targets[0]);
    return { targets: targets, scores: scores, ergo: ergoScore(targets), top: top.target };
  }

  function ergoScore(targets) {
    if (!targets.length) return 100;
    var wt = 0, ws = 0, hi = 0, vh = 0, mx = 0;
    targets.forEach(function (t) {
      var s = Math.max(0, Math.min(3, t.score));
      var w = WEIGHTS[t.target] || 1;
      wt += s * w; ws += w; hi += s >= 2 ? 1 : 0; vh += s === 3 ? 1 : 0; mx = Math.max(mx, s);
    });
    var weighted = (wt / (ws * 3)) * 100;
    var risk = Math.min(100, weighted * 0.78 + (mx / 3) * 8 + Math.min(12, hi * 2 + vh * 2));
    return Math.max(0, Math.min(100, Math.round(100 - risk)));
  }

  // Candidate habit changes. Each is tried on a copy of the profile and kept
  // only if it lowers predicted risk (a simple counterfactual search).
  var ACTIONS = [
    { id: 'raise_screen', field: 'screen_eye_level', to: 'yes' },
    { id: 'sit_upright', field: 'study_posture', to: 'upright', when: function (f) { return f.study_posture !== 'upright'; } },
    { id: 'better_chair', field: 'seat_type', to: 'ergonomic' },
    { id: 'break_often', field: 'regular_breaks', to: '30-60min' },
    { id: 'move_breaks', field: 'break_movement', to: 'yes' },
    { id: 'shorter_sessions', field: 'max_continuous_sitting', to: 2, when: function (f) { return f.max_continuous_sitting > 2; } },
    { id: 'less_sitting', field: 'daily_sitting_hours', to: 5, when: function (f) { return f.daily_sitting_hours > 5; } },
    { id: 'less_screen', field: 'daily_screen_time', to: 5, when: function (f) { return f.daily_screen_time > 5; } },
    { id: 'lighting', field: 'lighting_conditions', to: 'natural' },
    { id: 'external_mouse', field: 'input_method', to: 'mouse_keyboard' },
    { id: 'sleep_more', field: 'sleep_duration', to: '7-8h' },
    { id: 'manage_stress', field: 'stress_level', to: 'moderate', when: function (f) { return f.stress_level === 'high'; } }
  ];

  function recommendations(f, limit) {
    var before = predict(f);
    var out = [];
    ACTIONS.forEach(function (a) {
      if (f[a.field] === a.to) return;
      if (a.when && !a.when(f)) return;
      var copy = Object.assign({}, f);
      copy[a.field] = a.to;
      var after = predict(copy);
      var improved = TARGETS.filter(function (t) { return after.scores[t] < before.scores[t]; });
      if (!improved.length) return;
      out.push({ id: a.id, field: a.field, from: f[a.field], to: a.to, improved: improved, gain: after.ergo - before.ergo });
    });
    out.sort(function (x, y) { return y.gain - x.gain || y.improved.length - x.improved.length; });
    return out.slice(0, limit || 3);
  }

  window.ErgoModel = {
    TARGETS: TARGETS,
    SEVERITIES: SEVERITIES,
    DEFAULT_PROFILE: DEFAULT_PROFILE,
    predict: predict,
    recommendations: recommendations,
    ergoScore: ergoScore
  };
})();
