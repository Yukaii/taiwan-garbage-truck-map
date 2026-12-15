import { Info, Navigation, Phone, Warehouse } from 'lucide-react';
import { formatList, useI18n } from './i18n';
import { useStopText } from './i18n/stopTranslations';
import { StopTextLine } from './StopTextLine';
import type { Messages } from './i18n/messages/zh-TW';
import type { Locale } from './i18n/locales';
import { track, untrackedLink } from './utils/analytics';
import { dropoffStatus, type DropoffSite, type OpeningRule } from './utils/dropoff';
import type { TaipeiClock } from './utils/taipeiTime';

const hhmm = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** 「每天」, 「週一–週六」, 「週三、週日」 in the visitor's language */
function daysLabel(days: number[], t: Messages, locale: Locale): string {
  if (days.length === 7) return t.dropoff.everyDay;
  const consecutive = days.every((day, i) => i === 0 || day === days[i - 1]! + 1);
  if (consecutive && days.length >= 3) return `${t.weekday(days[0]!)}–${t.weekday(days.at(-1)!)}`;
  return formatList(days.map(day => t.weekday(day)), locale);
}

function HoursTable({ hours }: { hours: OpeningRule[] }) {
  const { t, locale } = useI18n();
  return (
    <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
      {hours.map(rule => (
        <div key={rule.days.join()} className="contents">
          <dt className="text-neutral-500 dark:text-neutral-400">{daysLabel(rule.days, t, locale)}</dt>
          <dd className="m-0 text-neutral-800 tabular-nums dark:text-neutral-200">
            {rule.ranges.map(([start, end]) => `${hhmm(start)}–${hhmm(end)}`).join(', ')}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * The card for a drop-off point: open now or when it opens, weekly hours, what it takes, and the
 * Environmental Protection Department's own note verbatim (closures for typhoons and holidays
 * aren't in the data, so the note and a call-ahead hint always show).
 */
export function DropoffCard({ site, clock, onHideLayer }: { site: DropoffSite; clock: TaipeiClock; onHideLayer: () => void }) {
  const { t, locale } = useI18n();
  // English (en/ko) or kanji forms (ja) of the address and unit, from Taipei's stop translations
  const stopText = useStopText(['taipei'], locale);
  const taipei = { source: 'taipei' } as const;
  const status = dropoffStatus(site, clock);
  const statusText = !status
    ? t.dropoff.hoursUnknown
    : status.open
      ? t.dropoff.openUntil(hhmm(status.closesAt))
      : status.opensAt
        ? t.dropoff.opensAt(
            `${status.opensAt.weekday === clock.weekday ? t.dropoff.today : status.opensAt.weekday === (clock.weekday % 7) + 1 ? t.dropoff.tomorrow : t.weekday(status.opensAt.weekday)} ${hhmm(status.opensAt.minutes)}`,
          )
        : t.dropoff.closed;

  return (
    <div className="w-[264px] max-w-[calc(100vw-48px)] overflow-hidden rounded-xl text-neutral-900 dark:text-neutral-100">
      <div className="border-b border-blue-200 bg-blue-50 px-4 pt-3.5 pb-3.5 dark:border-blue-900/60 dark:bg-blue-950/40">
        <div className="flex items-center gap-1.5 pr-7 text-xs font-semibold text-blue-700 dark:text-blue-300">
          <Warehouse className="h-3.5 w-3.5" aria-hidden="true" />
          {site.kind === 'foodscraps' ? t.dropoff.foodTitle : t.dropoff.stationTitle}
        </div>
        <StopTextLine
          as="h3"
          value={stopText.field(taipei, 'locations', site.address)}
          className="m-0 mt-1.5 block text-[15px] leading-snug font-semibold text-neutral-900 dark:text-neutral-50"
        />
        <p className="m-0 mt-1 text-xs text-neutral-500 dark:text-neutral-400">
          {[stopText.field(taipei, 'districts', site.district), stopText.field(taipei, 'places', site.name)].map((part, i) => (
            <span key={part.text} lang={part.lang}>
              {i > 0 && ' · '}
              {part.text}
            </span>
          ))}
        </p>
        <p
          className={`m-0 mt-3 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            status?.open
              ? 'bg-blue-600 text-white'
              : 'bg-white text-neutral-700 ring-1 ring-neutral-200 dark:bg-neutral-900 dark:text-neutral-300 dark:ring-neutral-700'
          }`}
        >
          {statusText}
        </p>
      </div>
      <div className="flex flex-col gap-4 px-4 pt-4 pb-3">
        <div className="flex flex-col gap-3.5">
        {site.hours && (
          <section>
            <h4 className="m-0 mb-1.5 text-[11px] font-semibold tracking-wide text-neutral-500 uppercase dark:text-neutral-400">{t.dropoff.hoursTitle}</h4>
            <HoursTable hours={site.hours} />
          </section>
        )}
        <section>
          <h4 className="m-0 mb-1.5 text-[11px] font-semibold tracking-wide text-neutral-500 uppercase dark:text-neutral-400">{t.dropoff.acceptsTitle}</h4>
          <ul className="m-0 flex list-none flex-wrap gap-1 p-0">
            {site.accepts.map(item => (
              <li key={item} className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-[11px] text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                {t.dropoff.items[item]}
              </li>
            ))}
          </ul>
        </section>
        {site.note && (
          <section>
            <h4 className="m-0 mb-1.5 text-[11px] font-semibold tracking-wide text-neutral-500 uppercase dark:text-neutral-400">{t.dropoff.noteTitle}</h4>
            {/* Upstream text, in Chinese: the source of truth when it and the parsed hours disagree */}
            <p lang="zh-TW" className="m-0 text-xs leading-relaxed whitespace-pre-line text-neutral-700 dark:text-neutral-300">
              {site.note}
            </p>
          </section>
        )}
        </div>
        <p className="m-0 flex gap-2 rounded-lg bg-amber-50 px-2.5 py-2 text-[11px] leading-snug text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <Info className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t.dropoff.caution}</span>
        </p>
        <div className="flex flex-col gap-1">
        <div className="flex gap-2">
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${site.lat},${site.lng}&travelmode=walking`}
            target="_blank"
            rel="noopener noreferrer"
            {...untrackedLink(() => track('get_directions', { city: 'taipei', target: 'dropoff' }))}
            className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-neutral-900 px-3 text-xs font-semibold text-white no-underline transition-colors outline-none hover:bg-neutral-700 focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-white dark:focus-visible:ring-neutral-500 dark:focus-visible:ring-offset-neutral-900"
          >
            <Navigation className="h-3.5 w-3.5" />
            <span>{t.stop.navigate}</span>
          </a>
          {site.phone && (
            <a
              href={`tel:${site.phone.replace(/[^\d+]/g, '')}`}
              onClick={() => track('call_dropoff', { district: site.district })}
              className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-neutral-200 px-3 text-xs font-semibold text-neutral-800 no-underline transition-colors outline-none hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-neutral-400 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
              aria-label={`${t.dropoff.call} ${site.phone}`}
            >
              <Phone className="h-3.5 w-3.5" />
              <span>{t.dropoff.call}</span>
            </a>
          )}
        </div>
        <button
          type="button"
          onClick={onHideLayer}
          className="flex h-8 w-full cursor-pointer items-center justify-center rounded-lg bg-transparent text-xs font-medium text-neutral-500 transition-colors outline-none hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-neutral-400 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
        >
          {t.dropoff.hideLayer}
        </button>
        </div>
      </div>
    </div>
  );
}
