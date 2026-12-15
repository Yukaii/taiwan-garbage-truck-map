/**
 * Platform detection for the install prompt (src/InstallPrompt.tsx). Detection takes the user agent
 * (and touch points) as arguments so it can be tested with real UA strings.
 */

import { withoutUtm } from './utm';

export type Browser = 'chrome' | 'firefox' | 'safari' | 'edge' | 'samsung' | 'other';
/** Apps whose built-in browser can't install a PWA (and often blocks location). */
export type InAppBrowser = 'line' | 'facebook' | 'instagram' | 'threads' | 'messenger' | 'wechat' | 'other';

export interface PlatformInfo {
  isAndroid: boolean;
  isIOS: boolean;
  isStandalone: boolean;
  canInstall: boolean;
  browser: Browser;
  /** Set inside an app's built-in browser (LINE, Facebook, Instagram…), where installing isn't possible. */
  inApp: InAppBrowser | null;
}

export function isAndroidUA(ua: string): boolean {
  return /Android/i.test(ua);
}

/** iPhone/iPod, and iPads, which since iPadOS 13 present as a Mac but have a touch screen. */
export function isIOSUA(ua: string, maxTouchPoints = 0): boolean {
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  return /Macintosh/i.test(ua) && maxTouchPoints > 1;
}

/** iOS browsers name themselves CriOS/FxiOS/EdgiOS; all of them are Safari underneath. */
export function detectBrowserUA(ua: string): Browser {
  const lower = ua.toLowerCase();
  if (lower.includes('samsungbrowser')) return 'samsung';
  if (lower.includes('edg')) return 'edge'; // Edg/, EdgA/, EdgiOS/
  if (lower.includes('crios') || lower.includes('chrome')) return 'chrome';
  if (lower.includes('fxios') || lower.includes('firefox')) return 'firefox';
  if (lower.includes('safari')) return 'safari';
  return 'other';
}

export function detectInAppUA(ua: string): InAppBrowser | null {
  if (/\bLine\//i.test(ua)) return 'line';
  if (/Barcelona/i.test(ua)) return 'threads';
  if (/Instagram/i.test(ua)) return 'instagram';
  if (/FB_IAB\/MESSENGER|Messenger/i.test(ua)) return 'messenger';
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return 'facebook';
  if (/MicroMessenger/i.test(ua)) return 'wechat';
  // Android WebViews mark themselves with "; wv)"
  if (/; wv\)/.test(ua)) return 'other';
  return null;
}

/**
 * Where installing is possible: Android Chrome/Edge/Samsung (the browser's own prompt) and iOS
 * Safari, Chrome and Edge (Share → Add to Home Screen; iOS 16.4+ for the non-Safari ones).
 */
export function canInstallOn(info: Omit<PlatformInfo, 'canInstall'>): boolean {
  if (info.isStandalone || info.inApp) return false;
  if (info.isIOS) return ['safari', 'chrome', 'edge'].includes(info.browser);
  if (info.isAndroid) return ['chrome', 'edge', 'samsung'].includes(info.browser);
  return false;
}

/** Running from the home screen (Android display-mode, iOS navigator.standalone). */
export function isStandalone(): boolean {
  if (window.matchMedia('(display-mode: standalone)').matches) return true;
  return 'standalone' in navigator && (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function getPlatformInfo(): PlatformInfo {
  const ua = navigator.userAgent;
  const info = {
    isAndroid: isAndroidUA(ua),
    isIOS: isIOSUA(ua, navigator.maxTouchPoints),
    isStandalone: isStandalone(),
    browser: detectBrowserUA(ua),
    inApp: detectInAppUA(ua),
  };
  return { ...info, canInstall: canInstallOn(info) };
}

// localStorage helpers: plain functions (not in hooks) so React Compiler can still compile callers,
// and wrapped so private mode or a full quota never breaks the page

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Not remembered; the prompt may show again
  }
}

/** Dismissed within the last 7 days (then it may show again). */
export function hasUserDismissedInstallPrompt(): boolean {
  const dismissed = read('pwa-install-dismissed');
  if (!dismissed) return false;
  const days = (Date.now() - new Date(dismissed).getTime()) / (1000 * 60 * 60 * 24);
  return days < 7;
}

export function markInstallPromptDismissed(): void {
  write('pwa-install-dismissed', new Date().toISOString());
}

/** Set on Android's `appinstalled`, or when an iOS visitor says they added it ("我已加入"). */
export function markPWAInstalled(): void {
  write('pwa-installed', 'true');
}

export function wasPWAInstalled(): boolean {
  return read('pwa-installed') === 'true';
}

/** Which install card fits: the browser's prompt (Android), Share → Add to Home Screen steps (iOS), or "open in your browser" (in-app). */
export type InstallMode = 'android' | 'ios' | 'inapp';

export function installMode(info: PlatformInfo): InstallMode | null {
  if (info.isStandalone) return null;
  if (info.inApp && (info.isIOS || info.isAndroid)) return 'inapp';
  if (!info.canInstall) return null;
  return info.isIOS ? 'ios' : 'android';
}

/** Whether an install card may show this visit (the share card waits until it can't). */
export function installCardEligible(info: PlatformInfo): boolean {
  const mode = installMode(info);
  if (!mode || hasUserDismissedInstallPrompt()) return false;
  return mode === 'inapp' || !wasPWAInstalled();
}

/**
 * The current page, made to leave the app's built-in browser: LINE honours `openExternalBrowser=1`;
 * Android's other apps open an intent:// link in Chrome. Null on iOS outside LINE (copy the link).
 * Campaign tags are dropped: this page view already counted the click, and the other browser has
 * its own analytics cookie, so keeping them would count one click as two visits.
 */
export function externalBrowserUrl(info: PlatformInfo, href: string): string | null {
  const url = new URL(withoutUtm(href));
  if (info.inApp === 'line') {
    url.searchParams.set('openExternalBrowser', '1');
    return url.toString();
  }
  if (info.isAndroid) return `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=https;package=com.android.chrome;end`;
  return null;
}
