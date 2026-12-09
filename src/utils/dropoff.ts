/**
 * Places in Taipei where residents can bring their own household waste instead of waiting for
 * the truck: the 清潔隊 sites (often under an overpass or in a car park) and the Wednesday/Sunday
 * food-scrap points, the two days the trucks don't run.
 *
 * Published to /taipei-dropoff.json by scripts/data (see scripts/data/dropoff.ts): the upstream CSV
 * rows plus `kind`. Opening hours only exist as free text, so they are read here, at load time, and
 * a note this parser doesn't fully understand gives `hours: null` (show the note, never guess).
 *
 * Also imported by the MCP server (mcp/src/dropoff.ts), so it has no dependencies: keep it that way
 * (or add them to mcp/), and keep it in the MCP's RELEVANT list and .vercelignore allowlist.
 */

/** `station`: 限時收受點 (data.gov.tw 132357). `foodscraps`: 週三、週日廚餘專用限時收受點 (137767). */
export type DropoffKind = 'station' | 'foodscraps';
export type DropoffItem = 'garbage' | 'recycling' | 'foodscraps';

/** Open on these ISO weekdays (Mon=1 .. Sun=7) during these [start, end] minutes after midnight. */
export interface OpeningRule {
  days: number[];
  ranges: Array<[number, number]>;
}

export interface DropoffSite {
  /** Stable across refreshes (kind, district, name), unlike the row number. */
  id: string;
  kind: DropoffKind;
  district: string;
  /** The 清潔隊 unit running it: 「社子」, 「建南停車場」, 「文德分隊」 */
  name: string;
  address: string;
  phone?: string;
  lng: number;
  lat: number;
  /** Weekly hours, or null when the upstream note couldn't be read with confidence. */
  hours: OpeningRule[] | null;
  accepts: DropoffItem[];
  /** Upstream hours/notes text, verbatim: always shown, since it carries exceptions (typhoons, holidays). */
  note: string;
}

export const DROPOFF_URL = '/taipei-dropoff.json';

const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7];
const DAY_DIGITS: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 7, 天: 7 };
const RANGE = /(\d{1,2}):(\d{2})~(\d{1,2}):(\d{2})/g;

/** Full-width digits/colons, the various tildes and dashes, 週/星期 → 周, no spaces. */
function normalize(text: string): string {
  return text
    .replace(/[０-９：]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[∼～〜\-－—]/g, '~')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')')
    .replace(/週|星期|禮拜/g, '周')
    .replace(/[ \t　]/g, '');
}

function ranges(clause: string): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const m of clause.matchAll(RANGE)) {
    const start = Number(m[1]) * 60 + Number(m[2]);
    const end = Number(m[3]) * 60 + Number(m[4]);
    if (end > start && end <= 24 * 60) out.push([start, end]);
  }
  return out;
}

/** 「周一、二、四」「周三、周日」 → [1, 2, 4] / [3, 7]; 「周一至周六」 → 1..6. Null when the clause names no days. */
function namedDays(clause: string): number[] | null {
  const span = clause.match(/周([一二三四五六日天])(?:至|到|~)周?([一二三四五六日天])/);
  if (span) {
    const from = DAY_DIGITS[span[1]!]!;
    const to = DAY_DIGITS[span[2]!]!;
    return ALL_DAYS.filter(day => day >= from && day <= to);
  }
  const list = clause.match(/周([一二三四五六日天](?:、周?[一二三四五六日天])*)/);
  if (!list) return null;
  return [...new Set([...list[1]!].flatMap(ch => (DAY_DIGITS[ch] ? [DAY_DIGITS[ch]!] : [])))].sort();
}

/**
 * Weekly opening hours from an upstream note, e.g.
 * - 「開放時間06：00~11：00、14：00~21：00」 → every day, two ranges
 * - 「周三、周日開放時間為06：00~16：00，其餘開放時間為06：00~22：00」 → two rules
 * - 「收受時間為每周一、二、四、五、六上午07：00~08：00」
 * - 「開放時間08：00~08：30(每周三、日、颱風天、停班日暫停開放)」 → every day but Wed/Sun
 * Returns null if the note has no times, or a clause has times this doesn't place on days.
 */
export function parseOpeningHours(note: string, defaultDays: number[] = ALL_DAYS): OpeningRule[] | null {
  let text = normalize(note);

  // 「(每周三、日、颱風天…暫停開放)」: weekdays closed on top of whatever the rest says
  let closed: number[] = [];
  text = text.replace(/\(每?周([^)]*)暫停開放\)/, (_, inner: string) => {
    const lead = inner.match(/^[一二三四五六日天](?:、[一二三四五六日天])*/)?.[0] ?? '';
    closed = [...lead].flatMap(ch => (DAY_DIGITS[ch] ? [DAY_DIGITS[ch]!] : []));
    return '';
  });

  const rules: OpeningRule[] = [];
  const named = new Set<number>();
  for (const clause of text.split(/[，,；;\n。]/)) {
    const found = ranges(clause);
    if (found.length === 0) continue;
    let days: number[];
    if (/其餘|其他時間/.test(clause) && named.size > 0) days = ALL_DAYS.filter(day => !named.has(day));
    else days = namedDays(clause) ?? defaultDays;
    days = days.filter(day => !closed.includes(day));
    if (days.length === 0) return null;
    for (const day of days) named.add(day);
    // A repeated clause (the same hours written twice) merges into the rule it repeats
    const same = rules.find(rule => rule.days.join() === days.join());
    if (same) {
      for (const range of found) if (!same.ranges.some(r => r[0] === range[0] && r[1] === range[1])) same.ranges.push(range);
    } else rules.push({ days, ranges: found });
  }
  if (rules.length === 0) return null;
  for (const rule of rules) rule.ranges.sort((a, b) => a[0] - b[0]);
  return rules;
}

