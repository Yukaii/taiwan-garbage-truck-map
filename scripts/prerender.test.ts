import { expect, test } from 'bun:test';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import {
  aggregateStops,
  analyticsTag,
  cityMeta,
  describeWeekdayCoverage,
  escapeHtml,
  loadDataDates,
  localizeWelcome,
  welcomePages,
  pageLastmod,
  sitemapXml,
  formatSchedule,
  binCountLabel,
  binMapUrl,
  renderBinsCityPage,
  renderBinsDistrictPage,
  renderBinsHubPage,
  renderDropoffCityPage,
  renderLivePage,
  renderSchedulePage,
  scheduleLead,
} from './prerender';
import type { StreetBin } from '../src/utils/streetBins';
import { MON_TUE_THU_FRI_SAT, summarizeWeekdayCoverage } from '../src/cities/schedule';
import type { UnifiedTrashCollectionPoint } from '../src/types';
import { ALL_CITIES, cityRegistry } from '../src/cities/cityRegistry';
import { isLiveCity } from '../src/live/feeds';
import { parseDropoffSites } from '../src/utils/dropoff';
import { LOCALE_HREFLANG, LOCALE_OG, localePath, loadWelcomeCopy, SUPPORTED_LOCALES } from '../src/welcome/i18n';
import { loadMessages } from '../src/i18n';

const stop: UnifiedTrashCollectionPoint = {
  id: 'taichung-same-id', city: '台中市', district: '大安區', village: '中庄里',
  location: '中山南路一號', route: 'KEQ-0001', arrivalTime: '1800', departureTime: '1805',
  longitude: '120.6', latitude: '24.3', source: 'taichung', schedule: { garbage: [1] },
};

test('combines weekdays and collection types without changing source schedules', () => {
  const result = aggregateStops([
    stop, { ...stop, schedule: { garbage: [5, 1] } },
    { ...stop, schedule: { recycling: [2] } },
  ]);
  expect(result).toHaveLength(1);
  expect(result[0].schedule).toEqual({ garbage: [1, 5], recycling: [2] });
  expect(stop.schedule).toEqual({ garbage: [1] });
});

test('retains separate locations, districts, visits and truck identities even with colliding IDs', () => {
  expect(aggregateStops([
    stop, { ...stop, location: '中山南路二號' }, { ...stop, district: '大甲區' },
    { ...stop, arrivalTime: '1900' }, { ...stop, departureTime: '1810' },
    { ...stop, carSeq: '第2車' }, { ...stop, longitude: '120.7' },
  ])).toHaveLength(7);
});

test('escapes source strings in table cells and attributes', () => {
  expect(escapeHtml('<站點 & "路線" \'車次\'>')).toBe('&lt;站點 &amp; &quot;路線&quot; &#39;車次&#39;&gt;');
});

test('types sharing the same days are listed together', () => {
  expect(formatSchedule({ ...stop, schedule: { garbage: [1, 2, 4, 5, 6], recycling: [1, 2, 4, 5, 6], foodscraps: [3] } }))
    .toBe('垃圾、資源回收：週一、週二、週四、週五、週六；廚餘：週三');
});

test('live city index meta mentions live GPS, district count, and busiest districts once', () => {
  const { title, description, heading } = cityMeta('new-taipei', '新北市', [
    ['板橋區', 50], ['烏來區', 2], ['三重區', 40], ['中和區', 45], ['新莊區', 30], ['土城區', 20], ['蘆洲區', 25],
  ]);
  expect(title).toBe('新北市垃圾車即時動態與時間表｜7 區即時位置、路線查詢');
  expect(heading).toBe('新北市垃圾車即時動態與時間表');
  expect(title.split('新北市')).toHaveLength(2);
  expect(title.length).toBeLessThanOrEqual(60);
  expect(description.length).toBeLessThanOrEqual(160);
  expect(description).toContain('板橋區、中和區、三重區、新莊區、蘆洲區、土城區等 7 區');
  expect(description).toContain('即時 GPS');
  expect(description).not.toContain('烏來區');
});

test('Taipei city index meta states timetable estimate honestly and surfaces off days', () => {
  const coverage = summarizeWeekdayCoverage([{ schedule: { garbage: MON_TUE_THU_FRI_SAT } }]);
  const { title, description, heading } = cityMeta('taipei', '台北市', [['大安區', 40], ['信義區', 30]], coverage);
  expect(title).toBe('台北市垃圾車時間表｜2 區停靠點、路線與班表預估動態');
  expect(heading).toBe('台北市垃圾車時間表');
  expect(title).not.toContain('即時');
  expect(title.length).toBeLessThanOrEqual(60);
  expect(description).toContain('週三、週日停收');
  expect(description).toContain('台北市未公開即時 GPS，互動地圖以班表預估車輛動態');
  expect(description.length).toBeLessThanOrEqual(160);
});

