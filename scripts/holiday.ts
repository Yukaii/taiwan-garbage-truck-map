#!/usr/bin/env bun
/**
 * Maintain src/holidays/holidays.json.
 *
 *   bun run holiday set <city> normal --event 2027-dragon-boat --source URL
 *   bun run holiday set <city> off|replaced|partial --event ID --dates 2027-06-09[,…] --note 說明 --source URL [--districts 甲區,乙區]
 *   bun run holiday set <city> off --event 2027-typhoon-x --name 颱風 --dates … --note … --source URL   (creates the event)
 *   bun run holiday set <city> normal|off|… --districts 甲鄉 --only …   A township's own notice: the rest of the county stays unconfirmed
 *   bun run holiday check [--days 21] [--scan]   Markdown list of what still needs confirming
 *
 * `set` adds to the city's plan (repeat it for several districts or dates); the same dates and
 * districts are replaced, and `normal` clears it. The "Update holiday collection" workflow runs
 * `set` from GitHub's web page; "Holiday reminder" runs `check --scan` daily.
 */
import { parseArgs } from 'node:util';
import { cityRegistry, type City } from '../src/cities/cityRegistry';
import { districtSlugs } from '../src/cities/districts';
import { holidayDataErrors, shiftDate, type ChangeStatus, type HolidayData, type HolidayEvent } from '../src/holidays/holidays';
import { taipeiClock } from '../src/utils/taipeiTime';

const FILE = new URL('../src/holidays/holidays.json', import.meta.url).pathname;
const list = (value?: string) => (value ?? '').split(/[,，、\s]+/).filter(Boolean);

export interface SetOptions {
  city: string;
  status: string;
  event: string;
  source: string;
  name?: string;
  dates?: string[];
  districts?: string[];
  note?: string;
  /** A township's own notice: districts not announced yet stay unconfirmed */
  only?: boolean;
}

/** The data with one city's change applied. Throws on anything invalid, so nothing bad is written. */
export function applyChange(data: HolidayData, options: SetOptions, today: string): HolidayData {
  const next = structuredClone(data);
  const { city, status, source, dates = [], districts = [], note = '', only = false } = options;
  if (!cityRegistry.hasCity(city)) throw new Error(`Unknown city ${city}`);
  const unknown = districts.filter(d => !Object.hasOwn(districtSlugs[city as City], d));
  if (unknown.length) throw new Error(`Unknown districts for ${city}: ${unknown.join('、')}`);
  let event = next.events.find(e => e.id === options.event);
  if (!event) {
    if (!options.name) throw new Error(`No event ${options.event}. Give a name to create it. Existing: ${next.events.map(e => e.id).join(', ')}`);
    // Ad hoc closures (typhoons) have no days of their own: other cities aren't "unconfirmed"
    event = { id: options.event, name: options.name, days: [], cities: {} };
    next.events.push(event);
  }
  if (only && !districts.length) throw new Error('only needs the districts the notice covers');
  const existing = event.cities[city];
  if (only && existing && !existing.confirmed) throw new Error(`${city} already has a plan for the whole city`);
  const plan = existing ?? { source, checkedAt: today, changes: [] };
  plan.source = source;
  plan.checkedAt = today;
  // Once a county is recorded by township, more districts add to it; a notice without districts covers everyone
  if (districts.length && (only || plan.confirmed)) plan.confirmed = { ...plan.confirmed, ...Object.fromEntries(districts.map(d => [d, source])) };
  else delete plan.confirmed;
  if (status === 'normal') {
    if (dates.length || (districts.length && !plan.confirmed)) throw new Error('normal is for the whole holiday: leave dates empty, and give districts only with --only');
    plan.changes = districts.length ? plan.changes.filter(c => !c.districts?.some(d => districts.includes(d))) : [];
  } else {
    const key = (d: string[], places: string[] = []) => `${[...d].sort()}|${[...places].sort()}`;
    plan.changes = plan.changes.filter(c => key(c.dates, c.districts) !== key(dates, districts));
    plan.changes.push({ dates, status: status as ChangeStatus, ...(districts.length ? { districts } : {}), note });
  }
  event.cities[city] = plan;
  const errors = holidayDataErrors(next);
  if (errors.length) throw new Error(errors.join('\n'));
  return next;
}

export interface Pending { event: HolidayEvent; missing: City[] }

/** Holidays starting within `days` whose plan is still unknown for some cities. */
export function pendingEvents(data: HolidayData, today: string, days: number): Pending[] {
  return data.events
    .filter(e => e.days.length > 0 && [...e.days].sort().at(-1)! >= today && [...e.days].sort()[0] <= shiftDate(today, days))
    .map(event => ({ event, missing: cityRegistry.getCityIds().filter(city => !event.cities[city] || event.cities[city].confirmed) }))
    .filter(({ missing }) => missing.length > 0);
}

/** The calendar itself runs out: next year's holidays are published around mid-year. */
export function calendarEndsSoon(data: HolidayData, today: string): boolean {
  return (data.events.flatMap(e => e.days).sort().at(-1) ?? '') < shiftDate(today, 60);
}

