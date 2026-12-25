/*
 * Accessibility settings, shown as a band under the header. Opens with the
 * header button or Alt+A, closes with Escape, and returns focus to the button.
 * Every setting is saved in this browser and applies to every page.
 */
import { useEffect, useRef } from 'react';
import { useSite } from '../lib/site.jsx';
import { LINKS } from './links.js';

const SWITCHES = [
  ['contrast', 'a11y.contrast', 'a11y.contrastHint'],
  ['cvd', 'a11y.cvd', 'a11y.cvdHint'],
  ['font', 'a11y.font', 'a11y.fontHint'],
  ['underline', 'a11y.underline', 'a11y.underlineHint'],
  ['motion', 'a11y.motion', 'a11y.motionHint'],
  ['voice', 'a11y.voice', 'a11y.voiceHint']
];

function Choices({ name, legend, values, labels }) {
  const { prefs, setPref } = useSite();
  return (
    <fieldset className="choices">
      <legend>{legend}</legend>
      <div className="choice-row">
        {values.map((v, i) => (
          <label key={v} className="pill">
            <input
              type="radio"
              name={'pref-' + name}
              value={v}
              checked={String(prefs[name]) === String(v)}
              onChange={() => setPref(name, name === 'scale' ? Number(v) : v)}
            />
            <span>{labels[i]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function A11yPanel({ open, onClose }) {
  const { prefs, setPref, resetPrefs, t, speak, announce } = useSite();
  const first = useRef(null);

  useEffect(() => {
    if (open) first.current?.querySelector('input:checked')?.focus();
  }, [open]);

  return (
    <div
      className="a11y-panel"
      id="a11y"
      role="region"
      aria-labelledby="a11y-title"
      hidden={!open}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}
    >
      <div className="wrap a11y-in">
        <div className="a11y-head">
          <h2 id="a11y-title">{t('a11y.title')}</h2>
          <p className="soft-text">{t('a11y.intro')} {t('a11y.shortcut')}</p>
        </div>
        <div className="a11y-groups" ref={first}>
          <Choices name="scale" legend={t('a11y.size')} values={[100, 115, 130, 150]} labels={['100%', '115%', '130%', '150%']} />
          <Choices name="theme" legend={t('a11y.theme')} values={['system', 'light', 'dark']} labels={[t('a11y.themeSystem'), t('a11y.themeLight'), t('a11y.themeDark')]} />
        </div>
        <ul className="a11y-switches">
          {SWITCHES.map(([key, label, hint]) => (
            <li key={key}>
              <button
                type="button"
                role="switch"
                className="sw"
                aria-checked={!!prefs[key]}
                aria-describedby={'pref-' + key + '-h'}
                onClick={() => {
                  setPref(key, !prefs[key]);
                  if (key === 'voice' && !prefs.voice) speak(t('a11y.voice') + ': ' + t('common.on'), true);
                }}
              >
                <span className="sw-top"><b>{t(label)}</b><span className="toggle" aria-hidden="true" /></span>
                <span className="sw-hint" id={'pref-' + key + '-h'}>{t(hint)}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="a11y-foot">
          <button type="button" className="pill" onClick={() => { resetPrefs(); announce(t('a11y.resetDone')); }}>{t('a11y.reset')}</button>
          <a href={LINKS.a11y}>{t('a11y.statement')}</a>
          <button type="button" className="pill" onClick={onClose}>{t('common.close')}</button>
        </div>
      </div>
    </div>
  );
}
