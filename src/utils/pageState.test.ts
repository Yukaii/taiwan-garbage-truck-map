import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import {
  hasInitialPosition,
  initialMapView,
  initialSearch,
  resetPageStateForTests,
  saveMapView,
  saveSearch,
  setSharedPointId,
  sharedPointId,
  splitPrivateParams,
  withIncomingLink,
} from './pageState';

const SITE = 'https://garbage.yukai.dev/';
const TAGS = 'utm_source=mcp&utm_medium=referral&utm_campaign=get_schedule&gclid=Cj0abc_123';
// Made-up address and position, not from any visitor
const ADDRESS = '台北市大安區範例路一段99巷9號';
const ADDRESS_Q = encodeURIComponent(ADDRESS);

const INLINE_SCRIPT = (() => {
  const html = require('node:fs').readFileSync(new URL('../../index.html', import.meta.url), 'utf8') as string;
  const match = /<script id="incoming-link">([\s\S]*?)<\/script>/.exec(html);
  if (!match) throw new Error('index.html is missing <script id="incoming-link">');
  return match[1]!;
})();

const globals = globalThis as unknown as Record<string, unknown>;
const original = { window: globals.window, History: globals.History, performance: globals.performance };

interface Page {
  href: string;
  state: unknown;
  /** History changes that went through a (gtag-style) wrapped `replaceState`: counted page views */
  counted: number;
  session: Map<string, string>;
  window: Record<string, unknown>;
}

/** A page at `href`, opened by `navigation` ('navigate', 'reload', 'back_forward'), sharing `session` with earlier pages */
function openPage(href: string, navigation = 'navigate', session = new Map<string, string>()): Page {
  const page: Page = { href, state: { kept: true }, counted: 0, session, window: {} };
  class FakeHistory {
    get state() {
      return page.state;
    }
    replaceState(state: unknown, _title: string, url: string) {
      page.state = state;
      page.href = new URL(url, page.href).toString();
    }
  }
  const history = new FakeHistory();
  history.replaceState = (...args) => {
    page.counted++;
    FakeHistory.prototype.replaceState.apply(history, args);
  };
  page.window = {
    history,
    sessionStorage: {
      getItem: (key: string) => session.get(key) ?? null,
      setItem: (key: string, value: string) => session.set(key, value),
      removeItem: (key: string) => session.delete(key),
    },
    get location() {
      const url = new URL(page.href);
      return { href: page.href, search: url.search, pathname: url.pathname, hash: url.hash, origin: url.origin };
    },
  };
  globals.window = page.window;
  globals.History = FakeHistory;
  globals.performance = { getEntriesByType: () => [{ type: navigation }] };
  resetPageStateForTests();
  return page;
}

/** What index.html does first: the inline script, run against this page */
function runInlineScript(page: Page) {
  new Function('window', INLINE_SCRIPT)(page.window);
}

beforeEach(() => resetPageStateForTests());
afterEach(() => {
  Object.assign(globals, original);
  resetPageStateForTests();
});

describe('the inline script in index.html', () => {
  test('takes the position, search and stop out of the address and keeps everything else as written', () => {
    const page = openPage(`${SITE}?lat=25.033964&${TAGS}&lng=121.543872&zoom=16&q=${ADDRESS_Q}&lang=en&bins=1&point=taipei-sabc#top`);
    runInlineScript(page);
    expect(page.href).toBe(`${SITE}?${TAGS}&lang=en&bins=1#top`);
    expect(page.window.__incomingLink).toEqual({ lat: '25.033964', lng: '121.543872', zoom: '16', q: ADDRESS, point: 'taipei-sabc' });
    // Before gtag.js exists, so this is not a page view either way; the history state survives
    expect(page.state).toEqual({ kept: true });
  });

  test('decodes + as a space and survives malformed escapes', () => {
    const page = openPage(`${SITE}?q=%E5%A4%A7%E5%AE%89+%E5%8D%80&point=%E0%A4%A&utm_source=x%`);
    runInlineScript(page);
    expect(page.href).toBe(`${SITE}?utm_source=x%`);
    expect(page.window.__incomingLink).toEqual({ q: '大安 區', point: '%E0%A4%A' });
  });

  test('leaves a clean address untouched and still reports that it ran', () => {
    for (const href of [SITE, `${SITE}?${TAGS}`, `${SITE}?quality=1&my_q=2`]) {
      const page = openPage(href);
      runInlineScript(page);
      expect(page.href).toBe(href);
      expect(page.counted).toBe(0);
      expect(page.window.__incomingLink).toEqual({});
    }
  });

  test('agrees with splitPrivateParams', () => {
    const href = `${SITE}?zoom=12&utm_source=share&q=a+b&gbraid=x#h`;
    const page = openPage(href);
    runInlineScript(page);
    expect(splitPrivateParams(href)).toEqual({ clean: page.href, link: page.window.__incomingLink as Record<string, string> });
  });
});

