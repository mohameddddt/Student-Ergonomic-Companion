import { useState } from 'react';
import { Rich, useSite } from '../../lib/site.jsx';
import { LINKS } from '../../components/links.js';

export function Head({ id, tag, meta, title, lead }) {
  const { t } = useSite();
  return (
    <div className="head">
      <div className="kicker"><span className="tag">{t(tag)}</span><span className="mono soft-text">{t(meta)}</span></div>
      <h2 id={id}><Rich text={t(title)} /></h2>
      {lead && <p>{t(lead)}</p>}
    </div>
  );
}

const TIPS = ['ticker.1', 'ticker.2', 'ticker.3', 'ticker.4', 'ticker.5', 'ticker.6'];

// Moving content needs a pause control (WCAG 2.2.2)
export function Ticker() {
  const { t } = useSite();
  const [paused, setPaused] = useState(false);
  return (
    <div className={'ticker' + (paused ? ' paused' : '')} role="region" aria-label={t('ticker.label')}>
      <div className="ticker-track">
        <ul>{TIPS.map((k) => <li key={k}>{t(k)}</li>)}</ul>
        <ul aria-hidden="true">{TIPS.map((k) => <li key={k}>{t(k)}</li>)}</ul>
      </div>
      <button className="tick-btn mono" type="button" aria-pressed={paused} onClick={() => setPaused(!paused)}>
        <span aria-hidden="true">{paused ? '▶ ' : '❚❚ '}</span>{paused ? t('ticker.play') : t('ticker.pause')}
      </button>
    </div>
  );
}

const STEP_ICONS = [
  <><path d="M6 18V6h12M46 6h12v12M58 46v12H46M18 58H6V46" /><circle cx="32" cy="26" r="7" /><path d="M20 48c2-8 7-12 12-12s10 4 12 12" /></>,
  <path d="M8 14h6M8 32h6M8 50h6M22 14h34M22 32h26M22 50h16" />,
  <><circle cx="32" cy="36" r="22" /><path d="M32 36V22M26 6h12M32 6v8" /></>,
  <><rect x="6" y="10" width="52" height="46" /><path d="M6 22h52M18 4v12M46 4v12M15 37l4 4 7-7M35 37l4 4 7-7M15 49h9" /></>
];

