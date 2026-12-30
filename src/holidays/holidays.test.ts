import { afterEach, describe, expect, test } from 'bun:test';
import { getPointStatus } from '../api';
import { cityRegistry, type City } from '../cities/cityRegistry';
import { districtSlugs } from '../cities/districts';
import type { UnifiedTrashCollectionPoint } from '../types';
import bundled from './holidays.json';
import { holidayDataErrors, isClosedOn, nextCollectionDay, noticesOn, setHolidayData, type HolidayData } from './holidays';

const data = bundled as HolidayData;
const stop = (source: City, district: string) => ({
  source, district, schedule: { garbage: [1, 2, 4, 5, 6] }, arrivalTime: '1900', departureTime: '1905',
}) as UnifiedTrashCollectionPoint;

afterEach(() => void setHolidayData(data));

const sample: HolidayData = {
  events: [{
    id: 'x', name: '測試假日', days: ['2027-01-01'],
    cities: {
      taipei: { source: 'https://example.com', checkedAt: '2026-12-30', changes: [] },
      tainan: { source: 'https://example.com', checkedAt: '2026-12-30', changes: [{ dates: ['2027-01-01'], status: 'off', note: '停收' }] },
      taichung: { source: 'https://example.com', checkedAt: '2026-12-30', changes: [{ dates: ['2027-01-01'], status: 'replaced', note: '定點' }] },
      changhua: { source: 'https://example.com', checkedAt: '2026-12-30', changes: [
        { dates: ['2027-01-01'], status: 'off', districts: ['溪湖鎮'], note: '停收' },
        { dates: ['2027-01-01'], status: 'partial', districts: ['彰化市'], note: '沿線停收' },
      ] },
    },
  }],
};

test('holidays.json is valid and names real cities and districts', () => {
  expect(holidayDataErrors(data)).toEqual([]);
  for (const event of data.events) {
    for (const [city, plan] of Object.entries(event.cities)) {
      expect(cityRegistry.hasCity(city)).toBe(true);
      for (const district of plan.changes.flatMap(c => c.districts ?? [])) expect(districtSlugs[city as City]).toHaveProperty(district);
    }
  }
});

test('invalid data is refused and the current data stays', () => {
  expect(setHolidayData({ events: [{ id: 'x', name: 'x', days: ['2027-02-30'], cities: {} }] })).toBe(false);
  expect(setHolidayData('<!doctype html>')).toBe(false);
});

describe('collection on a holiday', () => {
  const at7pm = { minutes: 19 * 60, weekday: 5, date: '2027-01-01' };

  test('closures turn stops off; normal, partial and unconfirmed keep the timetable', () => {
    setHolidayData(sample);
    expect(getPointStatus(stop('tainan', '東區'), at7pm)).toBe('off');
    expect(getPointStatus(stop('taichung', '西區'), at7pm)).toBe('off');
    expect(getPointStatus(stop('changhua', '溪湖鎮'), at7pm)).toBe('off');
    expect(getPointStatus(stop('changhua', '彰化市'), at7pm)).toBe('active');
    expect(getPointStatus(stop('taipei', '大安區'), at7pm)).toBe('active');
    expect(getPointStatus(stop('keelung', '仁愛區'), at7pm)).toBe('active');
    expect(isClosedOn(stop('tainan', '東區'), '2027-01-02')).toBe(false);
  });

  test('a city without a plan is unconfirmed, a confirmed one has nothing to say', () => {
    setHolidayData(sample);
    expect(noticesOn('keelung', '2027-01-01').map(n => n.status)).toEqual(['unconfirmed']);
    expect(noticesOn('taipei', '2027-01-01')).toEqual([]);
    expect(noticesOn('keelung', '2027-01-02')).toEqual([]);
  });

  test('the next collection skips closures', () => {
    setHolidayData(sample);
    expect(nextCollectionDay(stop('taipei', '大安區'), '2026-12-31')).toBe(5);
    expect(nextCollectionDay(stop('tainan', '東區'), '2026-12-31')).toBe(6);
    // Friday-only stops wait a week
    expect(nextCollectionDay({ ...stop('tainan', '東區'), schedule: { garbage: [5] } }, '2026-12-31')).toBe(5);
    expect(nextCollectionDay({ ...stop('tainan', '東區'), schedule: undefined }, '2026-12-31')).toBeNull();
    expect(nextCollectionDay(stop('taipei', '大安區'), '2027-01-02')).toBe(1);
  });
});
