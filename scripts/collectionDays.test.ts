import { describe, expect, test } from 'bun:test';
import {
  arrivalRange,
  dayAnswers,
  kindColumns,
  renderRecyclingSection,
  renderTodaySection,
  TODAY_SCRIPT,
  toPlaces,
  weekProfile,
} from './collectionDays';
import { MON_TUE_THU_FRI_SAT } from '../src/cities/schedule';
import type { CollectionSchedule } from '../src/types';

const stop = (location: string, schedule: CollectionSchedule | undefined, arrivalTime = '1800', district = '大甲區') =>
  ({ district, location, arrivalTime, schedule });
const local = { citywideRule: false };
const rule = { citywideRule: true };
const unescapeHtml = (value: string) => value.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

describe('day answers', () => {
  // A: Mon/Tue, B: Mon/Tue, C: Tue only (recycling) → Monday partial, Tuesday full, Wednesday off
  const stops = [
    stop('甲路1號', { garbage: [1, 2], recycling: [1, 2] }, '1500'),
    stop('乙路2號', { garbage: [1, 2] }, '1510'),
    stop('丙路3號', { recycling: [2] }, '1520'),
  ];
  const answers = dayAnswers(weekProfile(stops), local);

  test('full day: every location, no hedging needed', () => {
    expect(answers[1]).toEqual(['有收運，全部 3 個停靠地點', '15:00–15:20 到站']);
  });

  test('partial day: says X of Y, never a plain yes', () => {
    expect(answers[0][0]).toBe('只有部分地點收運（3 個停靠地點中 2 個）');
    expect(answers[0][1]).toContain('一般垃圾 2、資源回收 1');
    expect(answers[0][1]).toContain('請在下方時間表找自己的站點');
  });

  test('no collection: off, with the next collection day (wrapping past Sunday)', () => {
    expect(answers[2]).toEqual(['停收，沒有垃圾車', '下次收運：週一']);
    expect(answers[6]).toEqual(['停收，沒有垃圾車', '下次收運：週一']);
  });

  test('nearly every location: "大多數", still naming the exceptions', () => {
    const many = Array.from({ length: 40 }, (_, i) => stop(`路${i}號`, { garbage: i < 39 ? [1] : [2] }));
    const [status, detail] = dayAnswers(weekProfile(many), local)[0];
    expect(status).toBe('大多數地點有收運（40 個停靠地點中 39 個）');
    expect(detail).toContain('1 處當天不收');
  });

  test('city pages also count districts served', () => {
    const city = [stop('甲', { garbage: [1] }, '1800', '豐原區'), stop('乙', { garbage: [2] }, '1800', '后里區')];
    expect(dayAnswers(weekProfile(city), { citywideRule: false, districtUnit: '區' })[0][0])
      .toBe('只有部分地點收運（2 個區中 1 個、2 個停靠地點中 1 個）');
  });

  test('visits to the same address count as one location, with their days merged', () => {
    // Taichung lists each visit (address, time, truck) separately, often one weekday each
    const visits = [stop('中山路1號', { garbage: [1] }, '1500'), stop('中山路1號', { garbage: [2] }, '1505')];
    expect(toPlaces(visits)).toHaveLength(1);
    expect(dayAnswers(weekProfile(visits), local)[0][0]).toBe('有收運，全部 1 個停靠地點');
  });
});

