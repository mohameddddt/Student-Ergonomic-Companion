import { useEffect, useRef, useState } from 'react';
import { Rich, useSite } from '../../lib/site.jsx';
import { Head } from './Sections.jsx';

const ROWS = [
  ['row1', '', ''],
  ['row2', '✓', '✓'],
  ['row3', '✓', '✓'],
  ['row4', '✓', '✓'],
  ['row5', '✓', '✓'],
  ['row6', '✕', '✓'],
  ['row7', '~', '✓']
];
const LOCALES = { en: 'en-GB', fr: 'fr-FR', ar: 'ar-DZ' };

// Windows can be dragged inside the desktop on wide screens. Optional, never required.
function useDrag(area) {
  const ref = useRef(null);
  const pos = useRef({ x: 0, y: 0 });
  const start = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handlers = {
    onPointerDown(e) {
      if (window.innerWidth <= 960 || e.target.closest('a, button, table')) return;
      start.current = { x: e.clientX - pos.current.x, y: e.clientY - pos.current.y };
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e) {
      if (!start.current) return;
      const a = area.current.getBoundingClientRect();
      const w = ref.current.getBoundingClientRect();
      const baseL = w.left - pos.current.x, baseT = w.top - pos.current.y;
      const x = Math.max(a.left - baseL, Math.min(e.clientX - start.current.x, a.right - w.width - baseL));
      const y = Math.max(a.top - baseT, Math.min(e.clientY - start.current.y, a.bottom - w.height - baseT));
      pos.current = { x, y };
      ref.current.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    },
    onPointerUp() { start.current = null; setDragging(false); },
    onPointerCancel() { start.current = null; setDragging(false); }
  };
  return { ref, handlers, dragging };
}

function Clock() {
  const { lang } = useSite();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);
  const loc = LOCALES[lang];
  return <span className="clock">{now.toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'short' })} · {now.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' })}</span>;
}

function Phone() {
  const { t } = useSite();
  const QA = [
    ['qa.checkin', <><rect x="5" y="4" width="16" height="19" /><path d="M9 4V2h8v2M9 13l3 3 5-6" /></>],
    ['qa.stretch', <><circle cx="13" cy="4.5" r="2.5" /><path d="M13 8v8M5 6l8 5 8-5M13 16l-6 8M13 16l6 8" /></>],
    ['qa.desk', <path d="M2 14h22M5 14v10M21 14v10M7 14l1.5-7h9L19 14" />],
    ['qa.posture', <><path d="M2 8V3h5M19 3h5v5M24 18v5h-5M7 23H2v-5" /><circle cx="13" cy="11" r="3" /><path d="M8 20c1-3 3-5 5-5s4 2 5 5" /></>]
  ];
  const TABS = [
    ['tab.home', <path d="M3 10L11 3l8 7v9H3z" />],
    ['tab.habits', <><rect x="3" y="3" width="16" height="16" /><path d="M7 11l3 3 5-6" /></>],
    ['tab.coach', <><circle cx="11" cy="12" r="8" /><path d="M11 12V7M8 2h6" /></>],
    ['tab.ar', <><path d="M2 7V2h5M15 2h5v5M20 15v5h-5M7 20H2v-5" /><circle cx="11" cy="9" r="2.5" /></>],
    ['tab.settings', <><path d="M3 6h16M3 11h16M3 16h16" /><circle cx="8" cy="6" r="2" fill="#F3EEE3" /><circle cx="14" cy="11" r="2" fill="#F3EEE3" /><circle cx="7" cy="16" r="2" fill="#F3EEE3" /></>]
  ];
  return (
    <div className="screen">
      <div className="sbar" dir="ltr"><span>14:02</span><span>●●● ▮</span></div>
      <div className="app">
        <div>
          <div className="mono app-date">{t('phone.date')}</div>
          <div className="hello"><Rich text={t('phone.hello')} /></div>
        </div>
        <div className="acard">
          <div className="score-row">
            <div><div className="mono">{t('phone.score')}</div><div className="big78" dir="ltr">78<small>/100</small></div></div>
            <span className="tag pink">{t('phone.risk')}</span>
          </div>
          <div className="gauge" />
          <div className="risk">
            <svg viewBox="0 0 60 110"><circle cx="30" cy="14" r="10" fill="#FBFAFF" stroke="#15130F" strokeWidth="2" /><rect x="16" y="28" width="28" height="44" rx="10" fill="#FBFAFF" stroke="#15130F" strokeWidth="2" /><path d="M22 72V104M38 72V104" stroke="#15130F" strokeWidth="6" strokeLinecap="round" /><circle cx="30" cy="62" r="6" fill="#FF4D6D" stroke="#15130F" strokeWidth="1.5" /></svg>
            <div><span className="mono">{t('phone.top')}</span><b>{t('phone.lower')}</b><span className="mono see">{t('phone.see')} <span className="arr">→</span></span></div>
          </div>
        </div>
        <div className="acard">
          <div className="habits-row"><span><span className="mono">{t('phone.habits')}</span><b className="habits-n" dir="ltr">3 / 7</b></span><span className="tag lime">{t('phone.streak')}</span></div>
          <span className="tally wide">{Array.from({ length: 7 }, (_, i) => <i key={i} className={i < 3 ? 'y' : undefined}>{i < 3 ? '✓' : ''}</i>)}</span>
        </div>
        <div className="qa">{QA.map(([k, d]) => <span key={k} className="qa-i"><svg viewBox="0 0 26 26">{d}</svg>{t(k)}</span>)}</div>
      </div>
      <div className="tabbar">
        {TABS.map(([k, d], i) => <span key={k} className={i === 0 ? 'on' : undefined}><svg viewBox="0 0 22 22">{d}</svg>{t(k)}</span>)}
      </div>
    </div>
  );
}

