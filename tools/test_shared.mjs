// Unit tests for the shared engines (no browser, no camera).
// Run from the repository root:  node tools/test_shared.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const store = new Map();
const window = {};
const ctx = vm.createContext({
  window,
  localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
  console,
});
for (const f of ['shared/content.js', 'shared/habits.js', 'shared/stretches.js', 'shared/deskcheck.js', 'app/js/model.js', 'app/js/assistant.js']) {
  vm.runInContext(readFileSync(ROOT + f, 'utf8'), ctx, { filename: f });
}
const { ErgoDesk: D, ErgoHabits: H, ErgoStretches: X, ErgoModel: M, ErgoAssistant: A, ErgoContent: C } = window;

let passed = 0;
function ok(cond, msg) {
  if (!cond) { console.error('  FAIL -', msg); process.exitCode = 1; return; }
  passed++;
  console.log('  ok -', msg);
}
const near = (a, b, tol) => Math.abs(a - b) <= tol;

// Synthetic pose landmarks: eyes `eyeDistPx` apart, centred at (cx, eyeY).
function landmarks({ w = 640, h = 480, eyeDistPx = 70, cx = 0.5, eyeY = 0.5, tiltDeg = 0 }) {
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 }));
  const dx = eyeDistPx / 2 / w;
  lm[2] = { x: cx + dx, y: eyeY, visibility: 1 };
  lm[5] = { x: cx - dx, y: eyeY, visibility: 1 };
  lm[0] = { x: cx, y: eyeY + 0.05, visibility: 1 };
  const sw = 0.3, rad = tiltDeg * Math.PI / 180;
  const sy = eyeY + 0.25;
  lm[11] = { x: cx + sw / 2 * Math.cos(rad), y: sy + (sw / 2 * Math.sin(rad)) * w / h, visibility: 1 };
  lm[12] = { x: cx - sw / 2 * Math.cos(rad), y: sy - (sw / 2 * Math.sin(rad)) * w / h, visibility: 1 };
  return lm;
}

console.log('Desk check: measurement');
{
  const fov = 60;
  const f = (640 / 2) / Math.tan(30 * Math.PI / 180);       // focal length in px
  const px60 = 6.3 * f / 60;                                  // eye distance at 60 cm
  const m = D.measure(landmarks({ eyeDistPx: px60 }), 640, 480, fov);
  ok(near(m.distance, 60, 1), `eyes ${px60.toFixed(1)} px apart -> ${m.distance} cm (expected 60)`);
  ok(near(m.angle, 0, 0.2) && D.classify(m).height === 'ok', 'eyes on the camera axis -> screen height ok');
  const low = D.measure(landmarks({ eyeDistPx: px60, eyeY: 0.2 }), 640, 480, fov);
  ok(low.angle > 10 && ['low', 'too_low'].includes(D.classify(low).height), `eyes high in the frame (${low.angle}°) -> screen below eye level`);
  const close = D.measure(landmarks({ eyeDistPx: 6.3 * f / 30 }), 640, 480, fov);
  ok(D.classify(close).distance === 'too_close', `30 cm -> too_close (got ${close.distance} cm)`);
  const far = D.measure(landmarks({ eyeDistPx: 6.3 * f / 100 }), 640, 480, fov);
  ok(D.classify(far).distance === 'far', `100 cm -> far (got ${far.distance} cm)`);
  const tilted = D.measure(landmarks({ eyeDistPx: px60, tiltDeg: 10 }), 640, 480, fov);
  ok(near(Math.abs(tilted.tilt), 10, 0.6) && D.classify(tilted).shoulders === 'uneven', `10° shoulder tilt measured as ${tilted.tilt}° -> uneven`);
  const side = D.measure(landmarks({ eyeDistPx: px60, cx: 0.75 }), 640, 480, fov);
  ok(D.classify(side).centered === 'off', 'face far to one side -> screen not centred');
  ok(near(D.hfovFromDiag(78, 480, 640), 51.6, 0.5) && near(D.hfovFromDiag(75, 640, 480), 63.1, 0.5), 'horizontal FOV from diagonal FOV (portrait phone, landscape webcam)');
}

console.log('Desk check: lighting, summary, report');
{
  ok(D.lighting(40, 60) === 'dim', 'dark face -> dim');
  ok(D.lighting(100, 200) === 'backlit', 'bright background, darker face -> backlit');
  ok(D.lighting(140, 150) === 'ok', 'even light -> ok');
  const s = D.summarise([{ distance: 50, angle: 1, offset: 0.1, tilt: 2, light: 'ok' }, { distance: 70, angle: 3, offset: 0.1, tilt: 2, light: 'ok' }, { distance: 900, angle: 2, offset: 0.1, tilt: 2, light: 'dim' }]);
  ok(s.distance === 70 && s.light === 'ok', 'summary uses the median (an outlier of 900 cm is ignored)');
  const all = D.report({ distance: { code: 'ok' }, height: { code: 'ok' }, chair: { code: 'ok' } });
  ok(all.score === 100 && all.grade === 'good', 'all good -> 100, "good"');
  const mixed = D.report({ distance: { code: 'too_close' }, height: { code: 'low' }, chair: { code: 'ok' }, place: { code: 'bed' } });
  ok(mixed.score === Math.round((0 + 0.5 + 1 + 0) / 4 * 100) && mixed.grade === 'poor', `mixed answers -> ${mixed.score} (poor)`);
  ok(mixed.items.feet.status === 'na', 'unanswered item -> not checked, not counted');
  const fx = D.fixes(mixed);
  ok(fx[0].status === 'bad' && fx[fx.length - 1].status === 'warn', 'fixes are ordered worst first');
  const keysOk = fx.every((f) => C.en[f.fix] && C.fr[f.fix] && C.ar[f.fix]);
  ok(keysOk, 'every fix has text in EN, FR and AR');
  let missing = [];
  for (const id of Object.keys(D.OPTIONS)) for (const code of D.OPTIONS[id]) {
    for (const k of [`dk.o.${id}.${code}`, `dk.${id}.r.${code}`]) if (!C.en[k]) missing.push(k);
    if (D.statusOf(code) !== 'ok' && !C.en[D.fixKey(id, code)]) missing.push(D.fixKey(id, code));
  }
  ok(!missing.length, 'every desk option has a label, a result text and a fix' + (missing.length ? ': ' + missing.join(', ') : ''));
}

