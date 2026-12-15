/**
 * Client for the community API (`community/`, a Cloudflare Worker at api.garbage.yukai.dev).
 * Requests name a city, a report ID or the report itself; never the visitor's position.
 */
import { cityRegistry, type City } from '../cities/cityRegistry';
import type { CommunityData, ReportInput } from './schema';

export const COMMUNITY_API: string = import.meta.env.VITE_COMMUNITY_API || 'https://api.garbage.yukai.dev';
/** Cloudflare's always-passing test key in development; reporting is off in a build without a key. */
export const TURNSTILE_SITE_KEY: string = import.meta.env.VITE_TURNSTILE_SITE_KEY || (import.meta.env.DEV ? '1x00000000000000000000AA' : '');
export const COMMUNITY_ENABLED = TURNSTILE_SITE_KEY !== '';

const EMPTY: CommunityData = { stops: [], places: [] };
// Once per city per session; a failure is forgotten so the next look tries again
const requests = new Map<City, Promise<CommunityData>>();

export function fetchCommunity(city: City): Promise<CommunityData> {
  let request = requests.get(city);
  if (!request) {
    request = fetch(`${COMMUNITY_API}/v1/community/${city}`)
      .then(res => (res.ok ? (res.json() as Promise<CommunityData>) : EMPTY))
      .then(data => ({ stops: Array.isArray(data.stops) ? data.stops : [], places: Array.isArray(data.places) ? data.places : [] }))
      .catch(() => {
        requests.delete(city);
        return EMPTY;
      });
    requests.set(city, request);
  }
  return request;
}

export type SubmitResult = 'ok' | 'rate_limited' | 'turnstile' | 'invalid' | 'failed';

export async function submitReport(report: ReportInput, turnstileToken: string): Promise<SubmitResult> {
  try {
    const res = await fetch(`${COMMUNITY_API}/v1/reports`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...report, turnstileToken }),
    });
    if (res.ok) return 'ok';
    if (res.status === 429) return 'rate_limited';
    if (res.status === 403) return 'turnstile';
    if (res.status === 400) return 'invalid';
    return 'failed';
  } catch {
    return 'failed';
  }
}

export async function sendVote(id: string, vote: 'confirm' | 'dispute'): Promise<boolean> {
  try {
    const res = await fetch(`${COMMUNITY_API}/v1/reports/${encodeURIComponent(id)}/vote`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ vote }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** The city a reported place belongs to: the smallest registered bounds containing it (Taipei sits inside New Taipei's). */
export function cityAt(lat: number, lng: number): City | null {
  let best: { city: City; area: number } | null = null;
  for (const city of cityRegistry.getCityIds()) {
    const b = cityRegistry.getCityBounds(city);
    if (lat < b.south || lat > b.north || lng < b.west || lng > b.east) continue;
    const area = (b.north - b.south) * (b.east - b.west);
    if (!best || area < best.area) best = { city, area };
  }
  return best?.city ?? null;
}
