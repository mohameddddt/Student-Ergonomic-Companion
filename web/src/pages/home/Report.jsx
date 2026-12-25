import { useEffect, useRef, useState } from 'react';
import { Rich, useSite } from '../../lib/site.jsx';
import { LINKS } from '../../components/links.js';

// An example report printed like a receipt. It prints when it scrolls into
// view; with reduced motion it is simply there.
export default function Report() {
  const { t, calm } = useSite();
  const receipt = useRef(null);
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    if (calm || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) { setPrinting(true); io.disconnect(); }
    }, { threshold: 0.35 });
    io.observe(receipt.current);
    return () => io.disconnect();
  }, [calm]);

  const Row = ({ mark, text, src, fix, ok }) => (
    <>
      <div className="row"><span><span className={ok ? 'ok' : 'bad'}>{mark}</span> {text}</span><span>{t(src)}</span></div>
      {fix && <div className="row fix"><span><span className="arr" aria-hidden="true">→</span> {fix}</span><span>{t('r.free')}</span></div>}
    </>
  );

  return (
    <section className="block report" id="report" aria-labelledby="report-title">
      <div className="wrap report-grid">
        <div className="receipt-wrap">
          <div className="slot" aria-hidden="true" />
          <div className={'receipt' + (printing ? ' print' : '')} ref={receipt} role="group" aria-label={t('r.label')}>
            <h3 dir="ltr">ergo/</h3>
            <div className="c">{t('r.title')}</div>
            <div className="c">{t('r.meta')}</div>
            <hr />
            <div className="row"><span>{t('r.score')}</span><span className="score" dir="ltr">78<small>/100</small></span></div>
            <hr />
            <div><b>{t('r.fixFirst')}</b></div>
            <Row mark="✕" text={'1 ' + t('r.i1')} src="r.cam" fix={t('r.f1')} />
            <Row mark="✕" text={'2 ' + t('r.i2')} src="r.asked" fix={t('r.f2')} />
            <Row mark="!" text={'3 ' + t('r.i3')} src="r.asked" fix={t('r.f3')} />
            <hr />
            <div><b>{t('r.good')}</b></div>
            <Row ok mark="✓" text={t('r.g1')} src="r.cam" />
            <Row ok mark="✓" text={t('r.g2')} src="r.cam" />
            <Row ok mark="✓" text={t('r.g3')} src="r.cam" />
            <hr />
            <div>{t('r.key1')}<br />{t('r.key2')}</div>
            <div className="barcode" aria-hidden="true" />
            <div className="c">{t('r.notMedical')}</div>
          </div>
        </div>
        <div className="report-copy">
          <div><span className="tag">{t('report.tag')}</span></div>
          <h2 id="report-title"><Rich text={t('report.title')} /></h2>
          <p className="soft-text report-lead">{t('report.lead')}</p>
          <ul className="checks">
            <li>{t('report.c1')}</li>
            <li>{t('report.c2')}</li>
            <li>{t('report.c3')}</li>
          </ul>
          <div><a className="btn btn-primary" href={LINKS.desk}>{t('report.cta')} <span className="arr" aria-hidden="true">→</span></a></div>
        </div>
      </div>
    </section>
  );
}
