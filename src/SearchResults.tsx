import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Search, Star, X } from 'lucide-react';
import type { City } from './cities/cityRegistry';
import { getPointStatus } from './api';
import { useI18n } from './i18n';
import { useStopText } from './i18n/stopTranslations';
import { nearestFirst, soonestFirst } from './search/suggest';
import { StatusLabel, StopHeadline } from './StopStatus';
import type { UnifiedTrashCollectionPoint } from './types';
import type { TaipeiClock } from './utils/taipeiTime';
import { track } from './utils/analytics';

/** Rows rendered at once; a whole district can match thousands */
const MAX_ROWS = 200;

type Sort = 'soonest' | 'nearest';

interface SearchResultsProps {
  /** What the list is for: the term, or what was searched instead */
  title: string;
  /** Set when nothing matched exactly and `title` is the broadened search */
  broadened: boolean;
  /** The results the map shows (after the time and starred filters) */
  points: UnifiedTrashCollectionPoint[];
  /** All results, before those filters */
  total: number;
  clock: TaipeiClock;
  starredPointIds: string[];
  isDesktop: boolean;
  /** Where "nearest" measures from: the visitor if located, else the map centre */
  getOrigin: () => { lng: number; lat: number; fromUser: boolean } | null;
  onClose: () => void;
  onStopClick: (point: UnifiedTrashCollectionPoint) => void;
  onSheetHeightChange?: (height: number) => void;
}

/** "臺北市信義區永吉路37號" → "永吉路37號": the city and district repeat the search in every row */
export function withoutPlace(location: string, point: UnifiedTrashCollectionPoint): string {
  let rest = location;
  for (const city of [point.city, point.city.replace('台', '臺'), point.city.replace('臺', '台')]) {
    if (city && rest.startsWith(city)) {
      rest = rest.slice(city.length);
      break;
    }
  }
  if (rest.startsWith(point.district)) rest = rest.slice(point.district.length);
  return rest.length >= 2 ? rest : location;
}

function formatDistance(meters: number, t: ReturnType<typeof useI18n>['t']): string {
  return meters < 1000 ? t.search.meters(Math.max(10, Math.round(meters / 10) * 10)) : t.search.kilometers((meters / 1000).toFixed(1));
}

/**
 * The search's results as a list beside the map: a panel on desktop, a bottom sheet on mobile
 * (two rows peeking, tap to expand), laid out like the route view's. Sorted by when the truck comes,
 * or by distance from the visitor (or the map centre); a row flies to the stop and opens its card.
 */
