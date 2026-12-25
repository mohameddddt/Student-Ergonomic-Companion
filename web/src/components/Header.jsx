import { useEffect, useRef, useState } from 'react';
import { useSite } from '../lib/site.jsx';
import { LINKS, NAV } from './links.js';
import Icon from './Icons.jsx';
import LangMenu from './LangMenu.jsx';
import A11yPanel from './A11yPanel.jsx';

export default function Header({ page }) {
  const { t } = useSite();
  const [panelOpen, setPanelOpen] = useState(false);
  const a11yBtn = useRef(null);

  function closePanel() {
    setPanelOpen(false);
    a11yBtn.current.focus();
  }

  useEffect(() => {
    function onKey(e) {
      if (e.altKey && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        setPanelOpen((open) => {
          if (open) a11yBtn.current.focus();
          return !open;
        });
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header className="nav">
      <div className="wrap nav-in">
        <a className="wordmark" href={LINKS.home} aria-label={t('brand.name') + ', ' + t('nav.home')}>
          <strong dir="ltr">ergo/</strong>
          <span className="mono soft-text">{t('brand.name')}</span>
        </a>
        <nav className="menu" aria-label={t('nav.label')}>
          {NAV.map(([id, key]) => (
            <a key={id} href={LINKS[id]} aria-current={id === page ? 'page' : undefined}>
              <Icon name={id} />{t(key)}
            </a>
          ))}
        </nav>
        <div className="nav-right">
          <LangMenu />
          <button
            ref={a11yBtn}
            type="button"
            className="a11y-btn"
            aria-expanded={panelOpen}
            aria-controls="a11y"
            aria-keyshortcuts="Alt+A"
            onClick={() => (panelOpen ? closePanel() : setPanelOpen(true))}
          >
            <span className="aa" aria-hidden="true">Aa</span><span className="lbl">{t('a11y.title')}</span>
          </button>
          <a className="btn btn-primary nav-cta" href={LINKS.desk}>{t('nav.cta')} <span className="arr" aria-hidden="true">→</span></a>
        </div>
      </div>
      <A11yPanel open={panelOpen} onClose={closePanel} />
    </header>
  );
}