/** What a station takes: everything unless the note says 「僅收受…」 (only bagged garbage, maybe recycling). */
export function parseAccepts(note: string): DropoffItem[] {
  const only = normalize(note).match(/僅收受[^，,。]*/)?.[0];
  if (!only) return ['garbage', 'recycling', 'foodscraps'];
  const items: DropoffItem[] = [];
  if (only.includes('一般垃圾')) items.push('garbage');
  if (only.includes('資源回收')) items.push('recycling');
  if (only.includes('廚餘') && !/不含廚餘|不收廚餘/.test(only)) items.push('foodscraps');
  return items.length ? items : ['garbage', 'recycling', 'foodscraps'];
}

/** Rows as published (upstream Chinese columns plus `kind`); coordinates may be strings. */
export interface DropoffRow {
  kind: DropoffKind;
  行政區: string;
  分隊: string;
  地址: string;
  電話?: string;
  /** foodscraps rows: the hours */
  時間?: string;
  備註?: string;
  經度: number | string;
  緯度: number | string;
}

/** The food-scrap points serve Wednesdays and Sundays only (the dataset's title), whatever 時間 says. */
const FOOD_SCRAP_DAYS = [3, 7];

export function parseDropoffSites(rows: DropoffRow[]): DropoffSite[] {
  const sites: DropoffSite[] = [];
  for (const row of rows) {
    const lng = Number(row.經度);
    const lat = Number(row.緯度);
    if (!Number.isFinite(lng) || !Number.isFinite(lat) || lng === 0 || lat === 0) continue;
    const name = row.分隊.replace(/\s+/g, '');
    const remark = row.備註?.trim() ?? '';
    const food = row.kind === 'foodscraps';
    const hoursText = food ? (row.時間 ?? '') : remark;
    sites.push({
      id: `${row.kind}-${row.行政區}-${name}`,
      kind: food ? 'foodscraps' : 'station',
      district: row.行政區,
      name,
      address: row.地址.trim(),
      phone: row.電話?.trim() || undefined,
      lng,
      lat,
      hours: parseOpeningHours(hoursText, food ? FOOD_SCRAP_DAYS : ALL_DAYS),
      accepts: food ? ['foodscraps'] : parseAccepts(remark),
      // Food points: the hours, then where exactly (「黎孝公園前」)
      note: food ? [hoursText.trim(), remark].filter(Boolean).join('，') : remark,
    });
  }
  return sites;
}

export type DropoffStatus =
  | { open: true; closesAt: number }
  | { open: false; opensAt: { weekday: number; minutes: number } | null };

/**
 * Open right now (and until when), or when it next opens within a week. `clock` is Taipei time
 * (src/utils/taipeiTime.ts). Null when the hours are unknown. Holidays and typhoon closures aren't
 * in the data, so callers should keep showing the note.
 */
export function dropoffStatus(site: Pick<DropoffSite, 'hours'>, clock: { weekday: number; minutes: number }): DropoffStatus | null {
  if (!site.hours) return null;
  const rangesOn = (weekday: number) =>
    site.hours!.filter(rule => rule.days.includes(weekday)).flatMap(rule => rule.ranges).sort((a, b) => a[0] - b[0]);
  const current = rangesOn(clock.weekday).find(([start, end]) => clock.minutes >= start && clock.minutes < end);
  if (current) return { open: true, closesAt: current[1] };
  for (let ahead = 0; ahead <= 7; ahead++) {
    const weekday = ((clock.weekday - 1 + ahead) % 7) + 1;
    const next = rangesOn(weekday).find(([start]) => ahead > 0 || start > clock.minutes);
    if (next) return { open: false, opensAt: { weekday, minutes: next[0] } };
  }
  return { open: false, opensAt: null };
}

/** "06:00–22:00, 周三、周日 06:00–16:00"-style text for static pages and the MCP (Chinese, like the data). */
export function formatOpeningHours(hours: OpeningRule[] | null): string {
  if (!hours) return '';
  const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const dayNames = ['', '一', '二', '三', '四', '五', '六', '日'];
  return hours
    .map(rule => {
      const times = rule.ranges.map(([s, e]) => `${hhmm(s)}–${hhmm(e)}`).join('、');
      const consecutive = rule.days.every((d, i) => i === 0 || d === rule.days[i - 1]! + 1);
      const days =
        rule.days.length === 7 ? '每天'
        : consecutive && rule.days.length >= 3 ? `周${dayNames[rule.days[0]!]}至周${dayNames[rule.days.at(-1)!]}`
        : `周${rule.days.map(d => dayNames[d]).join('、')}`;
      return `${days} ${times}`;
    })
    .join('；');
}

/** GeoJSON points (typed locally: the MCP server shares this file and has no geojson types). */
export interface DropoffFeatureCollection {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    geometry: { type: 'Point'; coordinates: [number, number] };
    properties: { id: string; kind: DropoffKind; open: 'open' | 'closed' | 'unknown' };
  }>;
}

export function dropoffGeoJson(sites: DropoffSite[], clock: { weekday: number; minutes: number }): DropoffFeatureCollection {
  return {
    type: 'FeatureCollection',
    features: sites.map(site => {
      const status = dropoffStatus(site, clock);
      return {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [site.lng, site.lat] },
        properties: { id: site.id, kind: site.kind, open: status ? (status.open ? 'open' : 'closed') : 'unknown' },
      };
    }),
  };
}
