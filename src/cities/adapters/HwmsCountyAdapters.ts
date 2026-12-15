import { HwmsCityAdapter } from './HwmsAdapter';
import type { CityBounds } from './BaseAdapter';
import type { HwmsCityId } from '../../types';

/**
 * Counties with no garbage-truck dataset of their own: routes, times and weekdays from the
 * Ministry of Environment's national route portal (hwms.moenv.gov.tw), positions from TGOS batch
 * geocoding of the stop addresses (scripts/geocoding/prepare-hwms-batch.ts). Stops whose address
 * TGOS couldn't place are left out. Changhua and Yunlin, the first two, have their own files.
 *
 * Bounds: Taiwan TopoJSON (counties.json) padded by 0.01°, the county's islands included.
 */
function hwmsCounty(cityId: HwmsCityId, displayName: string, bounds: CityBounds) {
  return class extends HwmsCityAdapter {
    readonly cityId = cityId;
    readonly displayName = displayName;
    readonly dataUrl = `/${cityId}-trash-collection-points.json`;
    readonly bounds = bounds;
  };
}

export const HsinchuCountyAdapter = hwmsCounty('hsinchu-county', '新竹縣', { north: 24.956, south: 24.4173, east: 121.4222, west: 120.9152 });
export const MiaoliAdapter = hwmsCounty('miaoli', '苗栗縣', { north: 24.7507, south: 24.279, east: 121.2716, west: 120.6119 });
export const NantouAdapter = hwmsCounty('nantou', '南投縣', { north: 24.2556, south: 23.4254, east: 121.3597, west: 120.6088 });
export const ChiayiCityAdapter = hwmsCounty('chiayi-city', '嘉義市', { north: 23.5282, south: 23.4296, east: 120.5192, west: 120.3835 });
export const ChiayiCountyAdapter = hwmsCounty('chiayi-county', '嘉義縣', { north: 23.6451, south: 23.2053, east: 120.9675, west: 120.1081 });
export const PingtungAdapter = hwmsCounty('pingtung', '屏東縣', { north: 22.8952, south: 21.8856, east: 120.9138, west: 120.3436 });
export const HualienAdapter = hwmsCounty('hualien', '花蓮縣', { north: 24.3806, south: 23.0911, east: 121.7841, west: 120.9771 });
export const TaitungAdapter = hwmsCounty('taitung', '台東縣', { north: 23.4535, south: 21.9329, east: 121.6249, west: 120.7294 });
export const PenghuAdapter = hwmsCounty('penghu', '澎湖縣', { north: 23.766, south: 23.1835, east: 119.7039, west: 119.3047 });
export const KinmenAdapter = hwmsCounty('kinmen', '金門縣', { north: 25.0096, south: 24.3759, east: 119.4684, west: 118.2046 });
export const LienchiangAdapter = hwmsCounty('lienchiang', '連江縣', { north: 26.393, south: 25.9413, east: 120.5149, west: 119.9008 });

export const HWMS_COUNTY_ADAPTERS = [
  HsinchuCountyAdapter,
  MiaoliAdapter,
  NantouAdapter,
  ChiayiCityAdapter,
  ChiayiCountyAdapter,
  PingtungAdapter,
  HualienAdapter,
  TaitungAdapter,
  PenghuAdapter,
  KinmenAdapter,
  LienchiangAdapter,
];
