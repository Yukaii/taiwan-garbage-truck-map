/**
 * The map's position, the search text and a shared stop are kept on the device, never in the
 * address bar. Google Analytics counts every address change as a page view and records the
 * address, and AdSense sees it too; with the map following the visitor's location, that address
 * was where they are, and a search is often their home address.
 *
 * A link can still carry them (`?lat=&lng=&zoom=`, `?q=`, `?point=`): the inline script at the top
 * of index.html hands them over in `window.__incomingLink` and removes them from the address before
 * anything from Google loads. This module takes them from there, keeps them in `sessionStorage` so
 * a reload restores the view and search as it did when they lived in the URL, and puts them back
 * into a URL only when the visitor shares or copies a link.
 */

/** Query parameters that describe the visitor's view, search or stop: never left in the address. */
export const PRIVATE_PARAMS = ['lat', 'lng', 'zoom', 'q', 'point'] as const;
type PrivateParam = (typeof PRIVATE_PARAMS)[number];
export type IncomingLink = Partial<Record<PrivateParam, string>>;

declare global {
  interface Window {
    /** Set by the inline script in index.html; absent only if it failed (analytics then stays off). */
    __incomingLink?: IncomingLink;
  }
}

export interface MapView {
  lat: number;
  lng: number;
  zoom: number;
}

const KEYS = {
  view: 'page.view',
  search: 'page.search',
  point: 'page.sharedPoint',
  link: 'page.incomingLink',
} as const;

interface PageState {
  view: MapView | null;
  search: string;
  sharedPoint: string | null;
  /** The parameters this visit arrived with (kept across reloads), for "open in browser" */
  link: IncomingLink;
  /** Whether the first view was set by a link or a reload, rather than a fresh visit */
  positioned: boolean;
}

let state: PageState | null = null;

function storage(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function read(key: string): string | null {
  try {
    return storage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    const store = storage();
    if (!store) return;
    if (value === null) store.removeItem(key);
    else store.setItem(key, value);
  } catch {
    // Storage full or blocked (private mode): a reload just starts from the default view
  }
}

function readJson<T>(key: string): T | null {
  try {
    const raw = read(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function validView(view: Partial<MapView> | null | undefined): MapView | null {
  if (!view) return null;
  const { lat, lng, zoom } = view;
  if (typeof lat !== 'number' || typeof lng !== 'number' || typeof zoom !== 'number') return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(zoom)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180 || zoom < 0 || zoom > 24) return null;
  return { lat, lng, zoom };
}

/** `?lat=&lng=&zoom=` (all three, as before) */
export function viewFromLink(link: IncomingLink): MapView | null {
  if (!link.lat || !link.lng || !link.zoom) return null;
  return validView({ lat: Number.parseFloat(link.lat), lng: Number.parseFloat(link.lng), zoom: Number.parseFloat(link.zoom) });
}

/** The address split into the private parameters and the rest, everything else kept exactly as written. */
export function splitPrivateParams(href: string): { clean: string; link: IncomingLink } {
  const url = new URL(href);
  const pairs = url.search ? url.search.slice(1).split('&') : [];
  const link: IncomingLink = {};
  const decode = (raw: string) => {
    try {
      return decodeURIComponent(raw.replace(/\+/g, ' '));
    } catch {
      return raw;
    }
  };
  const kept = pairs.filter(pair => {
    const eq = pair.indexOf('=');
    const key = decode(eq < 0 ? pair : pair.slice(0, eq));
    if (!(PRIVATE_PARAMS as readonly string[]).includes(key)) return true;
    if (!(key in link)) link[key as PrivateParam] = eq < 0 ? '' : decode(pair.slice(eq + 1));
    return false;
  });
  if (kept.length === pairs.length) return { clean: href, link };
  url.search = kept.join('&');
  return { clean: url.toString(), link };
}

/** What the inline script captured; if it didn't run, clean the address here instead. */
function takeIncomingLink(): IncomingLink {
  if (window.__incomingLink) return window.__incomingLink;
  const { clean, link } = splitPrivateParams(window.location.href);
  // Not a page view for Analytics: use the browser's own method in case gtag.js wrapped it
  if (clean !== window.location.href) History.prototype.replaceState.call(window.history, window.history.state, '', clean);
  window.__incomingLink = link;
  return link;
}

/** A reload or back/forward visit, which used to find its state in the URL */
function isReturnVisit(): boolean {
  try {
    const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    return entry?.type === 'reload' || entry?.type === 'back_forward';
  } catch {
    return false;
  }
}

function load(): PageState {
  const link = takeIncomingLink();
  if (Object.keys(link).length > 0) {
    // A link describes the whole state, as its URL did: nothing carries over from earlier in the tab
    const view = viewFromLink(link);
    const next: PageState = {
      view,
      search: link.q ?? '',
      sharedPoint: link.point || null,
      link,
      positioned: view !== null || 'lat' in link || 'lng' in link || 'zoom' in link || !!link.point,
    };
    write(KEYS.view, view && JSON.stringify(view));
    write(KEYS.search, next.search || null);
    write(KEYS.point, next.sharedPoint);
    write(KEYS.link, JSON.stringify(link));
    return next;
  }
  if (isReturnVisit()) {
    const view = validView(readJson<MapView>(KEYS.view));
    return {
      view,
      search: read(KEYS.search) ?? '',
      sharedPoint: read(KEYS.point),
      link: readJson<IncomingLink>(KEYS.link) ?? {},
      positioned: view !== null || read(KEYS.point) !== null,
    };
  }
  // A fresh visit starts fresh, as a plain URL did
  for (const key of Object.values(KEYS)) write(key, null);
  return { view: null, search: '', sharedPoint: null, link: {}, positioned: false };
}

function pageState(): PageState {
  state ??= load();
  return state;
}

/** Where the map opens: a link's position, the view before a reload, or null for the default. */
export function initialMapView(): MapView | null {
  return pageState().view;
}

/** Whether a link or a reload decided the first view (then the map doesn't jump to the visitor). */
export function hasInitialPosition(): boolean {
  return pageState().positioned;
}

export function saveMapView(view: MapView): void {
  const valid = validView(view);
  if (!valid) return;
  pageState().view = valid;
  write(KEYS.view, JSON.stringify(valid));
}

/** The search box's starting text: a `?q=` link's, or the one before a reload */
export function initialSearch(): string {
  return pageState().search;
}

export function saveSearch(term: string): void {
  pageState().search = term;
  write(KEYS.search, term || null);
}

/** A shared stop still to open (`?point=`), kept until the map has opened it. */
export function sharedPointId(): string | null {
  return pageState().sharedPoint;
}

/** Replace the shared stop's ID (legacy IDs are upgraded once their map loads). */
export function setSharedPointId(id: string | null): void {
  pageState().sharedPoint = id;
  write(KEYS.point, id);
}

/**
 * `href` (a clean address) with the parameters this visit arrived with, for the visitor taking the
 * page to another browser: the stop or search someone shared with them, not where their map is now.
 */
export function withIncomingLink(href: string): string {
  const url = new URL(splitPrivateParams(href).clean);
  for (const key of PRIVATE_PARAMS) {
    const value = pageState().link[key];
    if (value !== undefined) url.searchParams.set(key, value);
  }
  return url.toString();
}

/** For tests: forget the loaded state so the next call reads the page again. */
export function resetPageStateForTests(): void {
  state = null;
}
