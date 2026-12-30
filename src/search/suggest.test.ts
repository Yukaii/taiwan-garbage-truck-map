import { describe, expect, test } from 'bun:test';
import type { UnifiedTrashCollectionPoint } from '../types';
import { parseQuery } from './query';
import { buildSuggestions, distanceMeters, nearestFirst, roadOf, soonestFirst, suggestionWords } from './suggest';

let seq = 0;
const stop = (fields: Partial<UnifiedTrashCollectionPoint>): UnifiedTrashCollectionPoint => ({
  id: `p${seq++}`,
  city: '新北市',
  district: '新莊區',
  village: '建福里',
  location: '建福路50巷口',
  route: '建福-2',
  arrivalTime: '1900',
  departureTime: '1905',
  longitude: '121.45',
  latitude: '25.03',
  source: 'new-taipei',
  ...fields,
});

describe('roadOf', () => {
  test('finds the road after a city, district or village prefix', () => {
    expect(roadOf('臺北市信義區大道路96巷口與福德街84巷交叉口')).toEqual({ road: '大道路', lane: '大道路96巷' });
    expect(roadOf('後協里公園路')).toEqual({ road: '公園路', lane: null });
    expect(roadOf('忠孝東路四段 216巷口')).toEqual({ road: '忠孝東路4段', lane: '忠孝東路4段216巷' });
    expect(roadOf('建福路與中平路口')).toEqual({ road: '建福路', lane: null });
  });

  test('null when there is no road', () => {
    expect(roadOf('復興公園前')).toBeNull();
  });
});

describe('buildSuggestions', () => {
  const matches = [
    stop({ location: '建福路50巷口' }),
    stop({ location: '建福路88號前' }),
    stop({ location: '建福路與中平路口', village: '中平里' }),
    stop({ location: '中平路2號', village: '建福里', route: '新莊-7' }),
  ];

  test('roads, villages and routes the words point at, biggest first', () => {
    expect(buildSuggestions(matches, ['建福'], '新莊區建福')).toEqual([
      { kind: 'road', city: 'new-taipei', label: '建福路', district: '新莊區', count: 3, query: '新莊區 建福路' },
      { kind: 'road', city: 'new-taipei', label: '建福路50巷', district: '新莊區', count: 1, query: '新莊區 建福路50巷' },
      { kind: 'village', city: 'new-taipei', label: '建福里', district: '新莊區', count: 3, query: '新莊區 建福里' },
      { kind: 'route', city: 'new-taipei', label: '建福-2', district: '新莊區', count: 3, query: '建福-2' },
    ]);
  });

  test('a district alone lists its busiest roads', () => {
    const roads = buildSuggestions(matches, [], '新莊區').map(s => s.label);
    expect(roads).toEqual(['建福路', '中平路', '建福路50巷']);
  });

  test('what was typed is left out, and its lanes offered instead', () => {
    expect(buildSuggestions(matches, ['建福路'], '新莊區建福路').map(s => s.label)).toEqual(['建福路50巷']);
  });

  test('districts the words name, when the matches span more than one', () => {
    const beitou = [
      stop({ district: '北投區', village: '', location: '中和街', route: '' }),
      stop({ district: '北投區', village: '', location: '中和街', route: '' }),
      stop({ district: '淡水區', village: '北投里', location: '水源街', route: '' }),
    ];
    expect(buildSuggestions(beitou, ['北投'], '北投')).toEqual([
      { kind: 'district', city: 'new-taipei', label: '北投區', district: '北投區', count: 2, query: '北投區' },
      { kind: 'village', city: 'new-taipei', label: '北投里', district: '淡水區', count: 1, query: '淡水區 北投里' },
    ]);
    expect(buildSuggestions(beitou.slice(0, 2), ['北投'], '北投').map(s => s.kind)).not.toContain('district');
  });

  test('suggestionWords: the parsed words even when the whole query matched as typed', () => {
    expect(suggestionWords(parseQuery('新莊區建福'), '新莊區建福')).toEqual(['建福', '新莊區建福']);
    expect(suggestionWords(parseQuery('岡山區'), '岡山區')).toEqual([]);
  });
});

describe('ordering', () => {
  const clock = { minutes: 19 * 60, weekday: 1, date: '2026-11-16' };

  test('soonest first: collecting now, then by arrival, then passed and days off', () => {
    const points = [
      stop({ id: 'later', arrivalTime: '2030', departureTime: '2035' }),
      stop({ id: 'passed', arrivalTime: '1700', departureTime: '1705' }),
      stop({ id: 'off', arrivalTime: '1830', departureTime: '1835', schedule: { garbage: [3] } }),
      stop({ id: 'now', arrivalTime: '1858', departureTime: '1905' }),
      stop({ id: 'next', arrivalTime: '1930', departureTime: '1935' }),
    ];
    expect(soonestFirst(points, clock).map(p => p.id)).toEqual(['now', 'next', 'later', 'passed', 'off']);
  });

  test('nearest first with distances', () => {
    const origin = { lng: 121.45, lat: 25.03 };
    const sorted = nearestFirst([stop({ id: 'far', latitude: '25.04' }), stop({ id: 'near', latitude: '25.031' })], origin);
    expect(sorted.map(s => s.point.id)).toEqual(['near', 'far']);
    expect(Math.round(sorted[0]!.meters)).toBe(111);
    expect(Math.round(distanceMeters(origin, { lng: 121.46, lat: 25.03 }))).toBe(1008);
  });
});
