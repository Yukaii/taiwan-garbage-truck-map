import { type MouseEvent, useEffect, useState, type ReactNode } from 'react';
import { Copy, Download, ExternalLink, Share, Smartphone, SquarePlus, X } from 'lucide-react';
import {
  externalBrowserUrl,
  getPlatformInfo,
  installCardEligible,
  installMode,
  markInstallPromptDismissed,
  markPWAInstalled,
  type InAppBrowser,
} from './utils/platform';
import { withoutUtm } from './utils/utm';
import { withIncomingLink } from './utils/pageState';
import { platformLabel } from './utils/visits';
import { useI18n } from './i18n';
import { track, untrackedLink } from './utils/analytics';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const APP_NAMES: Record<InAppBrowser, string | null> = {
  line: 'LINE',
  facebook: 'Facebook',
  instagram: 'Instagram',
  threads: 'Threads',
  messenger: 'Messenger',
  wechat: 'WeChat',
  other: null,
};

/** `?openExternalBrowser=1` has done its job once the page is in a real browser: drop it from the URL. */
function dropExternalBrowserParam() {
  const params = new URLSearchParams(window.location.search);
  if (!params.has('openExternalBrowser')) return;
  params.delete('openExternalBrowser');
  const query = params.toString();
  window.history.replaceState(window.history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
}

const primaryButton =
  'flex h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-neutral-900 bg-neutral-900 px-4 text-xs font-medium text-white no-underline transition-colors hover:bg-neutral-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200';
const secondaryButton =
  'h-9 cursor-pointer rounded-lg border border-neutral-200 bg-white px-4 text-xs font-medium text-neutral-700 transition-colors hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-neutral-100';

/**
 * "Add to home screen", in the form each platform allows:
 * - Android Chrome/Edge/Samsung: our card, then the browser's own install prompt (beforeinstallprompt).
 * - iOS Safari/Chrome/Edge: no install API, so the card shows the steps (Share → Add to Home Screen →
 *   Add) and an "I've added it" button that retires it for good.
 * - In-app browsers (LINE, Facebook, Instagram…): can't install, so the card offers to open the page in
 *   the real browser (LINE's openExternalBrowser=1, Android intent://, else copy the link).
 * Shown once the visitor has interacted with the map; dismissing hides it for 7 days.
 */
export function InstallPrompt() {
  const [platform] = useState(() => getPlatformInfo());
  const mode = installMode(platform);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [copied, setCopied] = useState(false);
  const { t } = useI18n();
  const platformName = platformLabel(platform);

  useEffect(() => {
    if (!platform.inApp) dropExternalBrowserParam();
  }, [platform]);

  useEffect(() => {
    if (platform.isStandalone) return;
    const onAppInstalled = () => {
      markPWAInstalled();
      setShowPrompt(false);
      setDeferredPrompt(null);
      track('pwa_installed', { platform: platformName });
    };
    window.addEventListener('appinstalled', onAppInstalled);
    return () => window.removeEventListener('appinstalled', onAppInstalled);
  }, [platform, platformName]);

  useEffect(() => {
    if (!mode || !installCardEligible(platform)) return;

    let hasInteracted = false;
    // Android waits for the browser's beforeinstallprompt; the iOS and in-app cards need nothing
    let promptReady = mode !== 'android';
    let showTimer: ReturnType<typeof setTimeout> | null = null;

    const schedulePrompt = () => {
      if (!hasInteracted || !promptReady || showTimer !== null) return;
      // After the visitor has used the map, so it doesn't interrupt loading or become the LCP element
      showTimer = setTimeout(() => {
        setShowPrompt(true);
        track('pwa_install_prompt', { outcome: 'shown', platform: platformName, mode: mode ?? undefined, in_app: platform.inApp ?? undefined });
      }, 2000);
    };

    const handleInteraction = () => {
      hasInteracted = true;
      schedulePrompt();
    };

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault(); // our card instead of the mini-infobar
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      promptReady = true;
      schedulePrompt();
    };

    window.addEventListener('pointerdown', handleInteraction, { once: true, passive: true });
    window.addEventListener('keydown', handleInteraction, { once: true, passive: true });
    if (mode === 'android') window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      if (showTimer !== null) clearTimeout(showTimer);
      window.removeEventListener('pointerdown', handleInteraction);
      window.removeEventListener('keydown', handleInteraction);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, [platform, mode, platformName]);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    setIsInstalling(true);
    const outcome = await deferredPrompt
      .prompt()
      .then(() => deferredPrompt.userChoice)
      .then(choice => choice.outcome)
      .catch(() => null);
    setIsInstalling(false);
    if (!outcome) return;
    track('pwa_install_prompt', { outcome, platform: platformName, mode: mode ?? undefined });
    if (outcome === 'accepted') markPWAInstalled();
    setDeferredPrompt(null);
    setShowPrompt(false);
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    markInstallPromptDismissed();
    track('pwa_install_prompt', { outcome: 'banner_dismissed', platform: platformName, mode: mode ?? undefined });
  };

  // iOS can't tell us it was installed: take the visitor's word, and stop asking
  const handleAdded = () => {
    setShowPrompt(false);
    markPWAInstalled();
    track('pwa_install_prompt', { outcome: 'ios_added', platform: platformName, mode: mode ?? undefined, browser: platform.browser });
  };

  const handleCopyLink = async () => {
    const ok = await navigator.clipboard.writeText(withoutUtm(withIncomingLink(window.location.href))).then(
      () => true,
      () => false,
    );
    setCopied(ok);
    track('pwa_install_prompt', { outcome: ok ? 'inapp_copied' : 'inapp_copy_failed', platform: platformName, mode: mode ?? undefined, in_app: platform.inApp ?? undefined });
  };

  if (!showPrompt || !mode || (mode === 'android' && !deferredPrompt)) return null;

  let icon = <Smartphone className="h-5 w-5" />;
  let title = t.install.title;
  let subtitle: string = t.install.subtitle;
  let body: ReactNode;
  let actions: ReactNode;
  let footer: string | null = null;

  if (mode === 'android') {
    body = (
      <div className="mb-3 space-y-1.5 rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-700 dark:border-neutral-800 dark:bg-neutral-950/60 dark:text-neutral-300">
        {[t.install.benefitLaunch, t.install.benefitOffline, t.install.benefitFullscreen].map(benefit => (
          <div key={benefit} className="flex items-center gap-2">
            <span className="font-semibold text-neutral-900 dark:text-neutral-100">✓</span>
            <span>{benefit}</span>
          </div>
        ))}
      </div>
    );
    actions = (
      <button type="button" onClick={handleInstall} disabled={isInstalling} className={primaryButton}>
        {isInstalling ? (
          <>
            <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent dark:border-neutral-900 dark:border-t-transparent" />
            <span>{t.install.installing}</span>
          </>
        ) : (
          <>
            <Download className="h-3.5 w-3.5" />
            <span>{t.install.install}</span>
          </>
        )}
      </button>
    );
    footer = t.install.supported;
  } else if (mode === 'ios') {
    title = t.install.iosTitle;
    subtitle = t.install.iosSubtitle;
    const steps: [ReactNode, string][] = [
      [<Share key="share" className="h-4 w-4" aria-hidden="true" />, t.install.iosShare(platform.browser)],
      [<SquarePlus key="add" className="h-4 w-4" aria-hidden="true" />, t.install.iosAdd],
      [<span key="confirm" className="text-[11px] font-bold">OK</span>, t.install.iosConfirm],
    ];
    body = (
      <ol className="m-0 mb-3 list-none space-y-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-700 dark:border-neutral-800 dark:bg-neutral-950/60 dark:text-neutral-300">
        {steps.map(([stepIcon, text], index) => (
          <li key={text} className="flex items-center gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-[10px] font-semibold text-white tabular-nums dark:bg-neutral-100 dark:text-neutral-900">
              {index + 1}
            </span>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-neutral-200 bg-white text-sky-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-sky-400">
              {stepIcon}
            </span>
            <span className="leading-snug">{text}</span>
          </li>
        ))}
      </ol>
    );
    actions = (
      <button type="button" onClick={handleAdded} className={primaryButton}>
        {t.install.added}
      </button>
    );
  } else {
    icon = <ExternalLink className="h-5 w-5" />;
    title = t.install.inAppTitle(APP_NAMES[platform.inApp ?? 'other']);
    subtitle = t.install.inAppBody;
    const external = externalBrowserUrl(platform, window.location.href);
    const withSharedLink = (event: { currentTarget: HTMLAnchorElement }) => {
      event.currentTarget.href = externalBrowserUrl(platform, withIncomingLink(window.location.href)) ?? event.currentTarget.href;
    };
    body = <p className="m-0 mb-3 text-xs text-neutral-500 dark:text-neutral-400">{copied ? t.install.linkCopied : t.install.inAppHint}</p>;
    actions = external ? (
      <a
        href={external}
        // The link someone shared with them (stop, search) goes along. It's put on the link only when
        // the visitor reaches for it (pointer down, so a long-press "copy link" gets it too, keyboard
        // focus, click), not left on the page
        onPointerDown={withSharedLink}
        onFocus={withSharedLink}
        {...untrackedLink<MouseEvent<HTMLAnchorElement>>(event => {
          withSharedLink(event);
          track('pwa_install_prompt', { outcome: 'inapp_open_browser', platform: platformName, mode: mode ?? undefined, in_app: platform.inApp ?? undefined });
        })}
        className={primaryButton}
      >
        <ExternalLink className="h-3.5 w-3.5" />
        <span>{t.install.openInBrowser}</span>
      </a>
    ) : (
      <button type="button" onClick={handleCopyLink} className={primaryButton}>
        <Copy className="h-3.5 w-3.5" />
        <span>{copied ? t.install.linkCopied : t.install.copyLink}</span>
      </button>
    );
  }

  return (
    <div
      className="fixed right-4 bottom-4 left-4 z-[1000] mx-auto max-w-md animate-slide-up"
      style={{
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      <div role="dialog" aria-label={title} className="relative rounded-xl border border-neutral-200 bg-white/95 p-4 shadow-xl backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-900/95">
        <button
          type="button"
          onClick={handleDismiss}
          className="absolute top-3 right-3 flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-500 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
          aria-label={t.install.close}
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-3 flex items-start gap-3">
          <div className="rounded-lg bg-brand p-2.5 text-brand-ink shadow-sm">{icon}</div>
          <div className="flex-1 pr-6">
            <h3 className="m-0 text-sm font-semibold text-neutral-900 dark:text-neutral-100">{title}</h3>
            <p className="m-0 mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">{subtitle}</p>
          </div>
        </div>

        {body}

        <div className="flex gap-2">
          {actions}
          <button type="button" onClick={handleDismiss} className={secondaryButton}>
            {t.install.later}
          </button>
        </div>

        {footer && <p className="m-0 mt-2.5 text-center text-[10px] text-neutral-400 dark:text-neutral-500">{footer}</p>}
      </div>
    </div>
  );
}
