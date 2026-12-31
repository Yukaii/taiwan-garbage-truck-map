import { expect, test } from 'bun:test';
import type { HolidayData } from '../src/holidays/holidays';
import type { UnifiedTrashCollectionPoint } from '../src/types';
import { holidayAnswers, TODAY_SCRIPT, weekProfile } from './collectionDays';
import { applyChange, calendarEndsSoon, noticeLinks, pendingEvents } from './holiday';
import { renderHolidayPage } from './holidayPage';

const data: HolidayData = { events: [{ id: 'dragon', name: '端午節', days: ['2027-06-09'], cities: {} }] };
const base = { city: 'tainan', event: 'dragon', source: 'https://example.com/a' };

test('set adds, replaces and clears a city plan without touching the input', () => {
  const off = applyChange(data, { ...base, status: 'off', dates: ['2027-06-09'], note: '停收' }, '2027-06-01');
  expect(off.events[0].cities.tainan).toEqual({ source: base.source, checkedAt: '2027-06-01', changes: [{ dates: ['2027-06-09'], status: 'off', note: '停收' }] });
  const partial = applyChange(off, { ...base, status: 'partial', dates: ['2027-06-09'], note: '部分' }, '2027-06-02');
  expect(partial.events[0].cities.tainan.changes.map(c => c.status)).toEqual(['partial']);
  expect(applyChange(partial, { ...base, status: 'normal' }, '2027-06-03').events[0].cities.tainan.changes).toEqual([]);
  expect(data.events[0].cities).toEqual({});
});

test('set refuses mistakes', () => {
  const bad = (extra: object) => () => applyChange(data, { ...base, status: 'off', dates: ['2027-06-09'], note: '停收', ...extra }, '2027-06-01');
  expect(bad({ city: 'atlantis' })).toThrow('Unknown city');
  expect(bad({ districts: ['不存在區'] })).toThrow('不存在區');
  expect(bad({ dates: ['6/9'] })).toThrow('dates');
  expect(bad({ source: 'javascript:alert(1)' })).toThrow('source');
  expect(bad({ event: 'typhoon' })).toThrow('No event');
  expect(bad({ status: 'normal' })).toThrow('normal');
});

test('township notices add up until the whole county announces', () => {
  const town = (d: HolidayData, status: string, district: string, extra = {}) =>
    applyChange(d, { city: 'miaoli', event: 'dragon', source: `https://example.com/${district}`, status, districts: [district], ...extra }, '2027-06-01');
  expect(() => town(data, 'normal', '苗栗市')).toThrow('normal');
  const both = town(town(data, 'normal', '苗栗市', { only: true }), 'off', '卓蘭鎮', { dates: ['2027-06-09'], note: '停收' });
  expect(Object.keys(both.events[0].cities.miaoli.confirmed!)).toEqual(['苗栗市', '卓蘭鎮']);
  expect(pendingEvents(both, '2027-06-01', 21)[0].missing).toContain('miaoli');
  const all = applyChange(both, { city: 'miaoli', event: 'dragon', source: 'https://example.com/county', status: 'normal' }, '2027-06-02');
  expect(all.events[0].cities.miaoli).toEqual({ source: 'https://example.com/county', checkedAt: '2027-06-02', changes: [] });
});

test('a typhoon can be added ad hoc without making other cities unconfirmed', () => {
  const next = applyChange(data, { ...base, event: 'typhoon', name: '颱風', status: 'off', dates: ['2027-08-01'], note: '停收' }, '2027-08-01');
  expect(next.events[1].days).toEqual([]);
  expect(pendingEvents(next, '2027-08-01', 21)).toEqual([]);
});

test('the reminder covers holidays in range until they are over', () => {
  expect(pendingEvents(data, '2027-05-01', 21)).toEqual([]);
  expect(pendingEvents(data, '2027-06-01', 21)[0].missing).toContain('tainan');
  expect(pendingEvents(data, '2027-06-10', 21)).toEqual([]);
  expect(calendarEndsSoon(data, '2027-05-01')).toBe(true);
});

test('finds holiday notices among a page\'s links', () => {
  const html = '<a href="/n?id=1&amp;p=2"><b>元旦假期，垃圾正常收運</b></a><a href="/x">元旦晚會</a><a href="javascript:void(0)">春節垃圾清運</a>';
  expect(noticeLinks(html, 'https://epb.example/')).toEqual([{ text: '元旦假期，垃圾正常收運', url: 'https://epb.example/n?id=1&p=2' }]);
});

test('/holiday/ puts changed cities first and never calls an unlisted city normal', () => {
  const main = renderHolidayPage([{ cityId: 'keelung', name: '基隆市' }, { cityId: 'taipei', name: '台北市' }, { cityId: 'tainan', name: '台南市' }], '2026-12-30')[4];
  expect(main.indexOf('台南市')).toBeLessThan(main.indexOf('台北市'));
  expect(main).toMatch(/基隆市<\/a><\/td><td>尚未確認/);
});

/** Runs the page's inline script against a minimal DOM at a given time. */
function answerAt(iso: string, holidays: object): string {
  const text = (value: string) => ({ textContent: value });
  const parts: { textContent: string }[] = [];
  const attrs: Record<string, string> = {
    'data-answers': JSON.stringify([1, 2, 3, 4, 5, 6, 7].map(d => [`有收運${d}`, '細節'])), 'data-holidays': JSON.stringify(holidays),
  };
  const p = { getAttribute: (name: string) => attrs[name], appendChild: (node: { textContent: string }) => parts.push(node), textContent: '' };
  const document = { getElementById: () => p, createElement: () => text(''), createTextNode: text, querySelectorAll: () => [], addEventListener() {} };
  class FixedDate extends Date {
    constructor(value?: number) { super(value ?? Date.parse(iso)); }
    static override now() { return Date.parse(iso); }
  }
  new Function('document', 'Date', 'addEventListener', TODAY_SCRIPT)(document, FixedDate, () => {});
  return parts.map(node => node.textContent).join('');
}

test('the static "today" line follows holiday changes by Taiwan date', () => {
  const stops = [{ district: '東區', location: 'a', arrivalTime: '1900', schedule: { garbage: [1, 2, 4, 5, 6] } }] as UnifiedTrashCollectionPoint[];
  const answers = holidayAnswers([
    { date: '2027-01-01', event: '元旦', status: 'off', note: '停收' },
    { date: '2027-01-03', event: '測試', status: 'unconfirmed' },
  ], weekProfile(stops));
  expect(answers).toEqual({ '2027-01-01': [1, '元旦停收'] }); // never collected on Sundays: no notice
  // 16:30 UTC on Dec 31 is already Jan 1 in Taiwan
  expect(answerAt('2026-12-31T16:30:00Z', answers)).toBe('今天（週五）：元旦停收。明天（週六）：有收運6。');
  expect(answerAt('2026-12-31T04:00:00Z', answers)).toBe('今天（週四）：有收運4，細節。明天（週五）：元旦停收。');
  expect(answerAt('2027-01-08T04:00:00Z', answers)).toStartWith('今天（週五）：有收運5');
});
