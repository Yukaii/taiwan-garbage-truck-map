/**
 * Holiday collection changes on the static pages: /holiday/ (every city, per upcoming holiday) and
 * the section at the top of each city and district page. Data: src/holidays/holidays.json.
 */
import { holidayData, isoWeekdayOf, normalDistricts, noticesOn, shiftDate, shortDate, type CityPlan, type HolidayEvent, type HolidayNotice } from '../src/holidays/holidays';
import { weekdayLabel } from '../src/utils/taipeiTime';

export const HOLIDAY_PATH = '/holiday/';
const ORIGIN = 'https://garbage.yukai.dev';
/** City pages mention changes this far ahead; /holiday/ lists holidays this far ahead. */
const PLACE_DAYS = 21;
const PAGE_DAYS = 60;

const esc = (value: string) =>
  value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const LABELS: Record<HolidayNotice['status'], string> = {
  off: '停收', replaced: '停止沿街收運，改為定時定點', partial: '部分收運有異動', unconfirmed: '是否照常收運尚未確認，請看當地公告',
};

/** "停收", or for some districts "秀水鄉、溪湖鎮停收" */
export function noticeText(notice: HolidayNotice): string {
  const where = notice.districts?.join('、') ?? '';
  if (notice.status === 'unconfirmed' && notice.note) return '其他鄉鎮市尚未確認';
  return notice.status === 'partial' && where ? `${where}收運有異動` : `${where}${LABELS[notice.status]}`;
}

const day = (date: string) => `${shortDate(date)}（${weekdayLabel(isoWeekdayOf(date))}）`;

/** Changes for a city, or one of its districts, over the next weeks. */
export function placeNotices(city: string, district: string | undefined, from: string): HolidayNotice[] {
  return Array.from({ length: PLACE_DAYS }, (_, offset) => noticesOn(city, shiftDate(from, offset), district)).flat()
    // On a district's own page the district list says nothing new
    .map(({ districts, ...notice }) => (district || !districts ? notice : { ...notice, districts }));
}

/** Newest check date, for one city or all: feeds the pages' <lastmod>. */
export function holidayLastmod(city?: string): string {
  return holidayData().events.flatMap(event => Object.entries(event.cities))
    .filter(([id]) => !city || id === city).map(([, plan]) => plan.checkedAt).sort().at(-1) ?? '';
}

/** Dates are spelled out, and the section hides itself once the last one has passed. */
export function renderHolidaySection(place: string, notices: HolidayNotice[]): string {
  if (!notices.length) return '';
  const last = notices.map(n => n.date).sort().at(-1)!;
  const items = notices.map(n => `<li><strong>${day(n.date)}${esc(n.event)}</strong>：${esc(noticeText(n))}。${n.note ? esc(n.note) : ''}${n.source ? `（<a href="${esc(n.source)}">公告來源</a>）` : ''}</li>`).join('');
  return `<section id="holiday-changes" data-until="${last}" aria-label="假日收運"><h2>${esc(place)}假日收運</h2><ul>${items}</ul><p><a href="${HOLIDAY_PATH}">各縣市假日收運整理</a></p></section>`
    + `<script>(function(){var s=document.getElementById('holiday-changes');if(new Date(Date.now()+288e5).toISOString().slice(0,10)>s.getAttribute('data-until'))s.hidden=true})()</script>`;
}

/** Holidays that aren't over yet, including their changed dates after the day itself. */
export function upcomingEvents(from: string, days = PAGE_DAYS): HolidayEvent[] {
  return holidayData().events.filter(event => {
    const dates = [...event.days, ...Object.values(event.cities).flatMap(plan => plan.changes.flatMap(c => c.dates))].sort();
    return dates.length > 0 && dates.at(-1)! >= from && dates[0] <= shiftDate(from, days);
  });
}

