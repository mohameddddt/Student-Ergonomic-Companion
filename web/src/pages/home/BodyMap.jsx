import { useState } from 'react';
import { useSite } from '../../lib/site.jsx';
import { Head } from './Sections.jsx';

// Survey figures linked to where they show up on the body.
const STATS = {
  spine: { n: 90, y: 170 },
  back: { n: 60, y: 240 },
  eyes: { n: 62, y: 46 },
  neck: { n: 57, y: 98 }
};
const COLS = [['spine', 'back'], ['eyes', 'neck']];

function Stat({ id, on, onPick }) {
  const { t } = useSite();
  const { n } = STATS[id];
  return (
    <button className={'stat' + (on ? ' on' : '')} type="button" aria-pressed={on} onClick={() => onPick(id)} onMouseEnter={() => onPick(id)} onFocus={() => onPick(id)}>
      <span className="n"><span dir="ltr">{n}%</span><span className="mono"><span className="arr" aria-hidden="true">→</span> {t('region.' + id)}</span></span>
      <span className="ruler" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < Math.round(n / 10) ? 'f' : undefined} />)}</span>
      <span className="d">{t('stat.' + id)}</span>
    </button>
  );
}

export default function BodyMap() {
  const { t } = useSite();
  const [region, setRegion] = useState('spine');
  return (
    <section className="block problem" id="problem" aria-labelledby="problem-title">
      <div className="wrap">
        <Head id="problem-title" tag="problem.tag" meta="problem.meta" title="problem.title" lead="problem.lead" />
        <div className="map">
          <div className="col">{COLS[0].map((id) => <Stat key={id} id={id} on={region === id} onPick={setRegion} />)}</div>
          <div className="figure" aria-hidden="true">
            <svg viewBox="0 0 240 520">
              <g className="lo">
                <path d="M120 84V108" strokeWidth="31" />
                <path d="M120 128V262" strokeWidth="95" />
                <path d="M70 124L54 230L48 318" strokeWidth="27" />
                <path d="M170 124L186 230L192 318" strokeWidth="27" />
                <path d="M100 268L96 400L94 498" strokeWidth="35" />
                <path d="M140 268L144 400L146 498" strokeWidth="35" />
              </g>
              <g className="li">
                <path d="M120 84V108" strokeWidth="25" />
                <path d="M120 128V262" strokeWidth="89" />
                <path d="M70 124L54 230L48 318" strokeWidth="21" />
                <path d="M170 124L186 230L192 318" strokeWidth="21" />
                <path d="M100 268L96 400L94 498" strokeWidth="29" />
                <path d="M140 268L144 400L146 498" strokeWidth="29" />
              </g>
              <circle cx="120" cy="50" r="32" fill="#FBFAFF" stroke="#15130F" strokeWidth="2.5" />
              <path d="M120 130V250" stroke="#15130F" strokeWidth="1.5" strokeDasharray="3 5" fill="none" />
              {Object.entries(STATS).map(([id, { y }]) => (
                <g key={id} className={'hot' + (region === id ? ' on' : '')}>
                  <circle className="ring" cx="120" cy={y} r="8" />
                  <circle className="dot" cx="120" cy={y} r="8" />
                  <text x="138" y={y - 6}>{t('region.' + id)}</text>
                </g>
              ))}
            </svg>
          </div>
          <div className="col">{COLS[1].map((id) => <Stat key={id} id={id} on={region === id} onPick={setRegion} />)}</div>
        </div>
        <p className="source mono">{t('problem.source')}</p>
      </div>
    </section>
  );
}
