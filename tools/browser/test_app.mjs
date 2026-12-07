// End-to-end test of the app + screenshots for the documentation.
// Needs the repository served at BASE_URL (default http://127.0.0.1:8000):
//   python -m http.server 8000      (from the repository root)
//   node tools/browser/cdp.mjs tools/browser/test_app.mjs
import { fileURLToPath } from 'node:url';
import { mkdirSync, copyFileSync } from 'node:fs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url)).split(String.fromCharCode(92)).join('/');
const OUT = ROOT + '/docs/assets/screenshots/app';
mkdirSync(OUT, { recursive: true });
const B = (process.env.BASE_URL || 'http://127.0.0.1:8000') + '/app/index.html';

export default async function (page) {
  const assert = (cond, msg) => { if (!cond) throw new Error('ASSERT: ' + msg); console.log('  ok -', msg); };
  const shared = () => page.eval(`JSON.parse(localStorage.getItem('sec.shared.v1') || '{}')`);
  const app = () => page.eval(`JSON.parse(localStorage.getItem('sec.app.v1'))`);
  const waitFor = async (expr, ms = 15000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await page.eval(expr)) return true; await page.sleep(250); } return false; };
  await page.viewport(390, 844, true, 2);
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await page.goto(B); await page.eval(`localStorage.clear()`);

  // Onboarding
  await page.goto(B + '?lang=en#/welcome');
  assert(await page.eval(`document.querySelector('h1').textContent`) === 'Study without the aches', 'onboarding step 1');
  await page.shot(`${OUT}/01-onboarding.png`);
  await page.click('[data-action="ob-next"]');
  await page.click('[data-action="ob-next"]');
  assert(await page.eval(`document.querySelectorAll('input[name="audience"]').length === 3`), 'onboarding asks for the school level');
  await page.eval(`(() => { const r = document.querySelector('input[name="audience"][value="high"]'); r.checked = true; r.dispatchEvent(new Event('change', {bubbles:true})); })()`);
  assert((await shared()).audience === 'high', 'school level saved in the shared store');
  await page.shot(`${OUT}/02-onboarding-setup.png`);
  await page.click('[data-action="ob-finish"]');
  assert(await page.eval(`location.hash`) === '#/checkin', 'finishing onboarding opens the check-in');

  // Check-in (quick)
  await page.click('[data-mode="quick"]');
  for (let i = 0; i < 3; i++) await page.click('[data-action="num"][data-delta="1"]', 80);
  assert((await page.eval(`document.getElementById('num-out').textContent`)).startsWith('9'), 'stepper increments 6 -> 9');
  await page.shot(`${OUT}/03-checkin-number.png`);
  await page.click('[data-action="ci-next"]');
  await page.click('[data-action="ci-next"]');
  await page.eval(`document.querySelector('input[value="heavily_slouched"]').click()`);
  await page.sleep(100);
  await page.shot(`${OUT}/04-checkin-choice.png`);
  await page.click('[data-action="ci-next"]');
  await page.eval(`document.querySelector('input[value="rarely"]').click()`);
  await page.click('[data-action="ci-next"]');
  await page.eval(`document.querySelector('input[value="high"]').click()`);
  await page.click('[data-action="ci-finish"]', 800);
  assert(await page.eval(`location.hash`) === '#/results', 'results after finishing the check-in');
  const hist = (await app()).history;
  assert(hist.length === 1 && hist[0].profile.daily_sitting_hours === 9 && hist[0].profile.study_posture === 'heavily_slouched', 'check-in saved with the answers');
  console.log('    ergo =', hist[0].ergo, 'top =', hist[0].top);
  await page.shot(`${OUT}/05-results.png`);
  await page.eval(`document.querySelector('.screen').scrollTop = 900`);
  await page.sleep(200);
  await page.shot(`${OUT}/06-results-recommendations.png`);
  await page.eval(`document.querySelector('[data-region="neck"]').dispatchEvent(new MouseEvent('click', {bubbles:true}))`);
  await page.sleep(300);
  assert(await page.eval(`!!document.querySelector('.sheet #sheet-title')`), 'body-map region opens its explanation');
  await page.shot(`${OUT}/07-results-region-sheet.png`);
  await page.eval(`document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape'}))`);
  assert(await page.eval(`!document.querySelector('.sheet')`), 'Escape closes the sheet');

  // Home
  await page.goto(B + '#/home');
  assert(await page.eval(`!!document.querySelector('.tip-card .why')`), 'home shows a personalised tip with its reason');
  await page.shot(`${OUT}/08-home.png`);

  // Habits
  await page.goto(B + '#/habits');
  // Keyboard users have focus on the button when they press it.
  await page.eval(`document.getElementById('habit-water').focus()`);
  await page.click('#habit-water', 300);
  assert(await page.eval(`document.getElementById('habit-water').getAttribute('aria-pressed')`) === 'true', 'tapping a habit ticks it (aria-pressed)');
  assert(await page.eval(`document.activeElement.id`) === 'habit-water', 'focus stays on the habit after re-render');
  await page.shot(`${OUT}/09-habits.png`);
  await page.eval(`document.querySelector('.screen').scrollTop = 1500`); await page.sleep(200);
  await page.shot(`${OUT}/10-habits-tips-badges.png`);

  // Coach
  await page.goto(B + '#/coach');
  await page.click('[data-action="timer-start"]', 2200);
  assert(await page.eval(`document.querySelector('[data-timer-clock]').textContent`) !== '25:00', 'focus timer counts down');
  await page.shot(`${OUT}/11-coach.png`);
  await page.click('[data-action="timer-reset"]');

  // Stretch routine
  await page.goto(B + '#/routine/desk_break', 1600);
  assert(await page.eval(`document.querySelector('[data-routine-left]').textContent`) !== '20', 'stretch countdown runs');
  await page.shot(`${OUT}/12-stretch-routine.png`);
  for (let i = 0; i < 6; i++) await page.click('#r-next', 200);
  assert(await page.eval(`!!document.getElementById('routine-done')`), 'routine reaches the done screen');
  const today = await page.eval(`(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); })()`);
  assert(((await shared()).habits[today] || []).includes('stretch'), 'finishing a routine ticks the "stretch" habit');
  assert((await app()).breaks.length === 1, 'completed break recorded');

  // AR desk check: intro, live scan with the fake camera, questions, report
  await page.goto(B + '#/scan/desk');
  await page.shot(`${OUT}/13-desk-intro.png`);
  await page.click('[data-action="desk-start"]', 500);
  const reached = await waitFor(`(() => { const s = document.getElementById('dk-status'); return s && !s.hidden && /visible|visibles|يظهر|could not|pas pu|تعذّر|unavailable/.test(s.textContent); })()`, 25000);
  const dkStatus = await page.eval(`document.getElementById('dk-status').textContent`);
  console.log('    desk scan status with the fake camera:', dkStatus);
  assert(reached, 'AR scan starts the camera and runs the pose model (no person in the fake feed)');
  await page.eval(`document.querySelector('.screen').scrollTop = 0`); await page.sleep(150);
  await page.shot(`${OUT}/14-desk-scan.png`);
  await page.click('[data-action="desk-questions"]', 400);
  for (const [name, value] of [['height', 'low'], ['distance', 'ok'], ['light', 'ok'], ['centered', 'ok'], ['chair', 'no'], ['place', 'ok'], ['feet', 'dangling'], ['elbows', 'ok'], ['keyboard', 'laptop'], ['glare', 'ok']]) {
    await page.eval(`document.querySelector('input[name="dq-${name}"][value="${value}"]').click()`);
  }
  await page.shot(`${OUT}/15-desk-questions.png`);
  await page.eval(`document.getElementById('desk-form').requestSubmit()`);
  await page.sleep(400);
  const desk = (await shared()).desk;
  assert(desk && desk.score === 75 && desk.items.chair.status === 'bad', `desk report saved (score ${desk && desk.score})`);
  assert(await page.eval(`document.activeElement.id`) === 'desk-report-title', 'focus moves to the report heading');
  await page.shot(`${OUT}/16-desk-report.png`);

  // Posture check with the fake camera, then phone angle
  await page.goto(B + '#/scan/posture');
  await page.click('#pos-start', 500);
  await waitFor(`(() => { const s = document.getElementById('pos-status'); return s && !s.hidden && !/Loading/.test(s.textContent); })()`, 20000);
  console.log('    posture status with the fake camera:', await page.eval(`document.getElementById('pos-status').textContent`));
  await page.shot(`${OUT}/17-posture.png`);
  await page.click('#mode-phone');
  assert(await page.eval(`!document.querySelector('#pos-video')`), 'switching mode stops the camera view');
  await page.shot(`${OUT}/18-phone-angle.png`);

  // Assistant
  await page.goto(B + '#/assistant');
  await page.eval(`document.getElementById('ask-input').value = 'How do I set up my desk?'`);
  await page.eval(`document.querySelector('.composer').dispatchEvent(new Event('submit', {bubbles:true, cancelable:true}))`);
  await page.sleep(300);
  assert((await page.eval(`[...document.querySelectorAll('.msg.bot')].pop().textContent`)).includes('AR desk check'), 'assistant answers the desk question');
  await page.shot(`${OUT}/19-assistant.png`);

  // A week of demo data (fresh state)
  await page.eval(`localStorage.clear()`);
  await page.goto(B + '?demo=1#/home', 1500);
  await page.shot(`${OUT}/20-home-demo.png`);
  copyFileSync(`${OUT}/20-home-demo.png`, ROOT + '/website/assets/app-home.png');
  await page.goto(B + '#/habits');
  assert(await page.eval(`document.querySelectorAll('.week .cell.on').length`) > 15, 'demo week shows ticked habits in the grid');
  await page.shot(`${OUT}/21-habits-demo.png`);

  // Settings and accessibility modes
  await page.goto(B + '#/settings');
  await page.shot(`${OUT}/22-settings.png`);
  await page.click('[data-key="contrast"]');
  await page.click('[data-key="cvd"]');
  assert(await page.eval(`document.documentElement.classList.contains('hc') && document.documentElement.classList.contains('cvd')`), 'high contrast + colour-blind palette applied');
  await page.goto(B + '#/results');
  await page.shot(`${OUT}/23-results-hc-cvd.png`);
  await page.goto(B + '#/settings');
  await page.click('[data-key="contrast"]');
  await page.click('[data-key="cvd"]');
  await page.eval(`(() => { const r = document.getElementById('set-scale'); r.value = 150; r.dispatchEvent(new Event('input', {bubbles:true})); })()`);
  assert(await page.eval(`getComputedStyle(document.documentElement).fontSize`) === '24px', 'text size 150% scales the root font');
  for (const route of ['home', 'habits', 'coach', 'scan', 'results', 'settings', 'assistant', 'checkin', 'routine/desk_break']) {
    await page.goto(B + '#/' + route);
    assert(!(await page.eval(`document.querySelector('.screen').scrollWidth > document.querySelector('.screen').clientWidth + 1`)), `no horizontal scrolling at 150% text (${route})`);
  }
  await page.goto(B + '#/home');
  await page.shot(`${OUT}/24-home-text-150.png`);
  await page.goto(B + '#/settings');
  await page.eval(`(() => { const r = document.getElementById('set-scale'); r.value = 100; r.dispatchEvent(new Event('input', {bubbles:true})); })()`);

  // Arabic, right to left, dark
  await page.eval(`document.querySelector('input[name="lang"][value="ar"]').click()`);
  await page.sleep(300);
  assert(await page.eval(`document.documentElement.dir`) === 'rtl', 'Arabic switches to right-to-left');
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  await page.goto(B + '#/habits');
  await page.shot(`${OUT}/25-habits-arabic-dark.png`);
  await page.goto(B + '#/routine/neck_shoulders', 1200);
  await page.shot(`${OUT}/26-routine-arabic-dark.png`);

  // French
  await page.goto(B + '?lang=fr#/coach');
  assert((await page.eval(`document.querySelector('h1').textContent`)) === 'Coach de pauses', 'French translation');

  // Desktop preview frame
  await page.viewport(1280, 900, false, 1);
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await page.goto(B + '?lang=en#/home');
  await page.shot(`${OUT}/00-device-frame.png`);
}
