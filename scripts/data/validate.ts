import type { CityBounds } from '../../src/cities/adapters/BaseAdapter';
import type { RecordView } from './sources';

// Includes Penghu, Kinmen and Matsu. Registered city bounds narrow this further.
export const TAIWAN_BOUNDS = { south: 21.8, north: 26.5, west: 118.1, east: 122.1 };

const within = (r: RecordView, box: CityBounds) =>
  r.lat >= box.south && r.lat <= box.north && r.lng >= box.west && r.lng <= box.east;

export interface ValidationInput {
  records: RecordView[];
  minRecords: number;
  previousCount?: number;
  /** Fraction of the previous count a refresh may lose before it is rejected. */
  maxShrink?: number;
  /** Check that records carry an HHMM time (false for datasets without times). */
  checkTimes?: boolean;
  /**
   * The city's registered map bounds. The app and the MCP only load a city whose bounds meet the
   * viewport or search circle, so a stop outside them never shows up there.
   */
  bounds?: CityBounds;
}

/**
 * Reject a refresh that looks broken rather than publish it: an outage page,
 * a truncated download, or a schema change all show up as one of these.
 * Returns a list of problems; empty means OK.
 */
export function validateRecords({ records, minRecords, previousCount, maxShrink = 0.2, checkTimes = true, bounds }: ValidationInput): string[] {
  const problems: string[] = [];
  const n = records.length;

  if (n < minRecords) problems.push(`only ${n} records (expected at least ${minRecords})`);
  if (previousCount && n < previousCount * (1 - maxShrink)) {
    const pct = Math.round((1 - n / previousCount) * 100);
    problems.push(`${n} records is ${pct}% fewer than the published ${previousCount} (limit ${Math.round(maxShrink * 100)}%)`);
  }
  if (n === 0) return problems;

  const share = (count: number) => count / n;
  const badCoords = records.filter(r => !within(r, TAIWAN_BOUNDS)).length;
  if (share(badCoords) > 0.02) problems.push(`${badCoords} records have missing or out-of-Taiwan coordinates`);

  if (bounds) {
    const inTaiwan = n - badCoords;
    const outside = records.filter(r => within(r, TAIWAN_BOUNDS) && !within(r, bounds)).length;
    // A stray geocode or two is tolerated; a whole district outside means the bounds are wrong.
    if (inTaiwan > 0 && outside / inTaiwan > 0.002) {
      problems.push(`${outside} records lie outside the city's map bounds; widen \`bounds\` in its adapter`);
    }
  }

  const badTimes = checkTimes ? records.filter(r => !/^([01]?\d|2[0-4])[0-5]\d$/.test(r.time)).length : 0;
  if (share(badTimes) > 0.02) problems.push(`${badTimes} records have no valid HHMM time`);

  const noName = records.filter(r => !r.name.trim()).length;
  if (share(noName) > 0.02) problems.push(`${noName} records have no stop name`);

  return problems;
}
