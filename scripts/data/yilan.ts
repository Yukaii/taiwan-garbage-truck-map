/**
 * Fetcher and normalizer for Yilan County's collection points (宜蘭垃圾車APP清運點):
 * https://data.gov.tw/dataset/128901 (宜蘭縣政府環境保護局)
 *
 * One row per stop per weekday (`星期` 1–7, ISO), with WGS84 coordinates, the truck's plate and
 * the township's 清潔隊. A stop can run at another time on Sundays, so rows are grouped by route,
 * stop and time, each group becoming one record with its weekdays.
 *
 * Yilan collects garbage and recycling together on the same run (the Ministry of Environment's
 * hwms.moenv.gov.tw lists identical days for both), so recyclingDays mirrors garbageDays.
 */

import type { YilanTrashCollectionPoint } from '../../src/types';
import { fetchJson } from './http';
import { addMinutesHHMM, disambiguateRouteName, normalizeHwmsTime } from './hwms';

export const YILAN_API = 'https://opendata.ilepb.gov.tw/ILEPB04004?media=file';

export interface YilanRawRow {
  星期: string;
  鄉鎮市: string;
  站序: string;
  表定時間: string;
  車號?: string;
  路線名稱: string;
  清運點名稱: string;
  緯度: string;
  經度: string;
}

/** 「宜蘭市清潔隊」 → 「宜蘭市」 */
export const yilanTownship = (team: string) => team.trim().replace(/清潔隊$/, '');

export function normalizeYilanRows(rows: YilanRawRow[]): {
  records: YilanTrashCollectionPoint[];
  routeCount: number;
  districtCount: number;
  skippedCount: number;
} {
  const groups = new Map<string, Omit<YilanTrashCollectionPoint, 'garbageDays' | 'recyclingDays'> & { days: Set<string> }>();
  let skippedCount = 0;

  for (const row of rows) {
    const district = yilanTownship(row.鄉鎮市 ?? '');
    const rawRoute = (row.路線名稱 ?? '').trim();
    const location = (row.清運點名稱 ?? '').trim();
    const arrivalTime = normalizeHwmsTime(row.表定時間 ?? '');
    const weekday = String(row.星期 ?? '').trim();
    const lat = Number(row.緯度);
    const lng = Number(row.經度);
    if (!district || !rawRoute || !location || !arrivalTime || !/^[1-7]$/.test(weekday) || !Number.isFinite(lat) || !Number.isFinite(lng) || lat === 0 || lng === 0) {
      skippedCount++;
      continue;
    }

    // 「路線1」 exists in both 五結鄉 and 礁溪鄉
    const route = disambiguateRouteName(district, rawRoute);
    const seq = Number(row.站序) || 0;
    const key = [route, seq, location, arrivalTime].join('|');
    const existing = groups.get(key);
    if (existing) {
      existing.days.add(weekday);
      continue;
    }
    groups.set(key, {
      district,
      route,
      car: (row.車號 ?? '').trim() || undefined,
      seq,
      location,
      arrivalTime,
      departureTime: addMinutesHHMM(arrivalTime, 5),
      longitude: String(lng),
      latitude: String(lat),
      days: new Set([weekday]),
    });
  }

  const records: YilanTrashCollectionPoint[] = [...groups.values()].map(({ days, car, ...record }) => {
    const garbageDays = [...days].sort().join('');
    return { ...record, ...(car ? { car } : {}), garbageDays, recyclingDays: garbageDays };
  });
  records.sort(
    (a, b) =>
      a.district.localeCompare(b.district) ||
      a.route.localeCompare(b.route, undefined, { numeric: true }) ||
      a.seq - b.seq ||
      a.arrivalTime.localeCompare(b.arrivalTime),
  );
  return {
    records,
    routeCount: new Set(records.map(r => r.route)).size,
    districtCount: new Set(records.map(r => r.district)).size,
    skippedCount,
  };
}

export async function fetchYilanStops() {
  const rows = await fetchJson<YilanRawRow[]>(YILAN_API);
  if (!Array.isArray(rows)) throw new Error('Yilan: response is not an array');
  return normalizeYilanRows(rows);
}
