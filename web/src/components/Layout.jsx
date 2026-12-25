import { useSite } from '../lib/site.jsx';
import Header from './Header.jsx';
import Footer from './Footer.jsx';

export default function Layout({ page, children }) {
  const { t } = useSite();
  return (
    <>
      <a className="skip" href="#main">{t('skip')}</a>
      <Header page={page} />
      <main id="main" tabIndex={-1}>{children}</main>
      <Footer />
    </>
  );
}
