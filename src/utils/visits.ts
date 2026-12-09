import { track } from './analytics';
import type { PlatformInfo } from './platform';

const VISITS_KEY = 'visits';
const SESSION_KEY = 'visit-counted';

/**
 * Count this visit once per browser session (the returning-visitor share card waits for the third),
 * and record a `pwa_launch` when the app was opened from the home screen: iOS has no install event,
 * so launches are how iOS installs show up in GA.
 */
export function recordVisit(platform: PlatformInfo): void {
  try {
    if (sessionStorage.getItem(SESSION_KEY)) return;
    sessionStorage.setItem(SESSION_KEY, '1');
    localStorage.setItem(VISITS_KEY, String(visitCount() + 1));
  } catch {
    return;
  }
  if (platform.isStandalone) track('pwa_launch', { platform: platformLabel(platform) });
}

export function visitCount(): number {
  try {
    return Number(localStorage.getItem(VISITS_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function platformLabel(platform: PlatformInfo): 'ios' | 'android' | 'desktop' {
  return platform.isIOS ? 'ios' : platform.isAndroid ? 'android' : 'desktop';
}
