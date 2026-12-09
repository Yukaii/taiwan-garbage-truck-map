import { CityDataAdapter } from './BaseAdapter';
import { stablePointId } from '../pointId';
import { parseCompactDays } from '../schedule';
import type { CollectionSchedule, UnifiedTrashCollectionPoint, YilanTrashCollectionPoint } from '../../types';

function buildYilanSchedule(point: YilanTrashCollectionPoint): CollectionSchedule | undefined {
  const garbage = parseCompactDays(point.garbageDays);
  const recycling = parseCompactDays(point.recyclingDays);
  const schedule: CollectionSchedule = {
    ...(garbage.length ? { garbage } : {}),
    ...(recycling.length ? { recycling } : {}),
  };
  return Object.keys(schedule).length > 0 ? schedule : undefined;
}

/**
 * Adapter for Yilan County (宜蘭縣) trash collection data
 *
 * Data Source: 宜蘭縣政府環境保護局 宜蘭垃圾車APP清運點 (data.gov.tw 128901, opendata.ilepb.gov.tw)
 * - Static pre-fetched JSON file refreshed weekly (scripts/data/yilan.ts)
 * - All 12 townships, native WGS84 coordinates; a stop that runs at another time on Sundays is
 *   two records (BaseAdapter tells their IDs apart by arrival time)
 */
export class YilanAdapter extends CityDataAdapter<YilanTrashCollectionPoint> {
  readonly cityId = 'yilan';
  readonly displayName = '宜蘭縣';
  readonly dataUrl = '/yilan-trash-collection-points.json';
  readonly dataType = 'static' as const;

  // Taiwan TopoJSON (counties.json, 宜蘭縣) for south/west; north and east are trimmed to the
  // mainland and Guishan Island, since the county's outlying islets would reach past Keelung
  readonly bounds = {
    north: 25.02,
    south: 24.312600014427428,
    east: 121.97,
    west: 121.31758607941296,
  };

  async fetchRawData(): Promise<YilanTrashCollectionPoint[]> {
    return this.fetchJson<YilanTrashCollectionPoint[]>(this.dataUrl);
  }

  mapToUnified(point: YilanTrashCollectionPoint): UnifiedTrashCollectionPoint {
    return {
      // Stop order (站序) shifts when stops are added, so identity uses route + location
      id: stablePointId('yilan', point.route, point.location),
      sequence: point.seq || undefined,
      city: this.displayName,
      district: point.district,
      village: '',
      location: point.location,
      route: point.route,
      carSeq: point.car || point.route,
      arrivalTime: point.arrivalTime,
      departureTime: point.departureTime,
      longitude: point.longitude,
      latitude: point.latitude,
      source: 'yilan',
      schedule: buildYilanSchedule(point),
    };
  }
}
