/**
 * "Is there a garbage truck today?" and "when does the recycling truck come?" for the static
 * city and district pages, worked out from the stops' own weekly schedules.
 *
 * Pages are prerendered, so the HTML only states what is always true (which weekdays are
 * collected, and how many stops on each). Seven ready-made day answers ride along in a data
 * attribute and a small inline script picks today's and tomorrow's by Taiwan time.
 */
import type { CollectionType, UnifiedTrashCollectionPoint } from '../src/types';
import { summarizeWeekdayCoverage } from '../src/cities/schedule';
import { weekdayLabel } from '../src/utils/taipeiTime';
import type { HolidayNotice } from '../src/holidays/holidays';
import { isoWeekdayOf } from '../src/holidays/holidays';
import { noticeText } from './holidayPage';

type Stop = Pick<UnifiedTrashCollectionPoint, 'schedule' | 'arrivalTime' | 'district'> & { location?: string };

const KINDS: CollectionType[] = ['garbage', 'recycling', 'foodscraps'];
const KIND_LABELS: Record<CollectionType, string> = { garbage: '一般垃圾', recycling: '資源回收', foodscraps: '廚餘' };
const WEEK = [1, 2, 3, 4, 5, 6, 7] as const;

const esc = (value: string) =>
  value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const num = (n: number) => n.toLocaleString('en-US');
const dayList = (days: number[]) => days.map(weekdayLabel).join('、');

export interface PlaceOptions {
  /** Days come from a citywide rule, not per-stop data (adapter.citywideSchedule). */
  citywideRule: boolean;
  /** City index: also count districts served each day. */
  districtUnit?: '區' | '鄉鎮市';
  /** Upcoming holiday changes for the place (scripts/holidayPage.ts) */
  holidays?: HolidayNotice[];
}

/**
 * One stop location: every visit to the same address in a district, with the union of their
 * days. Counting locations, not visits, keeps "X of Y" honest where a source lists each visit
 * separately (Taichung: one row per address, time and truck, often one weekday each).
 */
export interface Place extends Stop {
  visits: Stop[];
}

export function toPlaces(stops: Stop[]): Place[] {
  const places = new Map<string, Place>();
  for (const stop of stops) {
    const key = `${stop.district}\u0000${stop.location?.trim() ?? ''}`;
    const place = places.get(key);
    if (!place) {
      places.set(key, { district: stop.district, arrivalTime: stop.arrivalTime, schedule: stop.schedule ? { ...stop.schedule } : undefined, visits: [stop] });
      continue;
    }
    place.visits.push(stop);
    for (const kind of KINDS) {
      const days = stop.schedule?.[kind];
      if (!days?.length) continue;
      place.schedule ??= {};
      place.schedule[kind] = [...new Set([...(place.schedule[kind] ?? []), ...days])].sort((a, b) => a - b);
    }
  }
  return [...places.values()];
}

const hasDays = (stop: Stop) => !!stop.schedule && Object.values(stop.schedule).some(days => days?.length);
const typeDays = (stop: Stop, kind: CollectionType) => stop.schedule?.[kind] ?? [];
const servedOn = (stop: Stop, day: number) => KINDS.some(kind => typeDays(stop, kind).includes(day));

/** "HHMM" → minutes-free display "HH:MM"; '0000' is a placeholder in some sources (Yilan), not midnight. */
function validTimes(stops: Stop[]): string[] {
  return stops.map(stop => stop.arrivalTime).filter(t => /^\d{3,4}$/.test(t)).map(t => t.padStart(4, '0'))
    .filter(t => t !== '0000').sort();
}

const clock = (t: string) => `${t.slice(0, 2)}:${t.slice(2)}`;

/**
 * When the trucks arrive: the middle 90% of arrival times for 20 or more stops (one odd row
 * shouldn't stretch the range), every stop's for fewer. Null when no stop has a time.
 */
export function arrivalRange(stops: Stop[]): string | null {
  const times = validTimes(stops);
  if (!times.length) return null;
  if (times.length < 20) {
    return times[0] === times.at(-1) ? `${clock(times[0])} 到站` : `${clock(times[0])}–${clock(times.at(-1)!)} 到站`;
  }
  const lo = times[Math.floor(0.05 * (times.length - 1))];
  const hi = times[Math.ceil(0.95 * (times.length - 1))];
  return `九成在 ${clock(lo)}–${clock(hi)} 到站`;
}

