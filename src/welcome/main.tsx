import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import './welcome.css';
import { loadMessages } from '../i18n';
import { localeFromPath, loadWelcomeCopy } from './i18n';
import WelcomeApp from './WelcomeApp';

const root = document.getElementById('root')!;
// Match the build-time rendered locale so hydrateRoot sees the exact same DOM before client detection runs
const ssrLocale = localeFromPath(window.location.pathname) ?? 'zh-TW';

Promise.all([loadWelcomeCopy(ssrLocale), loadMessages(ssrLocale)])
  .catch(error => console.warn(`Welcome locale ${ssrLocale} load failed:`, error))
  .finally(() => {
    const app = (
      <StrictMode>
        <WelcomeApp initialLocale={ssrLocale} />
      </StrictMode>
    );
    // Built pages ship the rendered page (scripts/prerender.ts); the dev server serves an empty root
    if (root.firstElementChild) hydrateRoot(root, app);
    else createRoot(root).render(app);
  });
