/**
 * What the search box offers while typing (roads, villages and routes among the matches) and the
 * two orders the results panel lists them in. Pure, so it's tested without a map.
 */
import { getPointStatus, parseTimeToMinutes, type PointStatus } from '../api';
import type { City } from '../cities/cityRegistry';
import type { UnifiedTrashCollectionPoint } from '../types';
import type { TaipeiClock } from '../utils/taipeiTime';
import { normalizeSearchText, normalizeStopText, type ParsedQuery } from './query';

export type SuggestionKind = 'district' | 'road' | 'village' | 'route';

export interface Suggestion {
  kind: SuggestionKind;
  /** The city the group is in, to show its names in the visitor's language */
  city: City;
  /** Shown in the list, e.g. "建福路" */
  label: string;
  /** The district, shown after the label */
  district: string;
  /** Stops among the current matches */
  count: number;
  /** Typed into the box when picked; parses back to exactly this group */
  query: string;
}

const LIMITS: Record<SuggestionKind, number> = { district: 2, road: 4, village: 2, route: 2 };

// A road name, its section and lane: "建福路", "忠孝東路4段", "中山路4段161巷"
const ROAD = /([\u4e00-\u9fff]{1,6}?(?:大道|路|街))(\d+段)?(\d+巷)?/;
// Locations may start with the city, district or village ("台北市信義區大道路96巷口", "後協里公園路")
const LOCATION_PREFIX = /^(?:[\u4e00-\u9fff]{2}[市縣])?(?:[\u4e00-\u9fff]{1,3}?[區鎮鄉])?(?:[\u4e00-\u9fff]{1,4}?里)?/;

/** The road a stop is on ("台北市信義區大道路96巷口…" → "大道路"), with its section, and the lane if any */
export function roadOf(location: string): { road: string; lane: string | null } | null {
  const text = normalizeStopText(location).replace(LOCATION_PREFIX, '');
  const match = ROAD.exec(text);
  if (!match) return null;
  const road = match[1] + (match[2] ?? '');
  return { road, lane: match[3] ? road + match[3] : null };
}

/**
 * Groups the matches by district, road (and lane), village and route, keeping the groups the words
 * point at ("建福" → 建福路, 建福里), biggest first. A query with no words (just a district) gets its
 * busiest roads. A group that is what was typed ("信義區永吉路") is left out; its lanes take its place.
 */
/** The words suggestions should follow: what was searched (after any broadening) and the parsed words */
export function suggestionWords(query: ParsedQuery, searched: string): string[] {
  const searchedWords = searched.split(' ').filter(word => word && word !== query.district);
  // A district on its own ("岡山區") has no words: its busiest roads are offered
  if (query.district && query.tokens.length === 0) return [];
  return [...new Set([...query.tokens, ...searchedWords])];
}

export function buildSuggestions(
  matches: readonly UnifiedTrashCollectionPoint[],
  words: readonly string[],
  typed: string,
): Suggestion[] {
  const compact = (text: string) => normalizeSearchText(text).replace(/ /g, '');
  const typedKey = compact(typed);
  const terms = words.map(normalizeSearchText).filter(Boolean);
  const relevant = (name: string) =>
    terms.length === 0 || terms.some(term => term.includes(name) || name.includes(term));

  const groups = new Map<string, Suggestion>();
  const add = (point: UnifiedTrashCollectionPoint, kind: SuggestionKind, label: string, query: string) => {
    const key = `${kind}|${point.source}|${point.district}|${label}`;
    const group = groups.get(key);
    if (group) group.count++;
    else groups.set(key, { kind, city: point.source as City, label, district: point.district, count: 1, query });
  };

  for (const point of matches) {
    const district = point.district;
    if (terms.length > 0 && relevant(normalizeSearchText(district))) add(point, 'district', district, district);
    const road = roadOf(point.location);
    if (road && relevant(road.road)) {
      add(point, 'road', road.road, `${district} ${road.road}`);
      if (road.lane) add(point, 'road', road.lane, `${district} ${road.lane}`);
    }
    if (terms.length > 0 && point.village && relevant(normalizeSearchText(point.village))) {
      add(point, 'village', point.village, `${district} ${point.village}`);
    }
    if (terms.length > 0 && point.route && relevant(normalizeSearchText(point.route))) {
      add(point, 'route', point.route, point.route);
    }
  }

  const byKind = (kind: SuggestionKind) =>
    [...groups.values()]
      .filter(group => group.kind === kind && compact(group.query) !== typedKey && compact(group.label) !== typedKey)
      // A district holding every match narrows nothing
      .filter(group => group.kind !== 'district' || group.count < matches.length)
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'zh-Hant'))
      .slice(0, LIMITS[kind]);
  return [...byKind('district'), ...byKind('road'), ...byKind('village'), ...byKind('route')];
}

const STATUS_RANK: Record<PointStatus, number> = { active: 0, upcoming: 1, past: 2, off: 3 };

/** Collecting now, then by arrival among those still to come today, then the rest */
export function soonestFirst(points: readonly UnifiedTrashCollectionPoint[], clock: TaipeiClock): UnifiedTrashCollectionPoint[] {
  return points
    .map(point => ({ point, rank: STATUS_RANK[getPointStatus(point, clock)], arrival: parseTimeToMinutes(point.arrivalTime) }))
    .sort((a, b) => a.rank - b.rank || a.arrival - b.arrival)
    .map(entry => entry.point);
}

/** Metres between two coordinates (equirectangular; plenty for a few kilometres) */
export function distanceMeters(a: { lng: number; lat: number }, b: { lng: number; lat: number }): number {
  const toRad = Math.PI / 180;
  const x = (b.lng - a.lng) * toRad * Math.cos(((a.lat + b.lat) / 2) * toRad);
  const y = (b.lat - a.lat) * toRad;
  return Math.sqrt(x * x + y * y) * 6_371_000;
}

export function nearestFirst(
  points: readonly UnifiedTrashCollectionPoint[],
  origin: { lng: number; lat: number },
): { point: UnifiedTrashCollectionPoint; meters: number }[] {
  return points
    .map(point => ({ point, meters: distanceMeters(origin, { lng: parseFloat(point.longitude), lat: parseFloat(point.latitude) }) }))
    .sort((a, b) => a.meters - b.meters);
}
