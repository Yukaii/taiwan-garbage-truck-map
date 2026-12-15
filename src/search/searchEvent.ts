/**
 * What the `search` analytics event says about a search, without the search itself.
 *
 * People type their own address into the box, so the text never goes to analytics, not even
 * trimmed: stripping house numbers by pattern would still leave lanes, alleys and landmarks.
 * Instead the event says how well search worked and, only when the whole query is a place name
 * the app already knows (a city or district), which one.
 */
import type { AnalyticsParams } from '../utils/analytics';
import { parseQuery } from './query';

export interface SearchSummary {
  term: string;
  results: number;
  broadened: boolean;
}

/** Result counts in coarse buckets: enough to tell "nothing", "a few" and "too many" apart. */
export function resultBucket(results: number): string {
  if (results <= 0) return '0';
  if (results === 1) return '1';
  if (results <= 10) return '2-10';
  if (results <= 100) return '11-100';
  return '100+';
}

export function searchEventParams(term: string, summary: SearchSummary | null): AnalyticsParams {
  const parsed = parseQuery(term);
  // Only a city and/or district, nothing after it: "台中市", "大安區", "新北市板橋區"
  const placeOnly = parsed.tokens.length === 0 && (parsed.city !== undefined || parsed.district !== undefined);
  const params: AnalyticsParams = {
    search_scope: placeOnly ? (parsed.district ? 'district' : 'city') : 'text',
    // A city is one of eleven, whatever else was typed; a district only when it's the whole query
    search_city: parsed.city,
    search_district: placeOnly ? parsed.district : undefined,
  };
  if (summary?.term === term) {
    params.search_results = resultBucket(summary.results);
    params.search_broadened = summary.broadened ? 1 : 0;
  }
  return params;
}
