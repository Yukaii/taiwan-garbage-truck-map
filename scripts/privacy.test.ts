import { expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Menu } from '../src/Menu';
import { privacyPath, SUPPORTED_LOCALES } from '../src/i18n/locales';
import { getLoadedMessages, loadMessages } from '../src/i18n';
import { loadWelcomeCopy } from '../src/welcome/i18n';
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

test('privacy page describes analytics after the location/search fix (#83)', () => {
  const article = (id: string) => page.slice(page.indexOf(`<article id="${id}"`), page.indexOf('</article>', page.indexOf(`<article id="${id}"`)));
  const zh = article('zh');
  const en = article('en');
  // No longer claims that search text or coordinates reach GA through the address
  for (const marker of ['?q=', '?lat=', '?point=', 'Please note', '請注意', 'house number', '門牌']) expect(page).not.toContain(marker);
  // Says plainly that they are kept out of GA and AdSense, and that the text of a search is never sent
  expect(en).toContain('are not put in the page address and are not sent to Google Analytics or AdSense');
  expect(zh).toContain('不會放進網址，也不會傳給 Google Analytics 或 AdSense');
  expect(en).toContain('Never the text you typed');
  expect(zh).toContain('不會記錄你輸入的文字');
  // Directions and calendar links are not recorded as outbound clicks
  expect(en).toContain('Directions and "add to Google Calendar" links are not recorded');
  expect(zh).toContain('「導航」和「加到 Google 日曆」的連結不會被記錄');
  // Community reports: the one server-side store, what it keeps, and that the IP itself isn't kept
  expect(en).toContain('The IP address itself is never stored');
  expect(zh).toContain('IP 位址本身不會被保存');
  expect(en).not.toContain('has no database of its own');
  expect(zh).not.toContain('本站沒有自己的資料庫');
  // Tab-only sessionStorage is listed among what stays on the device
  for (const text of [zh, en]) expect(text).toContain('<code>sessionStorage</code>');
  // And it is honest about what was sent before the update
  expect(en).toContain('<strong>Before the update date above</strong>, page addresses containing map coordinates and search text were sent to Google Analytics');
  expect(zh).toContain('含有地圖座標和搜尋文字的網址曾經被傳給 Google Analytics');
});

test('privacy page has a dark theme that follows the system or the saved choice', () => {
  expect(page).toContain('<meta name="color-scheme" content="light dark">');
  expect(page).toContain('@media (prefers-color-scheme:dark){:root:not(.light)');
  expect(page).toContain(':root.dark{');
  expect(page).toContain("localStorage.getItem('theme')");
});

test('privacy links: Chinese policy for zh-TW, the English part otherwise', async () => {
  expect(privacyPath('zh-TW')).toBe('/privacy/');
  for (const locale of SUPPORTED_LOCALES.filter(l => l !== 'zh-TW')) expect(privacyPath(locale)).toBe('/privacy/#en');
  for (const locale of SUPPORTED_LOCALES) {
    expect((await loadMessages(locale)).menu.privacy).toBeTruthy();
    expect((await loadWelcomeCopy(locale)).footer.privacy).toBeTruthy();
  }
});

test('app menu links to the privacy policy', () => {
  const html = renderToStaticMarkup(createElement(Menu, {
    onClose: () => {},
    themePreference: 'system',
    onThemeChange: () => {},
    onAboutClick: () => {},
  }));
  expect(html).toMatch(new RegExp(`<a href="/privacy/"[^>]*>${getLoadedMessages('zh-TW').menu.privacy}</a>`));
});

test('static schedule pages link to the privacy policy in the footer', () => {
  const html = renderSchedulePage('taipei', undefined, '<p>x</p>', { title: 't', description: 'd', heading: 'h' }, '');
  expect(html).toMatch(/<footer>.*<a href="\/privacy\/">隱私權政策<\/a>.*<\/footer>/);
});

test('welcome pages link to the privacy policy in each language', async () => {
  const welcome = await Bun.file('welcome/index.html').text();
  for (const locale of SUPPORTED_LOCALES) {
    const html = await localizeWelcome(welcome, locale);
    const copy = await loadWelcomeCopy(locale);
    expect(html).toContain(`href="${privacyPath(locale)}"`);
    expect(html).toContain(copy.footer.privacy);
  }
});

test('sitemap lists the privacy page', () => {
  expect(sitemapXml([{ path: '/', lastmod: '2026-12-10' }, { path: PRIVACY_PATH, lastmod: '2026-12-10' }]))
    .toContain('<url><loc>https://garbage.yukai.dev/privacy/</loc><lastmod>2026-12-10</lastmod></url>');
});

test('homepage <noscript> links to the privacy policy', async () => {
  const html = await Bun.file('index.html').text();
  const noscript = html.slice(html.indexOf('<noscript>'), html.indexOf('</noscript>'));
  expect(noscript).toContain('<a href="/privacy/">');
});
