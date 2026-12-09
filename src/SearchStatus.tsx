import { Search, SearchX, X, Maximize2 } from 'lucide-react';
import { useI18n } from './i18n';

interface SearchStatusProps {
  term: string;
  /** Still fetching a city the query names */
  searching: boolean;
  /** Stops the search found */
  total: number;
  /** Of those, the ones the time filter leaves on the map */
  visible: number;
  /** What was searched instead, when nothing matched exactly */
  broadened: string | null;
  onShow: () => void;
  onClear: () => void;
  /** The city-load error banner is showing at the top of the map: sit below it */
  belowBanner?: boolean;
}

/**
 * A pill over the map saying what the search found: how many stops (and how many the time filter
 * hides), what it searched instead when the exact address isn't a stop, or that nothing matched.
 * Without it a search that finds nothing, or only finds stops off screen, just looks like an empty map.
 */
export function SearchStatus({ term, searching, total, visible, broadened, onShow, onClear, belowBanner = false }: SearchStatusProps) {
  const { t } = useI18n();

  const shell =
    `pointer-events-auto absolute ${belowBanner ? 'top-24' : 'top-3'} left-1/2 z-20 flex w-max max-w-[calc(100%-7.5rem)] -translate-x-1/2 items-center gap-2 rounded-lg border bg-white/95 py-1.5 pr-1.5 pl-3 shadow-md backdrop-blur-md dark:bg-neutral-900/95`;

  if (searching) {
    return (
      <div role="status" className={`${shell} border-neutral-200 pr-3 dark:border-neutral-800`}>
        <div className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-neutral-200 border-t-sky-600 spinner dark:border-neutral-700 dark:border-t-sky-400" />
        <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">{t.search.searching}</span>
      </div>
    );
  }

  if (total === 0) {
    return (
      <div role="status" className={`${shell} border-neutral-200 dark:border-neutral-800`}>
        <SearchX className="h-3.5 w-3.5 shrink-0 text-neutral-400" aria-hidden="true" />
        <span className="min-w-0 truncate text-xs font-medium text-neutral-700 dark:text-neutral-300">{t.search.noResults(term)}</span>
        <button
          type="button"
          onClick={onClear}
          aria-label={t.navbar.clearSearch}
          className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div
      role="status"
      className={`${shell} ${broadened ? 'border-amber-300 dark:border-amber-700/70' : 'border-neutral-200 dark:border-neutral-800'}`}
    >
      <Search className="h-3.5 w-3.5 shrink-0 text-neutral-400" aria-hidden="true" />
      {/* Broadened: the note on its own line, then what was searched with the count; both may wrap,
          since the searched words are the part people need to see */}
      <div className="min-w-0 text-xs leading-snug">
        {broadened && <div className="font-medium text-amber-700 dark:text-amber-400">{t.search.noExactMatch}</div>}
        <div className="font-medium break-words text-neutral-700 tabular-nums dark:text-neutral-300">
          {broadened && <span className="text-neutral-900 dark:text-neutral-100">{t.search.searchedInstead(broadened)} </span>}
          <span className="whitespace-nowrap">{visible < total ? t.search.resultsFiltered(visible, total) : t.search.results(total)}</span>
        </div>
      </div>
      <button
        type="button"
        onClick={onShow}
        className="flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-md bg-neutral-900 px-2 text-xs font-medium text-white transition-colors hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
      >
        <Maximize2 className="h-3 w-3" aria-hidden="true" />
        {t.search.showOnMap}
      </button>
    </div>
  );
}