test('non-live county index meta preserves PR #36 title and counts townships', () => {
  const { title, description } = cityMeta('changhua', '彰化縣', [['彰化市', 10], ['鹿港鎮', 5]]);
  expect(title).toBe('彰化縣垃圾車時間表｜2 鄉鎮市停靠點、路線與時間查詢');
  expect(description).toStartWith('依鄉鎮市查詢彰化縣');
  expect(title).not.toContain('即時');
  expect(description).not.toContain('即時');
});

test('describeWeekdayCoverage formats uniform and mixed schedules from data', () => {
  const uniform = summarizeWeekdayCoverage([{ schedule: { garbage: MON_TUE_THU_FRI_SAT } }]);
  expect(describeWeekdayCoverage('台北市', uniform)).toContain('週一、週二、週四、週五、週六收運，週三、週日停收');

  const mixed = summarizeWeekdayCoverage([
    ...Array.from({ length: 19 }, () => ({ schedule: { garbage: [1, 2, 4, 5, 6] } })),
    { schedule: { garbage: [1, 2, 3, 4, 5, 6] } },
  ]);
  expect(describeWeekdayCoverage('台中市', mixed)).toContain('週日停收，週三（僅 1 處）多數路線停收');

  expect(describeWeekdayCoverage('測試市', summarizeWeekdayCoverage([{}]))).toBe('');
});

test('live city index JSON-LD includes the live GPS dataset, while Taipei stays timetable-only', () => {
  const ntpcHtml = renderSchedulePage('new-taipei', undefined, '', cityMeta('new-taipei', '新北市', [['板橋區', 50]]), '');
  expect(ntpcHtml).toContain('https://data.gov.tw/dataset/122972');
  expect(ntpcHtml).toContain('即時 GPS 位置');
  expect(ntpcHtml).toContain('<h1>新北市垃圾車即時動態與時間表</h1>');

  const taipeiHtml = renderSchedulePage('taipei', undefined, '', cityMeta('taipei', '台北市', [['大安區', 50]]), '');
  expect(taipeiHtml).not.toContain('即時 GPS 位置');
  expect(taipeiHtml).not.toContain('data.gov.tw/dataset/');
  expect(taipeiHtml).toContain('<h1>台北市垃圾車時間表</h1>');
});

test('renderLivePage separates live GPS cities from timetable-estimate cities', () => {
  const wedSunOff = summarizeWeekdayCoverage([{ schedule: { garbage: MON_TUE_THU_FRI_SAT } }]);
  const html = renderLivePage([
    { cityId: 'taipei', displayName: '台北市', districtCount: 12, stopCount: 4000, coverage: wedSunOff },
    { cityId: 'new-taipei', displayName: '新北市', districtCount: 29, stopCount: 26000, coverage: wedSunOff },
    { cityId: 'taichung', displayName: '台中市', districtCount: 29, stopCount: 36000, coverage: wedSunOff },
    { cityId: 'kaohsiung', displayName: '高雄市', districtCount: 35, stopCount: 11000, coverage: wedSunOff },
  ], 'G-TEST1234');
  const titleMatch = html.match(/<title>([^<]+)<\/title>/);
  const descMatch = html.match(/<meta name="description" content="([^"]+)">/);
  expect(titleMatch?.[1].length).toBeLessThanOrEqual(60);
  expect(descMatch?.[1].length).toBeLessThanOrEqual(160);
  expect(html).toContain('<link rel="canonical" href="https://garbage.yukai.dev/live/">');
  expect(html).toContain('支援即時 GPS 追蹤的縣市（新北市、台中市）');
  expect(html).toContain('依班表預估位置的縣市（台北市、高雄市）');
  expect(html).toContain('https://data.gov.tw/dataset/122972');
  expect(html).toContain('https://data.gov.tw/dataset/83558');
  expect(html).toContain('週三、週日停收');
  expect(html).toContain('<script async src="https://www.googletagmanager.com/gtag/js?id=G-TEST1234"></script>');
  expect(html).toContain(`var p={"from":"live_page","transport_type":"beacon"};`);
});

