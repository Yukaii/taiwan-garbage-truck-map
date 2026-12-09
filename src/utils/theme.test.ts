import { describe, expect, test } from 'bun:test';
import { migrateLegacyDarkMode, readThemePreference, resolveDark, writeThemePreference } from './theme';

function memoryStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
  };
}

describe('migrateLegacyDarkMode', () => {
  test('a saved value matching the system was the auto-saved default, so follow the system', () => {
    expect(migrateLegacyDarkMode('true', true)).toBe('system');
    expect(migrateLegacyDarkMode('false', false)).toBe('system');
  });

  test('a saved value that disagrees with the system was a manual choice', () => {
    expect(migrateLegacyDarkMode('true', false)).toBe('dark');
    expect(migrateLegacyDarkMode('false', true)).toBe('light');
  });

  test('missing or garbage values follow the system', () => {
    expect(migrateLegacyDarkMode(null, true)).toBe('system');
    expect(migrateLegacyDarkMode('yes', false)).toBe('system');
  });
});

describe('readThemePreference', () => {
  test('defaults to system', () => {
    expect(readThemePreference(memoryStorage(), false)).toBe('system');
  });

  test('reads an explicit choice', () => {
    expect(readThemePreference(memoryStorage({ theme: 'dark' }), false)).toBe('dark');
  });

  test('migrates the legacy key once and removes it', () => {
    const storage = memoryStorage({ darkMode: 'true' });
    expect(readThemePreference(storage, false)).toBe('dark');
    expect(storage.map.get('theme')).toBe('dark');
    expect(storage.map.has('darkMode')).toBe(false);

    const autoSaved = memoryStorage({ darkMode: 'false' });
    expect(readThemePreference(autoSaved, false)).toBe('system');
    expect(autoSaved.map.size).toBe(0);
  });
});

test('writeThemePreference clears the key for system', () => {
  const storage = memoryStorage({ theme: 'dark', darkMode: 'true' });
  writeThemePreference('system', storage);
  expect(storage.map.size).toBe(0);
  writeThemePreference('light', storage);
  expect(storage.map.get('theme')).toBe('light');
});

test('resolveDark', () => {
  expect(resolveDark('system', true)).toBe(true);
  expect(resolveDark('system', false)).toBe(false);
  expect(resolveDark('light', true)).toBe(false);
  expect(resolveDark('dark', false)).toBe(true);
});
