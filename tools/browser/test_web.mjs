// End-to-end test of the website + screenshots for the documentation.
// Needs the repository served at BASE_URL (default http://127.0.0.1:8000):
//   python -m http.server 8000      (from the repository root)
//   node tools/browser/cdp.mjs tools/browser/test_web.mjs
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url)).split(String.fromCharCode(92)).join('/');
const OUT = ROOT + '/docs/assets/screenshots/website';
mkdirSync(OUT, { recursive: true });
const W = (process.env.BASE_URL || 'http://127.0.0.1:8000') + '/website/';
const PAGES = ['index.html', 'desk-check.html', 'posture.html', 'stretches.html', 'habits.html', 'help.html', 'accessibility.html', 'privacy.html'];

export default async function (page) {
  const assert = (cond, msg) => { if (!cond) throw new Error('ASSERT: ' + msg); console.log('  ok -', msg); };
  const waitFor = async (expr, ms = 15000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await page.eval(expr)) return true; await page.sleep(250); } return false; };
  const key = async (k, code, vk, modifiers = 0) => {
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk, modifiers });
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, modifiers });
    await page.sleep(150);
  };
  const overflow = () => page.eval(`document.documentElement.scrollWidth > window.innerWidth + 1`);
  let vw = 1280, vh = 900, mobile = false, scale = 1;
  const viewport = async (w, h, m, s) => { vw = w; vh = h; mobile = m; scale = s; await page.viewport(w, h, m, s); };
  const fullShot = async (path) => {
    const height = await page.eval(`Math.min(document.documentElement.scrollHeight, 6000)`);
    await page.viewport(vw, height, mobile, scale);
    await page.sleep(300);
    await page.shot(path);
    await page.viewport(vw, vh, mobile, scale);
  };

  await viewport(1280, 900, false, 1);
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await page.goto(W + 'index.html'); await page.eval(`localStorage.clear()`);

  // Every page loads in English with its own title and one h1, without overflow.
  for (const p of PAGES) {
    await page.goto(W + p + '?lang=en', 900);
    const info = await page.eval(`({ h1: document.querySelectorAll('h1').length, title: document.title, nav: document.querySelectorAll('#main-nav a').length, main: !!document.querySelector('main#main') })`);
    assert(info.h1 === 1 && info.main && info.nav === 7 && info.title.includes('Student Ergonomic Companion'), `${p}: one h1, main landmark, navigation, title "${info.title}"`);
  }

  // Home + keyboard entry points
  await page.goto(W + 'index.html', 1200);
  await key('Tab', 'Tab', 9);
  assert(await page.eval(`document.activeElement.classList.contains('skip-link')`), 'first Tab reaches the "Skip to main content" link');
  await page.shot(`${OUT}/01-home.png`);
  await fullShot(`${OUT}/02-home-full.png`);
  await page.eval(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', altKey: true, bubbles: true }))`);
  await page.sleep(300);
  assert(await page.eval(`document.querySelector('dialog.a11y').open`), 'Alt+A opens the accessibility panel');
  await page.shot(`${OUT}/03-accessibility-panel.png`);
  await page.eval(`document.querySelector('input[name="pref-scale"][value="150"]').click()`);
  await page.eval(`document.getElementById('pref-contrast').click()`);
  assert(await page.eval(`document.documentElement.classList.contains('hc') && getComputedStyle(document.documentElement).getPropertyValue('--scale').trim() === '1.5'`), 'panel applies 150% text and high contrast');
  await page.eval(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', altKey: true, bubbles: true }))`);
  await page.sleep(200);
  assert(await page.eval(`document.activeElement.classList.contains('skip-link')`), 'closing the panel returns focus to where the user was (the skip link)');
  await page.shot(`${OUT}/04-home-high-contrast-150.png`);
  await page.eval(`localStorage.removeItem('sec.web.prefs')`);

  // AR desk check: prepare -> live scan (fake camera) -> checklist -> report
  await page.goto(W + 'desk-check.html', 1200);
  await page.shot(`${OUT}/05-desk-prepare.png`);
  await page.click('#start-scan', 500);
  assert(await page.eval(`!document.getElementById('step-2').hidden && document.querySelector('#stepper [aria-current="step"]').dataset.step === '2'`), 'step indicator moves to "AR scan"');
  const reached = await waitFor(`(() => { const s = document.getElementById('dk-status'); return s && !s.hidden && /visible|could not/.test(s.textContent); })()`, 25000);
  console.log('    desk scan status with the fake camera:', await page.eval(`document.getElementById('dk-status').textContent`));
  assert(reached, 'AR scan opens the camera and runs the pose model');
  await page.eval(`window.scrollTo(0, 0)`);
  await page.shot(`${OUT}/06-desk-scan.png`);
  await page.click('#to-checklist', 400);
  assert(await page.eval(`document.activeElement.textContent`) === 'A few questions', 'focus moves to the checklist heading');
  for (const [name, value] of [['distance', 'close'], ['height', 'low'], ['centered', 'ok'], ['light', 'backlit'], ['chair', 'partly'], ['place', 'ok'], ['feet', 'ok'], ['elbows', 'high'], ['keyboard', 'laptop'], ['glare', 'some']]) {
    await page.eval(`document.querySelector('input[name="q-${name}"][value="${value}"]').click()`);
  }
  await fullShot(`${OUT}/07-desk-checklist.png`);
  await page.eval(`document.getElementById('dk-form').requestSubmit()`);
  await page.sleep(500);
  const desk = await page.eval(`JSON.parse(localStorage.getItem('sec.shared.v1')).desk`);
  assert(desk && desk.score === 65 && desk.grade === 'ok', `desk report computed and saved (score ${desk && desk.score})`);
  assert(await page.eval(`document.activeElement.textContent`) === 'Your desk report', 'focus moves to the report heading');
  await page.eval(`window.scrollTo(0, 0)`);
  await fullShot(`${OUT}/08-desk-report.png`);

  // Real-time posture with the fake camera
  await page.goto(W + 'posture.html', 1000);
  await page.click('#pos-start', 500);
  await waitFor(`(() => { const s = document.getElementById('pos-status'); return s && !s.hidden && !/Loading/.test(s.textContent); })()`, 20000);
  console.log('    posture status with the fake camera:', await page.eval(`document.getElementById('pos-status').textContent`));
  await page.shot(`${OUT}/09-posture.png`);
  await page.click('#pos-start', 300);

  // Stretches: filter, then the player
  await page.goto(W + 'stretches.html', 1200);
  await page.shot(`${OUT}/10-stretches.png`);
  await page.click('[data-filter="wrists"]', 200);
  assert(await page.eval(`document.querySelectorAll('#stretch-grid .stretch-card').length`) === 2, 'filter shows the 2 wrist stretches');
  assert(await page.eval(`document.querySelector('[data-filter="wrists"]').getAttribute('aria-pressed')`) === 'true', 'active filter exposes aria-pressed');
  await page.click('[data-routine="desk_break"]', 1500);
  assert(await page.eval(`document.getElementById('player').open`), 'routine opens in a modal player');
  assert(await page.eval(`document.activeElement.id`) === 'player-toggle', 'focus moves into the player');
  await page.shot(`${OUT}/11-stretch-player.png`);
  for (let i = 0; i < 6; i++) await page.click('[data-act="next"]', 150);
  assert(await page.eval(`!!document.getElementById('player-done')`), 'routine completes');
  await key('Escape', 'Escape', 27);
  assert(await page.eval(`!document.getElementById('player').open`), 'Escape closes the player');

  // Habits, timer and tips
  await page.goto(W + 'habits.html', 1200);
  assert(await page.eval(`document.querySelector('[data-habit="stretch"]').getAttribute('aria-pressed')`) === 'true', 'the finished routine ticked "Did a stretch routine"');
  await page.click('[data-habit="water"]', 200);
  assert(await page.eval(`document.querySelector('[data-habit="water"]').getAttribute('aria-pressed')`) === 'true', 'habit toggles with aria-pressed');
  await page.click('#t-start', 2200);
  assert(await page.eval(`document.getElementById('timer-clock').textContent`) !== '25:00', 'focus timer counts down');
  await page.eval(`(() => { const r = document.querySelector('input[name="audience"][value="high"]'); r.click(); })()`);
  await page.sleep(300);
  const tips = await page.eval(`[...document.querySelectorAll('#tip-list .tip')].map(x => x.textContent)`);
  assert(tips[0].includes('From your desk check'), 'first tip comes from the desk check and says so');
  assert(tips.some((x) => x.includes('For school students')), 'choosing "High school" adds a school tip');
  await page.shot(`${OUT}/12-habits.png`);
  await fullShot(`${OUT}/13-habits-full.png`);
  await page.click('#t-reset');

  // Help, accessibility statement, privacy
  await page.goto(W + 'help.html', 1000);
  await page.eval(`document.querySelector('.faq details').open = true`);
  await fullShot(`${OUT}/14-help.png`);
  await page.goto(W + 'accessibility.html', 1000);
  await page.shot(`${OUT}/15-accessibility.png`);

  // Arabic (right to left) and French
  await page.goto(W + 'index.html', 1000);
  await page.eval(`(() => { const s = document.getElementById('lang-select'); s.value = 'ar'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await page.sleep(400);
  assert(await page.eval(`document.documentElement.dir === 'rtl' && document.querySelector('h1').textContent.includes('ادرس')`), 'Arabic switches the page to right-to-left');
  await page.shot(`${OUT}/16-home-arabic.png`);
  await page.goto(W + 'desk-check.html?lang=fr', 900);
  assert(await page.eval(`document.querySelector('h1').textContent`) === 'Vérifiez votre poste d’étude en 5 minutes' || (await page.eval(`document.querySelector('h1').textContent`)).startsWith('Vérifiez votre poste'), 'French translation');
  await page.eval(`localStorage.removeItem('sec.web.prefs')`);

  // Phone width: menu, dark mode, reflow at 150% text on every page
  await viewport(390, 844, true, 2);
  await page.goto(W + 'index.html', 1000);
  await page.shot(`${OUT}/17-home-mobile.png`);
  await page.click('#menu-btn', 300);
  assert(await page.eval(`document.getElementById('menu-btn').getAttribute('aria-expanded')`) === 'true', 'mobile menu button exposes aria-expanded');
  await page.shot(`${OUT}/18-mobile-menu.png`);
  await key('Escape', 'Escape', 27);
  assert(await page.eval(`!document.getElementById('main-nav').classList.contains('open')`), 'Escape closes the mobile menu');
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  await page.goto(W + 'stretches.html', 1000);
  await page.shot(`${OUT}/19-stretches-mobile-dark.png`);
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await page.eval(`localStorage.setItem('sec.web.prefs', JSON.stringify({ scale: 150 }))`);
  for (const p of PAGES) {
    await page.goto(W + p, 800);
    assert(!(await overflow()), `${p}: no horizontal scrolling at 390 px with 150% text`);
  }
  await page.goto(W + 'desk-check.html', 800);
  await page.click('#skip-scan', 300);
  assert(!(await overflow()), 'desk checklist: no horizontal scrolling at 150% text');
  await page.shot(`${OUT}/20-desk-checklist-mobile-150.png`);
  await page.eval(`localStorage.removeItem('sec.web.prefs')`);
}