export function Steps() {
  const { t } = useSite();
  return (
    <section className="block" id="steps" aria-labelledby="steps-title">
      <div className="wrap">
        <Head id="steps-title" tag="steps.tag" meta="steps.meta" title="steps.title" lead="steps.lead" />
        <ol className="steps">
          {STEP_ICONS.map((icon, i) => (
            <li className="step" key={i}>
              <span className="num" dir="ltr">0{i + 1} / 04</span>
              <div className="plate" aria-hidden="true"><svg viewBox="0 0 64 64">{icon}</svg></div>
              <h3>{t('step' + (i + 1) + '.t')}</h3>
              <p>{t('step' + (i + 1) + '.b')}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Tally({ done = 3 }) {
  return (
    <span className="tally" aria-hidden="true">
      {Array.from({ length: 7 }, (_, i) => <i key={i} className={i < done ? 'y' : undefined}>{i < done ? '✓' : ''}</i>)}
    </span>
  );
}

const CARDS = [
  { id: 'f1', tone: 'peri', big: '54 cm', need: 'f1.need', needTone: 'peri', href: 'desk' },
  { id: 'f2', tone: 'lime', art: 'skeleton', need: 'f2.need', needTone: 'lime', href: 'posture', anchor: 'f-posture' },
  { id: 'f3', tone: 'pink', bigKey: 'f3.big', need: 'need.none', needTone: 'pink', href: 'stretches', anchor: 'f-stretch' },
  { id: 'f4', tone: 'sand', art: 'tally', need: 'need.none', href: 'habits', anchor: 'f-habits' },
  { id: 'f5', tone: 'peri', big: '25:00', need: 'need.none', needTone: 'peri', href: 'habits' },
  { id: 'f6', tone: 'lime', bigKey: 'f6.big', need: 'need.none', needTone: 'lime', href: 'habits' }
];

export function Features() {
  const { t } = useSite();
  return (
    <section className="block" id="features" aria-labelledby="features-title">
      <div className="wrap">
        <Head id="features-title" tag="features.tag" meta="features.meta" title="features.title" lead="features.lead" />
        <div className="cards">
          {CARDS.map((c) => (
            <article className="card" key={c.id} id={c.anchor}>
              <div className={'pl ' + c.tone} aria-hidden="true">
                <span className="m">{t(c.id + '.m')}</span>
                {c.big && <b dir="ltr">{c.big}</b>}
                {c.bigKey && <b>{t(c.bigKey)}</b>}
                {c.art === 'tally' && <Tally />}
                {c.art === 'skeleton' && (
                  <svg viewBox="0 0 80 112" fill="none" stroke="#15130F" strokeWidth="2.5">
                    <circle cx="40" cy="14" r="9" />
                    <path d="M40 23V64M20 34H60M20 34L14 60M60 34L66 60M40 64L28 104M40 64L52 104" />
                    <g fill="#15130F"><circle cx="20" cy="34" r="3.5" /><circle cx="60" cy="34" r="3.5" /><circle cx="40" cy="64" r="3.5" /><circle cx="28" cy="104" r="3.5" /><circle cx="52" cy="104" r="3.5" /></g>
                  </svg>
                )}
              </div>
              <div className="bd"><h3>{t(c.id + '.t')}</h3><p>{t(c.id + '.b')}</p></div>
              <div className="ft">
                <span className={'tag' + (c.needTone ? ' ' + c.needTone : '')}>{t(c.need)}</span>
                <a href={LINKS[c.href]}>{t(c.id + '.more')} <span className="arr" aria-hidden="true">→</span></a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

// These switches change the real settings, the same ones as the header panel.
export function Inclusive() {
  const { t, prefs, setPref } = useSite();
  const darkOn = document.documentElement.classList.contains('dark');
  const SW = [
    ['big', prefs.scale >= 150, () => setPref('scale', prefs.scale >= 150 ? 100 : 150)],
    ['dark', darkOn, () => setPref('theme', darkOn ? 'light' : 'dark')],
    ['hc', !!prefs.contrast, () => setPref('contrast', !prefs.contrast)],
    ['calm', !!prefs.motion, () => setPref('motion', !prefs.motion)]
  ];
  return (
    <section className="block" id="inclusive" aria-labelledby="inc-title">
      <div className="wrap">
        <Head id="inc-title" tag="inc.tag" meta="inc.meta" title="inc.title" lead="inc.lead" />
        <ul className="switches">
          {SW.map(([k, on, toggle]) => (
            <li key={k}>
              <button className="sw" type="button" role="switch" aria-checked={on} aria-describedby={'inc-' + k} onClick={toggle}>
                <span className="sw-top"><b>{t('sw.' + k + '.t')}</b><span className="toggle" aria-hidden="true" /></span>
                <span className="sw-hint" id={'inc-' + k}>{t('sw.' + k + '.d')}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Cta() {
  const { t } = useSite();
  return (
    <section className="block" aria-labelledby="cta-title">
      <div className="wrap cta">
        <span className="tag lime">{t('cta.tag')}</span>
        <h2 id="cta-title"><Rich text={t('cta.title')} /></h2>
        <p className="soft-text">{t('cta.lead')}</p>
        <div className="ctas">
          <a className="btn btn-primary" href={LINKS.desk}>{t('task.desk.t')} <span className="arr" aria-hidden="true">→</span></a>
          <a className="btn btn-secondary" href={LINKS.app}>{t('cta.app')} <span className="arr" aria-hidden="true">→</span></a>
        </div>
        <div className="sticker s3" aria-hidden="true">{t('sticker.cam').split('\n').map((l, i) => <span key={i}>{l}<br /></span>)}</div>
      </div>
    </section>
  );
}
