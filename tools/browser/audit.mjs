// Automated WCAG 2.2 A/AA audit (axe-core) of the website and the app,
// including interactive states (panels, dialogs, reports, dark mode, Arabic).
//   node tools/browser/cdp.mjs tools/browser/audit.mjs
// Writes docs/assets/audits/axe-website.json and axe-app.json.
import { fileURLToPath } from 'node:url';
import { writeFileSync, mkdirSync } from 'node:fs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url)).split(String.fromCharCode(92)).join('/');
const OUT = ROOT + '/docs/assets/audits';
mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE_URL || 'http://127.0.0.1:8000';
// axe-core is downloaded once from cdnjs (~550 KB) when the audit starts.
const AXE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js';
const AXE = await fetch(AXE_URL).then((r) => { if (!r.ok) throw new Error('axe download failed'); return r.text(); });
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function runAxe(page) {
  await page.eval(`window.axe ? true : (eval(${JSON.stringify(AXE)}), true)`);
  return page.eval(`axe.run(document, { runOnly: { type: 'tag', values: ${JSON.stringify(TAGS)} }, resultTypes: ['violations'] })
    .then(r => r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, wcag: v.tags.filter(t => /^wcag\\d/.test(t)), nodes: v.nodes.length, sample: v.nodes.slice(0, 3).map(n => n.target.join(' ')) })))`);
}

async function audit(page, label, states) {
  const results = {};
  let total = 0;
  for (const [name, url, prep, wait] of states) {
    if (url) {
      await page.goto(url, wait || 1200);
      for (let i = 0; i < 40 && !(await page.eval(`document.readyState === 'complete' && !!document.querySelector('main')`)); i++) await page.sleep(250);
    }
    if (prep) await prep(page);
    results[name] = await runAxe(page);
    const n = results[name].reduce((a, v) => a + v.nodes, 0);
    total += n;
    const where = await page.eval(`location.pathname.split('/').slice(-2).join('/') + location.search + location.hash`);
    console.log(`${label} ${name} [${where}]: ${n} failing element(s)${n ? ' -> ' + results[name].map((v) => `${v.id}(${v.impact},${v.nodes}) ${v.sample.join(' ; ')}`).join(' | ') : ''}`);
  }
  console.log(`${label} TOTAL: ${total} failing element(s) in ${states.length} states\n`);
  return results;
}

export default async function (page) {
  const light = () => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  const dark = () => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  const W = BASE + '/website/';
  await page.viewport(1280, 900, false, 1);
  await light();
  await page.goto(W + 'index.html'); await page.eval(`localStorage.clear()`);

  const answer = async (p) => {
    await p.click('#skip-scan', 400);
    for (const [n, v] of [['distance', 'close'], ['height', 'low'], ['light', 'ok'], ['chair', 'no'], ['feet', 'dangling'], ['keyboard', 'laptop']]) await p.eval(`document.querySelector('input[name="q-${n}"][value="${v}"]').click()`);
  };
  const website = await audit(page, 'WEB', [
    ['home', W + 'index.html?lang=en'],
    ['home-a11y-panel', null, async (p) => { await p.click('#a11y-open', 400); }],
    ['desk-prepare', W + 'desk-check.html'],
    ['desk-scan-live', null, async (p) => { await p.click('#start-scan', 6000); }],
    ['desk-checklist', W + 'desk-check.html', answer],
    ['desk-report', null, async (p) => { await p.eval(`document.getElementById('dk-form').requestSubmit()`); await p.sleep(500); }],
    ['posture', W + 'posture.html'],
    ['stretches', W + 'stretches.html'],
    ['stretch-player', null, async (p) => { await p.click('[data-routine="neck_shoulders"]', 800); }],
    ['habits', W + 'habits.html'],
    ['help', W + 'help.html'],
    ['accessibility', W + 'accessibility.html'],
    ['privacy', W + 'privacy.html'],
    ['home-arabic', W + 'index.html?lang=ar'],
    ['habits-dark', W + 'habits.html?lang=en', async () => { await dark(); await page.goto(W + 'habits.html', 1000); }],
    ['desk-high-contrast', W + 'desk-check.html', async (p) => { await light(); await p.eval(`localStorage.setItem('sec.web.prefs', JSON.stringify({ contrast: true, cvd: true }))`); await p.goto(W + 'desk-check.html', 900); await answer(p); await p.eval(`document.getElementById('dk-form').requestSubmit()`); await p.sleep(400); }],
    ['home-mobile-menu', null, async (p) => { await p.eval(`localStorage.removeItem('sec.web.prefs')`); await p.viewport(390, 844, true, 2); await p.goto(W + 'index.html', 1000); await p.click('#menu-btn', 300); }],
  ]);
  writeFileSync(`${OUT}/axe-website.json`, JSON.stringify(website, null, 2));

  // App (phone viewport)
  await page.viewport(390, 844, true, 2);
  await light();
  const A = BASE + '/app/index.html';
  await page.goto(A); await page.eval(`localStorage.clear()`);
  const app = await audit(page, 'APP', [
    ['welcome', A + '?lang=en#/welcome'],
    ['welcome-setup', null, async (p) => { await p.click('[data-action="ob-next"]'); await p.click('[data-action="ob-next"]'); }],
    ['home', A + '?demo=1&lang=en#/home'],
    ['habits', A + '#/habits'],
    ['checkin-mode', A + '#/checkin'],
    ['checkin-question', null, async (p) => { await p.click('[data-mode="full"]'); for (let i = 0; i < 4; i++) await p.click('[data-action="ci-next"]'); }],
    ['results', A + '#/results'],
    ['results-sheet', null, async (p) => { await p.eval(`document.querySelector('[data-region="lower"]').dispatchEvent(new MouseEvent('click', {bubbles:true}))`); await p.sleep(300); }],
    ['coach', A + '#/coach'],
    ['routine', A + '#/routine/wrists'],
    ['scan-posture', A + '#/scan/posture'],
    ['scan-desk-intro', A + '#/scan/desk'],
    ['scan-desk-live', null, async (p) => { await p.click('[data-action="desk-start"]', 6000); }],
    ['scan-desk-questions', null, async (p) => { await p.click('[data-action="desk-questions"]', 400); }],
    ['scan-desk-report', null, async (p) => { await p.eval(`document.querySelector('input[name="dq-chair"][value="no"]').click()`); await p.eval(`document.getElementById('desk-form').requestSubmit()`); await p.sleep(400); }],
    ['scan-phone', null, async (p) => { await p.click('#mode-phone', 300); }],
    ['assistant', A + '#/assistant'],
    ['settings', A + '#/settings'],
    ['habits-arabic-dark', A + '?lang=ar#/habits', async (p) => { await dark(); await p.goto(A + '#/habits', 900); }],
    ['results-hc-cvd', A + '#/results', async (p) => { await light(); await p.eval(`(() => { const s = JSON.parse(localStorage.getItem('sec.app.v1')); s.settings.contrast = true; s.settings.cvd = true; s.settings.lang = 'en'; localStorage.setItem('sec.app.v1', JSON.stringify(s)); })()`); await p.goto(A + '#/results', 900); }],
  ]);
  writeFileSync(`${OUT}/axe-app.json`, JSON.stringify(app, null, 2));
}
