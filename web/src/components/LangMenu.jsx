/*
 * Language picker: a button that opens a styled listbox (a native <select>
 * popup cannot be themed). Arrow keys, Home/End, Enter/Space and Escape work.
 */
import { useEffect, useRef, useState } from 'react';
import { useSite } from '../lib/site.jsx';

const LANGS = [['en', 'English', 'EN'], ['fr', 'Français', 'FR'], ['ar', 'العربية', 'ع']];

export default function LangMenu() {
  const { lang, setPref, t, announce } = useSite();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const btn = useRef(null);
  const list = useRef(null);
  const wrap = useRef(null);
  const current = LANGS.find((l) => l[0] === lang) || LANGS[0];
  const changed = useRef(false);

  useEffect(() => {
    if (!open) return undefined;
    list.current.focus();
    const outside = (e) => { if (!wrap.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', outside, true);
    return () => document.removeEventListener('pointerdown', outside, true);
  }, [open]);

  // Announce after the new language has rendered, so it is read in that language
  useEffect(() => {
    if (!changed.current) return;
    changed.current = false;
    btn.current.focus();
    announce(t('lang.changed'));
  }, [lang, announce, t]);

  function show(at) {
    setActive(at !== undefined ? at : Math.max(0, LANGS.indexOf(current)));
    setOpen(true);
  }
  function close(refocus) {
    setOpen(false);
    if (refocus) btn.current.focus();
  }
  function choose(i) {
    close(true);
    if (LANGS[i][0] !== lang) { changed.current = true; setPref('lang', LANGS[i][0]); }
  }
  function onListKey(e) {
    const n = LANGS.length;
    const keys = {
      ArrowDown: () => setActive((active + 1) % n),
      ArrowUp: () => setActive((active - 1 + n) % n),
      Home: () => setActive(0),
      End: () => setActive(n - 1),
      Enter: () => choose(active),
      ' ': () => choose(active),
      Escape: () => close(true)
    };
    if (keys[e.key]) { e.preventDefault(); keys[e.key](); }
    else if (e.key === 'Tab') close(false);
  }

  return (
    <div className="lang-menu" ref={wrap}>
      <button
        ref={btn}
        type="button"
        className="lang-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="lang-list"
        aria-label={t('lang.label') + ': ' + current[1]}
        onClick={() => (open ? close(true) : show())}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); show(); }
          if (e.key === 'ArrowUp') { e.preventDefault(); show(LANGS.length - 1); }
        }}
      >
        <span className="lang-name" lang={current[0]}>{current[1]}</span>
        <span className="lang-code" lang={current[0]} aria-hidden="true">{current[2]}</span>
        <svg className="chev" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      <ul
        ref={list}
        id="lang-list"
        className="lang-list"
        role="listbox"
        tabIndex={-1}
        aria-label={t('lang.label')}
        aria-activedescendant={open ? 'lang-opt-' + LANGS[active][0] : undefined}
        hidden={!open}
        onKeyDown={onListKey}
        onBlur={(e) => { if (!wrap.current.contains(e.relatedTarget)) close(false); }}
      >
        {LANGS.map((l, i) => (
          <li
            key={l[0]}
            id={'lang-opt-' + l[0]}
            role="option"
            lang={l[0]}
            aria-selected={l[0] === lang}
            className={i === active ? 'active' : undefined}
            onPointerMove={() => setActive(i)}
            onClick={() => choose(i)}
          >
            <span className="lang-code" aria-hidden="true">{l[2]}</span>
            <span>{l[1]}</span>
            {l[0] === lang && <span className="tick" aria-hidden="true">✓</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