describe('citywide rule (Taipei, Kaohsiung)', () => {
  const taipei = [stop('信義路1號', { garbage: MON_TUE_THU_FRI_SAT, recycling: MON_TUE_THU_FRI_SAT, foodscraps: MON_TUE_THU_FRI_SAT }, '1900', '大安區')];
  const kaohsiung = [stop('中正路1號', { garbage: MON_TUE_THU_FRI_SAT }, '1900', '大社區')];

  test('answers name the rule instead of claiming per-stop data', () => {
    const answers = dayAnswers(weekProfile(taipei), rule);
    expect(answers[0][0]).toBe('有收運（全市規則）');
    expect(answers[2][0]).toBe('停收（全市規則）');
    expect(answers[6][0]).toBe('停收（全市規則）');
  });

  test('today section says the source has no per-stop weekdays', () => {
    const html = renderTodaySection('台北市大安區', '台北市', taipei, '台北市大安區固定於週一、週二、週四、週五、週六收運，週三、週日停收。', rule);
    expect(html).toContain('台北市開放資料沒有逐站列出清運星期，以下依全市規則推算');
    // Identical types share one column
    expect(html).toContain('一般垃圾、資源回收、廚餘（共 1 處）');
  });

  test('Taipei recycling: same visit as garbage, by the rule', () => {
    const html = renderRecyclingSection('台北市大安區', '台北市', taipei, rule);
    expect(html).toContain('<h2>台北市大安區資源回收車時間</h2>');
    expect(html).toContain('依全市規則，資源回收與一般垃圾在同一停靠時段收運');
    expect(html).toContain('週三、週日沒有資源回收車');
    expect(html).toContain('依全市規則，廚餘與一般垃圾在同一停靠時段收運');
  });

  test('Kaohsiung: the data has no recycling, so the page says so and links the source', () => {
    const html = renderRecyclingSection('高雄市大社區', '高雄市', kaohsiung, rule, { name: '高雄市環保局', url: 'https://example.gov.tw/' });
    expect(html).toContain('沒有分開標示資源回收車，所以本站無法列出高雄市大社區資源回收車是星期幾、幾點來');
    expect(html).toContain('請以官方「<a href="https://example.gov.tw/">高雄市環保局</a>」或當地清潔隊公告為準');
    expect(html).not.toContain('收運日為');
    expect(kindColumns(weekProfile(kaohsiung))).toEqual([{ label: '垃圾車', kind: 'garbage' }]);
  });
});

