/**
 * Public holidays and other dates when collection differs from the weekly schedule.
 *
 * holidays.json is hand-maintained from each city's announcement (`bun run holiday`, or the
 * "Update holiday collection" workflow). A city listed under an event has announced its plan
 * (`changes: []` = collected as usual); a city that isn't listed hasn't been confirmed, and is
 * shown as such on the event's `days`, never assumed to be normal.
 *
 * Dependency-free: shared by the app, the static pages, the MCP server and the maintenance script.
 */
import type { UnifiedTrashCollectionPoint } from '../types';
import bundled from './holidays.json';

/**
 * `off`: no collection. `replaced`: the regular stops aren't served, something else runs instead
 * (Taichung's 定時定點). `partial`: some stops differ in a way the data can't tell apart, so the
 * timetable stays and the note says what changes.
 */
export type ChangeStatus = 'off' | 'replaced' | 'partial';
export type NoticeStatus = ChangeStatus | 'unconfirmed';

export interface HolidayChange {
  /** YYYY-MM-DD in Taiwan */
  dates: string[];
  status: ChangeStatus;
  /** Only these districts; the whole city when absent */
  districts?: string[];
  /** What the announcement says, in Chinese */
  note: string;
}

export interface CityPlan {
  /** The announcement this comes from */
  source: string;
  /** When it was read, YYYY-MM-DD */
  checkedAt: string;
  changes: HolidayChange[];
}

export interface HolidayEvent {
  id: string;
  name: string;
  /** The days off themselves: cities without a plan show as unconfirmed on these */
  days: string[];
  cities: Record<string, CityPlan>;
}

export interface HolidayData {
  events: HolidayEvent[];
}

export interface HolidayNotice {
  date: string;
  event: string;
  status: NoticeStatus;
  districts?: string[];
  note?: string;
  source?: string;
}

const isDate = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
  && new Date(value).toISOString().startsWith(value);

/** Problems with a holidays file, empty when it's usable. */
export function holidayDataErrors(data: unknown): string[] {
  const errors: string[] = [];
  const events = (data as HolidayData | null)?.events;
  if (!Array.isArray(events)) return ['events is not a list'];
  const ids = new Set<string>();
  for (const event of events) {
    const at = String(event?.id);
    if (!event?.id || !event.name) errors.push(`${at}: id and name are required`);
    if (ids.has(at)) errors.push(`${at}: duplicate id`);
    ids.add(at);
    if (!Array.isArray(event?.days) || !event.days.every(isDate)) errors.push(`${at}: days must be YYYY-MM-DD`);
    if (!event?.cities || typeof event.cities !== 'object') {
      errors.push(`${at}: cities is missing`);
      continue;
    }
    for (const [city, plan] of Object.entries(event.cities)) {
      const where = `${at}/${city}`;
      if (!/^https?:\/\//.test(plan?.source ?? '')) errors.push(`${where}: source must be a link`);
      if (!isDate(plan?.checkedAt)) errors.push(`${where}: checkedAt must be YYYY-MM-DD`);
      if (!Array.isArray(plan?.changes)) {
        errors.push(`${where}: changes is not a list`);
        continue;
      }
      for (const change of plan.changes) {
        if (!Array.isArray(change?.dates) || !change.dates.length || !change.dates.every(isDate)) errors.push(`${where}: dates must be YYYY-MM-DD`);
        if (!['off', 'replaced', 'partial'].includes(change?.status)) errors.push(`${where}: unknown status ${change?.status}`);
        if (!change?.note) errors.push(`${where}: note is required`);
        if (change?.districts !== undefined && (!Array.isArray(change.districts) || !change.districts.length)) errors.push(`${where}: districts must be a non-empty list`);
      }
    }
  }
  return errors;
}

let current = bundled as HolidayData;

export const holidayData = (): HolidayData => current;

/** Use newer data than the build's; ignored (false) unless it's valid. */
export function setHolidayData(data: unknown): boolean {
  if (holidayDataErrors(data).length > 0) return false;
  current = data as HolidayData;
  return true;
}

/** Fetch the published file, so an edit reaches open apps and warm servers without a new build. */
export async function refreshHolidays(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { cache: 'no-cache', signal: AbortSignal.timeout(5000) });
    return response.ok && setHolidayData(await response.json());
  } catch {
    return false; // Offline: the bundled copy stays
  }
}

/** Every date with a holiday or a change, to skip the rest of the year cheaply. */
export function holidayDates(): Set<string> {
  return new Set(current.events.flatMap(event => [
    ...event.days, ...Object.values(event.cities).flatMap(plan => plan.changes.flatMap(change => change.dates)),
  ]));
}

/** Every notice for a city on a date, narrowed to one district when given. */
export function noticesOn(city: string, date: string, district?: string): HolidayNotice[] {
  const notices: HolidayNotice[] = [];
  for (const event of current.events) {
    const plan = event.cities[city];
    if (!plan) {
      if (event.days.includes(date)) notices.push({ date, event: event.name, status: 'unconfirmed' });
      continue;
    }
    for (const change of plan.changes) {
      if (!change.dates.includes(date)) continue;
      if (district !== undefined && change.districts && !change.districts.includes(district)) continue;
      notices.push({
        date, event: event.name, status: change.status, note: change.note, source: plan.source,
        ...(change.districts ? { districts: change.districts } : {}),
      });
    }
  }
  // A typhoon closure recorded on a holiday that nobody confirmed: what's known wins
  return notices.some(n => n.status !== 'unconfirmed') ? notices.filter(n => n.status !== 'unconfirmed') : notices;
}

type Stop = Pick<UnifiedTrashCollectionPoint, 'source' | 'district' | 'schedule'>;

/** The regular stop isn't served on this date, whatever its weekly schedule says. */
export function isClosedOn(point: Pick<Stop, 'source' | 'district'>, date: string): boolean {
  return noticesOn(point.source, date, point.district).some(n => n.status === 'off' || n.status === 'replaced');
}

/** YYYY-MM-DD plus whole days. */
export function shiftDate(date: string, days: number): string {
  return new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);
}

/** ISO weekday (Mon=1 .. Sun=7) of a YYYY-MM-DD date. */
export function isoWeekdayOf(date: string): number {
  return new Date(date).getUTCDay() || 7;
}

/** "2027-01-01" → "1/1" */
export function shortDate(date: string): string {
  return `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;
}

/** Weekday of the stop's next collection after `date`, skipping holiday closures; null if unknown. */
export function nextCollectionDay(point: Stop, date: string): number | null {
  const days = new Set(Object.values(point.schedule ?? {}).flat());
  for (let offset = 1; offset <= 14; offset++) {
    const next = shiftDate(date, offset);
    if (days.has(isoWeekdayOf(next)) && !isClosedOn(point, next)) return isoWeekdayOf(next);
  }
  return null;
}
