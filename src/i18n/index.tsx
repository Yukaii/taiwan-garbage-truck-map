import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { track } from '../utils/analytics';
import { LOCALE_HTML_LANG, localeFromNavigator, parseLocaleTag, type Locale } from './locales';
import { en } from './messages/en';
import { type Messages, zhTW } from './messages/zh-TW';

export type { Locale } from './locales';
export type { Messages } from './messages/zh-TW';

// zh-TW and en are bundled synchronously (primary locale + global fallback, avoiding an extra
// network round-trip before first render on English browsers); all other locales load on demand.
const LOADERS: Record<Exclude<Locale, 'zh-TW' | 'en'>, () => Promise<Messages>> = {
  id: () => import('./messages/id').then(m => m.id),
  vi: () => import('./messages/vi').then(m => m.vi),
  th: () => import('./messages/th').then(m => m.th),
  fil: () => import('./messages/fil').then(m => m.fil),
  ja: () => import('./messages/ja').then(m => m.ja),
  ko: () => import('./messages/ko').then(m => m.ko),
};

const loaded: Partial<Record<Locale, Messages>> = { 'zh-TW': zhTW, en };
const pending: Partial<Record<Locale, Promise<Messages>>> = {};

export function hasLoadedMessages(locale: Locale): boolean {
  return loaded[locale] !== undefined;
}

/** Synchronously returns cached messages for `locale`, falling back to `zh-TW` before load completes. */
export function getLoadedMessages(locale: Locale): Messages {
  return loaded[locale] ?? zhTW;
}

/** Dynamically loads and caches the message bundle for `locale` (`zh-TW` and `en` are bundled synchronously). */
export function loadMessages(locale: Locale): Promise<Messages> {
  const cached = loaded[locale];
  if (cached) return Promise.resolve(cached);
  const inflight = pending[locale];
  if (inflight) return inflight;
  const loader = LOADERS[locale as Exclude<Locale, 'zh-TW' | 'en'>];
  const promise = loader().then(messages => {
    loaded[locale] = messages;
    delete pending[locale];
    return messages;
  }, error => {
    delete pending[locale];
    throw error;
  });
  pending[locale] = promise;
  return promise;
}

const STORAGE_KEY = 'locale';

/** Search engine crawlers render with an English browser; they get the Chinese page the site ranks with. */
const CRAWLER = /bot|crawl|spider|slurp|bingpreview|mediapartners/i;

/**
 * The app's language: `?lang=` (shared links, /welcome/ hand-off), then the saved choice, then the
 * browser's languages, then zh-TW. `?lang=` isn't saved, so following a link doesn't change the
 * visitor's own setting. Crawlers always get zh-TW unless a link names a language.
 */
export function detectAppLocale(
  search: string,
  saved: string | null,
  navigatorLanguages: readonly string[] = [],
  navigatorLanguage?: string,
  userAgent = '',
): Locale {
  const fromLink = parseLocaleTag(new URLSearchParams(search).get('lang'));
  if (fromLink) return fromLink;
  if (CRAWLER.test(userAgent)) return 'zh-TW';
  return (
    parseLocaleTag(saved) ??
    localeFromNavigator(navigatorLanguages, navigatorLanguage) ??
    'zh-TW'
  );
}

/** "台北市、新北市和台中市" / "Taipei, New Taipei and Taichung": a list in the locale's own grammar. */
export function formatList(items: readonly string[], locale: Locale): string {
  try {
    return new Intl.ListFormat(LOCALE_HTML_LANG[locale], { style: 'long', type: 'conjunction' }).format(items);
  } catch {
    return items.join(locale === 'zh-TW' || locale === 'ja' ? '、' : ', ');
  }
}

/** index.html's (Chinese, search-ranked) title, restored when switching back to zh-TW. */
const ORIGINAL_TITLE = typeof document === 'undefined' ? '' : document.title;

export function readSavedLocale(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeSavedLocale(next: Locale): void {
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Private mode: the choice lasts for this visit only
  }
}

interface I18nValue {
  locale: Locale;
  t: Messages;
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nValue>({ locale: 'zh-TW', t: zhTW, setLocale: () => {} });

export function I18nProvider({ children, initialLocale }: { children: ReactNode; initialLocale?: Locale }) {
  const [locale, setLocaleState] = useState<Locale>(() =>
    initialLocale ?? detectAppLocale(window.location.search, readSavedLocale(), navigator.languages, navigator.language, navigator.userAgent),
  );
  const [messages, setMessages] = useState<Messages>(() => getLoadedMessages(locale));
  const requestRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    if (hasLoadedMessages(locale)) {
      setMessages(getLoadedMessages(locale));
      return;
    }
    loadMessages(locale)
      .then(loadedMessages => {
        if (!cancelled) setMessages(loadedMessages);
      })
      .catch(error => console.warn(`Failed to load locale ${locale}:`, error));
    return () => {
      cancelled = true;
    };
  }, [locale]);

  useEffect(() => {
    document.documentElement.lang = LOCALE_HTML_LANG[locale];
    document.title = locale === 'zh-TW' ? ORIGINAL_TITLE : messages.appName;
  }, [locale, messages.appName]);

  const setLocale = (next: Locale) => {
    if (next !== locale) {
      track('switch_language', { from: locale, to: next });
    }
    writeSavedLocale(next);
    const id = ++requestRef.current;
    if (hasLoadedMessages(next)) {
      setMessages(getLoadedMessages(next));
      setLocaleState(next);
      return;
    }
    loadMessages(next)
      .then(loadedMessages => {
        if (requestRef.current !== id) return;
        setMessages(loadedMessages);
        setLocaleState(next);
      })
      .catch(error => console.warn(`Failed to load locale ${next}:`, error));
  };

  return <I18nContext.Provider value={{ locale, t: messages, setLocale }}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}
