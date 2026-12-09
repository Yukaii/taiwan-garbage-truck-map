/**
 * Theme preference shared by the map app and /welcome/.
 *
 * `localStorage.theme` holds an explicit choice ('light' | 'dark'); no key means follow the system.
 * The inline scripts in index.html and welcome/index.html apply the same rules before paint, so keep
 * them in sync with this file.
 *
 * Before Dec 2026 the app wrote `localStorage.darkMode` on every load, which froze whatever the system
 * theme was on the first visit. `migrateLegacyDarkMode` keeps that value only when it disagrees with
 * the current system theme (so it must have been picked by hand) and drops it otherwise.
 */

export type ThemePreference = 'system' | 'light' | 'dark';

export const THEME_PREFERENCES: readonly ThemePreference[] = ['system', 'light', 'dark'];

const THEME_KEY = 'theme';
const LEGACY_KEY = 'darkMode';

type ThemeStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Turns a legacy `darkMode` value into a preference: an explicit choice only if it differs from the system */
export function migrateLegacyDarkMode(legacy: string | null, systemDark: boolean): ThemePreference {
  if (legacy !== 'true' && legacy !== 'false') return 'system';
  const savedDark = legacy === 'true';
  if (savedDark === systemDark) return 'system';
  return savedDark ? 'dark' : 'light';
}

export function readThemePreference(storage: ThemeStorage = localStorage, systemDark = systemPrefersDark()): ThemePreference {
  try {
    const saved = storage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    const legacy = storage.getItem(LEGACY_KEY);
    if (legacy === null) return 'system';
    const migrated = migrateLegacyDarkMode(legacy, systemDark);
    storage.removeItem(LEGACY_KEY);
    if (migrated !== 'system') storage.setItem(THEME_KEY, migrated);
    return migrated;
  } catch {
    return 'system';
  }
}

export function writeThemePreference(preference: ThemePreference, storage: ThemeStorage = localStorage): void {
  try {
    if (preference === 'system') storage.removeItem(THEME_KEY);
    else storage.setItem(THEME_KEY, preference);
    storage.removeItem(LEGACY_KEY);
  } catch {
    // Private mode: the choice lasts for this visit only
  }
}

export function resolveDark(preference: ThemePreference, systemDark: boolean): boolean {
  return preference === 'system' ? systemDark : preference === 'dark';
}
