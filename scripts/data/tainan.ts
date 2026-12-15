/**
 * Fetcher and normalizer for Tainan City's collection points (臺南市垃圾清運點資料):
 * https://data.tainan.gov.tw/DataSet/Detail/57aaa860-bb03-43c2-a797-73971d6cc73d
 *
 * One request returns every stop (~14,000) in 36 of the 37 districts (龍崎區 isn't in the data),
 * with WGS84 coordinates, an HH:MM time, and garbage/recycling weekdays as 「一、二、四、六」.
 * The rows sit inside `{ data: [...] }`; the portal's field list says `WORDDAY`, the API sends `WORKDAY`.
 */

import type { TainanTrashCollectionPoint } from '../../src/types';
import { fetchJson } from './http';
import { addMinutesHHMM, normalizeHwmsTime, parseHwmsWeekdays } from './hwms';

export const TAINAN_API = 'https://soa.tainan.gov.tw/Api/Service/Get/84df8cd6-8741-41ed-919c-5105a28ecd6d';
// soa.tainan.gov.tw only answers Taiwan networks, so CI downloads it on the Taiwan runner and
// points this at the file (file://...), like Kaohsiung and Taichung.
const tainanUrl = () => process.env.TAINAN_SOURCE_URL || TAINAN_API;

export interface TainanRawPoint {
  AREA: string;
  ROUTEID: string | number;
  ROUTEORDER: number | string;
  VILLAGE?: string;
  POINTNAME: string;
  TIME: string;
  LONGITUDE: number | string;
  LATITUDE: number | string;
  WORKDAY?: string;
  /** Weekdays, or 「無清運」 when the stop has no recycling run */
  RECYCLEDAY?: string;
}

/** Route numbers are unique citywide; the name carries the district so the route list reads well. */
export const tainanRouteName = (district: string, routeId: string) => `${district} ${routeId}號路線`;

export function normalizeTainanPoints(rawPoints: TainanRawPoint[]): {
  records: TainanTrashCollectionPoint[];
  routeCount: number;
  districtCount: number;
  skippedCount: number;
} {
  const records: TainanTrashCollectionPoint[] = [];
  const routes = new Set<string>();
  const districts = new Set<string>();
  let skippedCount = 0;

  for (const point of rawPoints) {
    const district = (point.AREA ?? '').trim();
    const routeId = String(point.ROUTEID ?? '').trim();
    const location = (point.POINTNAME ?? '').trim();
    const arrivalTime = normalizeHwmsTime(point.TIME ?? '');
    const lat = Number(point.LATITUDE);
    const lng = Number(point.LONGITUDE);
    if (!district || !routeId || !location || !arrivalTime || !Number.isFinite(lat) || !Number.isFinite(lng) || lat === 0 || lng === 0) {
      skippedCount++;
      continue;
    }

    // parseHwmsWeekdays ignores anything that isn't a weekday, so 「無清運」 gives ''
    const garbageDays = parseHwmsWeekdays(point.WORKDAY ?? '');
    const recyclingDays = parseHwmsWeekdays(point.RECYCLEDAY ?? '');
    routes.add(routeId);
    districts.add(district);
    records.push({
      district,
      village: (point.VILLAGE ?? '').trim(),
      routeId,
      route: tainanRouteName(district, routeId),
      seq: Number(point.ROUTEORDER) || 0,
      location,
      arrivalTime,
      departureTime: addMinutesHHMM(arrivalTime, 5),
      longitude: String(lng),
      latitude: String(lat),
      ...(garbageDays ? { garbageDays } : {}),
      ...(recyclingDays ? { recyclingDays } : {}),
    });
  }

  // Deterministic ordering keeps data-branch diffs minimal across weekly refreshes
  records.sort(
    (a, b) =>
      a.routeId.localeCompare(b.routeId, undefined, { numeric: true }) ||
      a.seq - b.seq ||
      a.location.localeCompare(b.location),
  );
  return { records, routeCount: routes.size, districtCount: districts.size, skippedCount };
}

export async function fetchTainanStops() {
  const response = await fetchJson<{ data?: TainanRawPoint[] }>(tainanUrl());
  if (!Array.isArray(response.data)) throw new Error('Tainan: response has no data array');
  return normalizeTainanPoints(response.data);
}
