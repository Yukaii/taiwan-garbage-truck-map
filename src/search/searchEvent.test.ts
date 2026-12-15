import { describe, expect, test } from 'bun:test';
import { resultBucket, searchEventParams } from './searchEvent';

// Made-up addresses in the shapes people search for
const ADDRESSES = [
  '11449臺北市內湖區範例里範例街53號',
  '新北市新莊區範例路100巷2弄3號4樓',
  '太平區範例路三段346巷30弄15號',
  '範例路 116號',
  'No. 9, Ln. 99, Sec. 1, Example Rd., Da’an Dist.',
  '範例國小',
];

/** Every value the event would carry, as text */
const values = (params: Record<string, unknown>) => Object.values(params).filter(v => v !== undefined).map(String);

describe('searchEventParams', () => {
  test('never carries the search text or any part of an address', () => {
    for (const term of ADDRESSES) {
      const params = searchEventParams(term, { term, results: 3, broadened: true });
      expect(Object.keys(params)).not.toContain('search_term');
      for (const value of values(params)) {
        expect(term.includes(value) && value.length > 1 && !/^(text|district|city)$/.test(value)).toBe(false);
        expect(value).not.toMatch(/\d+[號巷弄樓]|範例/);
      }
      expect(params.search_scope).toBe('text');
      expect(params.search_district).toBeUndefined();
    }
  });

  test('names the district only when the whole query is a known one', () => {
    expect(searchEventParams('大安區', null)).toEqual({ search_scope: 'district', search_city: undefined, search_district: '大安區' });
    expect(searchEventParams('台中市 北屯區', null)).toEqual({ search_scope: 'district', search_city: 'taichung', search_district: '北屯區' });
    expect(searchEventParams('新北', null)).toEqual({ search_scope: 'city', search_city: 'new-taipei', search_district: undefined });
    expect(searchEventParams('大安區範例路', null).search_district).toBeUndefined();
  });

  test('reports results as a bucket and whether search broadened, for the term the summary describes', () => {
    const term = ADDRESSES[0]!;
    expect(searchEventParams(term, { term, results: 0, broadened: false })).toMatchObject({ search_results: '0', search_broadened: 0 });
    expect(searchEventParams(term, { term, results: 37, broadened: true })).toMatchObject({ search_results: '11-100', search_broadened: 1 });
    // A summary of an earlier term says nothing about this one
    expect(searchEventParams(term, { term: 'other', results: 5, broadened: false }).search_results).toBeUndefined();
  });

  test('result buckets', () => {
    expect([0, 1, 2, 10, 11, 100, 101, 30000].map(resultBucket)).toEqual(['0', '1', '2-10', '2-10', '11-100', '11-100', '100+', '100+']);
  });
});
