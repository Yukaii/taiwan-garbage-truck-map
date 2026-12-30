import { DROPOFF_URL, dropoffStatus, formatOpeningHours, parseDropoffSites, type DropoffItem, type DropoffKind, type DropoffSite } from '../../src/utils/dropoff';
import { taipeiClock, type TaipeiClock } from '../../src/utils/taipeiTime';
import { BIN_COVERAGE } from './bins';
import { mapLink } from './links';
import { circleIntersectsBounds, haversineMeters } from './query';

const DATA_BASE_URL = process.env.DATA_BASE_URL ?? 'https://garbage.yukai.dev';
const CACHE_TTL_MS = 60 * 60 * 1000;

let cache: { expires: number; sites: Promise<DropoffSite[]> } | undefined;

/** The published drop-off file (refreshed weekly), cached for an hour per warm instance. */
export function loadDropoffSites(fetchImpl: typeof fetch = fetch): Promise<DropoffSite[]> {
  if (cache && cache.expires > Date.now()) return cache.sites;
  const sites = fetchImpl(`${DATA_BASE_URL}${DROPOFF_URL}`, { signal: AbortSignal.timeout(15_000) }).then(async res => {
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${DROPOFF_URL}`);
    const rows = await res.json();
    if (!Array.isArray(rows)) throw new Error(`${DROPOFF_URL} is not an array`);
    return parseDropoffSites(rows);
  });
  const entry = { expires: Date.now() + CACHE_TTL_MS, sites };
  cache = entry;
  sites.catch(() => {
    if (cache === entry) cache = undefined;
  });
  return sites;
}

export function resetDropoffCacheForTests(): void {
  cache = undefined;
}

/** Same coverage as the bins: Taipei City only. */
export function inDropoffCoverage(lat: number, lng: number, radiusMeters = 0): boolean {
  return circleIntersectsBounds(lat, lng, radiusMeters, BIN_COVERAGE);
}

export interface DropoffDto {
  kind: DropoffKind;
  district: string;
  name: string;
  address: string;
  phone?: string;
  latitude: number;
  longitude: number;
  distanceMeters: number;
  accepts: DropoffItem[];
  /** Weekly hours in Chinese ("每天 06:00–23:00"); empty when only the note has them. */
  hours: string;
  /** Open at the time of the request (Asia/Taipei); absent when the hours couldn't be read. */
  openNow?: boolean;
  /** "HH:MM" today when open; otherwise the next opening as an ISO weekday and "HH:MM". */
  closesAt?: string;
  opensAt?: { weekday: number; time: string };
  /** The Environmental Protection Department's note, verbatim: exceptions live here. */
  note: string;
  mapUrl: string;
}

const hhmm = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

export function findNearbyDropoff(
  sites: DropoffSite[],
  lat: number,
  lng: number,
  { radiusMeters, limit, accepts, openNow, clock = taipeiClock() }: { radiusMeters: number; limit: number; accepts?: DropoffItem; openNow?: boolean; clock?: Pick<TaipeiClock, 'weekday' | 'minutes'> },
): DropoffDto[] {
  return sites
    .filter(site => !accepts || site.accepts.includes(accepts))
    .map(site => ({ site, d: haversineMeters(lat, lng, site.lat, site.lng), status: dropoffStatus(site, clock) }))
    .filter(({ d, status }) => d <= radiusMeters && (!openNow || status?.open === true))
    .sort((a, b) => a.d - b.d)
    .slice(0, limit)
    .map(({ site, d, status }) => ({
      kind: site.kind,
      district: site.district,
      name: site.name,
      address: site.address,
      ...(site.phone ? { phone: site.phone } : {}),
      latitude: site.lat,
      longitude: site.lng,
      distanceMeters: Math.round(d),
      accepts: site.accepts,
      hours: formatOpeningHours(site.hours),
      ...(status ? { openNow: status.open } : {}),
      ...(status?.open ? { closesAt: hhmm(status.closesAt) } : {}),
      ...(status && !status.open && status.opensAt ? { opensAt: { weekday: status.opensAt.weekday, time: hhmm(status.opensAt.minutes) } } : {}),
      note: site.note,
      mapUrl: mapLink('find_dropoff_sites', { lat: site.lat.toFixed(6), lng: site.lng.toFixed(6), zoom: '17', dropoff: '1' }),
    }));
}
