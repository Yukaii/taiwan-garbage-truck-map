import { expect, test } from 'bun:test';
import { LOCALE_HTML_LANG } from '../src/i18n/locales';
import { ALL_CITIES } from '../src/cities/cityRegistry';
import { allGuidePages, GUIDE_BASE_PATH, GUIDE_LOCALES, GUIDE_UPDATED, guidePath, renderGuideHubPage, renderGuidePage } from './guides';
import { analyticsTag } from './prerender';

test('allGuidePages produces the hub plus both guides in all 5 locales', () => {
  const ga = analyticsTag('G-TEST1234', undefined, undefined, 'guide_page');
  const pages = allGuidePages(ga);
  expect(pages).toHaveLength(1 + 2 * GUIDE_LOCALES.length);
  expect(pages[0]!.path).toBe(GUIDE_BASE_PATH);
  expect(new Set(pages.map(p => p.path)).size).toBe(pages.length);
  for (const { path, html } of pages) {
    expect(html, path).toContain(`<link rel="canonical" href="https://garbage.yukai.dev${path}">`);
    expect(html, path).toContain('"from":"guide_page"');
    expect(html, path).not.toContain('utm_');
  }
});

test('every guide page carries full hreflang alternates, Article + FAQPage JSON-LD, and language switcher', () => {
  for (const slug of ['rules', 'holidays'] as const) {
    for (const locale of GUIDE_LOCALES) {
      const html = renderGuidePage(slug, locale, '');
      const lang = LOCALE_HTML_LANG[locale];
      expect(html).toContain(`<html lang="${lang}">`);
      expect(html).toContain('"@type":"Article"');
      expect(html).toContain('"@type":"FAQPage"');
      expect(html).toContain(`"dateModified":"${GUIDE_UPDATED}"`);
      for (const alt of GUIDE_LOCALES) {
        expect(html).toContain(`<link rel="alternate" hreflang="${LOCALE_HTML_LANG[alt]}" href="https://garbage.yukai.dev${guidePath(slug, alt)}">`);
      }
      expect(html).toContain(`<link rel="alternate" hreflang="x-default" href="https://garbage.yukai.dev${guidePath(slug, 'zh-TW')}">`);
      expect(html).toContain('data-open-map=');
    }
  }
});

test('rules guide lists all 22 cities in its official bag table', () => {
  const html = renderGuidePage('rules', 'zh-TW', '');
  for (const cityId of ALL_CITIES) {
    expect(html).toContain(`href="/${cityId}/"`);
  }
  expect(html).toContain('專用垃圾袋（雙北通用）');
});

test('guide hub links both guides in all 5 languages and omits GA when empty', () => {
  const html = renderGuideHubPage('');
  expect(html).not.toContain('googletagmanager');
  for (const slug of ['rules', 'holidays'] as const) {
    for (const locale of GUIDE_LOCALES) {
      expect(html).toContain(`href="${guidePath(slug, locale)}"`);
    }
  }
});
