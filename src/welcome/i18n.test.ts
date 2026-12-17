import { describe, expect, test } from 'bun:test';
import { cityRegistry } from '../cities/cityRegistry';
import {
  buildUrlWithLocale,
  loadWelcomeCopy,
  localeFromPath,
  pageLocale,
  parseLocaleTag,
  SUPPORTED_LOCALES,
  suggestedLocale,
  WELCOME_CITIES,
} from './i18n';

describe('welcome i18n locale detection', () => {
  test('a legacy ?lang= picks the language on /welcome/', () => {
    expect(pageLocale('/welcome/', '?lang=ko')).toBe('ko');
    expect(pageLocale('/welcome/', '?lang=ja')).toBe('ja');
    expect(pageLocale('/welcome/', '?lang=id')).toBe('id');
    expect(pageLocale('/welcome/', '?lang=vi')).toBe('vi');
    expect(pageLocale('/welcome/', '?lang=th')).toBe('th');
    expect(pageLocale('/welcome/', '?lang=fil')).toBe('fil');
    expect(pageLocale('/welcome/', '?lang=en-US')).toBe('en');
    expect(pageLocale('/welcome/', '?lang=zh-Hant')).toBe('zh-TW');
    expect(pageLocale('/welcome/', '?lang=es')).toBe('zh-TW');
  });

  // Googlebot renders as en-US. When /welcome/ switched to the browser's language in place, its
  // rendered page was /welcome/en/'s and Google dropped /welcome/en/ as a duplicate of /welcome/.
  test('/welcome/ is zh-TW for every browser; other languages only get a link', () => {
    expect(pageLocale('/welcome/', '')).toBe('zh-TW');
    expect(pageLocale.length).toBe(2); // takes no browser languages
    expect(suggestedLocale('/welcome/', '', null, ['en-US'])).toBe('en');
    expect(suggestedLocale('/welcome/', '', null, ['fr-FR', 'ko-KR', 'en-US'])).toBe('ko');
    expect(suggestedLocale('/welcome/', '', null, ['tl-PH'])).toBe('fil');
    expect(suggestedLocale('/welcome/', '', null, [], 'en-GB')).toBe('en');
    // The visitor's saved choice wins over the browser, and zh-TW or unsupported means no link
    expect(suggestedLocale('/welcome/', '', 'ja', ['en-US'])).toBe('ja');
    expect(suggestedLocale('/welcome/', '', 'zh-TW', ['en-US'])).toBeNull();
    expect(suggestedLocale('/welcome/', '', null, ['zh-TW', 'en-US'])).toBeNull();
    expect(suggestedLocale('/welcome/', '', null, ['fr-FR', 'de-DE'])).toBeNull();
    // Language pages and ?lang= links already show a chosen language
    expect(suggestedLocale('/welcome/en/', '', null, ['ja-JP'])).toBeNull();
    expect(suggestedLocale('/welcome/zh-tw/', '', null, ['en-US'])).toBeNull();
    expect(suggestedLocale('/welcome/', '?lang=ko', null, ['en-US'])).toBeNull();
  });

  test('WelcomeApp reads the browser language only to offer the suggestion link', async () => {
    const source = await Bun.file(new URL('./WelcomeApp.tsx', import.meta.url)).text();
    const uses = source.match(/navigator\.language/g) ?? [];
    expect(uses.length).toBe(2); // navigator.languages and navigator.language, both passed to suggestedLocale
    const call = source.slice(source.indexOf('suggestedLocale('), source.indexOf('suggestedLocale(') + 300);
    expect(call).toContain('navigator.languages');
    expect(call).toContain('navigator.language,');
  });

  test('parseLocaleTag handles short aliases and case', () => {
    expect(parseLocaleTag('KR')).toBe('ko');
    expect(parseLocaleTag('jp')).toBe('ja');
    expect(parseLocaleTag('in')).toBe('id');
    expect(parseLocaleTag('vn')).toBe('vi');
    expect(parseLocaleTag('th')).toBe('th');
    expect(parseLocaleTag('tl')).toBe('fil');
    expect(parseLocaleTag('PH')).toBe('fil');
    expect(parseLocaleTag('zh_TW')).toBe('zh-TW');
    expect(parseLocaleTag('')).toBeNull();
  });

  test('the /welcome/<slug>/ path wins over ?lang=', () => {
    expect(pageLocale('/welcome/ja/', '?lang=ko')).toBe('ja');
    expect(pageLocale('/welcome/id/', '?lang=en')).toBe('id');
    expect(pageLocale('/welcome/vi/', '')).toBe('vi');
    expect(pageLocale('/welcome/th/', '')).toBe('th');
    expect(pageLocale('/welcome/fil/', '')).toBe('fil');
    expect(pageLocale('/welcome/zh-tw/', '')).toBe('zh-TW');
    expect(localeFromPath('/welcome/')).toBeNull();
    expect(localeFromPath('/welcome/fr/')).toBeNull();
    expect(localeFromPath('/welcome/ko')).toBe('ko');
  });

  test('buildUrlWithLocale moves to the locale path, dropping ?lang= but keeping the rest', () => {
    expect(buildUrlWithLocale('https://garbage.yukai.dev/welcome/?ref=menu&lang=en#how-it-works', 'ko'))
      .toBe('https://garbage.yukai.dev/welcome/ko/?ref=menu#how-it-works');
    expect(buildUrlWithLocale('https://garbage.yukai.dev/welcome/en/', 'id'))
      .toBe('https://garbage.yukai.dev/welcome/id/');
    expect(buildUrlWithLocale('https://garbage.yukai.dev/welcome/en/', 'zh-TW'))
      .toBe('https://garbage.yukai.dev/welcome/zh-tw/');
  });
});

describe('welcome city metadata stays in sync with cityRegistry', () => {
  test('matches cityRegistry IDs and zh-TW display names', () => {
    const registryCities = cityRegistry.getCityOptions();
    expect(WELCOME_CITIES.map((c) => c.id)).toEqual(registryCities.map((c) => c.value));
    expect(WELCOME_CITIES.map((c) => c.zhName)).toEqual(registryCities.map((c) => c.label));
    for (const city of WELCOME_CITIES) {
      for (const locale of SUPPORTED_LOCALES) {
        expect(city.names[locale].length).toBeGreaterThan(0);
        expect(city.note[locale].length).toBeGreaterThan(0);
      }
    }
  });

  test('every supported locale has complete copy and credit handle', async () => {
    const zhCopy = await loadWelcomeCopy('zh-TW');
    for (const locale of SUPPORTED_LOCALES) {
      const c = await loadWelcomeCopy(locale);
      expect(c.story.creditAuthorHandle).toBe('@yun_san1208');
      expect(c.tips.items).toHaveLength(zhCopy.tips.items.length);
      // The "+1 …" bubble in HeroScene is a fixed 76px pill
      for (const feedback of c.hero.game.hitFeedback) expect(feedback.length).toBeLessThanOrEqual(7);
      expect(c.hero.game.scoreLabel(3)).toContain('3');
    }
  });
});
