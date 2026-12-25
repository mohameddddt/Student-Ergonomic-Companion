// Pages that have not been rebuilt in React yet. They point to the current
// website's version of the same page, which still works.
import mount from '../lib/mount.jsx';
import { useSite } from '../lib/site.jsx';

const strings = {
  en: {
    'pending.tag': "Being rebuilt",
    'pending.title': "This page is moving to the new design",
    'pending.lead': "It still works in the current version of the website, with the same settings and saved data.",
    'pending.open': "Open the current version",
    'pending.home': "Back to the home page"
  },
  fr: {
    'pending.tag': "En reconstruction",
    'pending.title': "Cette page passe au nouveau design",
    'pending.lead': "Elle fonctionne toujours dans la version actuelle du site, avec les mêmes réglages et données enregistrées.",
    'pending.open': "Ouvrir la version actuelle",
    'pending.home': "Retour à l’accueil"
  },
  ar: {
    'pending.tag': "قيد إعادة البناء",
    'pending.title': "هذه الصفحة تنتقل إلى التصميم الجديد",
    'pending.lead': "ما زالت تعمل في النسخة الحالية من الموقع، بالإعدادات والبيانات المحفوظة نفسها.",
    'pending.open': "افتح النسخة الحالية",
    'pending.home': "العودة إلى الصفحة الرئيسية"
  }
};

function Pending() {
  const { t } = useSite();
  const file = location.pathname.split('/').pop() || 'index.html';
  return (
    <section className="wrap pending" aria-labelledby="pending-title">
      <span className="tag pink">{t('pending.tag')}</span>
      <h1 id="pending-title">{t(document.getElementById('root').dataset.title)}</h1>
      <p><b>{t('pending.title')}.</b> {t('pending.lead')}</p>
      <div className="ctas">
        <a className="btn btn-primary" href={'../website/' + file}>{t('pending.open')} <span className="arr" aria-hidden="true">→</span></a>
        <a className="btn btn-secondary" href="index.html">{t('pending.home')}</a>
      </div>
    </section>
  );
}

mount(Pending, [strings]);