test('static schedule pages omit GA tag when VITE_GA_ID is empty', () => {
  expect(analyticsTag(undefined, 'taipei', '大安區')).toBe('');
  expect(analyticsTag('', 'taipei')).toBe('');
  expect(analyticsTag('   ', 'taipei')).toBe('');

  const html = renderSchedulePage('taipei', '大安區', '<p>stops</p>', undefined, '');
  expect(html).not.toContain('googletagmanager.com/gtag/js');
  expect(html).not.toContain('open_map');
  expect(html).not.toContain('utm_');
});

test('static district and city pages include async GA tag and open_map click event without UTM params', () => {
  const districtHtml = renderSchedulePage('taipei', '大安區', '<p>stops</p>', undefined, 'G-TEST1234');
  expect(districtHtml).toContain('<script async src="https://www.googletagmanager.com/gtag/js?id=G-TEST1234"></script>');
  expect(districtHtml).toContain(`gtag('config',"G-TEST1234")`);
  expect(districtHtml).toContain('data-open-map');
  expect(districtHtml).toContain(`var p={"city":"taipei","district":"大安區","from":"schedule_page","transport_type":"beacon"};`);
  expect(districtHtml).not.toContain('utm_');

  const cityHtml = renderSchedulePage('new-taipei', undefined, '<p>index</p>', undefined, 'G-TEST1234');
  expect(cityHtml).toContain('<script async src="https://www.googletagmanager.com/gtag/js?id=G-TEST1234"></script>');
  expect(cityHtml).toContain(`var p={"city":"new-taipei","from":"schedule_page","transport_type":"beacon"};`);
  expect(cityHtml).not.toContain('"district"');
  expect(cityHtml).not.toContain('utm_');
});

const bin = (over: Partial<StreetBin>): StreetBin => ({
  id: 0, kind: 'street', district: '中正區', address: '公園路台大醫院公車站旁', lng: 121.5168, lat: 25.0413, note: '', ...over,
});
const bins = [
  bin({ id: 0 }),
  bin({ id: 1, address: '中山南路20號（國家圖書館）', lat: 25.0365 }),
  bin({ id: 2, kind: 'venue', address: '中正紀念堂', count: 12, lat: 25.0347, lng: 121.5218 }),
  bin({ id: 3, kind: 'venue', district: '北投區', address: '北投公園', count: 6, lat: 25.1365, lng: 121.5065 }),
];

test('bin map links open the map on the bin with the layer on', () => {
  expect(binMapUrl(25.0413, 121.5168)).toBe('https://garbage.yukai.dev/?lat=25.041300&lng=121.516800&zoom=18&bins=1');
});

test('bin counts describe venue-only districts without "0 個"', () => {
  expect(binCountLabel(bins.filter(b => b.district === '中正區'))).toBe('2 個行人專用清潔箱與 1 處場域');
  expect(binCountLabel(bins.filter(b => b.district === '北投區'))).toBe('1 處捷運站、公園等場域清潔箱');
});

test('bin district page: canonical, every address with a map link, Place list, schedule cross-link', () => {
  const html = renderBinsDistrictPage('taipei', '中正區', bins.filter(b => b.district === '中正區'), '');
  expect(html).toContain('<link rel="canonical" href="https://garbage.yukai.dev/bins/taipei/zhongzheng/">');
  expect(html).toContain('<title>中正區垃圾桶位置｜台北市中正區 2 個行人專用清潔箱與 1 處場域地圖</title>');
  expect(html).toContain('列出 2 個環保局設置的行人專用清潔箱地址，以及捷運站、公園等 1 處場域的 12 個清潔箱');
  expect(html).toContain('公園路台大醫院公車站旁');
  expect(html).toContain(binMapUrl(25.0413, 121.5168).replaceAll('&', '&amp;'));
  expect(html).toContain('"@type":"ItemList"');
  expect(html).toContain('"numberOfItems":2');
  expect(html).toContain('href="/taipei/zhongzheng/"');
  expect(html).not.toContain('googletagmanager');
});

test('bin city page links every district and lists venues by count', () => {
  const html = renderBinsCityPage('taipei', bins, '');
  expect(html).toContain('href="/bins/taipei/zhongzheng/"');
  expect(html).toContain('href="/bins/taipei/beitou/"');
  expect(html).toContain('"@type":"FAQPage"');
  expect(html.indexOf('中正紀念堂')).toBeLessThan(html.indexOf('北投公園'));
});