const planLines = (plan: CityPlan, days: string[]): string[] => {
  const normal = normalDistricts(plan, days);
  return [
    ...plan.changes.map(c => `${c.dates.map(day).join('、')}${c.districts ? esc(c.districts.join('、')) : '全市'}：${esc(c.note)}`),
    ...(normal.length ? [`${days.map(day).join('、')}${esc(normal.join('、'))}：照常收運`] : []),
    ...(plan.confirmed ? ['其他鄉鎮市：尚未確認'] : []),
  ];
};

/** Title, description, breadcrumbs, JSON-LD and body for renderDocument. */
export function renderHolidayPage(cities: { cityId: string; name: string }[], from: string) {
  const events = upcomingEvents(from);
  const names = events.map(e => e.name).join('、');
  const title = `${names || '國定假日'}有垃圾車嗎？各縣市假日垃圾收運與停收整理`;
  const description = `整理全台 22 縣市${names || '國定假日'}垃圾車收運：哪些縣市照常、停收或改為定時定點，附官方公告連結；尚未查到公告的縣市會標示「尚未確認」。`;
  const crumbs = [{ name: '垃圾車地圖', path: '/' }, { name: '假日收運', path: HOLIDAY_PATH }];
  const sections = events.map(event => {
    const rows = cities.map(({ cityId, name }) => {
      const plan = event.cities[cityId];
      const status = !plan ? '尚未確認'
        : plan.changes.length === 0 && !plan.confirmed ? '照常收運（依平日班表，原本的休息日仍停收）'
          : planLines(plan, event.days).join('<br>');
      const links = plan?.confirmed ? Object.entries(plan.confirmed).map(([d, url]) => [d, url]) : [['公告來源', plan?.source ?? '']];
      const source = plan ? `${links.map(([label, url]) => `<a href="${esc(url)}">${esc(label)}</a>`).join('、')}（${plan.checkedAt} 查證）` : '請洽當地清潔隊';
      // Cities with changes first, then confirmed, then unconfirmed
      return { rank: !plan ? 2 : plan.changes.length || plan.confirmed ? 0 : 1, html: `<tr><td><a href="/${cityId}/">${esc(name)}</a></td><td>${status}</td><td>${source}</td></tr>` };
    }).sort((a, b) => a.rank - b.rank);
    const heading = `${event.days[0]?.slice(0, 4) ?? ''} ${event.name}`.trim();
    const intro = `<h2>${esc(heading)}垃圾車收運</h2>${event.days.length ? `<p>放假日：${event.days.map(day).join('、')}。</p>` : ''}`;
    // Weeks ahead nobody has announced anything: one sentence instead of 22 empty rows
    if (!Object.keys(event.cities).length) return `<section>${intro}<p>本站尚未查到各縣市的收運公告，查證後會列在這裡。</p></section>`;
    return `<section>${intro}<div class="table-scroll" role="region" aria-label="${esc(heading)}各縣市收運" tabindex="0"><table><caption>${esc(heading)}各縣市垃圾收運</caption><thead><tr><th scope="col">縣市</th><th scope="col">收運</th><th scope="col">來源</th></tr></thead><tbody>${rows.map(r => r.html).join('')}</tbody></table></div></section>`;
  }).join('');
  const jsonLd = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: ORIGIN + c.path })) },
    { '@type': 'WebPage', name: title, url: ORIGIN + HOLIDAY_PATH, description, inLanguage: 'zh-TW', isPartOf: { '@id': `${ORIGIN}/#website` } },
  ] };
  const main = `<h1>國定假日垃圾車收運：各縣市停收與異動</h1><p>${esc(description)}</p>${sections || '<p>近期沒有需要留意的國定假日。</p>'}<p>「尚未確認」表示本站還沒查到該縣市的公告，不代表照常或停收。臨時異動請以各縣市環保局與清潔隊公告為準。一般原則見<a href="/guide/holidays/">錯過垃圾車與假日指南</a>。</p>`;
  return [title, description, crumbs, jsonLd, main] as const;
}
