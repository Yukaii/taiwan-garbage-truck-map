import { expect, test } from 'bun:test';
import { groupPointsIntoRoutes, truckSegment, truckStop } from './api';
import type { UnifiedTrashCollectionPoint } from './types';

const stop = (arrivalTime: string, departureTime: string) => ({ arrivalTime, departureTime }) as UnifiedTrashCollectionPoint;
const route = [stop('1630', '1640'), stop('1641', '1651'), stop('2030', '2045')];
const at = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(2));

test('truckStop before the first arrival heads to the first stop', () => {
  expect(truckStop(route, at('1600'))).toEqual({ index: 0, atStop: false, status: 'before' });
});

test('truckStop at a stop, inclusive of arrival and departure minutes', () => {
  expect(truckStop(route, at('1630'))).toEqual({ index: 0, atStop: true, status: 'active' });
  expect(truckStop(route, at('1640'))).toEqual({ index: 0, atStop: true, status: 'active' });
});

test('truckStop between stops heads to the next one, even across a long break', () => {
  expect(truckStop(route, at('1700'))).toEqual({ index: 2, atStop: false, status: 'active' });
});

test('truckStop after the last departure is done', () => {
  expect(truckStop(route, at('2100'))).toEqual({ index: 2, atStop: false, status: 'after' });
  expect(truckStop([], at('2100'))).toBeNull();
});

test('truckSegment is only set while driving between stops', () => {
  expect(truckSegment(route, at('1635'))).toBeNull();
  expect(truckSegment(route, at('1640') + 0.5)).toEqual({ from: 0, to: 1, ratio: 0.5 });
  // 16:51 → 20:30 is 219 minutes; halfway is 18:40:30
  expect(truckSegment(route, at('1840') + 0.5)).toEqual({ from: 1, to: 2, ratio: 0.5 });
  expect(truckSegment(route, at('2100'))).toBeNull();
});

test('groupPointsIntoRoutes keeps New Taipei trucks that share a route name apart', () => {
  const ntpc = (id: string, district: string, vehicleKey: string, sequence: number) =>
    ({ id, source: 'new-taipei', route: '路線3下午', district, vehicleKey, sequence, arrivalTime: '1700' }) as UnifiedTrashCollectionPoint;
  const routes = groupPointsIntoRoutes([ntpc('a', '蘆洲區', '247005', 2), ntpc('b', '中和區', '235003', 1), ntpc('c', '蘆洲區', '247005', 1)]);
  expect([...routes.values()].map(stops => stops.map(s => s.id))).toEqual([['c', 'a'], ['b']]);
});

test('groupPointsIntoRoutes keeps one route across districts when it is one truck', () => {
  const hsinchu = (id: string, district: string) =>
    ({ id, source: 'hsinchu', route: '2-20關東', district, arrivalTime: '1700' }) as UnifiedTrashCollectionPoint;
  expect(groupPointsIntoRoutes([hsinchu('a', '東區'), hsinchu('b', '北區')]).size).toBe(1);
});
