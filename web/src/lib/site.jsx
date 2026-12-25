/*
 * Site context: display preferences, translation and feedback helpers.
 *
 * Preferences are read and written through window.SECPrefs (public/prefs.js),
 * which applies them to <html> before the first paint. The storage key is the
 * same as the current website's, so settings carry over between the two.
 *
 * Strings: each page passes its own dictionaries; the shell strings are
 * always included. Missing keys fall back to English, then to the key.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import shell from '../i18n/shell.js';

const SiteContext = createContext(null);
const SPEECH = { en: 'en-US', fr: 'fr-FR', ar: 'ar-DZ' };

export function SiteProvider({ titleKey, strings = [], children }) {
  const Prefs = window.SECPrefs;
  const [prefs, setPrefs] = useState(() => ({ ...Prefs.current }));
  const [message, setMessage] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const toastTimer = useRef();
  const dicts = useMemo(() => [...strings, shell], [strings]);

  const t = useCallback((key, vars) => {
    let s;
    for (const lang of [prefs.lang, 'en']) {
      for (const d of dicts) if (d[lang] && d[lang][key] !== undefined) { s = d[lang][key]; break; }
      if (s !== undefined) break;
    }
    if (s === undefined) s = key;
    if (typeof s === 'string' && vars) s = s.replace(/\{\{(\w+)\}\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : ''));
    return s;
  }, [prefs.lang, dicts]);

  useEffect(() => {
    Object.assign(Prefs.current, prefs);
    Prefs.save(prefs);
    Prefs.apply(prefs);
  }, [prefs, Prefs]);

  // Follow the system theme while the visitor has not chosen one
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => Prefs.apply(Prefs.current);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [Prefs]);

  useEffect(() => {
    if (titleKey) document.title = t(titleKey) + ' · ' + t('brand.name');
  }, [t, titleKey]);

  const announce = useCallback((msg) => {
    setMessage('');
    setTimeout(() => setMessage(msg), 60);
  }, []);

  const toast = useCallback((msg) => {
    setToastMsg(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(''), 4000);
  }, []);

  const speak = useCallback((text, force) => {
    if (!('speechSynthesis' in window) || (!force && !prefs.voice)) return false;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = SPEECH[prefs.lang];
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
    return true;
  }, [prefs.lang, prefs.voice]);

  const setPref = useCallback((key, value) => setPrefs((p) => ({ ...p, [key]: value })), []);
  const resetPrefs = useCallback(() => setPrefs((p) => ({ ...Prefs.DEFAULTS, lang: p.lang })), [Prefs]);

  // Reduced motion: the visitor's setting or the system's
  const calm = prefs.motion || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const value = useMemo(() => ({ prefs, setPref, resetPrefs, t, lang: prefs.lang, calm, announce, toast, speak }),
    [prefs, setPref, resetPrefs, t, calm, announce, toast, speak]);

  return (
    <SiteContext.Provider value={value}>
      {children}
      <div className="sr-only" aria-live="polite" aria-atomic="true">{message}</div>
      <div className={'toast' + (toastMsg ? ' show' : '')} role="status">{toastMsg}</div>
    </SiteContext.Provider>
  );
}

export function useSite() {
  return useContext(SiteContext);
}

// Renders a translated string where *words between asterisks* are emphasised.
export function Rich({ text, as: Em = 'em' }) {
  return String(text).split('*').map((part, i) => (i % 2 ? <Em key={i}>{part}</Em> : part));
}
