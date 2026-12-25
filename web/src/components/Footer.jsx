import { useSite } from '../lib/site.jsx';
import { LINKS, NAV, REPO } from './links.js';

export default function Footer() {
  const { t } = useSite();
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot-grid">
          <p className="foot-about">{t('footer.about')}</p>
          <nav aria-label={t('footer.toolsNav')}>
            <h2 className="mono">{t('footer.tools')}</h2>
            <ul>{NAV.map(([id, key]) => <li key={id}><a href={LINKS[id]}>{t(key)}</a></li>)}</ul>
          </nav>
          <nav aria-label={t('footer.infoNav')}>
            <h2 className="mono">{t('footer.info')}</h2>
            <ul>
              <li><a href={LINKS.help}>{t('nav.help')}</a></li>
              <li><a href={LINKS.a11y}>{t('footer.a11y')}</a></li>
              <li><a href={LINKS.privacy}>{t('footer.privacy')}</a></li>
            </ul>
          </nav>
          <nav aria-label={t('footer.project')}>
            <h2 className="mono">{t('footer.project')}</h2>
            <ul>
              <li><a href={REPO}>{t('footer.github')}</a></li>
              <li><a href={REPO + '/tree/main/docs#readme'}>{t('footer.docs')}</a></li>
            </ul>
          </nav>
        </div>
        <div className="giant" aria-hidden="true" dir="ltr">ergo<span>/</span></div>
      </div>
      <div className="disclaimer">
        <div className="wrap foot-bottom mono">
          <span>{t('disclaimer')}</span>
          <span>{t('footer.course')}</span>
        </div>
      </div>
    </footer>
  );
}
