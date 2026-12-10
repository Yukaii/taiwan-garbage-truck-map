import { lazy, StrictMode, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { InstallPrompt } from './InstallPrompt';
import { PromoteCard } from './PromoteCard';
import { getPlatformInfo } from './utils/platform';
import { recordVisit } from './utils/visits';
import { cleanUtmAfterAnalytics } from './utils/utm';
import { migrateLegacyPointIds } from './utils/legacyPointIds';
import { I18nProvider } from './i18n';

// Defer service-worker registration until after initial load settles so Workbox's
// first-visit precache downloads don't compete with MapLibre tiles and city JSON.
const ReloadPrompt = lazy(() => import('./ReloadPrompt').then(module => ({ default: module.ReloadPrompt })));

function DeferredReloadPrompt() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
    const enable = () => {
      if (!cancelled) setReady(true);
    };

    // Wait until the map finishes its initial render (or a 5s fallback) so Workbox's
    // first-visit precache downloads don't compete with MapLibre tiles and city JSON.
    window.addEventListener('app:map-ready', enable, { once: true });
    fallbackTimer = setTimeout(enable, 5000);

    return () => {
      cancelled = true;
      window.removeEventListener('app:map-ready', enable);
      if (fallbackTimer !== null) clearTimeout(fallbackTimer);
    };
  }, []);

  if (!ready) return null;
  return (
    <Suspense fallback={null}>
      <ReloadPrompt />
    </Suspense>
  );
}

const root = document.getElementById('root');
if (!root) throw new Error('Root element not found');

function render() {
  recordVisit(getPlatformInfo());
  createRoot(root!).render(
    <StrictMode>
      <I18nProvider>
        <App />
        <DeferredReloadPrompt />
        <InstallPrompt />
        <PromoteCard />
      </I18nProvider>
    </StrictMode>
  );
}

cleanUtmAfterAnalytics(import.meta.env.VITE_GA_ID);

// Upgrade saved stars / shared links before App reads them; resolves immediately for most visitors
migrateLegacyPointIds().catch(error => console.warn('Point ID migration failed:', error)).finally(render);