console.log('Habits and tips');
{
  store.clear();
  const today = H.dayKey();
  ok(H.toggle('water') === true && H.isDone(H.load(), today, 'water'), 'toggle ticks a habit');
  ok(H.toggle('water') === false && !H.isDone(H.load(), today, 'water'), 'toggle again unticks it');
  const d = H.load();
  const days = H.daysBack(4);
  days.forEach((k) => { d.habits[k] = ['screen', 'breaks', 'stretch', 'water']; });
  H.save(d);
  ok(H.dayStreak(H.load()) === 4, '4 good days in a row -> streak 4');
  ok(H.habitStreak(H.load(), 'screen') === 4 && H.habitStreak(H.load(), 'sleep') === 0, 'per-habit streaks');
  H.mark('sleep');
  ok(H.isDone(H.load(), today, 'sleep'), 'mark() ticks without unticking');
  let tips = H.personalTips({ limit: 5 });
  ok(tips.some((t) => t.why === 'habit' && t.id === 'eyes_202020'), 'habit missed on most days -> its tip, with reason');
  H.update((x) => { x.desk = D.report({ height: { code: 'too_low' }, chair: { code: 'no' } }); x.audience = 'high'; });
  tips = H.personalTips({ limit: 6 });
  ok(tips[0].why === 'desk' && ['screen_books', 'chair_towel'].includes(tips[0].id), 'desk-check problems come first');
  ok(tips.some((t) => t.id === 'backpack' && t.why === 'school'), 'high-school students get the school-bag tip');
  H.update((x) => { x.desk = D.report({ distance: { code: 'close' }, height: { code: 'low' }, light: { code: 'backlit' }, chair: { code: 'partly' }, elbows: { code: 'high' }, keyboard: { code: 'laptop' } }); });
  tips = H.personalTips({ limit: 4 });
  ok(tips.filter((t) => t.why === 'desk').length === 2 && tips.some((t) => t.why === 'school'), 'many desk problems are capped at 2 tips, so other sources still show');
  tips = H.personalTips({ risk: 'eye_strain_score', limit: 10 });
  ok(tips.some((t) => t.id === 'eyes_202020'), 'the check-in top risk adds its tip');
  ok(new Set(tips.map((t) => t.id)).size === tips.length, 'no duplicate tips');
  store.clear();
  ok(H.personalTips({ limit: 3 }).length === 3 && H.personalTips({ limit: 3 }).every((t) => t.why === 'general'), 'new user -> general tips of the day');
}

console.log('Stretches');
{
  ok(X.routineSeconds('desk_break') === 120, '"2-minute desk break" lasts 120 s');
  const allIds = Object.values(X.ROUTINES).flat();
  ok(allIds.every((id) => X.STRETCHES[id]), 'every routine step is a known stretch');
  ok(Object.keys(X.STRETCHES).every((id) => C.en[`st.${id}.t`] && C.fr[`st.${id}.b`] && C.ar[`st.${id}.b`]), 'every stretch has instructions in EN, FR and AR');
  ok(Object.keys(X.STRETCHES).every((id) => /<svg[^>]+aria-hidden="true"/.test(X.figure(id))), 'figures are decorative SVG (aria-hidden)');
}

console.log('Check-in model');
{
  const bad = M.predict({ ...M.DEFAULT_PROFILE, daily_sitting_hours: 10, max_continuous_sitting: 5, regular_breaks: 'rarely', study_posture: 'lying', seat_type: 'no_chair', screen_eye_level: 'no' });
  const good = M.predict({ ...M.DEFAULT_PROFILE, daily_sitting_hours: 4, max_continuous_sitting: 1, regular_breaks: '30-60min', study_posture: 'upright', seat_type: 'ergonomic', screen_eye_level: 'yes', daily_screen_time: 3, input_method: 'mouse_keyboard', lighting_conditions: 'natural' });
  ok(bad.ergo < good.ergo, `risky habits score lower (${bad.ergo}) than healthy ones (${good.ergo})`);
  const recs = M.recommendations({ ...M.DEFAULT_PROFILE, screen_eye_level: 'no', study_posture: 'heavily_slouched' }, 3);
  ok(recs.length === 3 && recs.every((r) => r.improved.length > 0), 'recommendations only include changes that lower risk');
}

console.log('Assistant');
{
  const cases = [['My neck hurts', 'neck'], ['comment installer mon bureau ?', 'desk'], ['كيف أهيّئ مكتبي؟', 'desk'], ['severe pain and numbness', 'emergency'], ['my school bag is heavy', 'bag']];
  for (const [q, id] of cases) ok(A.reply(q, 'en').intent === id, `"${q}" -> ${id}`);
  ok(A.reply('qwerty', 'fr').intent === 'fallback', 'unknown question -> fallback answer');
}

console.log(`\n${passed} checks passed${process.exitCode ? ', some FAILED' : ''}.`);
