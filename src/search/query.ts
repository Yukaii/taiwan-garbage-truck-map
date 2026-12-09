/**
 * Stop search: how the box's text is read and matched.
 *
 * People mostly type (or paste) their own address: "11449臺北市內湖區港華里港華街53號",
 * "新北市新莊區建福路", "太平區新平路三段346巷30弄15號". Stops are recorded at the alley or
 * intersection level, with the district in its own field and no city name, so a plain substring
 * match finds almost none of these. Instead:
 *
 * 1. The whole query is tried as typed (route codes, English names, anything that already works).
 * 2. Otherwise it's parsed: 臺/台 and full-width digits are unified, a postal code is dropped, a
 *    leading city ("台中市", "新北") and district ("新莊區", or "中和" without 區) become filters,
 *    and the rest splits into words that must all match.
 * 3. If nothing matches, the query is broadened step by step: words that match nothing are dropped,
 *    then the house number, 樓, 弄, 巷 and 段 come off the end, then characters, down to two. The
 *    caller shows what was actually searched, so a broadened result is never passed off as exact.
 *
 * The named city and district also tell the app which cities' data to load, so a search isn't
 * limited to the cities in view.
 */
import type { City } from '../cities/cityRegistry';
import { districtSlugs } from '../cities/districts';

const CITY_NAMES: [string, City][] = (
  [
    ['台北市', 'taipei'], ['台北', 'taipei'],
    ['新北市', 'new-taipei'], ['新北', 'new-taipei'],
    ['基隆市', 'keelung'], ['基隆', 'keelung'],
    ['桃園市', 'taoyuan'], ['桃園', 'taoyuan'],
    ['新竹市', 'hsinchu'], ['新竹', 'hsinchu'],
    ['台中市', 'taichung'], ['台中', 'taichung'],
    ['台南市', 'tainan'], ['台南', 'tainan'],
    ['高雄市', 'kaohsiung'], ['高雄', 'kaohsiung'],
    ['宜蘭縣', 'yilan'], ['宜蘭', 'yilan'],
    ['彰化縣', 'changhua'], ['彰化', 'changhua'],
    ['雲林縣', 'yunlin'], ['雲林', 'yunlin'],
    ['新竹縣', 'hsinchu-county'],
    ['苗栗縣', 'miaoli'], ['苗栗', 'miaoli'],
    ['南投縣', 'nantou'], ['南投', 'nantou'],
    ['嘉義市', 'chiayi-city'], ['嘉義縣', 'chiayi-county'],
    ['屏東縣', 'pingtung'], ['屏東', 'pingtung'],
    ['花蓮縣', 'hualien'], ['花蓮', 'hualien'],
    ['台東縣', 'taitung'], ['台東', 'taitung'],
    ['澎湖縣', 'penghu'], ['澎湖', 'penghu'],
    ['金門縣', 'kinmen'], ['金門', 'kinmen'],
    ['連江縣', 'lienchiang'], ['馬祖', 'lienchiang'],
  ] satisfies [string, City][]
).sort((a, b) => b[0].length - a[0].length);

const HAS_CJK = /[\u4e00-\u9fff]/;
const CHINESE_DIGITS: Record<string, string> = { 一: '1', 二: '2', 三: '3', 四: '4', 五: '5', 六: '6', 七: '7', 八: '8', 九: '9', 十: '10' };

/**
 * 臺→台, full-width → ASCII, sections as digits ("四段" → "4段": the data writes both), lower case,
 * single spaces. Apply to both the query and the stop text.
 */
