import { useState } from 'react';
import {
  Moon,
  Sun,
  Monitor,
  Info,
  Coffee,
  Sparkles,
  Languages,
  SunMoon,
  Share2,
  ChevronRight,
  ChevronLeft,
  Check,
  MapPinPlus,
} from 'lucide-react';
import { COMMUNITY_ENABLED } from './community/api';
import { startPlaceReport } from './community/events';
import { track } from './utils/analytics';
import { shareSite } from './utils/share';
import { showToast } from './utils/toast';
import { useI18n } from './i18n';
import { LOCALE_HTML_LANG, LOCALE_LABELS, privacyPath, SUPPORTED_LOCALES } from './i18n/locales';
import { THEME_PREFERENCES, type ThemePreference } from './utils/theme';

// lucide-react 1.0 removed brand icons; this is GitHub's mark from Octicons (MIT)
function GitHubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
    </svg>
  );
}

const THEME_ICONS = { system: Monitor, light: Sun, dark: Moon } as const;

interface MenuProps {
  /** Hides the popover that holds the menu (App owns it) */
  onClose: () => void;
  themePreference: ThemePreference;
  onThemeChange: (preference: ThemePreference) => void;
  onAboutClick: () => void;
  onSupportClick?: () => void;
}

export function Menu({
  onClose,
  themePreference,
  onThemeChange,
  onAboutClick,
  onSupportClick,
}: MenuProps) {
  const { t, locale, setLocale } = useI18n();
  const [showLanguages, setShowLanguages] = useState(false);

  return (
    <div
      className="w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-neutral-200 bg-white/95 p-1.5 shadow-xl backdrop-blur-md focus:outline-none dark:border-neutral-800 dark:bg-neutral-900/95"
    >
      {showLanguages ? (
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => setShowLanguages(false)}
            className="flex w-full cursor-pointer items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-semibold text-neutral-900 transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800 dark:focus-visible:outline-neutral-100"
          >
            <ChevronLeft className="h-4 w-4 text-neutral-500 dark:text-neutral-400" aria-hidden="true" />
            {t.menu.language}
          </button>

          <div className="my-1 h-px bg-neutral-200/80 dark:bg-neutral-800" />

          <fieldset className="m-0 space-y-0.5 border-0 p-0" aria-label={t.menu.language}>
            {SUPPORTED_LOCALES.map(option => {
              const active = option === locale;
              return (
                <button
                  key={option}
                  type="button"
                  lang={LOCALE_HTML_LANG[option]}
                  onClick={() => {
                    setLocale(option);
                    setShowLanguages(false);
                  }}
                  aria-pressed={active}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100 ${
                    active
                      ? 'bg-neutral-100 font-semibold text-neutral-900 dark:bg-neutral-800 dark:text-neutral-100'
                      : 'font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-neutral-100'
                  }`}
                >
                  <span>{LOCALE_LABELS[option].native}</span>
                  {active && <Check className="h-4 w-4 shrink-0 text-neutral-900 dark:text-neutral-100" aria-hidden="true" />}
                </button>
              );
            })}
          </fieldset>
        </div>
      ) : (
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => {
              onAboutClick();
              onClose();
            }}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
          >
            <Info className="h-4 w-4 shrink-0 text-neutral-500 dark:text-neutral-400" />
            {t.menu.about}
          </button>

          <a
            href={`/welcome/${locale.toLowerCase()}/`}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
            onClick={onClose}
          >
            <Sparkles className="h-4 w-4 shrink-0 text-neutral-500 dark:text-neutral-400" aria-hidden="true" />
            {t.menu.learnAboutTrucks}
          </a>

          <button
            type="button"
            onClick={async () => {
              onClose();
              const result = await shareSite(t.share);
              if (result.success) track('share', { method: result.method === 'share' ? 'web_share' : result.method, content_type: 'site', source: 'menu' });
              if (result.method !== 'share') showToast(result.message, result.success ? 'success' : 'error');
            }}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
          >
            <Share2 className="h-4 w-4 shrink-0 text-neutral-500 dark:text-neutral-400" aria-hidden="true" />
            {t.menu.shareSite}
          </button>

          <div className="my-1.5 h-px bg-neutral-200/80 dark:bg-neutral-800" />

          <a
            href="https://github.com/Yukaii/taiwan-garbage-truck-map/issues"
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
            onClick={onClose}
          >
            <GitHubMark className="h-4 w-4 shrink-0 text-neutral-500 dark:text-neutral-400" />
            {t.menu.reportIssue}
          </a>

          {COMMUNITY_ENABLED && (
            <button
              type="button"
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
              onClick={() => {
                onClose();
                startPlaceReport();
              }}
            >
              <MapPinPlus className="h-4 w-4 shrink-0 text-neutral-500 dark:text-neutral-400" aria-hidden="true" />
              {t.menu.reportPoint}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (onSupportClick) {
                onSupportClick();
              } else {
                onAboutClick();
              }
              onClose();
            }}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-amber-600 transition-colors hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/40"
          >
            <Coffee className="h-4 w-4 shrink-0" />
            {t.menu.buyCoffee}
          </button>

          <div className="my-1.5 h-px bg-neutral-200/80 dark:bg-neutral-800" />

          {/* Appearance: segmented control with proportional width so longer labels never clip */}
          <fieldset className="m-0 border-0 px-2 pt-1 pb-1.5">
            <legend className="mb-1.5 flex items-center gap-1.5 px-1 text-xs font-medium text-neutral-500 dark:text-neutral-400">
              <SunMoon className="h-3.5 w-3.5" aria-hidden="true" />
              {t.menu.appearance}
            </legend>
            <div className="flex gap-0.5 rounded-lg bg-neutral-100 p-0.5 dark:bg-neutral-800/80">
              {THEME_PREFERENCES.map(option => {
                const Icon = THEME_ICONS[option];
                const active = option === themePreference;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => onThemeChange(option)}
                    aria-pressed={active}
                    className={`flex h-7 flex-auto cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-md px-1.5 text-xs font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100 ${
                      active
                        ? 'bg-white text-neutral-900 shadow-xs dark:bg-neutral-700 dark:text-white'
                        : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {t.menu.theme[option]}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Language: single row showing the active language in its own script, opening a clean list */}
          <button
            type="button"
            onClick={() => setShowLanguages(true)}
            className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:hover:text-neutral-100 dark:focus-visible:outline-neutral-100"
          >
            <span className="flex items-center gap-2.5">
              <Languages className="h-4 w-4 shrink-0 text-neutral-500 dark:text-neutral-400" aria-hidden="true" />
              {t.menu.language}
            </span>
            <span className="flex min-w-0 items-center gap-1 text-xs font-normal text-neutral-500 dark:text-neutral-400">
              <span className="truncate" lang={LOCALE_HTML_LANG[locale]}>
                {LOCALE_LABELS[locale].native}
              </span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </span>
          </button>

          {/* Kept small: required to be findable, not a main action */}
          <div className="border-t border-neutral-200/80 px-3 pt-0.5 dark:border-neutral-800">
            <a
              href={privacyPath(locale)}
              onClick={onClose}
              className="block py-2 text-xs text-neutral-500 underline-offset-4 hover:text-neutral-800 hover:underline dark:text-neutral-400 dark:hover:text-neutral-200"
            >
              {t.menu.privacy}
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