export default function Places() {
  const { t } = useSite();
  const area = useRef(null);
  const web = useDrag(area);
  const phone = useDrag(area);

  return (
    <section className="block" id="places" aria-labelledby="places-title">
      <div className="wrap">
        <Head id="places-title" tag="places.tag" meta="places.meta" title="places.title" lead="places.lead" />
        <div className="desktop">
          <div className="menubar mono" aria-hidden="true">
            <b dir="ltr">ergo/</b><span>{t('places.file')}</span><span>{t('places.view')}</span><span>{t('places.help')}</span><Clock />
          </div>
          <div className="desk-area" ref={area}>
            <div className={'window dwin' + (web.dragging ? ' dragging' : '')} ref={web.ref}>
              <div className="titlebar" {...web.handlers}><i /><i /><i /><span className="t mono">{t('places.web')}</span></div>
              <div className="inner">
                <div className="table-scroll" tabIndex={0} role="region" aria-labelledby="places-caption">
                  <table>
                    <caption className="mono soft-text" id="places-caption">{t('places.caption')}</caption>
                    <thead><tr><th scope="col">{t('th.feature')}</th><th scope="col">{t('th.web')}</th><th scope="col">{t('th.app')}</th></tr></thead>
                    <tbody>
                      {ROWS.map(([r, w, a]) => (
                        <tr key={r}>
                          <th scope="row">{t(r + '.f')}</th>
                          <td>{w && <span className="y" aria-hidden="true">{w}</span>}{t(r + '.w')}</td>
                          <td>{a && <span className="y" aria-hidden="true">{a}</span>}{t(r + '.a')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <figure className={'phone dwin' + (phone.dragging ? ' dragging' : '')} ref={phone.ref} {...phone.handlers} aria-label={t('phone.label')} data-tag={t('phone.tag')}>
              <Phone />
            </figure>
            <div className="icons" aria-hidden="true">
              <span><i className="p" />{t('icon.desk')}</span><span><i className="l" />{t('icon.habits')}</span><span><i />{t('icon.privacy')}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
