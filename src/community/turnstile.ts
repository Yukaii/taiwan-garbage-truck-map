/**
 * Cloudflare Turnstile, loaded only when a report form opens. With `interaction-only` most visitors
 * never see a challenge; the widget appears only when Cloudflare wants a click.
 */

interface TurnstileApi {
  render(element: HTMLElement, options: Record<string, unknown>): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading: Promise<TurnstileApi> | null = null;

export function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile')));
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error('turnstile'));
    };
    document.head.append(script);
  });
  return loading;
}

/** Turnstile's own language codes for the app's locales (it has no Filipino; English is closest). */
export function turnstileLanguage(locale: string): string {
  return { 'zh-TW': 'zh-tw', en: 'en', ja: 'ja', ko: 'ko', id: 'id', vi: 'vi', th: 'th', fil: 'en' }[locale] ?? 'auto';
}
