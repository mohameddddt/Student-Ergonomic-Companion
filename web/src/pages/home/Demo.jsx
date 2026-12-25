import { useCallback, useEffect, useRef, useState } from 'react';
import { Rich, useSite } from '../../lib/site.jsx';
import { LINKS } from '../../components/links.js';
import DeskScene from './DeskScene.jsx';

const STEPS = ['demo.s1', 'demo.s2', 'demo.s3'];

// The example desk check: measure, spot the problem, fix it. It plays when it
// scrolls into view, so visitors see it from the start.
export default function Demo() {
  const { t, calm } = useSite();
  const [stage, setStage] = useState(calm ? 3 : 1);
  const [drawn, setDrawn] = useState(calm);
  const [fixed, setFixed] = useState(calm);
  const timers = useRef([]);
  const win = useRef(null);

  const play = useCallback(() => {
    timers.current.forEach(clearTimeout);
    if (calm) { setDrawn(true); setFixed(true); setStage(3); return; }
    setDrawn(false); setFixed(false); setStage(1);
    timers.current = [
      setTimeout(() => setDrawn(true), 300),
      setTimeout(() => setStage(2), 1500),
      setTimeout(() => { setFixed(true); setStage(3); }, 3800)
    ];
  }, [calm]);

  useEffect(() => {
    if (calm) { play(); return undefined; }
    if (!('IntersectionObserver' in window)) { play(); return undefined; }
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) { play(); io.disconnect(); }
    }, { threshold: 0.4 });
    io.observe(win.current);
    return () => io.disconnect();
  }, [calm, play]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const cls = ['block', 'demo-sec', 'st' + stage, drawn && 'drawn', fixed && 'fixed'].filter(Boolean).join(' ');

  return (
    <section className={cls} id="demo" aria-labelledby="demo-title">
      <div className="wrap demo-grid">
        <div className="demo">
          <figure className="window" ref={win} aria-label={t('demo.label')}>
            <div className="titlebar"><i /><i /><i /><span className="t mono"><span className="rec" aria-hidden="true" />{t('demo.window')}</span></div>
            <ol className="stages" aria-hidden="true">
              {STEPS.map((k, i) => <li key={k} data-s={i + 1}><i>{i + 1}</i>{t(k + '.t')}</li>)}
            </ol>
            <div className="feed">
              <div className="beam" aria-hidden="true" />
              <DeskScene label={t('demo.alt')} />
              <span className="chip ok" style={{ left: '3%', top: '5%' }} aria-hidden="true">{t('chip.light')}</span>
              <span className="chip bad" style={{ right: '3%', top: '5%' }} aria-hidden="true">{fixed ? t('chip.heightOk') : t('chip.heightBad')}</span>
              <span className="chip ok" style={{ left: '3%', top: '72%' }} aria-hidden="true">{t('chip.shoulders')}</span>
              <span className="chip dark" style={{ left: '50%', top: '84%' }} aria-hidden="true">{t('chip.distance')}</span>
            </div>
            <div className="winfoot">
              <span className="mono"><b>{fixed ? t('demo.after') : t('demo.before')}</b></span>
              <span className="meter" aria-hidden="true"><i className="on" /><i className="on" /><i className="on" /><i /></span>
              <span className="mono"><b>{fixed ? t('demo.fixAfter') : t('demo.fixBefore')}</b></span>
              <button className="replay mono" type="button" onClick={play}><span aria-hidden="true">↺ </span>{t('demo.replay')}</button>
            </div>
          </figure>
        </div>

        <div className="demo-copy">
          <div className="sticker s1" aria-hidden="true">{t('sticker.free').split('\n').map((l, i) => <span key={i}>{l}<br /></span>)}</div>
          <span className="tag">{t('demo.tag')}</span>
          <h2 id="demo-title"><Rich text={t('demo.title')} /></h2>
          <p className="soft-text demo-lead">{t('demo.lead')}</p>
          <ol className="demo-steps">
            {STEPS.map((k, i) => (
              <li key={k} data-s={i + 1} aria-current={stage === i + 1 ? 'step' : undefined}>
                <i aria-hidden="true">{i + 1}</i><span><b>{t(k + '.t')}</b>{t(k + '.b')}</span>
              </li>
            ))}
          </ol>
          <a className="btn btn-primary" href={LINKS.desk}>{t('task.desk.t')} <span className="arr" aria-hidden="true">→</span></a>
        </div>
      </div>
    </section>
  );
}
