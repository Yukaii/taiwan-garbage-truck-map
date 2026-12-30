import { useState } from 'react';
import { CalendarX2, X } from 'lucide-react';
import type { City } from './cities/cityRegistry';
import { servesOn } from './cities/schedule';
import { holidayDates, isoWeekdayOf, noticesOn, shiftDate, shortDate, type NoticeStatus } from './holidays/holidays';
import { useI18n } from './i18n';
import type { UnifiedTrashCollectionPoint } from './types';

/** Today's and tomorrow's holiday changes on the stop card, with the announcement they come from. */
export function HolidayNote({ point, date }: { point: UnifiedTrashCollectionPoint; date: string }) {
  const { t, locale } = useI18n();
  const notices = [date, shiftDate(date, 1)]
    // Nothing changes on a day the stop is never served
    .filter(day => servesOn(point, isoWeekdayOf(day)))
    .flatMap(day => noticesOn(point.source, day, point.district));
  if (notices.length === 0) return null;

  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs leading-relaxed text-amber-900 dark:border-amber-900/80 dark:bg-amber-950/60 dark:text-amber-100">
      {notices.map(notice => (
        <div key={`${notice.date}${notice.status}${notice.note}`} className="not-first:mt-1.5">
          <p className="m-0 font-semibold">{t.holiday[notice.status](shortDate(notice.date))}</p>
          {/* The announcement's details are only available in Chinese */}
          {notice.note && <p className="m-0" lang={locale === 'zh-TW' ? undefined : 'zh-Hant-TW'}>{notice.note}</p>}
          <a
            href={notice.source ?? '/holiday/'}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-amber-800 underline underline-offset-2 dark:text-amber-300"
          >
            {notice.source ? t.holiday.source : t.holiday.allCities}
          </a>
        </div>
      ))}
    </div>
  );
}

/** A closable line over the map when stops in view change collection today or tomorrow. */
export function HolidayBanner({ points, bounds, date, hidden }: {
  points: UnifiedTrashCollectionPoint[];
  bounds: { north: number; south: number; east: number; west: number };
  date: string;
  /** Out of the way for now; stays mounted so a closed banner stays closed */
  hidden: boolean;
}) {
  const { t } = useI18n();
  const [closedOn, setClosedOn] = useState<string | null>(null);
  if (hidden || closedOn === date) return null;

  // By the stops themselves, not the cities' bounding boxes: those overlap (central Taichung is
  // inside Changhua's), and changes can be for some districts only
  const days = [date, shiftDate(date, 1)].filter(day => holidayDates().has(day));
  const lines = new Map<string, { status: NoticeStatus; date: string; cities: Set<City> }>();
  const seen = new Set<string>();
  for (const point of days.length > 0 ? points : []) {
    const lat = Number(point.latitude);
    const lng = Number(point.longitude);
    if (lat < bounds.south || lat > bounds.north || lng < bounds.west || lng > bounds.east) continue;
    for (const day of days) {
      const key = `${day}|${point.source}|${point.district}`;
      if (seen.has(key) || !servesOn(point, isoWeekdayOf(day))) continue;
      seen.add(key);
      for (const { status } of noticesOn(point.source, day, point.district)) {
        const line = lines.get(day + status) ?? { status, date: day, cities: new Set<City>() };
        line.cities.add(point.source);
        lines.set(day + status, line);
      }
    }
  }
  if (lines.size === 0) return null;

  return (
    <div role="status" className="absolute top-3 right-14 left-16 z-20 mx-auto flex max-w-md items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/95 py-2.5 pr-2 pl-3 text-xs leading-relaxed text-amber-900 shadow-lg backdrop-blur-md dark:border-amber-900/80 dark:bg-amber-950/90 dark:text-amber-100">
      <CalendarX2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {[...lines.values()].sort((a, b) => a.date.localeCompare(b.date)).map(line => (
          <p key={line.date + line.status} className="m-0">
            <span className="font-semibold">{[...line.cities].map(city => t.cities[city]).join(' · ')}</span>
            {' '}{t.holiday[line.status](shortDate(line.date))}
          </p>
        ))}
        <a href="/holiday/" className="font-medium text-amber-800 underline underline-offset-2 dark:text-amber-300">{t.holiday.allCities}</a>
      </div>
      <button
        type="button"
        onClick={() => setClosedOn(date)}
        aria-label={t.holiday.close}
        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-amber-700 transition-colors hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-900"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
