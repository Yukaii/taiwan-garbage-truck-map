import { CityDataAdapter } from './BaseAdapter';
import { stablePointId } from '../pointId';
import { parseCompactDays } from '../schedule';
import type { CollectionSchedule, TainanTrashCollectionPoint, UnifiedTrashCollectionPoint } from '../../types';

function buildTainanSchedule(point: TainanTrashCollectionPoint): CollectionSchedule | undefined {
  const garbage = point.garbageDays ? parseCompactDays(point.garbageDays) : undefined;
  const recycling = point.recyclingDays ? parseCompactDays(point.recyclingDays) : undefined;
  const schedule: CollectionSchedule = {
    ...(garbage?.length ? { garbage } : {}),
    ...(recycling?.length ? { recycling } : {}),
  };
  return Object.keys(schedule).length > 0 ? schedule : undefined;
}

/**
 * Adapter for Tainan City (台南市) trash collection data
 *
 * Data Source: 臺南市政府環境保護局 臺南市垃圾清運點資料 (data.tainan.gov.tw, soa.tainan.gov.tw API)
 * - Static pre-fetched JSON file refreshed weekly (scripts/data/tainan.ts)
 * - 36 of 37 districts (龍崎區 isn't in the data), native WGS84 coordinates, per-stop weekdays
 */
export class TainanAdapter extends CityDataAdapter<TainanTrashCollectionPoint> {
  readonly cityId = 'tainan';
  readonly displayName = '台南市';
  readonly dataUrl = '/tainan-trash-collection-points.json';
  readonly dataType = 'static' as const;

  // Boundaries extracted from Taiwan TopoJSON (counties.json, 臺南市)
  readonly bounds = {
    north: 23.41341326594939,
    south: 22.88933976196659,
    east: 120.65623397583025,
    west: 120.02788104596046,
  };

  async fetchRawData(): Promise<TainanTrashCollectionPoint[]> {
    return this.fetchJson<TainanTrashCollectionPoint[]>(this.dataUrl);
  }

  mapToUnified(point: TainanTrashCollectionPoint): UnifiedTrashCollectionPoint {
    return {
      // Route numbers are stable; ROUTEORDER shifts when stops are added, so it isn't part of the ID
      id: stablePointId('tainan', point.routeId, point.location),
      sequence: point.seq || undefined,
      city: this.displayName,
      district: point.district,
      village: point.village,
      location: point.location,
      route: point.route,
      carSeq: point.route,
      arrivalTime: point.arrivalTime,
      departureTime: point.departureTime,
      longitude: point.longitude,
      latitude: point.latitude,
      source: 'tainan',
      schedule: buildTainanSchedule(point),
    };
  }
}
