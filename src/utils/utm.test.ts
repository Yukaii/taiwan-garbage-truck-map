import { afterEach, describe, expect, test } from 'bun:test';
import { externalBrowserUrl, type PlatformInfo } from './platform';
import { generateShareUrl, siteShareUrl } from './share';
import { cleanUtmAfterAnalytics, withoutUtm } from './utm';

const TAGS = 'utm_source=mcp&utm_medium=referral&utm_campaign=get_schedule';
const SITE = 'https://garbage.yukai.dev/';
const globals = globalThis as unknown as Record<string, unknown>;
const original = { window: globals.window, History: globals.History };

/** A page at `href` whose `history.replaceState` is wrapped the way gtag.js wraps it. */
function openPage(href: string, gtag?: (...args: unknown[]) => void) {
  const page = { href, countedByAnalytics: 0, state: { kept: true } as unknown };
  class FakeHistory {
    get state() {
      return page.state;
    }
    replaceState(state: unknown, _title: string, url: string) {
      page.state = state;
      page.href = url;
    }
  }
  const history = new FakeHistory();
  history.replaceState = (...args) => {
    page.countedByAnalytics++;
    FakeHistory.prototype.replaceState.apply(history, args);
  };
  globals.History = FakeHistory;
  globals.window = {
    innerWidth: 1200,
    history,
    gtag,
    get location() {
      return { href: page.href, origin: new URL(page.href).origin };
    },
  };
  return page;
}

afterEach(() => {
  Object.assign(globals, original);
});

describe('withoutUtm', () => {
  test('drops every utm_ parameter and leaves the rest exactly as written', () => {
    expect(withoutUtm(`${SITE}?q=%E5%85%AC%E5%9C%92%20x&${TAGS}&lat=25.04&bins=1&utm_id=7#top`)).toBe(`${SITE}?q=%E5%85%AC%E5%9C%92%20x&lat=25.04&bins=1#top`);
    expect(withoutUtm(`${SITE}?${TAGS}`)).toBe(SITE);
  });

  test('returns untagged URLs unchanged', () => {
    for (const href of [SITE, `${SITE}?q=utm_source&x=#h`, `${SITE}?my_utm_source=a`]) expect(withoutUtm(href)).toBe(href);
  });
});

describe('links made from the current page', () => {
  test('a shared stop carries the stop, not the visitor\'s campaign, position or search', () => {
    openPage(`${SITE}?lang=en&${TAGS}`);
    expect(generateShareUrl('taipei-abc')).toBe(`${SITE}?lang=en&point=taipei-abc`);
    // The address no longer holds these, but a share link must never pick them up
    openPage(`${SITE}?lat=25.04&lng=121.5&zoom=16&q=x&point=taipei-old&${TAGS}`);
    expect(generateShareUrl('taipei-abc')).toBe(`${SITE}?point=taipei-abc`);
  });

  test('the site-share link keeps its own tag', () => {
    openPage(`${SITE}?${TAGS}`);
    expect(siteShareUrl()).toBe(`${SITE}?utm_source=share&utm_medium=copy`);
  });

  test('leaving an in-app browser drops the tags', () => {
    const info = { isAndroid: true, isIOS: false } as PlatformInfo;
    expect(externalBrowserUrl({ ...info, inApp: 'line' }, `${SITE}?lat=25&${TAGS}`)).toBe(`${SITE}?lat=25&openExternalBrowser=1`);
    expect(externalBrowserUrl({ ...info, inApp: 'instagram' }, `${SITE}?lat=25&${TAGS}`)).toBe('intent://garbage.yukai.dev/?lat=25#Intent;scheme=https;package=com.android.chrome;end');
  });
});

describe('cleanUtmAfterAnalytics', () => {
  test('waits for analytics, then cleans the URL as it is by then, without a counted history change', () => {
    const calls: unknown[][] = [];
    const page = openPage(`${SITE}?point=taipei-a&${TAGS}#h`, (...args) => calls.push(args));
    cleanUtmAfterAnalytics('G-TEST');
    expect(calls.map(c => c.slice(0, 3))).toEqual([['get', 'G-TEST', 'session_id']]);
    expect(page.href).toContain('utm_source=mcp');

    page.href = `${SITE}?lat=25&${TAGS}#h`; // the app moved on while gtag.js was loading
    (calls[0]![3] as () => void)();
    expect(page.href).toBe(`${SITE}?lat=25#h`);
    expect(page.state).toEqual({ kept: true });
    expect(page.countedByAnalytics).toBe(0);
  });

  test('does nothing without tags, without an ID or without gtag', () => {
    let calls = 0;
    const gtag = () => {
      calls++;
    };
    openPage(`${SITE}?lat=25`, gtag);
    cleanUtmAfterAnalytics('G-TEST');
    openPage(`${SITE}?${TAGS}`, gtag);
    cleanUtmAfterAnalytics(undefined);
    expect(calls).toBe(0);

    const page = openPage(`${SITE}?${TAGS}`);
    cleanUtmAfterAnalytics('G-TEST');
    expect(page.href).toBe(`${SITE}?${TAGS}`);
  });
});
