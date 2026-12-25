import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { SiteProvider } from './site.jsx';
import Layout from '../components/Layout.jsx';
import '../styles/base.css';
import '../styles/shell.css';

// Every page entry calls this. The page id and title key come from the
// #root element of its HTML file.
export default function mount(Page, strings = []) {
  const el = document.getElementById('root');
  const page = el.dataset.page;
  createRoot(el).render(
    <StrictMode>
      <SiteProvider titleKey={el.dataset.title} strings={strings}>
        <Layout page={page}>
          <Page page={page} />
        </Layout>
      </SiteProvider>
    </StrictMode>
  );
}
