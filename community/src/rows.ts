import {
  ACCEPT_ITEMS,
  type AcceptItem,
  type BagOption,
  type CommunityPlace,
  type CommunityStopNote,
  type MixedOption,
  type PlaceType,
  type ReportInput,
} from '../../src/community/schema';

export type Status = 'pending' | 'approved' | 'rejected' | 'disputed';

/** A `reports` row as D1 returns it. */
export interface ReportRow {
  id: string;
  kind: 'stop' | 'place';
  status: Status;
  city: string;
  locale: string;
  observed: string;
  note: string | null;
  point_id: string | null;
  stop_label: string | null;
  mixed: string | null;
  bags: string | null;
  lat: number | null;
  lng: number | null;
  name: string | null;
  address: string | null;
  place_type: string | null;
  hours: string | null;
  accepts: string | null;
  created_at: number;
  reviewed_at: number | null;
  confirmed_at: number | null;
  confirms: number;
  disputes: number;
  source_hash: string | null;
}

/** Column values for a validated report, in the order of INSERT_COLUMNS. */
export const INSERT_COLUMNS = [
  'id', 'kind', 'city', 'locale', 'observed', 'note', 'point_id', 'stop_label', 'mixed', 'bags',
  'lat', 'lng', 'name', 'address', 'place_type', 'hours', 'accepts', 'created_at', 'source_hash',
] as const;

export function insertValues(id: string, report: ReportInput, createdAt: number, source: string): unknown[] {
  return [
    id, report.kind, report.city, report.locale, report.observed, report.note ?? null,
    report.pointId ?? null, report.stopLabel ?? null, report.mixed ?? null, report.bags ?? null,
    report.lat ?? null, report.lng ?? null, report.name ?? null, report.address ?? null,
    report.placeType ?? null, report.hours ?? null, report.accepts?.join(',') ?? null, createdAt, source,
  ];
}

export function parseAccepts(value: string | null): AcceptItem[] {
  if (!value) return [];
  return value.split(',').filter((item): item is AcceptItem => (ACCEPT_ITEMS as readonly string[]).includes(item));
}

const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

function published(row: ReportRow) {
  return {
    id: row.id,
    locale: row.locale,
    observed: row.observed,
    ...(row.note && { note: row.note }),
    confirmedAt: day(Math.max(row.confirmed_at ?? 0, row.reviewed_at ?? row.created_at)),
    confirms: row.confirms,
  };
}

export function toStopNote(row: ReportRow): CommunityStopNote {
  return {
    ...published(row),
    pointId: row.point_id ?? '',
    ...(row.mixed && { mixed: row.mixed as MixedOption }),
    ...(row.bags && { bags: row.bags as BagOption }),
  };
}

export function toPlace(row: ReportRow): CommunityPlace {
  return {
    ...published(row),
    lat: row.lat ?? 0,
    lng: row.lng ?? 0,
    ...(row.name && { name: row.name }),
    ...(row.address && { address: row.address }),
    placeType: (row.place_type ?? 'other') as PlaceType,
    ...(row.hours && { hours: row.hours }),
    accepts: parseAccepts(row.accepts),
  };
}