export interface DayStat {
  /** Locations served on this weekday (any type). */
  served: number;
  byKind: Record<CollectionType, number>;
  /** Districts with at least one stop served (city pages). */
  districts: number;
  arrival: string | null;
}

export interface WeekProfile {
  /** Locations with a weekly schedule. */
  scheduled: number;
  /** Locations without one (counted nowhere, mentioned on the page). */
  unscheduled: number;
  /** Locations with each type on any day. */
  kindTotals: Record<CollectionType, number>;
  districtCount: number;
  days: Record<number, DayStat>;
}

export function weekProfile(stops: Stop[]): WeekProfile {
  const places = toPlaces(stops);
  const scheduled = places.filter(hasDays);
  const kindTotals = Object.fromEntries(KINDS.map(kind => [kind, scheduled.filter(s => typeDays(s, kind).length).length])) as Record<CollectionType, number>;
  const days: Record<number, DayStat> = {};
  for (const day of WEEK) {
    const served = scheduled.filter(stop => servedOn(stop, day));
    days[day] = {
      served: served.length,
      byKind: Object.fromEntries(KINDS.map(kind => [kind, served.filter(s => typeDays(s, kind).includes(day)).length])) as Record<CollectionType, number>,
      districts: new Set(served.map(stop => stop.district)).size,
      arrival: arrivalRange(served.flatMap(place => place.visits.filter(visit => servedOn(visit, day)))),
    };
  }
  return {
    scheduled: scheduled.length,
    unscheduled: places.length - scheduled.length,
    kindTotals,
    districtCount: new Set(scheduled.map(stop => stop.district)).size,
    days,
  };
}

/**
 * Table columns: one per collection type in the data, with types collected at exactly the
 * same stops on the same days merged (Taipei: 一般垃圾、資源回收、廚餘 in one column).
 */
export function kindColumns(profile: WeekProfile): { label: string; kind: CollectionType }[] {
  const groups = new Map<string, CollectionType[]>();
  for (const kind of KINDS) {
    if (!profile.kindTotals[kind]) continue;
    const key = JSON.stringify([profile.kindTotals[kind], WEEK.map(day => profile.days[day].byKind[kind])]);
    groups.set(key, [...(groups.get(key) ?? []), kind]);
  }
  const columns = [...groups.values()];
  // A single "一般垃圾" column is really "the truck comes" when the data has no other type (Kaohsiung)
  if (columns.length === 1 && columns[0].length === 1 && columns[0][0] === 'garbage') return [{ label: '垃圾車', kind: 'garbage' }];
  return columns.map(kinds => ({ label: kinds.map(kind => KIND_LABELS[kind]).join('、'), kind: kinds[0] }));
}

/** [status, detail] for each ISO weekday (index 0 = Monday). Status alone is tomorrow's line. */
export function dayAnswers(profile: WeekProfile, options: PlaceOptions): [status: string, detail: string][] {
  const total = profile.scheduled;
  const columns = kindColumns(profile);
  // City indexes only preview one stop per district; the full tables are on the district pages
  const findYours = options.districtUnit ? `請點選下方${options.districtUnit === '區' ? '行政區' : options.districtUnit}時間表` : '請在下方時間表';
  return WEEK.map(day => {
    const stat = profile.days[day];
    if (stat.served === 0) {
      const next = WEEK.map(offset => ((day - 1 + offset) % 7) + 1).find(d => profile.days[d].served > 0);
      return [options.citywideRule ? '停收（全市規則）' : '停收，沒有垃圾車', next ? `下次收運：${weekdayLabel(next)}` : ''];
    }
    const detail = [stat.arrival ?? ''];
    if (stat.served === total) {
      return [options.citywideRule ? '有收運（全市規則）' : `有收運，全部 ${num(total)} 個停靠地點`, detail.filter(Boolean).join('，')];
    }
    const districts = options.districtUnit && profile.districtCount > 1
      ? `${profile.districtCount} 個${options.districtUnit}中 ${stat.districts} 個、` : '';
    const counts = `${districts}${num(total)} 個停靠地點中 ${num(stat.served)} 個`;
    // Never a plain yes while some stops are off, but don't alarm over a handful either
    if (total - stat.served <= total * 0.05) {
      return [`大多數地點有收運（${counts}）`, [...detail, `${num(total - stat.served)} 處當天不收，${findYours}確認自己的站點`].filter(Boolean).join('，')];
    }
    if (columns.length > 1) detail.unshift(columns.map(c => `${c.label} ${num(stat.byKind[c.kind])}`).join('、'));
    return [`只有部分地點收運（${counts}）`, [...detail, `${findYours}找自己的站點`].filter(Boolean).join('，')];
  });
}

