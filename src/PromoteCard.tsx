import { useEffect, useState } from 'react';
import { Heart, Share2, X } from 'lucide-react';
import { useI18n } from './i18n';
import { track } from './utils/analytics';
import { getPlatformInfo, installCardEligible } from './utils/platform';
import { shareSite } from './utils/share';
import { showToast } from './utils/toast';
import { platformLabel, visitCount } from './utils/visits';

const DONE_KEY = 'promote.done';
/** Sessions before asking: by the third visit the map has proved useful. */
const MIN_VISITS = 3;

function isDone(): boolean {
  try {
    return localStorage.getItem(DONE_KEY) === '1';
  } catch {
    return true;
  }
}

function markDone() {
  try {
    localStorage.setItem(DONE_KEY, '1');
  } catch {
    // Private mode: it may ask once more
  }
}

/**
 * Asks a returning visitor, once, to share the site with family and neighbours (the share sheet on
 * phones, a copied link on desktop). Holds back while an install card could show, so the two never
 * stack: home-screen users, who use it most, are exactly the ones who see it.
 */
export function PromoteCard() {
  const [platform] = useState(() => getPlatformInfo());
  const [shown, setShown] = useState(false);
  const { t } = useI18n();

  useEffect(() => {
    if (isDone() || visitCount() < MIN_VISITS || platform.inApp || installCardEligible(platform)) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onInteraction = () => {
      // Well after the first tap: they've found what they came for
      if (timer !== null) return;
      timer = setTimeout(() => {
        setShown(true);
        track('promote_card', { outcome: 'shown', platform: platformLabel(platform) });
      }, 8000);
    };
    window.addEventListener('pointerdown', onInteraction, { once: true, passive: true });
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('pointerdown', onInteraction);
    };
  }, [platform]);

  if (!shown) return null;

  const close = (outcome: 'dismissed' | 'later') => {
    setShown(false);
    markDone();
    track('promote_card', { outcome, platform: platformLabel(platform) });
  };

  const share = async () => {
    const result = await shareSite(t.share);
    if (result.method === 'share' && !result.success) return; // cancelled the sheet: keep the card
    setShown(false);
    markDone();
    if (result.success) track('share', { method: result.method === 'share' ? 'web_share' : result.method, content_type: 'site', source: 'promote_card' });
    if (result.method !== 'share') showToast(result.message, result.success ? 'success' : 'error');
  };

  return (
    <div
      className="fixed right-4 bottom-4 left-4 z-[1000] mx-auto max-w-md animate-slide-up"
      style={{ paddingLeft: 'env(safe-area-inset-left)', paddingRight: 'env(safe-area-inset-right)', paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div role="dialog" aria-label={t.promote.title} className="relative rounded-xl border border-neutral-200 bg-white/95 p-4 shadow-xl backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-900/95">
        <button
          type="button"
          onClick={() => close('dismissed')}
          className="absolute top-3 right-3 flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-500 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
          aria-label={t.promote.close}
        >
          <X className="h-4 w-4" />
        </button>
        <div className="mb-3 flex items-start gap-3">
          <div className="rounded-lg bg-brand p-2.5 text-brand-ink shadow-sm">
            <Heart className="h-5 w-5" />
          </div>
          <div className="flex-1 pr-6">
            <h3 className="m-0 text-sm font-semibold text-neutral-900 dark:text-neutral-100">{t.promote.title}</h3>
            <p className="m-0 mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">{t.promote.body}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={share}
            className="flex h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-neutral-900 bg-neutral-900 px-4 text-xs font-medium text-white transition-colors hover:bg-neutral-800 dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            <Share2 className="h-3.5 w-3.5" />
            {t.promote.share}
          </button>
          <button
            type="button"
            onClick={() => close('later')}
            className="h-9 cursor-pointer rounded-lg border border-neutral-200 bg-white px-4 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            {t.promote.later}
          </button>
        </div>
      </div>
    </div>
  );
}