/** Bureau home pages, which list their latest notices. */
const HOMEPAGES: Record<City, string> = {
  taipei: 'https://www.dep.gov.taipei/', 'new-taipei': 'https://www.epd.ntpc.gov.tw/', keelung: 'https://www.klepb.klcg.gov.tw/',
  taoyuan: 'https://www.tydep.gov.tw/', hsinchu: 'https://www.hccepb.gov.tw/', taichung: 'https://www.epb.taichung.gov.tw/',
  tainan: 'https://web.tainan.gov.tw/epb/', kaohsiung: 'https://ksepb.kcg.gov.tw/', yilan: 'https://www.ilepb.gov.tw/',
  changhua: 'https://www.chepb.gov.tw/', yunlin: 'https://www.ylepb.gov.tw/', 'hsinchu-county': 'https://www.hcepb.gov.tw/',
  miaoli: 'https://www.mlepb.gov.tw/', nantou: 'https://www.ntepb.gov.tw/', 'chiayi-city': 'https://epb.chiayi.gov.tw/',
  'chiayi-county': 'https://www.cyepb.gov.tw/', pingtung: 'https://www.ptepb.gov.tw/', hualien: 'https://www.hlepb.gov.tw/',
  taitung: 'https://www.ttepb.gov.tw/', penghu: 'https://www.phepb.gov.tw/', kinmen: 'https://www.kinmen.gov.tw/', lienchiang: 'https://www.matsu.gov.tw/',
};

/** Links on a page that look like holiday collection notices. */
export function noticeLinks(html: string, base: string): { text: string; url: string }[] {
  const found = new Map<string, string>();
  for (const [, href, inner] of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const text = inner.replace(/<[^>]+>|&nbsp;|\s+/g, '').replace(/[[\]<>`@|]/g, '');
    if (!/垃圾|收運|清運/.test(text) || !/元旦|春節|過年|除夕|連假|國定假日|228|清明|勞動節|端午|中秋|教師節|國慶|光復節|行憲|假期/.test(text)) continue;
    const url = URL.parse(href.replaceAll('&amp;', '&'), base);
    if (url && /^https?:$/.test(url.protocol)) found.set(url.href, text.slice(0, 80));
  }
  return [...found].map(([url, text]) => ({ text, url }));
}

async function scan(city: City): Promise<{ text: string; url: string }[]> {
  try {
    const response = await fetch(HOMEPAGES[city], { signal: AbortSignal.timeout(20_000) });
    return response.ok ? noticeLinks(await response.text(), HOMEPAGES[city]).slice(0, 4) : [];
  } catch {
    return []; // Some bureaus only answer Taiwan networks; the home page link is listed anyway
  }
}

async function report(data: HolidayData, today: string, days: number, scanPages: boolean): Promise<string> {
  const lines: string[] = [];
  const pending = pendingEvents(data, today, days);
  const cities = [...new Set(pending.flatMap(p => p.missing))];
  const links = new Map(await Promise.all(cities.map(async city => [city, scanPages ? await scan(city) : []] as const)));
  for (const { event, missing } of pending) {
    lines.push(`## ${event.name} (\`${event.id}\`: ${event.days.join(', ')})`, '', `還有 ${missing.length} 個縣市尚未確認：`, '');
    for (const city of missing) {
      const known = event.cities[city]?.confirmed;
      lines.push(`- [ ] ${cityRegistry.getAdapter(city).displayName} \`${city}\` ([環保局](${HOMEPAGES[city]}))${known ? `，已確認：${Object.keys(known).join('、')}` : ''}`);
      for (const link of links.get(city) ?? []) lines.push(`  - 可能的公告：[${link.text}](${link.url})`);
    }
    lines.push('');
  }
  if (calendarEndsSoon(data, today)) lines.push('## 行事曆快用完了', '', '`src/holidays/holidays.json` 沒有兩個月後的國定假日，請依人事行政總處行事曆加入下一年。', '');
  return lines.join('\n').trim();
}

if (import.meta.main) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      event: { type: 'string' }, name: { type: 'string' }, dates: { type: 'string' }, districts: { type: 'string' },
      note: { type: 'string' }, source: { type: 'string' }, days: { type: 'string', default: '21' }, scan: { type: 'boolean', default: false }, only: { type: 'boolean', default: false },
    },
  });
  const [command, city, status] = positionals;
  const data = await Bun.file(FILE).json() as HolidayData;
  const today = taipeiClock().date;
  if (command === 'check') {
    console.log(await report(data, today, Number(values.days), values.scan));
  } else if (command === 'set' && city && status && values.event && values.source) {
    const next = applyChange(data, {
      city, status, event: values.event, source: values.source, name: values.name || undefined,
      dates: list(values.dates), districts: list(values.districts), note: values.note, only: values.only,
    }, today);
    await Bun.write(FILE, `${JSON.stringify(next, null, 2)}\n`);
    console.log(`Updated ${city} for ${values.event}: ${status}`);
  } else {
    console.error('Usage: bun run holiday set <city> normal|off|replaced|partial --event ID --source URL [--dates --note --districts --only --name]\n       bun run holiday check [--days 21] [--scan]');
    process.exit(1);
  }
}
