import { expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Menu } from '../src/Menu';
import { privacyPath, SUPPORTED_LOCALES } from '../src/i18n/locales';
import { MESSAGES } from '../src/i18n';
import { COPY } from '../src/welcome/i18n';
import { localizeWelcome, renderSchedulePage, sitemapXml } from './prerender';
import { PRIVACY_EMAIL, PRIVACY_ISSUES_URL, PRIVACY_LINKS, PRIVACY_PATH, PRIVACY_UPDATED, renderPrivacyPage } from './privacy';

const page = renderPrivacyPage();
const scripts = [...page.matchAll(/<script\b[^>]*>/g)].map(match => match[0]);

test('privacy page: Chinese first, English below, both dated', () => {
  expect(page).toStartWith('<!doctype html><html lang="zh-TW">');
  expect(page).toContain(`<link rel="canonical" href="https://garbage.yukai.dev${PRIVACY_PATH}">`);
  const zh = page.indexOf('<article id="zh" lang="zh-Hant-TW">');
  const en = page.indexOf('<article id="en" lang="en">');
  expect(zh).toBeGreaterThan(0);
  expect(en).toBeGreaterThan(zh);
  expect(page.match(new RegExp(`<time datetime="${PRIVACY_UPDATED}">`, 'g'))).toHaveLength(2);
  expect(PRIVACY_UPDATED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});

test('privacy page works without JavaScript and loads no analytics or ads', () => {
  // Only the inline theme snippet and JSON-LD: nothing external, nothing that renders the text
  expect(scripts).toEqual(['<script>', '<script type="application/ld+json">']);
  expect(page).not.toContain('googletagmanager');
  expect(page).not.toContain('adsbygoogle');
  expect(page).toContain('<main>');
});

test('privacy page gives the opt-out links and contact in both languages', () => {
  for (const id of ['zh', 'en']) {
    const article = page.slice(page.indexOf(`<article id="${id}"`), page.indexOf('</article>', page.indexOf(`<article id="${id}"`)));
    for (const url of [...Object.values(PRIVACY_LINKS), `mailto:${PRIVACY_EMAIL}`, PRIVACY_ISSUES_URL]) expect(article).toContain(`href="${url}"`);
    // The email is the route for privacy and deletion requests; Issues come second, with the public warning
    expect(article.indexOf(`mailto:${PRIVACY_EMAIL}`)).toBeLessThan(article.indexOf(PRIVACY_ISSUES_URL));
  }
  expect(page).toContain('Issues 是公開的');
  expect(page).toContain('Issues are public');
});

test('privacy page publishes no email address besides the privacy contact', () => {
  expect(PRIVACY_EMAIL).toBe('privacy@yukai.dev');
  const emails = new Set(page.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g));
  expect([...emails]).toEqual([PRIVACY_EMAIL]);
});

test('privacy page discloses what reaches Google Analytics in the page address', () => {
  // Search text (?q=) and the map centre (?lat=/&lng=) are in GA page views; the policy must say so
  for (const marker of ['?q=', '?lat=', '?point=']) expect(page.split(marker).length - 1).toBe(2);
  expect(page).toContain('Google Analytics receives that address');
  expect(page).toContain('Google Analytics 就會收到這個地址');
});

test('privacy page has a dark theme that follows the system or the saved choice', () => {
  expect(page).toContain('<meta name="color-scheme" content="light dark">');
  expect(page).toContain('@media (prefers-color-scheme:dark){:root:not(.light)');
  expect(page).toContain(':root.dark{');
  expect(page).toContain("localStorage.getItem('theme')");
});

test('privacy links: Chinese policy for zh-TW, the English part otherwise', () => {
  expect(privacyPath('zh-TW')).toBe('/privacy/');
  for (const locale of ['en', 'ja', 'ko'] as const) expect(privacyPath(locale)).toBe('/privacy/#en');
  for (const locale of SUPPORTED_LOCALES) {
    expect(MESSAGES[locale].menu.privacy).toBeTruthy();
    expect(COPY[locale].footer.privacy).toBeTruthy();
  }
});

test('app menu links to the privacy policy', () => {
  const html = renderToStaticMarkup(createElement(Menu, {
    onClose: () => {},
    themePreference: 'system',
    onThemeChange: () => {},
    onAboutClick: () => {},
  }));
  expect(html).toMatch(new RegExp(`<a href="/privacy/"[^>]*>${MESSAGES['zh-TW'].menu.privacy}</a>`));
});

test('static schedule pages link to the privacy policy in the footer', () => {
  const html = renderSchedulePage('taipei', undefined, '<p>x</p>', { title: 't', description: 'd', heading: 'h' }, '');
  expect(html).toMatch(/<footer>.*<a href="\/privacy\/">隱私權政策<\/a>.*<\/footer>/);
});

test('welcome pages link to the privacy policy in each language', async () => {
  const welcome = await Bun.file('welcome/index.html').text();
  for (const locale of SUPPORTED_LOCALES) {
    const html = localizeWelcome(welcome, locale);
    expect(html).toContain(`href="${privacyPath(locale)}"`);
    expect(html).toContain(COPY[locale].footer.privacy);
  }
});

test('sitemap lists the privacy page', () => {
  expect(sitemapXml(['/', PRIVACY_PATH], '2026-12-10'))
    .toContain('<url><loc>https://garbage.yukai.dev/privacy/</loc><lastmod>2026-12-10</lastmod></url>');
});

test('homepage <noscript> links to the privacy policy', async () => {
  const html = await Bun.file('index.html').text();
  const noscript = html.slice(html.indexOf('<noscript>'), html.indexOf('</noscript>'));
  expect(noscript).toContain('<a href="/privacy/">');
});
