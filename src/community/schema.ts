/**
 * Community reports: what visitors add that the open data lacks. Shared by the app and the
 * community API (`community/`, a Cloudflare Worker), so it must stay dependency-free.
 *
 * Two kinds:
 * - `stop`: details about an existing collection stop (keyed by its stable point ID): whether paper
 *   and containers can go together, whether recyclables may be handed over in a bag, and a note.
 * - `place`: a fixed place that takes recycling and isn't in the government data (a recycling
 *   business, a community station open to the public, a shop that takes some items back). Never an
 *   individual's daily whereabouts, such as a cart collector.
 *
 * Everything is reviewed by hand before it is published. Every report carries the month it was
 * observed; the public feed drops reports nobody has confirmed for STALE_MONTHS.
 */

/** Must match `cityRegistry` (a test checks); duplicated so the worker doesn't import the adapters. */
export const COMMUNITY_CITIES = [
  'taipei',
  'new-taipei',
  'keelung',
  'taoyuan',
  'hsinchu',
  'taichung',
  'tainan',
  'kaohsiung',
  'yilan',
  'changhua',
  'yunlin',
  'hsinchu-county',
  'miaoli',
  'nantou',
  'chiayi-city',
  'chiayi-county',
  'pingtung',
  'hualien',
  'taitung',
  'penghu',
  'kinmen',
  'lienchiang',
] as const;
export type CommunityCity = (typeof COMMUNITY_CITIES)[number];

export type ReportKind = 'stop' | 'place';
/** Can paper and containers go to the recycling truck together? */
export const MIXED_OPTIONS = ['yes', 'no'] as const;
export type MixedOption = (typeof MIXED_OPTIONS)[number];
/** Can recyclables be handed over in a plastic bag? */
export const BAG_OPTIONS = ['yes', 'clear', 'no'] as const;
export type BagOption = (typeof BAG_OPTIONS)[number];
export const PLACE_TYPES = ['business', 'community', 'shop', 'other'] as const;
export type PlaceType = (typeof PLACE_TYPES)[number];
export const ACCEPT_ITEMS = ['paper', 'plastic', 'metal', 'glass', 'battery', 'electronics', 'clothes', 'cooking_oil'] as const;
export type AcceptItem = (typeof ACCEPT_ITEMS)[number];

export const LIMITS = { note: 500, name: 80, address: 120, hours: 80, stopLabel: 160, pointId: 80 } as const;
/** Months since a report was observed or last confirmed after which the public feed drops it. */
export const STALE_MONTHS = 18;
/** Months after which the app shows a report faded, with a nudge to confirm it. */
export const AGING_MONTHS = 6;
/** "No longer true" votes that take a report off the map and back to the review queue. */
export const DISPUTE_LIMIT = 3;

/** Roughly Taiwan's main island and nearby islands: a guard against swapped or garbage coordinates. */
const TAIWAN = { south: 21.8, north: 26.5, west: 118, east: 122.2 };

export interface ReportInput {
  kind: ReportKind;
  city: CommunityCity;
  /** Report language (the app's locale when it was written), for the translate button */
  locale: string;
  /** YYYY-MM */
  observed: string;
  note?: string;
  // kind: stop
  pointId?: string;
  /** The stop's address and route as the app showed them, so a reviewer can find it */
  stopLabel?: string;
  mixed?: MixedOption;
  bags?: BagOption;
  // kind: place
  lat?: number;
  lng?: number;
  name?: string;
  address?: string;
  placeType?: PlaceType;
  hours?: string;
  accepts?: AcceptItem[];
}

interface Published {
  id: string;
  locale: string;
  observed: string;
  note?: string;
  /** YYYY-MM-DD: when it was approved, or last confirmed by a visitor */
  confirmedAt: string;
  confirms: number;
}
export interface CommunityStopNote extends Published {
  pointId: string;
  mixed?: MixedOption;
  bags?: BagOption;
}
export interface CommunityPlace extends Published {
  lat: number;
  lng: number;
  name?: string;
  address?: string;
  placeType: PlaceType;
  hours?: string;
  accepts: AcceptItem[];
}
export interface CommunityData {
  stops: CommunityStopNote[];
  places: CommunityPlace[];
}