test('bin hub lists cities with data and points elsewhere to the schedules', () => {
  const html = renderBinsHubPage([{ cityId: 'taipei', streetCount: 633, venueCount: 130 }], '');
  expect(html).toContain('href="/bins/taipei/"');
  expect(html).toContain('633 個行人專用清潔箱');
  expect(html).toContain('href="/kaohsiung/"');
});

test('bin pages tag map clicks as bins_page in GA', () => {
  expect(analyticsTag('G-TEST', 'taipei', '中正區', 'bins_page')).toContain('"from":"bins_page"');
  expect(analyticsTag('G-TEST')).toContain('"from":"live_page"');
});

test('homepage head names exactly the live-GPS cities as live', async () => {
  const html = await Bun.file(new URL('../index.html', import.meta.url)).text();
  const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1] ?? '';
  const [live, estimated] = description.split('即時 GPS');
  for (const cityId of ALL_CITIES) {
    const name = cityRegistry.getAdapter(cityId).displayName;
    // Live cities are named before "即時 GPS"; the rest are counted after it (labelled 班表預估)
    expect({ cityId, live: live.includes(name) }).toEqual({ cityId, live: isLiveCity(cityId) });
  }
  const estimatedCount = ALL_CITIES.filter(cityId => !isLiveCity(cityId)).length;
  expect(estimated).toContain(`其他 ${estimatedCount} 個縣市依班表預估`);
  expect(html).toMatch(/<title>[^<]*即時動態[^<]*<\/title>/);
});

test('drop-off page lists sites with hours, links to the map with the layer on', () => {
  const sites = parseDropoffSites([
    { kind: 'station', 行政區: '大安區', 分隊: '建南\n停車場', 電話: '(02)27000962', 地址: '臺北市大安區建國南路2段臨149號', 備註: '開放時間06：00~23：00，僅收受使用專用垃圾袋之一般垃圾', 經度: 121.53785, 緯度: 25.02882 },
    { kind: 'foodscraps', 行政區: '內湖區', 分隊: '文德分隊', 地址: '臺北市內湖區潭美街成美橋下', 時間: '18:00～21:00', 備註: '', 經度: 121.582454, 緯度: 25.05473 },
  ]);
  const html = renderDropoffCityPage('taipei', sites, undefined);
  expect(html).toContain('<link rel="canonical" href="https://garbage.yukai.dev/dropoff/taipei/">');
  expect(html).toContain('<td style="white-space:nowrap">建南停車場</td><td>臺北市大安區建國南路2段臨149號</td><td>每天 06:00–23:00</td><td><span style="white-space:nowrap">一般垃圾</span></td>');
  expect(html).toContain('<td>周三、日 18:00–21:00</td><td><span style="white-space:nowrap">廚餘</span></td>');
  expect(html).toContain('&amp;dropoff=1');
  expect(html).toContain('"@type":"FAQPage"');
  expect(html).toContain('週三、週日廚餘專用收受點（1 處）');
});

test('today and recycling sections sit under the map link and leave title and description alone', () => {
  const adapter = cityRegistry.getAdapter('taichung');
  const lead = scheduleLead(adapter, '台中市大安區', [stop, { ...stop, location: '中山南路二號', schedule: { recycling: [2] } }]);
  const without = renderSchedulePage('taichung', '大安區', '<p>stops</p>', undefined, '');
  const html = renderSchedulePage('taichung', '大安區', '<p>stops</p>', undefined, '', lead);
  const head = (page: string) => page.slice(0, page.indexOf('</head>'));
  expect(head(html)).toBe(head(without));
  expect(html.indexOf('data-open-map>')).toBeLessThan(html.indexOf('<h2>台中市大安區今天有垃圾車嗎？</h2>'));
  expect(html.indexOf('<h2>台中市大安區資源回收車時間</h2>')).toBeLessThan(html.indexOf('頁面建置日期'));
  expect(html).toContain('只有部分地點收運（2 個停靠地點中 1 個）');
  // Taichung's adapter is per-stop data, Taipei's is the citywide rule
  expect(lead).not.toContain('全市規則');
  expect(scheduleLead(cityRegistry.getAdapter('taipei'), '台北市', [{ ...stop, schedule: { garbage: MON_TUE_THU_FRI_SAT } }])).toContain('依全市規則推算');
});