/**
 * Per date, the answer that replaces the weekly one (`off`, `replaced`) or follows it (`partial`,
 * `unconfirmed`). Dates the place is never collected on anyway keep the weekly answer.
 */
export function holidayAnswers(notices: HolidayNotice[], profile: WeekProfile): Record<string, [replace: 0 | 1, text: string]> {
  const answers: Record<string, [0 | 1, string]> = {};
  for (const notice of notices) {
    if (profile.days[isoWeekdayOf(notice.date)].served === 0) continue;
    const closed = !notice.districts && (notice.status === 'off' || notice.status === 'replaced');
    const text = `${notice.event}${notice.districts ? '：' : ''}${noticeText(notice)}`;
    const previous = answers[notice.date];
    answers[notice.date] = previous ? [previous[0] || closed ? 1 : 0, `${previous[1]}；${text}`] : [closed ? 1 : 0, text];
  }
  return answers;
}

/**
 * Inline, runs as the page parses (before first paint). Taiwan has no daylight saving, so
 * UTC+8 gives the Taipei weekday whatever the device's time zone. Re-runs when a page is
 * restored from the back/forward cache or shown again, so it doesn't carry yesterday's answer.
 */
export const TODAY_SCRIPT = `(function(){var p=document.getElementById('today-answer');if(!p)return;var a=JSON.parse(p.getAttribute('data-answers')),h=JSON.parse(p.getAttribute('data-holidays')||'{}'),w='一二三四五六日';function g(o){return h[new Date(Date.now()+288e5+o*864e5).toISOString().slice(0,10)]}function r(){var d=(new Date(Date.now()+288e5).getUTCDay()+6)%7,t=(d+1)%7,x=g(0),y=g(1),s=document.createElement('strong');s.textContent='今天（週'+w[d]+'）：'+(x?x[0]?x[1]:a[d][0]+'；'+x[1]:a[d][0]);p.textContent='';p.appendChild(s);p.appendChild(document.createTextNode((a[d][1]&&!(x&&x[0])?'，'+a[d][1]:'')+'。'));p.appendChild(document.createElement('br'));p.appendChild(document.createTextNode('明天（週'+w[t]+'）：'+(y?y[0]?y[1]:a[t][0]+'；'+y[1]:a[t][0])+'。'));var rows=document.querySelectorAll('tr[data-weekday]');for(var i=0;i<rows.length;i++)rows[i].style.background=rows[i].getAttribute('data-weekday')==String(d+1)?'#fff3c4':''}r();addEventListener('pageshow',r);document.addEventListener('visibilitychange',function(){if(!document.hidden)r()})})();`;

export const HOLIDAY_NOTE = '以上依每週固定班表推算，表格不含國定假日、春節、選舉日或颱風等停收與補收；已知的假日異動另見「假日收運」，仍請以當地清潔隊公告為準。';