describe('missing weekday data', () => {
  test('no schedule anywhere: no answer, no script', () => {
    const html = renderTodaySection('某市某區', '某市', [stop('甲', undefined)], '', local);
    expect(html).toContain('來源資料沒有提供某市某區的清運星期，無法判斷今天有沒有收垃圾');
    expect(html).not.toContain('<script>');
    expect(renderRecyclingSection('某市某區', '某市', [stop('甲', undefined)], local)).toContain('來源資料沒有提供某市某區的清運星期');
  });

  test('some stops without a schedule are left out and mentioned', () => {
    const html = renderTodaySection('某區', '某市', [stop('甲', { garbage: [1] }), stop('乙', undefined)], '', local);
    expect(html).toContain('另有 1 個停靠地點來源未提供星期，未列入下表');
    const answers = JSON.parse(unescapeHtml(html.match(/data-answers="([^"]+)"/)![1]));
    expect(answers[0][0]).toBe('有收運，全部 1 個停靠地點');
  });
});

describe('recycling', () => {
  test('own recycling days: days, times, typical days a week and separate recycling runs', () => {
    const html = renderRecyclingSection('台中市后里區', '台中市', [
      stop('甲', { garbage: [1, 4], recycling: [2, 5] }, '0900'),
      stop('乙', { garbage: [1, 4], recycling: [2] }, '0930'),
      stop('乙', { recycling: [5] }, '1400'),
      stop('丙', { garbage: [1, 4] }, '1000'),
    ], local);
    expect(html).toContain('台中市后里區有 2 個停靠地點收資源回收，收運日為週二、週五；週一、週三、週四、週六、週日沒有資源回收車，09:00–14:00 到站');
    expect(html).toContain('多數地點每週收 2 天資源回收');
    expect(html).toContain('有 1 個停靠時段是資源回收車單獨到站');
    expect(html).toContain('1 處只收一般垃圾、資料中沒有資源回收');
    expect(html).toContain('來源資料沒有列出台中市后里區的廚餘收運日');
  });

  test('recycling on the same run as garbage (Yilan) is described as such', () => {
    const html = renderRecyclingSection('宜蘭縣宜蘭市', '宜蘭縣', [stop('甲', { garbage: [1, 2, 4, 5, 7], recycling: [1, 2, 4, 5, 7] })], local);
    expect(html).toContain('每個停靠時段的資源回收日都和一般垃圾相同');
    expect(html).toContain('週三、週六沒有資源回收車');
  });

  test('food scraps with their own days', () => {
    const html = renderRecyclingSection('新北市板橋區', '新北市', [
      stop('甲', { garbage: [1, 2], recycling: [1, 2], foodscraps: [1] }),
    ], local);
    expect(html).toContain('<strong>廚餘：</strong>1 個停靠地點收廚餘，收運日為週一');
  });
});

describe('arrival times', () => {
  test('few stops: earliest to latest; a placeholder 0000 is not midnight', () => {
    expect(arrivalRange([stop('甲', {}, '0000'), stop('乙', {}, '1530'), stop('丙', {}, '905')])).toBe('09:05–15:30 到站');
    expect(arrivalRange([stop('甲', {}, '1530')])).toBe('15:30 到站');
    expect(arrivalRange([stop('甲', {}, '')])).toBeNull();
  });

  test('many stops: the middle 90%, so one odd row does not stretch the range', () => {
    const times = [...Array.from({ length: 38 }, (_, i) => stop(`${i}`, {}, String(1600 + i))), stop('早', {}, '0500'), stop('晚', {}, '2350')];
    expect(arrivalRange(times)).toBe('九成在 16:00–16:37 到站');
  });
});

describe('inline today script', () => {
  // Run the exact shipped script against a minimal DOM and a pinned clock
  function run(isoInstant: string) {
    const answers = Array.from({ length: 7 }, (_, i) => [`狀態${i + 1}`, i === 0 ? '細節' : '']);
    const rows = [1, 2, 3, 4, 5, 6, 7].map(day => ({ style: { background: '' }, getAttribute: () => String(day) }));
    const nodes: string[] = [];
    const p = {
      getAttribute: () => JSON.stringify(answers),
      set textContent(_: string) { nodes.length = 0; },
      appendChild: (node: { textContent: string }) => nodes.push(node.textContent),
    };
    const document = {
      hidden: false,
      getElementById: (id: string) => (id === 'today-answer' ? p : null),
      createElement: () => ({ textContent: '' }),
      createTextNode: (text: string) => ({ textContent: text }),
      querySelectorAll: () => rows,
      addEventListener: () => {},
    };
    const fixed = Date.parse(isoInstant);
    class FixedDate extends Date {
      constructor(value?: number) { super(value ?? fixed); }
      static override now() { return fixed; }
    }
    new Function('document', 'addEventListener', 'Date', TODAY_SCRIPT)(document, () => {}, FixedDate);
    return { text: nodes.join(''), highlighted: rows.findIndex(row => row.style.background) + 1 };
  }

  test('uses Taiwan time across midnight, whatever the device time zone', () => {
    // 2026-12-09 is a Wednesday; 15:59:59Z is 23:59:59 in Taipei, 16:00Z is Thursday 00:00
    expect(run('2026-12-09T15:59:59Z')).toEqual({ text: '今天（週三）：狀態3。明天（週四）：狀態4。', highlighted: 3 });
    expect(run('2026-12-09T16:00:00Z')).toEqual({ text: '今天（週四）：狀態4。明天（週五）：狀態5。', highlighted: 4 });
  });

  test('Sunday rolls over to Monday, and details follow the status', () => {
    expect(run('2026-12-13T12:00:00Z').text).toBe('今天（週日）：狀態7。明天（週一）：狀態1。');
    expect(run('2026-12-14T03:00:00Z').text).toBe('今天（週一）：狀態1，細節。明天（週二）：狀態2。');
  });
});