test('sitemap lastmod follows each page\'s data, not the build date', async () => {
  const dir = await mkdtemp(`${tmpdir()}/lastmod-`);
  await Bun.write(`${dir}/data-meta.json`, JSON.stringify({
    taichung: { updatedAt: '2026-11-12T11:16:58.000Z', checkedAt: '2026-12-09T16:26:43.237Z' },
    taipei: { updatedAt: '2026-12-11T17:00:00.000Z' },
    broken: { updatedAt: 'not a date' },
  }));
  const dates = await loadDataDates(`${dir}/data-meta.json`);
  expect(dates).toEqual({ taichung: '2026-11-12', taipei: '2026-12-11' });
  expect(await loadDataDates(`${dir}/missing.json`)).toEqual({});

  // Unchanged data keeps the page template's date; newer data wins
  expect(pageLastmod(dates, ['taichung'], '2026-12-10')).toBe('2026-12-10');
  expect(pageLastmod(dates, ['taichung', 'taipei'], '2026-12-10')).toBe('2026-12-11');
  expect(pageLastmod(dates, [], '2026-12-10')).toBe('2026-12-10');
  // A source with no recorded date can't claim to be unchanged
  expect(pageLastmod({}, ['yilan'], '2000-01-01')).toBe(new Date().toISOString().slice(0, 10));

  expect(sitemapXml([{ path: '/taichung/', lastmod: '2026-11-12' }, { path: '/taipei/', lastmod: '2026-12-11' }]))
    .toContain('<url><loc>https://garbage.yukai.dev/taichung/</loc><lastmod>2026-11-12</lastmod></url>\n<url><loc>https://garbage.yukai.dev/taipei/</loc><lastmod>2026-12-11</lastmod></url>');
});

test('prerendered /welcome/<slug>/ SEO pages carry full hreflang, OG locale, JSON-LD, and localized SSR body for all 8 locales', async () => {
  const template = await Bun.file(new URL('../welcome/index.html', import.meta.url)).text();
  for (const locale of SUPPORTED_LOCALES) {
    const html = await localizeWelcome(template, locale);
    const copy = await loadWelcomeCopy(locale);
    const messages = await loadMessages(locale);
    const htmlLang = LOCALE_HREFLANG[locale];
    const url = `https://garbage.yukai.dev${localePath(locale)}`;

    expect(html).toContain(`<html lang="${htmlLang}">`);
    expect(html).toContain(`<title>${escapeHtml(copy.meta.title)}</title>`);
    expect(html).toContain(`<link rel="canonical" href="${url}"`);
    expect(html).toContain(`<meta property="og:locale" content="${LOCALE_OG[locale]}"`);
    expect(html).toContain(`"inLanguage":"${htmlLang}"`);
    // Every locale page advertises every hreflang alternate plus x-default
    for (const alt of SUPPORTED_LOCALES) {
      expect(html).toContain(`<link rel="alternate" hreflang="${LOCALE_HREFLANG[alt]}" href="https://garbage.yukai.dev${localePath(alt)}" />`);
      if (alt === locale) {
        expect(html).not.toContain(`<meta property="og:locale:alternate" content="${LOCALE_OG[alt]}" />`);
      } else {
        expect(html).toContain(`<meta property="og:locale:alternate" content="${LOCALE_OG[alt]}" />`);
      }
      // Crawlable footer language link
      expect(html).toContain(`href="${localePath(alt)}"`);
    }
    expect(html).toContain('<link rel="alternate" hreflang="x-default" href="https://garbage.yukai.dev/welcome/" />');
    // SSR body includes both the localized welcome copy and the localized ProductShowcase app demo
    expect(html).toContain(escapeHtml(copy.hero.ctaPrimary));
    expect(html).toContain(escapeHtml(messages.status.upcoming));
  }
});

test('every /welcome/ page carries the static pages\' GA tag, and its map links send open_map with the page language', async () => {
  const template = await Bun.file(new URL('../welcome/index.html', import.meta.url)).text();
  const pages = await welcomePages(template, 'G-TEST1234');
  expect(pages.map(page => page.path).sort()).toEqual(['/welcome/', ...SUPPORTED_LOCALES.map(localePath)].sort());
  const tag = analyticsTag('G-TEST1234', undefined, undefined, 'welcome_page');
  expect(tag).toContain('var p={"from":"welcome_page","transport_type":"beacon"}');
  expect(tag).toContain('if(a.dataset.openMap)p.page_language=a.dataset.openMap;');
  for (const { path, html } of pages) {
    const head = html.slice(0, html.indexOf('</head>'));
    expect(head, path).toContain(tag);
    expect(html.split('googletagmanager.com/gtag/js').length, path).toBe(2);
    // The SSR'd map links name the page's language
    const slug = path === '/welcome/' ? 'zh-tw' : path.split('/')[2];
    expect(html, path).toContain(`data-open-map="${slug}"`);
    expect(html, path).not.toContain('utm_');
  }
  // No GA ID, no tag
  for (const { html } of await welcomePages(template, '')) expect(html).not.toContain('googletagmanager.com');
});