function weekTable(profile: WeekProfile, place: string): string {
  const columns = kindColumns(profile);
  const cell = (count: number, total: number) => count === 0 ? '停收' : count === total ? '全部' : num(count);
  const rows = WEEK.map(day => `<tr data-weekday="${day}"><th scope="row">${weekdayLabel(day)}</th>${columns.map(c => `<td>${cell(profile.days[day].byKind[c.kind], profile.kindTotals[c.kind])}</td>`).join('')}</tr>`).join('');
  const head = columns.map(c => `<th scope="col">${esc(c.label)}（共 ${num(profile.kindTotals[c.kind])} 處）</th>`).join('');
  return `<div class="table-scroll" role="region" aria-label="${esc(place)}各星期收運地點數" tabindex="0"><table style="width:auto;min-width:min(100%,24rem)"><caption>${esc(place)}各星期有收運的停靠地點數</caption><thead><tr><th scope="col">星期</th>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

/**
 * "X今天有垃圾車嗎？": a weekly summary that is always true, the per-weekday table, and a line the
 * inline script fills with today's and tomorrow's answer (without JavaScript it says how to read
 * the table). Places whose source gives no weekdays get a plain "the source doesn't say".
 */
export function renderTodaySection(place: string, city: string, stops: Stop[], summary: string, options: PlaceOptions): string {
  const heading = `<h2>${esc(place)}今天有垃圾車嗎？</h2>`;
  const profile = weekProfile(stops);
  if (profile.scheduled === 0) {
    return `<section aria-label="今天有沒有收垃圾">${heading}<p>來源資料沒有提供${esc(place)}的清運星期，無法判斷今天有沒有收垃圾；請洽當地清潔隊。</p></section>`;
  }
  const rule = options.citywideRule
    ? `${esc(city)}開放資料沒有逐站列出清運星期，以下依全市規則推算：`
    : '';
  const missing = profile.unscheduled
    ? `另有 ${num(profile.unscheduled)} 個停靠地點來源未提供星期，未列入下表。` : '';
  const answers = esc(JSON.stringify(dayAnswers(profile, options)));
  const holidays = holidayAnswers(options.holidays ?? [], profile);
  const holidayData = Object.keys(holidays).length ? ` data-holidays="${esc(JSON.stringify(holidays))}"` : '';
  return `<section aria-label="今天有沒有收垃圾">${heading}`
    + `<p id="today-answer" data-answers="${answers}"${holidayData} style="min-height:3.4em">依台灣時間的星期對照下表，就能知道今天、明天有沒有收垃圾。</p><script>${TODAY_SCRIPT}</script>`
    + `<p><strong>清運星期與休息日：</strong>${rule}${esc(summary)}${missing}</p>`
    + weekTable(profile, place)
    + `<p>同一地址有多個停靠時段時合併為一個地點；「全部」表示每個地點當天都收。${esc(HOLIDAY_NOTE)}開啟互動地圖後，當天停收的站點會以灰階顯示。</p></section>`;
}

/** Most common number of recycling days a week across locations. */
function typicalDaysPerWeek(places: Place[]): number {
  const counts = new Map<number, number>();
  for (const place of places) {
    const n = typeDays(place, 'recycling').length;
    counts.set(n, (counts.get(n) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
}

/** "收運日為週一、週二；週三只有 4 處；週日沒有資源回收車" from the locations that have this type. */
function kindDays(places: Place[], kind: CollectionType, noun: string): string {
  const coverage = summarizeWeekdayCoverage(places.map(place => ({ schedule: { [kind]: typeDays(place, kind) } })));
  const parts = [`收運日為${dayList(coverage.activeDays)}`];
  if (coverage.sparseDays.length) parts.push(coverage.sparseDays.map(d => `${weekdayLabel(d)}只有 ${num(coverage.counts[d])} 處`).join('、'));
  if (coverage.offDays.length) parts.push(`${dayList(coverage.offDays)}沒有${noun}`);
  return parts.join('；');
}

/** Every visit that has `a` has `b` on exactly the same days, and vice versa. */
function sameRun(visits: Stop[], a: CollectionType, b: CollectionType): boolean {
  return visits.every(visit => typeDays(visit, a).join() === typeDays(visit, b).join());
}

/** Arrival times of the visits that collect this type. */
const kindRange = (visits: Stop[], kind: CollectionType) => arrivalRange(visits.filter(visit => typeDays(visit, kind).length));

export interface SourceLink { name: string; url: string }

/**
 * "X資源回收車時間": when recycling (and food scraps) are collected, from the stops' own
 * schedules. Where the source doesn't separate recycling from garbage, say so and point to it.
 */
export function renderRecyclingSection(place: string, city: string, stops: Stop[], options: PlaceOptions, source?: SourceLink): string {
  const visits = stops.filter(hasDays);
  const places = toPlaces(visits);
  const recycling = places.filter(p => typeDays(p, 'recycling').length);
  const food = places.filter(p => typeDays(p, 'foodscraps').length);
  const official = source ? `官方「<a href="${esc(source.url)}">${esc(source.name)}</a>」或當地清潔隊公告` : '當地清潔隊公告';
  const parts: string[] = [];

  if (!visits.length) {
    parts.push(`來源資料沒有提供${esc(place)}的清運星期，資源回收車時間請以${official}為準。`);
  } else if (!recycling.length) {
    parts.push(`${esc(city)}的開放資料只列出垃圾車停靠點與到站時間，沒有分開標示資源回收車，所以本站無法列出${esc(place)}資源回收車是星期幾、幾點來；請以${official}為準。`);
  } else if (sameRun(visits, 'recycling', 'garbage')) {
    const range = kindRange(visits, 'recycling');
    const how = options.citywideRule
      ? `${esc(city)}開放資料沒有分開列出資源回收車；依全市規則，資源回收與一般垃圾在同一停靠時段收運`
      : `資料中${esc(place)}每個停靠時段的資源回收日都和一般垃圾相同，也就是資源回收與垃圾同一班次收運`;
    parts.push(`${how}：${kindDays(recycling, 'recycling', '資源回收車')}${range ? `，${range}` : ''}。各類回收物在哪一天收，請以${official}為準。`);
  } else {
    const range = kindRange(visits, 'recycling');
    const perWeek = typicalDaysPerWeek(recycling);
    const garbageOnly = places.filter(p => typeDays(p, 'garbage').length && !typeDays(p, 'recycling').length).length;
    const separateVisits = visits.filter(v => typeDays(v, 'recycling').length && !typeDays(v, 'garbage').length).length;
    const extra = [
      separateVisits ? `有 ${num(separateVisits)} 個停靠時段是資源回收車單獨到站，與垃圾車時間不同` : '',
      garbageOnly ? `${num(garbageOnly)} 處只收一般垃圾、資料中沒有資源回收` : '',
    ].filter(Boolean);
    parts.push(`${esc(place)}有 ${num(recycling.length)} 個停靠地點收資源回收，${kindDays(recycling, 'recycling', '資源回收車')}${range ? `，${range}` : ''}。多數地點每週收 ${perWeek} 天資源回收${extra.length ? `；${extra.join('，')}` : ''}。每個站點的回收日見下方時間表的「清運星期」欄。`);
  }

  if (visits.length) {
    if (!food.length) {
      parts.push(`<strong>廚餘：</strong>來源資料沒有列出${esc(place)}的廚餘收運日，請以${official}為準。`);
    } else if (sameRun(visits, 'foodscraps', 'garbage')) {
      parts.push(`<strong>廚餘：</strong>${options.citywideRule ? '依全市規則，' : '資料中'}廚餘與一般垃圾在同一停靠時段收運，日子相同。`);
    } else {
      const range = kindRange(visits, 'foodscraps');
      parts.push(`<strong>廚餘：</strong>${num(food.length)} 個停靠地點收廚餘，${kindDays(food, 'foodscraps', '廚餘收運')}${range ? `，${range}` : ''}。`);
    }
  }
  return `<section aria-label="資源回收車時間"><h2>${esc(place)}資源回收車時間</h2>${parts.map(p => `<p>${p}</p>`).join('')}</section>`;
}

type FixedStop = Pick<
  UnifiedTrashCollectionPoint,
  'district' | 'village' | 'location' | 'route' | 'arrivalTime' | 'departureTime' | 'schedule' | 'fixedPoint'
>;

export function isFixedPointStop(stop: Pick<UnifiedTrashCollectionPoint, 'fixedPoint' | 'location' | 'route'>): boolean {
  return Boolean(stop.fixedPoint) || /定點/.test(stop.location) || /定點/.test(stop.route);
}

function formatClock(value: string): string {
  return /^\d{3,4}$/.test(value) ? value.padStart(4, '0').replace(/^(\d{2})(\d{2})$/, '$1:$2') : value || '未提供';
}

function formatTimeWindow(arrival: string, departure: string): string {
  const a = formatClock(arrival);
  const d = formatClock(departure);
  return d && d !== '未提供' && d !== a ? `${a}–${d}` : a;
}

function formatFixedDays(schedule?: UnifiedTrashCollectionPoint['schedule']): string {
  if (!schedule) return '依路線班表';
  const days = [...new Set(KINDS.flatMap(kind => schedule[kind] ?? []))].sort((a, b) => a - b);
  return days.length ? dayList(days) : '依路線班表';
}

/**
 * "X定點垃圾車（定時定點收運）": surfaces explicit fixed-point collection stops from the city's
 * own open data (e.g. Taichung's `type === '定點'`, Kaohsiung's fixed-point dataset, and stops
 * labelled 定點 in route/location names). Returns empty string when the data marks none.
 */
export function renderFixedPointSection(
  place: string,
  city: string,
  stops: FixedStop[],
  options: { districtUnit?: '區' | '鄉鎮市'; source?: SourceLink } = {},
): string {
  const fixed = stops.filter(isFixedPointStop);
  if (!fixed.length) return '';

  const places = toPlaces(fixed);
  const allFixed = fixed.length === stops.length;
  const heading = `<h2>${esc(place)}定點垃圾車（定時定點收運）</h2>`;

  if (allFixed) {
    return `<section aria-label="定點垃圾車">${heading}<p>${esc(city)}公開的清運資料全數為<strong>定點清運</strong>站點，${esc(place)}共收錄 ${num(places.length)} 個定點位置（${num(fixed.length)} 筆停靠時段），每個停靠點皆標示抵達與離開時間。${options.districtUnit ? `完整定點位置與時間請點選下方各${options.districtUnit}時間表，或開啟互動地圖查詢。` : '詳細地址與停留時段請見下方時間表，或開啟互動地圖搜尋附近定點。'}</p></section>`;
  }

  const districts = new Set(fixed.map(s => s.district)).size;
  if (options.districtUnit) {
    const unit = options.districtUnit === '區' ? '行政區' : options.districtUnit;
    const extra = options.source
      ? `（資料來源：<a href="${esc(options.source.url)}">${esc(options.source.name)}</a>；部分縣市另有清潔隊公告的定點收運專區，未列入路線資料者請以環保局公告為準。）`
      : '';
    return `<section aria-label="定點垃圾車">${heading}<p>資料中標示為定點清運的站點共有 ${num(places.length)} 處（${num(fixed.length)} 筆停靠時段，分布於 ${num(districts)} 個${unit}）。請點選下方各${unit}時間表查看該區定點垃圾車地點與停留時段。${extra}</p></section>`;
  }

  const sorted = [...fixed].sort((a, b) => a.arrivalTime.localeCompare(b.arrivalTime) || a.location.localeCompare(b.location, 'zh-Hant'));
  const shown = sorted.slice(0, 80);
  const rows = shown
    .map(s => `<tr><td>${esc(s.village || '未提供')}</td><td>${esc(s.location)}</td><td>${esc(formatTimeWindow(s.arrivalTime, s.departureTime))}</td><td>${esc(formatFixedDays(s.schedule))}</td></tr>`)
    .join('');
  const truncated = sorted.length > shown.length ? `（以下先列出前 ${num(shown.length)} 筆，完整站點請見下方時間表）` : '';
  return `<section aria-label="定點垃圾車">${heading}`
    + `<p>${esc(place)}資料中標示為定點清運的共有 ${num(places.length)} 個地點、${num(fixed.length)} 筆停靠時段${truncated}。定點垃圾車會在指定位置停留一段時間，方便無法追沿街車的民眾倒垃圾。</p>`
    + `<div class="table-scroll" role="region" aria-label="${esc(place)}定點垃圾車時間表" tabindex="0"><table><caption>${esc(place)}定點垃圾車停靠地點與時段</caption><thead><tr><th scope="col">里別</th><th scope="col">定點位置</th><th scope="col">停留時段</th><th scope="col">清運星期</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
}