export function normalizeSearchText(text: string): string {
  return text
    .replace(/[\uFF01-\uFF5E]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/\u3000/g, ' ')
    .replace(/臺/g, '台')
    .replace(/([一二三四五六七八九十])段/g, (_, n: string) => `${CHINESE_DIGITS[n]}段`)
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalizes a stop's text for matching: like the query, and with spaces between Chinese characters
 * and digits removed, so "新平路三段346巷" finds "新平路三段 346巷口" and "中山區中庄里" spans two
 * fields. Only on the stop side: in the query a space still separates words.
 */
export function normalizeStopText(text: string): string {
  return normalizeSearchText(text).replace(/(?<=[\u4e00-\u9fff\d]) (?=[\u4e00-\u9fff\d])/g, '');
}

/** District name (normalized) → the cities that have it ("中山區" is in Taipei and Keelung) */
const DISTRICT_CITIES = new Map<string, City[]>();
for (const [city, districts] of Object.entries(districtSlugs) as [City, Record<string, string>][]) {
  for (const name of Object.keys(districts)) {
    const key = normalizeSearchText(name);
    DISTRICT_CITIES.set(key, [...(DISTRICT_CITIES.get(key) ?? []), city]);
  }
}
const DISTRICT_NAMES = [...DISTRICT_CITIES.keys()].sort((a, b) => b.length - a.length);
const DISTRICT_SUFFIX = /[區鎮鄉市]$/;
// After a short district name ("中山"), these mean it's really a road ("中山北路", "中和路")
const ROAD_AFTER_SHORT_NAME = /^[東西南北]?[路街道大巷段]/;

export interface ParsedQuery {
  /** The whole query, normalized */
  text: string;
  city?: City;
  /** Normalized district name, only when it belongs to `city` (if one was named) */
  district?: string;
  /** Cities that can hold results: the named city, else the district's cities; empty = any */
  cities: City[];
  /** What's left after the city and district, as words that must all match */
  tokens: string[];
}

function stripCity(text: string): { rest: string; city?: City } {
  for (const [name, city] of CITY_NAMES) {
    if (!text.startsWith(name)) continue;
    const rest = text.slice(name.length);
    // "桃園區" and "彰化市" are districts, "台中路" a road: not a city prefix
    if (/^[區鎮鄉路街]/.test(rest) || DISTRICT_CITIES.has(text.slice(0, name.length + 1))) continue;
    return { rest: rest.trimStart(), city };
  }
  return { rest: text };
}

function stripDistrict(text: string, city?: City): { rest: string; district?: string } {
  const fits = (name: string) => !city || (DISTRICT_CITIES.get(name) ?? []).includes(city);
  for (const name of DISTRICT_NAMES) {
    if (text.startsWith(name) && fits(name)) return { rest: text.slice(name.length).trimStart(), district: name };
  }
  for (const name of DISTRICT_NAMES) {
    const short = name.replace(DISTRICT_SUFFIX, '');
    if (short.length < 2 || short === name || !text.startsWith(short) || !fits(name)) continue;
    const rest = text.slice(short.length);
    if (ROAD_AFTER_SHORT_NAME.test(rest)) continue;
    // "沙鹿市" for 沙鹿區: the wrong suffix is still the district
    return { rest: rest.replace(/^[區鎮鄉市]/, '').trimStart(), district: name };
  }
  return { rest: text };
}

export function parseQuery(raw: string): ParsedQuery {
  const text = normalizeSearchText(raw);
  // A leading postal code ("108 台北市…", "11449台北市…")
  let rest = text.replace(/^\d{3,6}\s*(?=[\u4e00-\u9fff])/, '');
  const { rest: afterCity, city } = stripCity(rest);
  rest = afterCity;
  const { rest: afterDistrict, district } = stripDistrict(rest, city);
  rest = afterDistrict;
  // A repeated district ("八里區八里區中山路一段")
  if (district && rest.startsWith(district)) rest = rest.slice(district.length);
  const cities = city ? [city] : district ? (DISTRICT_CITIES.get(district) ?? []) : [];
  // Commas separate words; spaces too in Chinese, but English keeps its phrases ("yajiang st")
  const tokens = rest
    .split(/[,，、]+/)
    .flatMap(part => (HAS_CJK.test(part) ? part.split(' ') : [part]))
    .map(part => part.trim())
    .filter(Boolean);
  // A bare number (a trailing postal code, "116" split from its 號) means nothing on its own
  const words = tokens.length > 1 ? tokens.filter(token => !/^\d+$/.test(token)) : tokens;
  return { text, city, district, cities, tokens: words };
}

/** One searchable stop: its text (every language's names, via `normalizeStopText`), district and city */
export interface SearchEntry {
  text: string;
  district: string;
  city: City;
}

export interface SearchResult {
  /** Indices into the entries, in their original order */
  matches: number[];
  /** True when the query had to be broadened to find anything */
  broadened: boolean;
  /** What was actually matched (district plus the words used), to show next to broadened results */
  searched: string;
}

const ADDRESS_TAIL = [
  /\d+(之\d+)?[號号樓楼f]$/,
  /\d+(之\d+)?$/,
  /\d+弄$/,
  /\d+巷$/,
  /\d+段$/,
];

/** Shorter and shorter forms of a word: address parts off the end, then characters down to two */
function broaden(word: string): string[] {
  const forms: string[] = [];
  let current = word;
  for (;;) {
    const pattern = ADDRESS_TAIL.find(p => p.test(current));
    if (!pattern) break;
    current = current.replace(pattern, '');
    if (!current) break;
    forms.push(current);
  }
  if (HAS_CJK.test(current)) {
    for (let length = current.length - 1; length >= 2; length--) forms.push(current.slice(0, length));
  }
  return forms;
}

/** The word lists to try, in order, once the full list has found nothing */
function broadenings(tokens: string[], matchesAlone: (word: string) => boolean): string[][] {
  const out: string[][] = [];
  let words = tokens;
  if (words.length > 1) {
    const useful = words.filter(matchesAlone);
    if (useful.some(isMeaningful) && useful.length < words.length) {
      words = useful;
      out.push(words);
    }
  }
  const withShorterLast = (list: string[]) => {
    const last = list.at(-1);
    if (last === undefined) return;
    for (const form of broaden(last)) out.push([...list.slice(0, -1), form]);
  };
  withShorterLast(words);
  // Then without the numbers ("中平路 116號" → "中平路" → "中平")
  const core = words.filter(isMeaningful);
  if (core.length > 0 && core.length < words.length) {
    words = core;
    out.push(words);
    withShorterLast(words);
  }
  const fromFront = words.some(word => HAS_CJK.test(word));
  for (let drop = 1; drop < words.length; drop++) {
    const kept = fromFront ? words.slice(drop) : words.slice(0, words.length - drop);
    out.push(kept);
    withShorterLast(kept);
  }
  return out.filter(list => list.some(isMeaningful));
}

/**
 * Whether a word can carry a search on its own: not just a number with its unit ("116號", "30巷"),
 * and not a Latin fragment ("ok" from "okura")
 */
function isMeaningful(word: string): boolean {
  if (HAS_CJK.test(word)) return /[^\d之號号樓楼巷弄段f\s-]/.test(word);
  return word.length >= 3;
}

export function runSearch(entries: readonly SearchEntry[], query: ParsedQuery): SearchResult {
  const all = entries.map((_, index) => index);
  const matchAll = (pool: number[], words: string[]) => pool.filter(i => words.every(w => entries[i].text.includes(w)));
  const none: SearchResult = { matches: [], broadened: false, searched: query.text };
  if (!query.text) return { matches: all, broadened: false, searched: '' };

  // 1. As typed
  const asTyped = matchAll(all, [query.text]);
  if (asTyped.length > 0) return { matches: asTyped, broadened: false, searched: query.text };

  // 2. Parsed: city and district as filters, the rest as words
  const pool = all.filter(i =>
    (!query.city || entries[i].city === query.city) &&
    (!query.district || entries[i].district === query.district),
  );
  if (pool.length === 0) return none;
  const label = (words: string[]) => [query.district, ...words].filter(Boolean).join(' ');
  const words = query.tokens;
  const parsed = matchAll(pool, words);
  if (parsed.length > 0) return { matches: parsed, broadened: false, searched: label(words) };

  // 3. Broadened, most specific first: drop words that match nothing, shorten the last word, then
  //    drop whole words (from the front in Chinese, which goes general → specific; from the end in
  //    English, which goes specific → general)
  const attempts = broadenings(query.tokens, w => pool.some(i => entries[i].text.includes(w)));
  for (const words of attempts) {
    const hits = matchAll(pool, words);
    if (hits.length > 0) return { matches: hits, broadened: true, searched: label(words) };
  }

  // 4. The district may be the wrong one (立農街 is in 北投區, not 中山區): try the city without it
  if (query.district) {
    const wider = all.filter(i => !query.city || entries[i].city === query.city);
    for (const words of [query.tokens, ...broadenings(query.tokens, () => true)]) {
      if (words.length === 0) continue;
      const hits = matchAll(wider, words);
      if (hits.length > 0) return { matches: hits, broadened: true, searched: words.join(' ') };
    }
  }
  return none;
}
