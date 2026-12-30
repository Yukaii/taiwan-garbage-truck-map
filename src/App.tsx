import { lazy, Suspense, useEffect, useRef, useState, useMemo } from 'react';
import { ChevronUp, MessageSquarePlus, RotateCw } from 'lucide-react';
import type { TimeFilterMode } from './TimeFilter';
import {
  fetchMultipleCities,
  getCitiesInViewport,
  MIN_DATA_LOAD_ZOOM,
  getPointStatus,
  isServedToday,
  isWithinTimeWindow,
  type City
} from './api';
import { refreshHolidays } from './holidays/holidays';
import { taipeiClock, type TaipeiClock } from './utils/taipeiTime';
import { cityRegistry } from './cities/cityRegistry';
import { searchableStopText, useStopText, type StopTranslations } from './i18n/stopTranslations';
import { normalizeSearchText, normalizeStopText, parseQuery, runSearch, type SearchEntry } from './search/query';
import { SearchStatus } from './SearchStatus';
import { buildSuggestions, soonestFirst, suggestionWords, type Suggestion } from './search/suggest';
import type { SuggestionData } from './SearchSuggestions';
import { track } from './utils/analytics';
import type { UnifiedTrashCollectionPoint } from './types';
import './App.css';
import AdSense from './AdSense';
import { updateThemeColor, initializeThemeColor } from './utils/themeColor';
import { readThemePreference, resolveDark, systemPrefersDark, writeThemePreference, type ThemePreference } from './utils/theme';
import { useFavorites } from './hooks/useFavorites';
import { useDataMeta, oldestUpdate } from './hooks/useDataMeta';
import { useIosPwaBlurWorkaround } from './hooks/useIosPwaBlurWorkaround';
import { useVisibleViewportHeight } from './hooks/useVisibleViewportHeight';
import { getCityFromPointId } from './utils/share';
import { initialSearch, saveSearch, sharedPointId } from './utils/pageState';
import { MENU_POPOVER_ID, Navbar } from './Navbar';
import { FilterBar } from './FilterBar';
import { formatList, useI18n } from './i18n';
import { privacyPath } from './i18n/locales';

// Split MapLibre (~1 MB + CSS) and on-demand dialogs out of the initial bundle so the
// app shell paints and becomes interactive without waiting for the map engine to parse.
const TrashMap = lazy(() => import('./Map'));
const AboutModal = lazy(() => import('./AboutModal'));
const Menu = lazy(() => import('./Menu').then(module => ({ default: module.Menu })));

// Each stop's search text, worked out on its first search and kept with the point object (api.ts
// reuses them across city loads). Building it for every stop (Chinese, English and kanji forms,
// normalized) cost ~80 ms on a desktop for New Taipei alone, on each load and before anyone typed.
const searchEntryCache = new WeakMap<UnifiedTrashCollectionPoint, { translations: StopTranslations | undefined; entry: SearchEntry }>();
function searchEntryFor(point: UnifiedTrashCollectionPoint, translations: StopTranslations | undefined): SearchEntry {
  const cached = searchEntryCache.get(point);
  if (cached && cached.translations === translations) return cached.entry;
  const entry: SearchEntry = {
    text: normalizeStopText(searchableStopText(point, translations)),
    district: normalizeSearchText(point.district),
    city: point.source as City,
  };
  searchEntryCache.set(point, { translations, entry });
  return entry;
}

