import { expect, test } from 'bun:test';
import { cityRegistry } from '../cities/cityRegistry';
import { detectAppLocale, getLoadedMessages, hasLoadedMessages, loadMessages } from './index';
import { SUPPORTED_LOCALES } from './locales';

test('every locale loads dynamically, names every registered city, and has an About source for it', async () => {
  expect(hasLoadedMessages('zh-TW')).toBe(true);
  expect(hasLoadedMessages('en')).toBe(true);
  for (const locale of SUPPORTED_LOCALES) {
    const t = await loadMessages(locale);
    expect(hasLoadedMessages(locale)).toBe(true);
    expect(getLoadedMessages(locale)).toBe(t);
    for (const city of cityRegistry.getCityIds()) {
      expect(t.cities[city]).toBeTruthy();
      expect(t.about.sources[city]).toBeTruthy();
    }
  }
});

test('every locale has the same list lengths as the zh-TW source', async () => {
  const source = await loadMessages('zh-TW');
  for (const locale of SUPPORTED_LOCALES) {
    const t = await loadMessages(locale);
    expect(t.about.features.length).toBe(source.about.features.length);
    expect(t.about.faq.length).toBe(source.about.faq.length);
    expect(t.about.howSteps('x').length).toBe(source.about.howSteps('x').length);
  }
});

test('detectAppLocale: link, then saved choice, then browser, then zh-TW', () => {
  expect(detectAppLocale('?lang=ja', 'en', ['ko-KR'])).toBe('ja');
  expect(detectAppLocale('?lang=id', 'en', ['vi-VN'])).toBe('id');
  expect(detectAppLocale('?lang=tl', null, [])).toBe('fil');
  expect(detectAppLocale('', 'en', ['ko-KR'])).toBe('en');
  expect(detectAppLocale('', null, ['fr-FR', 'vi-VN'])).toBe('vi');
  expect(detectAppLocale('', null, ['in-ID'])).toBe('id');
  expect(detectAppLocale('', null, ['th-TH'])).toBe('th');
  expect(detectAppLocale('', null, ['fil-PH'])).toBe('fil');
  expect(detectAppLocale('', null, ['fr-FR', 'ko-KR'])).toBe('ko');
  expect(detectAppLocale('', null, [], 'en-US')).toBe('en');
  expect(detectAppLocale('', 'nonsense', ['fr-FR'])).toBe('zh-TW');
});

test('detectAppLocale gives crawlers the Chinese page unless a link names a language', () => {
  const googlebot = 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
  expect(detectAppLocale('', null, ['en-US'], 'en-US', googlebot)).toBe('zh-TW');
  expect(detectAppLocale('?lang=en', null, ['en-US'], 'en-US', googlebot)).toBe('en');
  expect(detectAppLocale('?lang=vi', null, ['vi-VN'], 'vi-VN', googlebot)).toBe('vi');
});

test('weekday labels cover Monday to Sunday across all locales', async () => {
  expect((await loadMessages('zh-TW')).weekday(1)).toBe('週一');
  expect((await loadMessages('en')).weekday(7)).toBe('Sun');
  expect((await loadMessages('id')).weekday(3)).toBe('Rab');
  expect((await loadMessages('vi')).weekday(1)).toBe('T2');
  expect((await loadMessages('th')).weekday(7)).toBe('อา.');
  expect((await loadMessages('fil')).weekday(5)).toBe('Biy');
  expect((await loadMessages('ja')).weekday(3)).toBe('水曜');
  expect((await loadMessages('ko')).weekday(6)).toBe('토요일');
});
