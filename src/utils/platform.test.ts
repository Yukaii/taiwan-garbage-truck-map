import { expect, test } from 'bun:test';
import { canInstallOn, detectBrowserUA, detectInAppUA, externalBrowserUrl, installMode, isIOSUA } from './platform';

const UA = {
  iphoneSafari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
  iphoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/138.0.7204.156 Mobile/15E148 Safari/604.1',
  ipad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15',
  iphoneLine: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari Line/15.10.1',
  iphoneFacebook: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22F76 [FBAN/FBIOS;FBAV/519.0.0.33.105;FBBV/1;FBDV/iPhone16,2;FBMD/iPhone;FBSN/iOS;FBSV/18.5;FBSS/3;FBLC/zh_TW]',
  iphoneInstagram: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 385.0.0.23.83 (iPhone16,2; iOS 18_5; zh_TW)',
  androidChrome: 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36',
  androidLine: 'Mozilla/5.0 (Linux; Android 14; SM-S9180 Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/138.0.7204.63 Mobile Safari/537.36 Line/15.10.2/IAB',
  androidSamsung: 'Mozilla/5.0 (Linux; Android 14; SAMSUNG SM-S9180) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15',
};

test('iOS, including iPads that present as a Mac (touch screen)', () => {
  expect(isIOSUA(UA.iphoneSafari)).toBe(true);
  expect(isIOSUA(UA.ipad, 5)).toBe(true);
  expect(isIOSUA(UA.mac, 0)).toBe(false);
  expect(isIOSUA(UA.androidChrome)).toBe(false);
});

test('browsers, including iOS Chrome (CriOS), which used to read as Safari', () => {
  expect(detectBrowserUA(UA.iphoneSafari)).toBe('safari');
  expect(detectBrowserUA(UA.iphoneChrome)).toBe('chrome');
  expect(detectBrowserUA(UA.androidSamsung)).toBe('samsung');
  expect(detectBrowserUA(UA.androidChrome)).toBe('chrome');
});

test('in-app browsers', () => {
  expect(detectInAppUA(UA.iphoneLine)).toBe('line');
  expect(detectInAppUA(UA.androidLine)).toBe('line');
  expect(detectInAppUA(UA.iphoneFacebook)).toBe('facebook');
  expect(detectInAppUA(UA.iphoneInstagram)).toBe('instagram');
  expect(detectInAppUA(UA.iphoneSafari)).toBeNull();
  expect(detectInAppUA(UA.androidChrome)).toBeNull();
});

test('where installing is possible', () => {
  const base = { isAndroid: false, isIOS: true, isStandalone: false, inApp: null };
  expect(canInstallOn({ ...base, browser: 'safari' })).toBe(true);
  expect(canInstallOn({ ...base, browser: 'chrome' })).toBe(true);
  expect(canInstallOn({ ...base, browser: 'firefox' })).toBe(false);
  expect(canInstallOn({ ...base, browser: 'safari', inApp: 'line' })).toBe(false);
  expect(canInstallOn({ ...base, browser: 'safari', isStandalone: true })).toBe(false);
  expect(canInstallOn({ ...base, isIOS: false, isAndroid: true, browser: 'samsung' })).toBe(true);
});

test('leaving an in-app browser', () => {
  const ios = { isAndroid: false, isIOS: true, isStandalone: false, canInstall: false, browser: 'safari' as const };
  expect(externalBrowserUrl({ ...ios, inApp: 'line' }, 'https://garbage.yukai.dev/?lat=25&lng=121')).toBe('https://garbage.yukai.dev/?lat=25&lng=121&openExternalBrowser=1');
  expect(externalBrowserUrl({ ...ios, inApp: 'facebook' }, 'https://garbage.yukai.dev/')).toBeNull();
  expect(externalBrowserUrl({ ...ios, isIOS: false, isAndroid: true, inApp: 'instagram' }, 'https://garbage.yukai.dev/taipei/?q=1')).toBe(
    'intent://garbage.yukai.dev/taipei/?q=1#Intent;scheme=https;package=com.android.chrome;end',
  );
  expect(installMode({ ...ios, inApp: 'line' })).toBe('inapp');
  expect(installMode({ ...ios, inApp: null, canInstall: true })).toBe('ios');
  expect(installMode({ ...ios, inApp: null, canInstall: true, isStandalone: true })).toBeNull();
});