export type Validation = { ok: true; report: ReportInput } | { ok: false; error: string };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const oneOf = <T extends string>(options: readonly T[], value: unknown): value is T => typeof value === 'string' && (options as readonly string[]).includes(value);

/** Trims, drops control characters (keeps newlines) and collapses runs of blank lines. */
export function cleanText(value: unknown, max: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const text = value
    // biome-ignore lint/suspicious/noControlCharactersInRegex: stripping them is the point
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text ? text.slice(0, max) : undefined;
}

/** Year and month in Taiwan time (UTC+8), as YYYY-MM. */
export function taipeiMonth(now: Date): string {
  return new Date(now.getTime() + 8 * 3600_000).toISOString().slice(0, 7);
}

function monthIndex(month: string): number {
  const [year, mm] = month.split('-').map(Number);
  return year! * 12 + (mm! - 1);
}

/** Whole months from `from` (YYYY-MM or an ISO date) to `now`, in Taiwan time. */
export function monthsSince(from: string, now: Date): number {
  return monthIndex(taipeiMonth(now)) - monthIndex(from.slice(0, 7));
}

/** How old a published report is, counted from whichever is later: observed or last confirmed. */
export function reportAge(report: Pick<Published, 'observed' | 'confirmedAt'>, now: Date): number {
  return Math.min(monthsSince(report.observed, now), monthsSince(report.confirmedAt, now));
}

export function validateReport(raw: unknown, now: Date): Validation {
  if (!isRecord(raw)) return { ok: false, error: 'body' };
  const { kind, city } = raw;
  if (kind !== 'stop' && kind !== 'place') return { ok: false, error: 'kind' };
  if (!oneOf(COMMUNITY_CITIES, city)) return { ok: false, error: 'city' };

  const observed = typeof raw.observed === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(raw.observed) ? raw.observed : null;
  if (!observed) return { ok: false, error: 'observed' };
  const age = monthsSince(observed, now);
  if (age < 0 || age > 36) return { ok: false, error: 'observed' };

  const locale = typeof raw.locale === 'string' && /^[a-z]{2,3}(-[A-Z]{2})?$/.test(raw.locale) ? raw.locale : 'zh-TW';
  const note = cleanText(raw.note, LIMITS.note);
  const base = { kind, city, locale, observed, ...(note && { note }) } as const;

  if (kind === 'stop') {
    const pointId = cleanText(raw.pointId, LIMITS.pointId);
    if (!pointId || /\s/.test(pointId)) return { ok: false, error: 'pointId' };
    const mixed = oneOf(MIXED_OPTIONS, raw.mixed) ? raw.mixed : undefined;
    const bags = oneOf(BAG_OPTIONS, raw.bags) ? raw.bags : undefined;
    if (!mixed && !bags && !note) return { ok: false, error: 'empty' };
    const stopLabel = cleanText(raw.stopLabel, LIMITS.stopLabel);
    return { ok: true, report: { ...base, pointId, ...(stopLabel && { stopLabel }), ...(mixed && { mixed }), ...(bags && { bags }) } };
  }

  const { lat, lng } = raw;
  if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng)) return { ok: false, error: 'location' };
  if (lat < TAIWAN.south || lat > TAIWAN.north || lng < TAIWAN.west || lng > TAIWAN.east) return { ok: false, error: 'location' };
  const placeType = oneOf(PLACE_TYPES, raw.placeType) ? raw.placeType : null;
  if (!placeType) return { ok: false, error: 'placeType' };
  const accepts = Array.isArray(raw.accepts) ? [...new Set(raw.accepts.filter(item => oneOf(ACCEPT_ITEMS, item)))] : [];
  if (accepts.length === 0 && !note) return { ok: false, error: 'empty' };
  const name = cleanText(raw.name, LIMITS.name);
  const address = cleanText(raw.address, LIMITS.address);
  const hours = cleanText(raw.hours, LIMITS.hours);
  // ~1 m precision is plenty for a place, and doesn't pretend to more
  const round = (value: number) => Math.round(value * 1e5) / 1e5;
  return {
    ok: true,
    report: {
      ...base,
      lat: round(lat),
      lng: round(lng),
      placeType,
      accepts,
      ...(name && { name }),
      ...(address && { address }),
      ...(hours && { hours }),
    },
  };
}
