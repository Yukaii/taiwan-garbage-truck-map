import { Menu, Search, X, ChevronDown } from 'lucide-react';
import { Logo } from './Logo';
import { cityRegistry } from './cities/cityRegistry';
import type { City } from './api';
import { useState, useEffect, useRef } from 'react';
import { useI18n } from './i18n';
import { createSearchTracker, track, type SearchTracker } from './utils/analytics';
import { SearchSuggestions, SUGGESTIONS_ID, optionId, suggestionOptions, type SuggestionData, type SuggestionOption } from './SearchSuggestions';
import type { Suggestion } from './search/suggest';
import type { UnifiedTrashCollectionPoint } from './types';

/** The menu button opens the `popover` element with this id (rendered in App) */
export const MENU_POPOVER_ID = 'app-menu';

interface NavbarProps {
  selectedCity: City;
  onCityChange: (city: City) => void;
  searchTerm: string;
  onSearchChange: (term: string) => void;
  /** Enter in the search box: fit the map to the results */
  onSearchSubmit?: () => void;
  /** Results for the current term, sent with the analytics event (null while they're loading) */
  searchSummary?: { term: string; results: number; broadened: boolean } | null;
  /** What to offer under the box while typing (null while the needed city loads) */
  suggestions?: SuggestionData | null;
  onPickSuggestion?: (suggestion: Suggestion) => void;
  onPickStop?: (point: UnifiedTrashCollectionPoint) => void;
  className?: string;
}