function App() {
  const { t, locale } = useI18n();
  const [points, setPoints] = useState<UnifiedTrashCollectionPoint[]>([]);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);
  // Whether the first load failed outright; the message is rendered in the current language
  const [error, setError] = useState(false);
  // A `?q=` link's search (the target of the site's SearchAction structured data), or the one before a reload
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  // The term once typing pauses: decides which extra cities to load, so "中山" on the way to
  // "中山北路" doesn't download Keelung
  const [settledTerm, setSettledTerm] = useState(searchTerm);
  // Fit the map to the results once they're in: after Enter, "show on map", or a `?q=` link
  const [pendingFocus, setPendingFocus] = useState(() => searchTerm.trim() !== '');
  const [focusBounds, setFocusBounds] = useState<{ bounds: [[number, number], [number, number]]; id: number } | null>(null);
  // The results list: opened by Enter, a picked suggestion, the pill's 顯示 or a `?q=` link; typing closes it
  const [resultsOpen, setResultsOpen] = useState(() => searchTerm.trim() !== '');
  // A stop picked from the suggestions: the map flies to it and opens its card
  const [focusPoint, setFocusPoint] = useState<{ point: UnifiedTrashCollectionPoint; id: number } | null>(null);
  const [timeFilterMode, setTimeFilterMode] = useState<TimeFilterMode>('all');
  const [showStarredOnly, setShowStarredOnly] = useState(false);
  // Taiwan time and weekday; debug time (About dialog) overrides the minutes only
  const [realClock, setRealClock] = useState<TaipeiClock>(() => taipeiClock());
  const [selectedCity, setSelectedCity] = useState<City>(() => {
    // Check if user has a saved preference
    const saved = localStorage.getItem('selectedCity');
    // Validate saved city exists in registry, otherwise default to first city
    if (saved && cityRegistry.hasCity(saved)) {
      return saved as City;
    }
    return cityRegistry.getCityIds()[0];
  });
  const [loadedCities, setLoadedCities] = useState<City[]>([]);
  const [failedCities, setFailedCities] = useState<City[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [currentZoom, setCurrentZoom] = useState(11);
  // 'system' follows prefers-color-scheme live; only an explicit light/dark choice is saved
  const [themePreference, setThemePreference] = useState<ThemePreference>(() => readThemePreference());
  const [systemDark, setSystemDark] = useState(systemPrefersDark);
  const darkMode = resolveDark(themePreference, systemDark);
  // Mirrors the menu popover's open state so its lazy contents load on first open
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuPopoverRef = useRef<HTMLDivElement>(null);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [scrollToSupport, setScrollToSupport] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<string | null>(null);
  const [isStarredListOpen, setIsStarredListOpen] = useState(false);
  const [viewportBounds, setViewportBounds] = useState<{
    north: number;
    south: number;
    east: number;
    west: number;
  } | null>(null);

  // Favorites hook
  const { starredPointIds, toggleStar, starredCount } = useFavorites();
  const dataMeta = useDataMeta();
  const dataUpdatedAt = oldestUpdate(dataMeta, loadedCities);
  useIosPwaBlurWorkaround();
  useVisibleViewportHeight();

  const handleViewportChange = (bounds: { north: number; south: number; east: number; west: number }, zoom: number) => {
    setViewportBounds(bounds);
    setCurrentZoom(zoom);
  };
  const [debugTime, setDebugTime] = useState<string>('');

  // Initial loading overlay covers the map only until MapLibre is ready; city data
  // fetches in parallel and uses the subtle top-right pill if it finishes after the basemap.
  const initialLoading = !mapLoaded && !error;
  // Data updating state: show subtle indicator instead of blocking UI
  const isUpdatingData = !dataLoaded;

  // Kept on the device for a reload, not in the URL: analytics reads the URL (see utils/pageState.ts)
  useEffect(() => {
    saveSearch(searchTerm);
  }, [searchTerm]);

  // Initialize theme color on mount
  useEffect(() => {
    initializeThemeColor();
  }, []);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const handleThemeChange = (next: ThemePreference) => {
    setThemePreference(next);
    writeThemePreference(next);
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);

    // Update theme-color meta tag for iOS/Android status bar
    updateThemeColor(darkMode);
  }, [darkMode]);

  useEffect(() => {
    // Tick on the minute so countdowns and statuses stay current; also picks up midnight
    const interval = setInterval(() => setRealClock(taipeiClock()), 60000);
    // A backgrounded tab's timers are throttled; resync as soon as it's visible again
    const onVisible = () => document.visibilityState === 'visible' && setRealClock(taipeiClock());
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  // The published holiday changes may be newer than this build; a new clock redraws everything that reads them
  useEffect(() => {
    void refreshHolidays('/holidays.json').then(updated => updated && setRealClock(taipeiClock()));
  }, []);

  const clock = useMemo<TaipeiClock>(() => {
    if (!debugTime) return realClock;
    const [hours, minutes] = debugTime.split(':').map(Number);
    return { ...realClock, minutes: (hours ?? 0) * 60 + (minutes ?? 0) };
  }, [realClock, debugTime]);

  useEffect(() => {
    // Save city preference
    localStorage.setItem('selectedCity', selectedCity);
  }, [selectedCity]);

  // Determine which cities should be loaded based on viewport
  // Also include the city from shared point URL if present
  useEffect(() => {
    const timer = setTimeout(() => setSettledTerm(searchTerm), 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // A search that names a city or district ("台中市…", "岡山區") loads that city even when it isn't in
  // view; an ambiguous district ("中山區": Taipei and Keelung) only if none of its cities is loaded
  const searchCities = useMemo(() => parseQuery(settledTerm).cities, [settledTerm]);

  const citiesToLoad = useMemo(() => {
    const cities = getCitiesInViewport(viewportBounds, currentZoom);
    let result = cities.length === 0 ? [selectedCity] : cities;
    if (searchCities.length > 0 && !searchCities.some(city => result.includes(city))) {
      result = [...result, ...searchCities];
    }
    
    // A shared stop still to open: load its city
    const sharedId = sharedPointId();
    if (sharedId) {
      const sharedPointCity = getCityFromPointId(sharedId);
      if (sharedPointCity && cityRegistry.hasCity(sharedPointCity) && !result.includes(sharedPointCity as City)) {
        result = [...result, sharedPointCity as City];
      }
    }
    
    return result;
  }, [viewportBounds, currentZoom, selectedCity, searchCities]);

  // English stop names also make search work in English (Tianmu finds 天母), and Japanese kanji forms in Japanese
  const stopText = useStopText(citiesToLoad, locale);

  // Check if user is viewing an unsupported area
  const isViewingUnsupportedArea = useMemo(() => {
    // Only show unsupported feedback when zoomed in enough but no cities in viewport
    if (!viewportBounds || currentZoom < MIN_DATA_LOAD_ZOOM) return false;
    const citiesInView = getCitiesInViewport(viewportBounds, currentZoom);
    return citiesInView.length === 0;
  }, [viewportBounds, currentZoom]);

  // Taichung's map data is today's stops only, so it is refetched when the Taiwan date changes
  const loadKey = [
    [...citiesToLoad].sort().join(','),
    citiesToLoad.includes('taichung') ? realClock.weekday : '',
    reloadToken,
  ].join('|');

  // Load data only when the set of cities changes (not on every zoom/pan)
  // biome-ignore lint/correctness/useExhaustiveDependencies: loadKey encodes citiesToLoad (and the weekday/retry token)
  useEffect(() => {
    if (loadKey === loadedKey) return;
    let cancelled = false;
    setDataLoaded(false);

    fetchMultipleCities(citiesToLoad).then(({ points: data, loaded, failed }) => {
      if (cancelled) return;
      setFailedCities(failed);
      // Before anything has loaded there is no map to fall back to; afterwards the banner is enough
      if (loaded.length === 0 && failed.length > 0 && !initialLoadComplete) {
        setError(true);
        return;
      }
      setPoints(data);
      setLoadedCities(loaded);
      setLoadedKey(loadKey);
      setError(false);
      setDataLoaded(true);
      setInitialLoadComplete(true);
    });
    return () => {
      cancelled = true;
    };
  }, [loadKey]);

  const retryLoad = () => {
    setError(false);
    setReloadToken(token => token + 1);
  };

  // Search and starred filters don't depend on the clock, so they aren't redone every minute.
  // The index is only needed (and only built) while there is something to search for.
  const searching = searchTerm.trim() !== '';
  const searchEntries = useMemo<SearchEntry[] | null>(
    () => (searching ? points.map(point => searchEntryFor(point, stopText.translations[point.source as City])) : null),
    [searching, points, stopText.translations],
  );
  const parsedQuery = useMemo(() => parseQuery(searchTerm), [searchTerm]);
  const searchResult = useMemo(
    () => (searchEntries ? runSearch(searchEntries, parsedQuery) : null),
    [searchEntries, parsedQuery],
  );
  // Still fetching a city the query names (results would be missing, not absent)
  const searchWaiting =
    parsedQuery.cities.length > 0 &&
    !parsedQuery.cities.some(city => loadedCities.includes(city) || failedCities.includes(city));

  // Gate the starred-ID dependency on showStarredOnly so starring/unstarring a stop while
  // viewing all stops doesn't allocate a new points array and cascade into the map.
  const activeStarredIds = showStarredOnly ? starredPointIds : null;
  const searchedPoints = useMemo(() => {
    let filtered = searchResult ? searchResult.matches.map(index => points[index]!) : points;
    if (activeStarredIds) {
      const starred = new Set(activeStarredIds);
      filtered = filtered.filter(point => starred.has(point.id));
    }
    return filtered;
  }, [points, searchResult, activeStarredIds]);

  // While typing: the roads, villages, routes and districts among the matches, and the soonest stops
  const suggestions = useMemo<SuggestionData | null>(() => {
    if (!searchResult || !searchTerm.trim() || searchWaiting || !dataLoaded) return null;
    const matches = searchResult.matches.map(index => points[index]!);
    return {
      groups: buildSuggestions(matches, suggestionWords(parsedQuery, searchResult.searched), searchTerm),
      stops: soonestFirst(matches, clock).slice(0, 3).map(point => ({ point, status: getPointStatus(point, clock) })),
      total: matches.length,
    };
  }, [searchTerm, searchWaiting, dataLoaded, searchResult, points, parsedQuery, clock]);

  const showResults = () => {
    setPendingFocus(true);
    if (!resultsOpen) track('open_search_results');
    setResultsOpen(true);
  };
  const changeSearch = (term: string) => {
    setSearchTerm(term);
    setResultsOpen(false);
  };
  const pickSuggestion = (suggestion: Suggestion) => {
    setSearchTerm(suggestion.query);
    showResults();
  };
  const pickStop = (point: UnifiedTrashCollectionPoint) => {
    setFocusPoint(previous => ({ point, id: (previous?.id ?? 0) + 1 }));
  };

  // Fit the map to the results once the cities they need have loaded
  useEffect(() => {
    if (!pendingFocus) return;
    if (!searchTerm.trim()) {
      setPendingFocus(false);
      return;
    }
    if (!dataLoaded || searchWaiting || settledTerm !== searchTerm) return;
    setPendingFocus(false);
    if (searchedPoints.length === 0) return;
    let west = Infinity, south = Infinity, east = -Infinity, north = -Infinity;
    for (const point of searchedPoints) {
      const lng = parseFloat(point.longitude);
      const lat = parseFloat(point.latitude);
      west = Math.min(west, lng);
      east = Math.max(east, lng);
      south = Math.min(south, lat);
      north = Math.max(north, lat);
    }
    setFocusBounds(previous => ({ bounds: [[west, south], [east, north]], id: (previous?.id ?? 0) + 1 }));
  }, [pendingFocus, searchTerm, settledTerm, dataLoaded, searchWaiting, searchedPoints]);

  const filteredPoints = useMemo(() => {
    if (timeFilterMode === 'all') return searchedPoints;
    if (timeFilterMode === 'now') {
      return searchedPoints.filter(point => getPointStatus(point, clock) === 'active');
    }
    const windowMinutes = { '30min': 30, '1hour': 60, '3hours': 180 }[timeFilterMode];
    return searchedPoints.filter(point =>
      isServedToday(point, clock) &&
      isWithinTimeWindow(point.arrivalTime, point.departureTime, clock.minutes, windowMinutes)
    );
  }, [searchedPoints, timeFilterMode, clock]);

  // The list shows once there's something in it; until then (loading, nothing found) the pill speaks
  const resultsPanel =
    resultsOpen && searchResult && searchTerm.trim() && dataLoaded && !searchWaiting && searchedPoints.length > 0
      ? {
          title: searchResult.broadened ? searchResult.searched : searchTerm.trim(),
          broadened: searchResult.broadened,
          points: filteredPoints,
          total: searchedPoints.length,
        }
      : null;

  // Active and upcoming counts for the time filter (stops not served today count as neither)
  const { activeCount, upcomingCount } = useMemo(() => {
    let active = 0;
    let upcoming = 0;
    for (const point of points) {
      const status = getPointStatus(point, clock);
      if (status === 'active') active++;
      else if (status === 'upcoming') upcoming++;
    }
    return { activeCount: active, upcomingCount: upcoming };
  }, [points, clock]);

  const handleMapLoaded = () => {
    setMapLoaded(true);
    window.dispatchEvent(new Event('app:map-ready'));
  };

  // The shell is exactly the visible viewport (100dvh, or the area above the keyboard while typing
  // on iOS, see useVisibleViewportHeight): 100vh runs under in-app browsers' bottom toolbars.
  return (
    <div className="flex h-[var(--app-height,100dvh)] w-full flex-col overflow-hidden bg-white dark:bg-neutral-950">
      {/* Real fixed opaque top cap for iOS 26/27 standalone PWA scroll-edge sampling */}
      <div className="ios-pwa-top-cap" aria-hidden="true" />
      <Navbar
        selectedCity={selectedCity}
        onCityChange={setSelectedCity}
        searchTerm={searchTerm}
        onSearchSubmit={showResults}
        suggestions={suggestions}
        onPickSuggestion={pickSuggestion}
        onPickStop={pickStop}
        searchSummary={searchResult && searchTerm.trim() && !searchWaiting && dataLoaded ? { term: searchTerm.trim(), results: searchResult.matches.length, broadened: searchResult.broadened } : null}
        onSearchChange={changeSearch}
      />
      <FilterBar
        timeFilterMode={timeFilterMode}
        onTimeFilterChange={setTimeFilterMode}
        showStarredOnly={showStarredOnly}
        onToggleStarred={() => setShowStarredOnly(!showStarredOnly)}
        activeCount={activeCount}
        upcomingCount={upcomingCount}
        isStarredListOpen={isStarredListOpen}
        onToggleStarredList={() => setIsStarredListOpen(!isStarredListOpen)}
        starredCount={starredCount}
      />
      {/* Native popover: the navbar button toggles it, and the browser closes it on an outside
          click or Esc. Unstyled so nothing shows while the menu's chunk loads on first open */}
      <div
        ref={menuPopoverRef}
        id={MENU_POPOVER_ID}
        popover="auto"
        onToggle={event => setIsMenuOpen(event.newState === 'open')}
        className="fixed top-[calc(3.5rem+max(0.25rem,var(--pwa-top-inset)))] right-[max(1rem,var(--safe-right))] bottom-auto left-auto m-0 overflow-visible border-0 bg-transparent p-0 md:right-[max(1.5rem,var(--safe-right))]"
      >
        {isMenuOpen && (
          <Suspense fallback={null}>
            <Menu
              onClose={() => menuPopoverRef.current?.hidePopover()}
              themePreference={themePreference}
              onThemeChange={handleThemeChange}
              onAboutClick={() => {
                setScrollToSupport(false);
                setIsAboutOpen(true);
              }}
              onSupportClick={() => {
                setScrollToSupport(true);
                setIsAboutOpen(true);
              }}
            />
          </Suspense>
        )}
      </div>

      <main id="main-content" className="flex min-h-0 flex-1 flex-col" style={{ paddingLeft: 'env(safe-area-inset-left)', paddingRight: 'env(safe-area-inset-right)' }}>
        <section className="relative min-h-[320px] flex-1 overflow-hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
          {/* Full-screen loading only on initial load */}
          {initialLoading && (
            <div className="absolute inset-0 z-50 flex h-full w-full flex-col items-center justify-center bg-white dark:bg-neutral-950">
              <div className="h-10 w-10 rounded-full border-3 border-neutral-200 border-t-neutral-900 spinner dark:border-neutral-800 dark:border-t-neutral-100" />
              <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">{t.app.loadingMap}</p>
            </div>
          )}
          {error && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white px-4 dark:bg-neutral-950">
              <p className="text-sm font-medium text-red-600 dark:text-red-400">{t.app.loadError}</p>
              <button
                type="button"
                onClick={retryLoad}
                className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                <RotateCw className="h-4 w-4" aria-hidden="true" />
                {t.app.retry}
              </button>
            </div>
          )}
          {/* Mount the map immediately so MapLibre and tiles load in parallel with city JSON */}
          {!error && (
            <>
              <Suspense fallback={null}>
                <TrashMap
                  points={selectedRoute ? points : filteredPoints}
                  focusBounds={focusBounds}
                  searchActive={searchTerm.trim() !== '' && !selectedRoute}
                  focusPoint={focusPoint}
                  searchResults={resultsPanel}
                  onCloseSearchResults={() => setResultsOpen(false)}
                  darkMode={darkMode}
                  onMapLoaded={handleMapLoaded}
                  selectedRoute={selectedRoute}
                  onRouteSelect={setSelectedRoute}
                  onViewportChange={handleViewportChange}
                  clock={clock}
                  starredPointIds={starredPointIds}
                  onToggleStar={toggleStar}
                  isStarredListOpen={isStarredListOpen}
                  onCloseStarredList={() => setIsStarredListOpen(false)}
                  allPoints={points}
                  loadedCities={loadedCities}
                  holidayBanner={dataLoaded && failedCities.length === 0 && !searchTerm.trim()}
                />
              </Suspense>
              {/* What the search found (or why not); hidden in the route view, which shows every stop */}
              {searchTerm.trim() && !selectedRoute && mapLoaded && !resultsPanel && (
                <SearchStatus
                  term={searchTerm.trim()}
                  searching={!dataLoaded || searchWaiting}
                  total={searchedPoints.length}
                  visible={filteredPoints.length}
                  broadened={searchResult?.broadened ? searchResult.searched : null}
                  onShow={showResults}
                  onClear={() => setSearchTerm('')}
                  belowBanner={failedCities.length > 0 && dataLoaded}
                />
              )}
              {/* Subtle loading indicator for data updates */}
              {failedCities.length > 0 && dataLoaded && (
                <div role="alert" className="absolute top-3 left-3 right-3 z-20 mx-auto flex max-w-md items-center gap-3 rounded-xl border border-red-200 bg-red-50/95 px-4 py-3 text-sm text-red-800 shadow-lg backdrop-blur-md dark:border-red-900/80 dark:bg-red-950/90 dark:text-red-200">
                  <span className="flex-1">
                    {t.app.cityLoadFailed(formatList(failedCities.map(city => t.cities[city]), locale))}
                  </span>
                  <button
                    type="button"
                    onClick={retryLoad}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-red-200 bg-white/80 px-2.5 text-xs font-medium text-red-800 transition-colors hover:bg-red-100 dark:border-red-800 dark:bg-red-900/60 dark:text-red-100 dark:hover:bg-red-900"
                  >
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.app.retry}
                  </button>
                </div>
              )}
              {isUpdatingData && mapLoaded && (
                <div className="absolute top-3 right-14 z-20 flex h-9 items-center gap-2 rounded-lg border border-neutral-200 bg-white/95 px-3 shadow-md backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-900/95">
                  <div className="h-3.5 w-3.5 rounded-full border-2 border-neutral-200 border-t-sky-600 spinner dark:border-neutral-700 dark:border-t-sky-400" />
                  <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">{t.app.loadingCities}</span>
                </div>
              )}
              {/* Feedback button for unsupported areas */}
              {isViewingUnsupportedArea && (
                <div className="absolute bottom-20 left-3 right-3 z-20 mx-auto max-w-md rounded-xl border border-amber-200 bg-amber-50/95 px-4 py-3 shadow-lg backdrop-blur-md dark:border-amber-900/80 dark:bg-amber-950/90 md:bottom-4 md:left-3 md:right-auto">
                  <div className="flex items-start gap-3">
                    <MessageSquarePlus className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <div className="min-w-0 flex-1">
                      <p className="mb-1 text-sm font-semibold text-amber-950 dark:text-amber-100">
                        {t.app.unsupportedTitle}
                      </p>
                      <p className="mb-2 text-xs leading-relaxed text-amber-800 dark:text-amber-200/90">
                        {t.app.unsupportedBody(formatList(cityRegistry.getCityIds().map(city => t.cities[city]), locale))}
                      </p>
                      <a
                        href={`https://github.com/Yukaii/taiwan-garbage-truck-map/issues/new?title=${encodeURIComponent(t.app.requestCityIssueTitle)}&body=${encodeURIComponent(t.app.requestCityIssueBody)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 underline-offset-4 hover:underline dark:text-amber-300"
                      >
                        {t.app.requestCity}
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

      </main>

      {/* Ad Section - Mobile and Desktop */}
      {import.meta.env.VITE_ADSENSE_CLIENT_ID && import.meta.env.VITE_ADSENSE_SLOT_ID && (
        <aside className="border-t border-neutral-200/80 bg-neutral-50 px-4 py-3 dark:border-neutral-800/80 dark:bg-neutral-950" style={{ paddingLeft: 'max(1rem, env(safe-area-inset-left))', paddingRight: 'max(1rem, env(safe-area-inset-right))' }}>
          <div className="mx-auto max-w-5xl">
            <div className="mb-2 text-center text-[10px] text-neutral-400 dark:text-neutral-500">
              {t.app.ad}
            </div>
            <AdSense
              client={import.meta.env.VITE_ADSENSE_CLIENT_ID}
              slot={import.meta.env.VITE_ADSENSE_SLOT_ID}
              format="auto"
              responsive={true}
              className="mx-auto max-w-3xl"
            />
          </div>
        </aside>
      )}

      <footer className="hidden flex-wrap items-center justify-between gap-x-5 gap-y-1 border-t border-neutral-200/80 bg-neutral-50 py-2 text-xs text-neutral-500 dark:border-neutral-800/80 dark:bg-neutral-950 dark:text-neutral-400 md:flex" style={{ paddingLeft: 'max(1.5rem, env(safe-area-inset-left))', paddingRight: 'max(1.5rem, env(safe-area-inset-right))', paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}>
        <nav aria-label="各縣市垃圾車時間表" lang="zh-Hant-TW" className="group flex items-center gap-4">
          <button
            type="button"
            popoverTarget="city-schedules"
            className="inline-flex min-h-6 cursor-pointer items-center gap-1 font-medium text-neutral-700 [anchor-name:--schedule-toggle] hover:text-sky-600 dark:text-neutral-300 dark:hover:text-sky-400"
          >
            各縣市垃圾車時間表
            <ChevronUp aria-hidden="true" className="size-3.5 group-has-[:popover-open]:rotate-180" />
          </button>
          {/* Keep every Chinese schedule link in the initial DOM for crawlers that render JS
              and skip index.html's noscript links. The native popover controls visibility only. */}
          <div
            id="city-schedules"
            popover="auto"
            className="fixed top-auto right-auto bottom-24 left-[max(1.5rem,var(--safe-left))] m-0 max-h-[60dvh] overflow-y-auto overscroll-contain rounded-xl border border-neutral-200 bg-white p-2 text-neutral-700 shadow-xl supports-[bottom:anchor(top)]:bottom-[calc(anchor(--schedule-toggle_top,5.25rem)+0.75rem)] dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"
          >
            <div className="grid grid-cols-3 gap-x-1">
              {cityRegistry.getAllAdapters().map(adapter => (
                <a
                  key={adapter.cityId}
                  href={`/${adapter.cityId}/`}
                  className="rounded-lg px-3 py-2 text-sm hover:bg-neutral-100 focus-visible:outline-offset-[-2px] dark:hover:bg-neutral-800"
                >
                  {adapter.displayName}垃圾車時間表
                </a>
              ))}
            </div>
          </div>
          <a href="/live/" className="underline-offset-4 hover:text-sky-600 hover:underline dark:hover:text-sky-400">
            各縣市即時動態
          </a>
          <a href="/bins/taipei/" className="underline-offset-4 hover:text-sky-600 hover:underline dark:hover:text-sky-400">
            台北市垃圾桶位置
          </a>
        </nav>
        <span className="order-last basis-full xl:order-none xl:flex-1 xl:text-center">
          {t.app.dataSource}
          {dataUpdatedAt && t.app.dataUpdatedAt(dataUpdatedAt)}
          {t.app.dataDisclaimer}
          <button
            onClick={() => {
              setScrollToSupport(false);
              setIsAboutOpen(true);
            }}
            className="ml-1 font-medium text-sky-600 underline-offset-4 hover:underline dark:text-sky-400"
            type="button"
          >
            {t.app.readMore}
          </button>
        </span>
        <div className="flex items-center gap-4">
          <button
            onClick={() => {
              setScrollToSupport(true);
              setIsAboutOpen(true);
            }}
            className="font-medium text-sky-600 underline-offset-4 hover:underline dark:text-sky-400"
            type="button"
          >
            {t.app.buyCoffee}
          </button>
          <a
            href="https://github.com/Yukaii/taiwan-garbage-truck-map/issues"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-sky-600 underline-offset-4 hover:underline dark:text-sky-400"
          >
            {t.app.reportIssue}
          </a>
          <a
            href={privacyPath(locale)}
            className="underline-offset-4 hover:text-neutral-700 hover:underline dark:hover:text-neutral-200"
          >
            {t.menu.privacy}
          </a>
        </div>
      </footer>

      {isAboutOpen && (
        <Suspense fallback={null}>
          <AboutModal
            open={isAboutOpen}
            onClose={() => {
              setIsAboutOpen(false);
              setScrollToSupport(false);
            }}
            totalPoints={points.length}
            activeCount={activeCount}
            upcomingCount={upcomingCount}
            debugTime={debugTime}
            onDebugTimeChange={setDebugTime}
            scrollToSupport={scrollToSupport}
            dataMeta={dataMeta}
          />
        </Suspense>
      )}
    </div>
  );
}

export default App;