export function SearchResults({
  title,
  broadened,
  points,
  total,
  clock,
  starredPointIds,
  isDesktop,
  getOrigin,
  onClose,
  onStopClick,
  onSheetHeightChange,
}: SearchResultsProps) {
  const { t, locale } = useI18n();
  const stopText = useStopText([...new Set(points.map(point => point.source as City))], locale);
  const [isExpanded, setIsExpanded] = useState(false);
  const [sort, setSort] = useState<Sort>('soonest');
  const [origin, setOrigin] = useState<{ lng: number; lat: number; fromUser: boolean } | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet || !onSheetHeightChange) return;
    const observer = new ResizeObserver(() => onSheetHeightChange(sheet.offsetHeight));
    observer.observe(sheet);
    return () => {
      observer.disconnect();
      onSheetHeightChange(0);
    };
  }, [onSheetHeightChange]);

  // A new search or order starts at the top
  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll only when the list itself changes meaning
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [title, sort]);

  const chooseSort = (next: Sort) => {
    if (next === 'nearest') setOrigin(getOrigin());
    setSort(next);
    track('sort_search_results', { sort: next });
  };

  const rows: { point: UnifiedTrashCollectionPoint; meters?: number }[] =
    sort === 'nearest' && origin ? nearestFirst(points, origin) : soonestFirst(points, clock).map(point => ({ point }));
  const shown = !isDesktop && !isExpanded ? rows.slice(0, 2) : rows.slice(0, MAX_ROWS);
  const starred = new Set(starredPointIds);

  const header = (
    <div className="px-3.5 pt-3 pb-2.5">
      <div className="flex items-start gap-2">
        <Search className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h3 className="m-0 truncate text-sm leading-tight font-semibold text-neutral-900 dark:text-neutral-100">{title}</h3>
          <p className="m-0 mt-0.5 text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
            {points.length < total ? t.search.resultsFiltered(points.length, total) : t.search.results(total)}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="-mt-0.5 -mr-1 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
          aria-label={t.search.closeResults}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      {broadened && (
        <p className="m-0 mt-2 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] leading-snug text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300">
          {t.search.broadenedNote}
        </p>
      )}
      <fieldset className="m-0 mt-2 flex items-center gap-1 border-0 p-0">
        <legend className="sr-only">{t.search.sortLabel}</legend>
        {(['soonest', 'nearest'] as const).map(option => (
          <button
            key={option}
            type="button"
            onClick={() => chooseSort(option)}
            aria-pressed={sort === option}
            className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
              sort === option
                ? 'border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900'
                : 'border-neutral-200 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800'
            }`}
          >
            {option === 'soonest' ? t.search.sortSoonest : origin?.fromUser === false ? t.search.sortNearestMap : t.search.sortNearest}
          </button>
        ))}
      </fieldset>
    </div>
  );

  const list = (
    <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-[calc(0.5rem+var(--safe-bottom))] md:pb-2">
      {points.length === 0 && <p className="m-0 px-2 py-4 text-center text-xs text-neutral-500 dark:text-neutral-400">{t.search.noneInFilter}</p>}
      {shown.map(({ point, meters }) => {
        const status = getPointStatus(point, clock);
        const isStarred = starred.has(point.id);
        return (
          <button
            key={point.id}
            type="button"
            onClick={() => {
              // The expanded sheet would cover the stop the map flies to
              if (!isDesktop) setIsExpanded(false);
              onStopClick(point);
            }}
            className={`grid w-full cursor-pointer grid-cols-[1fr_auto] items-start gap-x-3 rounded-lg px-2 py-2 text-left transition-colors outline-none hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-neutral-400 dark:hover:bg-neutral-800 ${
              status === 'past' || status === 'off' ? 'opacity-75' : ''
            }`}
          >
            <span className="min-w-0">
              <StatusLabel status={status} />
              <span className="mt-0.5 flex items-center gap-1 text-[13px] leading-tight font-semibold text-neutral-900 dark:text-neutral-100">
                <span className="truncate">{withoutPlace(stopText.field(point, 'locations', point.location).text, point)}</span>
                {isStarred && <Star className="h-3 w-3 shrink-0 text-amber-500" fill="currentColor" aria-label={t.route.starred} />}
              </span>
              <span className="mt-0.5 block truncate text-[11px] text-neutral-500 dark:text-neutral-400">
                {stopText.field(point, 'routes', point.route).text} · {stopText.name(point).text}
              </span>
            </span>
            <span className="text-right text-neutral-900 tabular-nums dark:text-neutral-100">
              <StopHeadline point={point} clock={clock} size="sm" />
              {meters !== undefined && <span className="block text-[11px] text-neutral-500 dark:text-neutral-400">{formatDistance(meters, t)}</span>}
            </span>
          </button>
        );
      })}
      {(isDesktop || isExpanded) && rows.length > MAX_ROWS && (
        <p className="m-0 px-2 py-3 text-center text-[11px] leading-snug text-neutral-500 dark:text-neutral-400">{t.search.truncated(MAX_ROWS, rows.length)}</p>
      )}
    </div>
  );

  const panel = 'border border-neutral-200 bg-white/95 shadow-xl backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-900/95';

  if (isDesktop) {
    return (
      <section aria-label={t.search.resultsLabel} className={`absolute top-3 left-14 z-10 flex max-h-[calc(100%-24px)] w-80 flex-col overflow-hidden rounded-xl ${panel}`}>
        {header}
        <div className="flex min-h-0 flex-1 flex-col border-t border-neutral-200/80 pt-1 dark:border-neutral-800/80">{list}</div>
      </section>
    );
  }

  return (
    <section
      ref={sheetRef}
      aria-label={t.search.resultsLabel}
      className={`absolute right-0 bottom-0 left-0 z-20 flex flex-col rounded-t-2xl border-x-0 border-b-0 ${panel} ${isExpanded ? 'h-[60%]' : ''}`}
    >
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        aria-expanded={isExpanded}
        aria-label={isExpanded ? t.route.collapse : t.search.expand}
        className="flex w-full cursor-pointer flex-col items-center pt-2"
      >
        <span className="h-1 w-9 rounded-full bg-neutral-300 dark:bg-neutral-700" />
      </button>
      {header}
      <div className="flex min-h-0 flex-1 flex-col border-t border-neutral-200/80 pt-1 dark:border-neutral-800/80">
        {list}
        {rows.length > 2 && (
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex shrink-0 cursor-pointer items-center justify-center gap-0.5 border-t border-neutral-200/80 py-2 pb-[calc(0.5rem+var(--safe-bottom))] text-[11px] font-medium text-neutral-600 dark:border-neutral-800/80 dark:text-neutral-300"
          >
            {isExpanded ? (
              <>
                {t.route.collapse} <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            ) : (
              <>
                {t.search.allResults(rows.length)} <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        )}
      </div>
    </section>
  );
}
