import { expect, test } from 'bun:test';
import { cityRegistry } from '../cities/cityRegistry';
import { cityAt } from './api';
import { cleanText, COMMUNITY_CITIES, monthsSince, reportAge, validateReport } from './schema';

const NOW = new Date('2026-12-15T04:00:00Z');

test('the community city list matches the registry (the worker cannot import the adapters)', () => {
  expect([...COMMUNITY_CITIES].sort()).toEqual([...cityRegistry.getCityIds()].sort());
});

test('stop reports need at least one answer or a note', () => {
  const base = { kind: 'stop', city: 'taipei', pointId: 'tp-1', locale: 'en', observed: '2026-12' };
  expect(validateReport(base, NOW)).toEqual({ ok: false, error: 'empty' });
  expect(validateReport({ ...base, bags: 'clear' }, NOW)).toEqual({ ok: true, report: { ...base, bags: 'clear' } as never });
  // Unknown answers are dropped, not stored
  expect(validateReport({ ...base, bags: 'maybe', note: 'hi' }, NOW)).toEqual({ ok: true, report: { ...base, note: 'hi' } as never });
  expect(validateReport({ ...base, bags: 'yes', pointId: 'has space' }, NOW)).toEqual({ ok: false, error: 'pointId' });
});

test('place reports need a position in Taiwan and something about what they take', () => {
  const base = { kind: 'place', city: 'taichung', lat: 24.1477, lng: 120.6736, placeType: 'shop', locale: 'zh-TW', observed: '2026-11' };
  expect(validateReport(base, NOW)).toEqual({ ok: false, error: 'empty' });
  expect(validateReport({ ...base, accepts: ['battery'] }, NOW).ok).toBe(true);
  expect(validateReport({ ...base, accepts: ['battery'], lat: 0, lng: 0 }, NOW)).toEqual({ ok: false, error: 'location' });
  expect(validateReport({ ...base, accepts: ['battery'], placeType: 'cart' }, NOW)).toEqual({ ok: false, error: 'placeType' });
});

test('observed month: not in the future, not more than three years back', () => {
  const report = (observed: string) => validateReport({ kind: 'stop', city: 'taipei', pointId: 'x', mixed: 'yes', locale: 'ja', observed }, NOW);
  expect(report('2026-12').ok).toBe(true);
  expect(report('2027-01')).toEqual({ ok: false, error: 'observed' });
  expect(report('2023-11')).toEqual({ ok: false, error: 'observed' });
  expect(report('2026-13')).toEqual({ ok: false, error: 'observed' });
});

test('free text is trimmed, capped and stripped of control characters', () => {
  expect(cleanText('  a\u0000b\n\n\n\nc  ', 100)).toBe('a b\n\nc');
  expect(cleanText('路'.repeat(600), 500)).toHaveLength(500);
  expect(cleanText('   ', 10)).toBeUndefined();
});

test('age counts from the later of observed and last confirmed, in Taiwan months', () => {
  // 2026-11-30 16:30 UTC is already December in Taiwan
  expect(monthsSince('2026-11', new Date('2026-11-30T16:30:00Z'))).toBe(1);
  expect(reportAge({ observed: '2025-01', confirmedAt: '2026-10-02' }, NOW)).toBe(2);
});

test('cityAt picks the smallest city whose bounds contain the place', () => {
  expect(cityAt(25.0418, 121.5440)).toBe('taipei'); // inside New Taipei's bounds too
  expect(cityAt(22.6273, 120.3014)).toBe('kaohsiung');
  expect(cityAt(35.68, 139.76)).toBeNull();
});