export function Navbar({
  selectedCity,
  onCityChange,
  searchTerm,
  onSearchChange,
  onSearchSubmit,
  searchSummary = null,
  suggestions = null,
  onPickSuggestion,
  onPickStop,
  className = '',
}: NavbarProps) {
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const isComposingRef = useRef(false);
  const initialSearchRef = useRef(searchTerm);
  const searchTrackerRef = useRef<SearchTracker | null>(null);
  const searchSummaryRef = useRef(searchSummary);
  const [isFocused, setIsFocused] = useState(false);
  // -1: nothing highlighted, so Enter shows every result
  const [activeIndex, setActiveIndex] = useState(-1);
  const { t } = useI18n();
  const options = suggestions ? suggestionOptions(suggestions) : [];
  const showSuggestions = isFocused && searchTerm.trim() !== '' && suggestions !== null && suggestions.total > 0;

  const pick = (option: SuggestionOption) => {
    searchTrackerRef.current?.commit(searchTerm);
    track('select_search_suggestion', { kind: option.type === 'group' ? option.suggestion.kind : option.type });
    if (option.type === 'group') {
      searchTrackerRef.current?.onChange(option.suggestion.query);
      onPickSuggestion?.(option.suggestion);
    } else if (option.type === 'stop') {
      onPickStop?.(option.point);
    } else {
      onSearchSubmit?.();
    }
    setActiveIndex(-1);
    // Close the list (and the phone keyboard) so the map and results are in view
    inputRef.current?.blur();
  };

  useEffect(() => {
    searchSummaryRef.current = searchSummary;
  }, [searchSummary]);

  useEffect(() => {
    // How many stops each search found, and whether it had to be broadened: the measure of search quality
    const send = (term: string) => {
      const summary = searchSummaryRef.current;
      track('search', {
        search_term: term,
        ...(summary?.term === term && { search_results: summary.results, search_broadened: summary.broadened ? 1 : 0 }),
      });
    };
    const tracker = createSearchTracker(send, { initialTerm: initialSearchRef.current });
    searchTrackerRef.current = tracker;
    return () => {
      tracker.cancel();
      searchTrackerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (isSearchExpanded && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isSearchExpanded]);

  return (
    <header
      className={`sticky top-0 z-50 border-b border-neutral-200/80 bg-white dark:border-neutral-800/80 dark:bg-neutral-950 ${className}`}
      style={{
        paddingTop: 'max(0.25rem, var(--pwa-top-inset))',
        paddingLeft: 'var(--safe-left)',
        paddingRight: 'var(--safe-right)',
      }}
    >
      <div className="relative flex h-14 items-center justify-between gap-3 px-4 md:px-6">
        {/* Left: Logo & Title */}
        <div className={`flex items-center gap-2.5 ${isSearchExpanded ? 'hidden md:flex' : 'flex'}`}>
          <Logo size={26} className="shrink-0 text-neutral-900 dark:text-neutral-100" />
          <h1 className="text-[15px] leading-[1.15] font-bold tracking-tight text-neutral-900 dark:text-neutral-100 sm:text-lg sm:leading-normal">
            {t.appName}
          </h1>
        </div>

        {/* Center: Search Bar */}
        <div className={`flex-1 max-w-xl mx-auto transition-all duration-200 ${
          isSearchExpanded 
            ? 'absolute inset-0 z-10 flex items-center px-4 bg-white dark:bg-neutral-950 md:static md:bg-transparent md:dark:bg-transparent md:p-0' 
            : 'hidden md:block'
        }`}>
          <div className="relative w-full">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <Search className="h-4 w-4 text-neutral-400 dark:text-neutral-500" />
            </div>
            <input
              enterKeyHint="search"
              ref={inputRef}
              type="text"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={showSuggestions}
              aria-controls={showSuggestions ? SUGGESTIONS_ID : undefined}
              aria-activedescendant={showSuggestions && activeIndex >= 0 ? optionId(activeIndex) : undefined}
              aria-label={t.navbar.search}
              value={searchTerm}
              onFocus={() => setIsFocused(true)}
              onChange={(e) => {
                const value = e.target.value;
                setActiveIndex(-1);
                onSearchChange(value);
                searchTrackerRef.current?.onChange(value, isComposingRef.current);
              }}
              onCompositionStart={() => {
                isComposingRef.current = true;
              }}
              onCompositionEnd={(e) => {
                isComposingRef.current = false;
                searchTrackerRef.current?.onChange(e.currentTarget.value, false);
              }}
              onKeyDown={(e) => {
                if (isComposingRef.current) return;
                if (showSuggestions && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
                  e.preventDefault();
                  const step = e.key === 'ArrowDown' ? 1 : -1;
                  // Cycle through the options and back to the box itself (-1)
                  const slots = options.length + 1;
                  setActiveIndex(index => ((index + 1 + step + slots) % slots) - 1);
                  return;
                }
                if (e.key === 'Escape' && showSuggestions) {
                  e.preventDefault();
                  setIsFocused(false);
                  return;
                }
                if (e.key === 'Enter') {
                  const option = showSuggestions && activeIndex >= 0 ? options[activeIndex] : undefined;
                  if (option) {
                    pick(option);
                    return;
                  }
                  searchTrackerRef.current?.commit(e.currentTarget.value);
                  onSearchSubmit?.();
                  setActiveIndex(-1);
                  e.currentTarget.blur();
                }
              }}
              onBlur={(e) => {
                setIsFocused(false);
                if (!isComposingRef.current) {
                  searchTrackerRef.current?.commit(e.currentTarget.value);
                }
              }}
              placeholder={t.navbar.searchPlaceholder}
              className={`h-9 w-full rounded-lg border border-neutral-200 bg-neutral-100/80 pl-9 ${isSearchExpanded ? 'pr-24' : 'pr-14'} text-sm text-neutral-900 placeholder-neutral-400 transition-colors focus:border-neutral-400 focus:bg-white focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder-neutral-500 dark:focus:border-neutral-600 dark:focus:bg-neutral-900`}
            />
            {searchTerm ? (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  searchTrackerRef.current?.onChange('');
                }}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-neutral-400 transition-colors hover:text-neutral-700 dark:hover:text-neutral-200"
                aria-label={t.navbar.clearSearch}
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              isSearchExpanded && (
                <button
                  type="button"
                  onClick={() => setIsSearchExpanded(false)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-xs font-medium text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200 md:hidden"
                >
                  {t.navbar.cancel}
                </button>
              )
            )}
            {showSuggestions && suggestions && (
              <SearchSuggestions data={suggestions} activeIndex={activeIndex} onHover={setActiveIndex} onPick={pick} />
            )}
          </div>
        </div>

        {/* Right: Controls */}
        <div className={`flex items-center gap-2 ${isSearchExpanded ? 'hidden md:flex' : 'flex'}`}>
          <button
            type="button"
            onClick={() => setIsSearchExpanded(true)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 md:hidden"
            aria-label={t.navbar.search}
          >
            <Search className="h-4 w-4" />
          </button>

          <div className="relative">
            <select
              value={selectedCity}
              onChange={(e) => onCityChange(e.target.value as City)}
              aria-label={t.navbar.selectCity}
              className="h-9 cursor-pointer appearance-none rounded-lg border border-neutral-200 bg-white pl-3 pr-8 text-sm font-medium text-neutral-900 transition-colors hover:border-neutral-300 hover:bg-neutral-50 focus:border-neutral-400 focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-neutral-700 dark:hover:bg-neutral-800 dark:focus:border-neutral-600"
            >
              {cityRegistry.getCityOptions().map((option) => (
                <option key={option.value} value={option.value}>
                  {t.cities[option.value as City] ?? option.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400 dark:text-neutral-500" />
          </div>

          <button
            type="button"
            popoverTarget={MENU_POPOVER_ID}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 transition-colors hover:border-neutral-300 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:bg-neutral-800"
            aria-label={t.navbar.openMenu}
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