describe('incoming links', () => {
  test('an old ?lat=&lng=&zoom= link opens there and the map does not jump to the visitor', () => {
    runInlineScript(openPage(`${SITE}?lat=25.04&lng=121.51&zoom=15.5`));
    expect(initialMapView()).toEqual({ lat: 25.04, lng: 121.51, zoom: 15.5 });
    expect(hasInitialPosition()).toBe(true);
    expect(initialSearch()).toBe('');
  });

  test('a ?q= link (static pages, SearchAction) fills the search box', () => {
    runInlineScript(openPage(`${SITE}?q=${encodeURIComponent('大安區')}`));
    expect(initialSearch()).toBe('大安區');
    expect(initialMapView()).toBeNull();
    expect(hasInitialPosition()).toBe(false);
  });

  test('a shared ?point= link opens the stop once', () => {
    const page = openPage(`${SITE}?point=taipei-sabc&utm_source=share`);
    runInlineScript(page);
    expect(page.href).toBe(`${SITE}?utm_source=share`);
    expect(sharedPointId()).toBe('taipei-sabc');
    expect(hasInitialPosition()).toBe(true);
    setSharedPointId(null);
    // A reload after the stop was opened doesn't open it again
    runInlineScript(openPage(`${SITE}?utm_source=share`, 'reload', page.session));
    expect(sharedPointId()).toBeNull();
  });

  test('invalid positions are ignored', () => {
    for (const query of ['lat=abc&lng=121&zoom=12', 'lat=25&lng=121', 'lat=95&lng=121&zoom=12', 'lat=25&lng=121&zoom=99']) {
      runInlineScript(openPage(`${SITE}?${query}`));
      expect(initialMapView()).toBeNull();
    }
  });

  test('if the inline script did not run, the app cleans the address itself, without a page view', () => {
    const page = openPage(`${SITE}?q=${ADDRESS_Q}&lat=25&lng=121&zoom=12&utm_source=x`);
    expect(initialSearch()).toBe(ADDRESS);
    expect(page.href).toBe(`${SITE}?utm_source=x`);
    expect(page.counted).toBe(0);
  });
});

describe('reload restore', () => {
  test('a reload restores the view and search; the address stays clean', () => {
    const first = openPage(SITE);
    runInlineScript(first);
    expect(hasInitialPosition()).toBe(false);
    saveMapView({ lat: 25.0339, lng: 121.5438, zoom: 16.25 });
    saveSearch(ADDRESS);
    expect(first.href).toBe(SITE);
    expect(first.counted).toBe(0);

    for (const navigation of ['reload', 'back_forward']) {
      const again = openPage(SITE, navigation, first.session);
      runInlineScript(again);
      expect(initialMapView()).toEqual({ lat: 25.0339, lng: 121.5438, zoom: 16.25 });
      expect(initialSearch()).toBe(ADDRESS);
      expect(hasInitialPosition()).toBe(true);
    }
  });

  test('a fresh visit in the same tab starts from the default view, as a plain URL did', () => {
    const first = openPage(SITE);
    saveMapView({ lat: 25, lng: 121, zoom: 14 });
    saveSearch('x');
    openPage(SITE, 'navigate', first.session);
    expect(initialMapView()).toBeNull();
    expect(initialSearch()).toBe('');
    expect(first.session.size).toBe(0);
  });

  test('a link replaces whatever the tab had saved', () => {
    const first = openPage(SITE);
    saveMapView({ lat: 25, lng: 121, zoom: 14 });
    saveSearch('old');
    runInlineScript(openPage(`${SITE}?point=taipei-sabc`, 'navigate', first.session));
    expect(initialSearch()).toBe('');
    expect(initialMapView()).toBeNull();
    expect(sharedPointId()).toBe('taipei-sabc');
  });

  test('storage that throws just loses the state', () => {
    const page = openPage(SITE);
    page.window.sessionStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    saveMapView({ lat: 25, lng: 121, zoom: 14 });
    expect(initialMapView()).toEqual({ lat: 25, lng: 121, zoom: 14 });
  });
});

describe('withIncomingLink', () => {
  test('puts back the link this visit arrived with, never the current view or search', () => {
    const page = openPage(`${SITE}?point=taipei-sabc&q=${encodeURIComponent('大安區')}&lang=ja`);
    runInlineScript(page);
    saveMapView({ lat: 25.1, lng: 121.6, zoom: 17 });
    saveSearch(ADDRESS);
    const url = new URL(withIncomingLink(page.href));
    expect(url.searchParams.get('point')).toBe('taipei-sabc');
    expect(url.searchParams.get('q')).toBe('大安區');
    expect(url.searchParams.get('lang')).toBe('ja');
    expect(url.searchParams.has('lat')).toBe(false);
  });

  test('survives a reload', () => {
    const page = openPage(`${SITE}?point=taipei-sabc`);
    runInlineScript(page);
    expect(sharedPointId()).toBe('taipei-sabc'); // the app reads it at startup
    runInlineScript(openPage(SITE, 'reload', page.session));
    expect(withIncomingLink(SITE)).toBe(`${SITE}?point=taipei-sabc`);
  });

  test('a plain visit adds nothing', () => {
    runInlineScript(openPage(SITE));
    saveMapView({ lat: 25, lng: 121, zoom: 14 });
    expect(withIncomingLink(SITE)).toBe(SITE);
  });
});
