import { useEffect, useState } from 'react';
import { useSite } from '../../lib/site.jsx';
import { LINKS } from '../../components/links.js';
import Icon from '../../components/Icons.jsx';

const TASKS = [
  ['desk', 'task.desk', 'desk'],
  ['posture', 'task.posture', 'posture'],
  ['stretches', 'task.stretch', 'stretches']
];

// The first screen: what Ergo is and the three things a student can start now.
export default function Hero() {
  const { t, calm } = useSite();
  // "ache less." starts crooked and straightens up shortly after load
  const [fixed, setFixed] = useState(calm);
  useEffect(() => {
    if (calm) { setFixed(true); return undefined; }
    const id = setTimeout(() => setFixed(true), 1200);
    return () => clearTimeout(id);
  }, [calm]);

  return (
    <section className={'hero' + (fixed ? ' fixed' : '')} id="hero" aria-labelledby="hero-title">
      <div className="wrap hero-grid" id="top">
        <div className="hero-copy">
          <p className="eyebrow-plain"><span className="tag lime">{t('hero.free')}</span> {t('hero.eyebrow')}</p>
          <h1 className="h1" id="hero-title"><span className="sharp">{t('hero.title1')}</span> <span className="soft">{t('hero.title2')}</span></h1>
          <p className="lede">{t('hero.lede')}</p>
        </div>

        <div className="hero-side">
          <div className="tasks" id="start" role="group" aria-labelledby="tasks-title">
            <h2 className="tasks-title" id="tasks-title">{t('hero.tasks')}</h2>
            {TASKS.map(([icon, key, href], i) => (
              <a key={key} className={'task' + (i === 0 ? ' primary' : '')} href={LINKS[href]}>
                <Icon name={icon} />
                <span className="tx">
                  {i === 0 && <span className="badge">{t('hero.start')}</span>}
                  <b>{t(key + '.t')}</b>
                  <span className="meta">{t(key + '.m')}</span>
                </span>
                <span className="go" aria-hidden="true">→</span>
              </a>
            ))}
          </div>
          <ul className="trust">
            <li>{t('trust.1')}</li>
            <li>{t('trust.2')}</li>
            <li><span lang="en">English</span> · <span lang="fr">Français</span> · <bdi lang="ar">العربية</bdi></li>
          </ul>
        </div>
      </div>
      <a className="scroll-cue mono" href="#demo">{t('hero.scroll')} <span aria-hidden="true">↓</span></a>
    </section>
  );
}