test('/welcome/ (the zh-TW x-default) carries the same title and description as /welcome/zh-tw/', async () => {
  // Both are the zh-TW page; welcome/index.html's hard-coded head is what /welcome/ ships
  const template = await Bun.file(new URL('../welcome/index.html', import.meta.url)).text();
  const pages = await welcomePages(template, '');
  const base = pages.find(page => page.path === '/welcome/')!.html;
  const zh = pages.find(page => page.path === '/welcome/zh-tw/')!.html;
  const pick = (html: string, pattern: RegExp) => [...html.matchAll(pattern)].map(match => match[1]);
  for (const pattern of [/<title>([^<]*)<\/title>/g, /<meta\s+(?:name|property)="(?:description|og:description|twitter:description|og:title|twitter:title)"\s+content="([^"]*)"/g]) {
    expect(pick(base, pattern)).toEqual(pick(zh, pattern));
  }
  expect(base).toContain('<html lang="zh-Hant-TW">');
});

test('HWMS schedules disclose partial coverage and avoid doubling the Chiayi City name', () => {
  const lead = scheduleLead(cityRegistry.getAdapter('chiayi-city'), '嘉義市', []);
  expect(lead).toContain('僅列出可定位的站點');
  expect(lead).toContain('https://hwms.moenv.gov.tw/');
  expect(renderSchedulePage('chiayi-city', '嘉義市', '')).not.toContain('嘉義市嘉義市');
});

test('Taichung and Kaohsiung city meta surface fixed-point collection honestly', () => {
  const tc = cityMeta('taichung', '台中市', [['大甲區', 30], ['西屯區', 50]]);
  expect(tc.title).toContain('即時動態');
  expect(tc.title).toContain('定時定點');
  expect(tc.title.length).toBeLessThanOrEqual(60);
  expect(tc.description).toContain('即時 GPS');
  expect(tc.description.length).toBeLessThanOrEqual(160);

  const coverage = summarizeWeekdayCoverage([{ schedule: { garbage: MON_TUE_THU_FRI_SAT } }]);
  const kh = cityMeta('kaohsiung', '高雄市', [['小港區', 40], ['三民區', 60]], coverage);
  expect(kh.title).toContain('定點清運');
  expect(kh.title).not.toContain('即時');
  expect(kh.title.length).toBeLessThanOrEqual(60);
  expect(kh.description).toContain('週三、週日停收');
  expect(kh.description).toContain('班表預估');
  expect(kh.description.length).toBeLessThanOrEqual(160);
});

test('fixed-point stops render a dedicated section on district and city pages without inventing data', () => {
  const tcAdapter = cityRegistry.getAdapter('taichung');
  const mixed = [
    { ...stop, location: '中山路321號', arrivalTime: '0712', departureTime: '0720', fixedPoint: true },
    { ...stop, location: '中華路143號', arrivalTime: '1525', departureTime: '1525' },
  ];
  const districtLead = scheduleLead(tcAdapter, '台中市大甲區', mixed);
  expect(districtLead).toContain('<h2>台中市大甲區定點垃圾車（定時定點收運）</h2>');
  expect(districtLead).toContain('<td>中山路321號</td><td>07:12–07:20</td>');
  expect(districtLead).not.toContain('<td>中華路143號</td>');

  const cityLead = scheduleLead(tcAdapter, '台中市', mixed, '區');
  expect(cityLead).toContain('資料中標示為定點清運的站點共有 1 處');

  const khAdapter = cityRegistry.getAdapter('kaohsiung');
  const allFixed = [{ ...stop, source: 'kaohsiung' as const, city: '高雄市', district: '小港區', fixedPoint: true }];
  const khLead = scheduleLead(khAdapter, '高雄市小港區', allFixed);
  expect(khLead).toContain('全數為<strong>定點清運</strong>站點');
  expect(khLead).not.toContain('<table><caption>高雄市小港區定點垃圾車');
});

test('static page footer links /dropoff/taipei/ and /guide/ site-wide for crawl discovery', () => {
  const html = renderSchedulePage('new-taipei', undefined, '<p>index</p>', undefined, '');
  expect(html).toMatch(/<footer>.*<a href="\/guide\/">.*<a href="\/dropoff\/taipei\/">.*<\/footer>/);
});
