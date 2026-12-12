import { lazy, StrictMode, Suspense, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { InstallPrompt } from './InstallPrompt';
import { PromoteCard } from './PromoteCard';
import { getPlatformInfo } from './utils/platform';
import { recordVisit } from './utils/visits';
import { cleanUtmAfterAnalytics } from './utils/utm';
import { migrateLegacyPointIds } from './utils/legacyPointIds';
import { detectAppLocale, hasLoadedMessages, I18nProvider, loadMessages, readSavedLocale } from './i18n';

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

const initialLocale = detectAppLocale(
  window.location.search,
  readSavedLocale(),
  navigator.languages,
  navigator.language,
  navigator.userAgent,
);

function render() {
  recordVisit(getPlatformInfo());
  createRoot(root!).render(
    <StrictMode>
      <I18nProvider initialLocale={initialLocale}>
        <App />
        <DeferredReloadPrompt />
        <InstallPrompt />
        <PromoteCard />
      </I18nProvider>
    </StrictMode>
  );
}

cleanUtmAfterAnalytics(import.meta.env.VITE_GA_ID);

// Upgrade saved stars / shared links before App reads them. When a lazy locale chunk is needed,
// also start prefetching the Map chunk in parallel so it doesn't wait behind the locale download.
const bootTasks: Promise<unknown>[] = [
  migrateLegacyPointIds().catch(error => console.warn('Point ID migration failed:', error)),
];
if (!hasLoadedMessages(initialLocale)) {
  bootTasks.push(loadMessages(initialLocale).catch(error => console.warn(`Locale ${initialLocale} load failed:`, error)));
  void import('./Map');
}
Promise.all(bootTasks).finally(render);
