import { Building2, Home, Route, Signpost, CornerDownLeft } from 'lucide-react';
import type { City } from './cities/cityRegistry';
import { formatTime, type PointStatus } from './api';
import { useI18n } from './i18n';
import { useStopText } from './i18n/stopTranslations';
import type { Suggestion, SuggestionKind } from './search/suggest';
import { StatusLabel } from './StopStatus';
import { withoutPlace } from './SearchResults';
import type { UnifiedTrashCollectionPoint } from './types';

export interface SuggestionData {
  groups: Suggestion[];
  /** The soonest few matches */
  stops: { point: UnifiedTrashCollectionPoint; status: PointStatus }[];
  total: number;
}

/** One entry the keyboard can land on, in display order */
export type SuggestionOption =
  | { type: 'group'; suggestion: Suggestion }
  | { type: 'stop'; point: UnifiedTrashCollectionPoint }
  | { type: 'all' };

export function suggestionOptions(data: SuggestionData): SuggestionOption[] {
  return [
    ...data.groups.map(suggestion => ({ type: 'group' as const, suggestion })),
    ...data.stops.map(({ point }) => ({ type: 'stop' as const, point })),
    { type: 'all' as const },
  ];
}

export const SUGGESTIONS_ID = 'search-suggestions';
export const optionId = (index: number) => `${SUGGESTIONS_ID}-${index}`;

const ICONS: Record<SuggestionKind, typeof Route> = { district: Building2, road: Signpost, village: Home, route: Route };
// Which translation table names each kind: roads have none of their own, but the locations table
// still gives the Japanese kanji forms
const FIELDS = { district: 'districts', road: 'locations', village: 'villages', route: 'routes' } as const;

interface SearchSuggestionsProps {
  data: SuggestionData;
  activeIndex: number;
  onHover: (index: number) => void;
  onPick: (option: SuggestionOption) => void;
}

/**
 * The list under the search box while typing: the roads, villages, routes and districts among the
 * matches (picking one searches exactly that), the soonest few stops (picking one flies to it), and
 * "show all" (the results panel). It answers "is there anything, and how much" before Enter.
 */
export function SearchSuggestions({ data, activeIndex, onHover, onPick }: SearchSuggestionsProps) {
  const { t, locale } = useI18n();
  const stopText = useStopText(
    [...new Set([...data.stops.map(({ point }) => point.source as City), ...data.groups.map(group => group.city)])],
    locale,
  );
  const options = suggestionOptions(data);

  // Group headings go above the first entry of each kind
  const headingFor = (index: number): string | null => {
    const option = options[index]!;
    const previous = options[index - 1];
    if (option.type === 'group') {
      const kind = option.suggestion.kind;
      return previous?.type === 'group' && previous.suggestion.kind === kind ? null : t.search.groups[kind];
    }
    if (option.type === 'stop') return previous?.type === 'stop' ? null : t.search.groups.stops;
    return null;
  };

  const optionClass = (index: number) =>
    `flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left text-sm ${
      index === activeIndex ? 'bg-sky-50 dark:bg-sky-950/40' : ''
    }`;

  return (
    <div
      id={SUGGESTIONS_ID}
      role="listbox"
      aria-label={t.search.suggestionsLabel}
      className="absolute top-full right-0 left-0 z-50 mt-1.5 max-h-[min(calc(var(--app-height,100dvh)-9rem),28rem)] overflow-y-auto rounded-xl border border-neutral-200 bg-white py-1 shadow-xl dark:border-neutral-800 dark:bg-neutral-900"
    >
      {options.map((option, index) => {
        const heading = headingFor(index);
        const common = {
          id: optionId(index),
          role: 'option' as const,
          'aria-selected': index === activeIndex,
          // Keep focus in the box, so blur doesn't close the list before the click lands
          onMouseDown: (event: { preventDefault: () => void }) => event.preventDefault(),
          onClick: () => onPick(option),
          onMouseMove: () => index !== activeIndex && onHover(index),
        };
        const key = option.type === 'group' ? `g-${option.suggestion.kind}-${option.suggestion.query}` : option.type === 'stop' ? `s-${option.point.id}` : 'all';

        return (
          <div key={key}>
            {heading && (
              <div className="px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wide text-neutral-400 dark:text-neutral-500" aria-hidden="true">
                {heading}
              </div>
            )}
            {option.type === 'group' && (() => {
              const { suggestion } = option;
              const Icon = ICONS[suggestion.kind];
              return (
                <div {...common} className={optionClass(index)}>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-neutral-900 dark:text-neutral-100">
                    {stopText.field({ source: suggestion.city }, FIELDS[suggestion.kind], suggestion.label).text}
                    {suggestion.kind !== 'district' && (
                      <span className="ml-1.5 text-xs text-neutral-500 dark:text-neutral-400">{stopText.field({ source: suggestion.city }, 'districts', suggestion.district).text}</span>
                    )}
                  </span>
                  <span className="shrink-0 text-xs text-neutral-500 tabular-nums dark:text-neutral-400">{t.search.stopCount(suggestion.count)}</span>
                </div>
              );
            })()}
            {option.type === 'stop' && (() => {
              const status = data.stops.find(({ point }) => point.id === option.point.id)?.status ?? 'off';
              return (
                <div {...common} className={optionClass(index)}>
                  <span className="flex w-7 shrink-0 justify-center">
                    <StatusLabel status={status} dotOnly />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-neutral-900 dark:text-neutral-100">{withoutPlace(stopText.field(option.point, 'locations', option.point.location).text, option.point)}</span>
                    <span className="block truncate text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
                      {t.status[status]} · {formatTime(option.point.arrivalTime)} · {stopText.field(option.point, 'routes', option.point.route).text}
                    </span>
                  </span>
                </div>
              );
            })()}
            {option.type === 'all' && (
              <div {...common} className={`${optionClass(index)} mt-1 border-t border-neutral-100 text-neutral-700 dark:border-neutral-800 dark:text-neutral-300`}>
                <span className="flex-1 text-[13px] font-medium">{t.search.showAll(data.total)}</span>
                <kbd className="hidden items-center gap-1 rounded border border-b-2 border-neutral-200 px-1.5 text-[11px] font-sans text-neutral-500 sm:inline-flex dark:border-neutral-700 dark:text-neutral-400">
                  <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
                  Enter
                </kbd>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
