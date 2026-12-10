import type { Messages } from '../i18n';
import { withoutUtm } from './utm';

/** Toast and share-sheet text, in the visitor's language. */
type ShareCopy = Messages['share'];

/**
 * Utility functions for sharing collection points via URL
 */

/**
 * Check if the current device is desktop (not mobile)
 */
function isDesktop(): boolean {
  return window.innerWidth >= 768;
}

/**
 * Generate a shareable URL for a specific point
 * Preserves existing URL parameters (lat, lng, zoom) except campaign tags, and adds point parameter
 */
export function generateShareUrl(pointId: string): string {
  const url = new URL(withoutUtm(window.location.href));
  url.searchParams.set('point', pointId);
  return url.toString();
}

/**
 * Get point ID from current URL if present
 */
export function getPointIdFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  return params.get('point');
}

/**
 * Extract city/region from point ID
 * Point IDs are formatted as: {city}-{rest} (e.g., taipei-123, new-taipei-lineid-rank)
 */
export function getCityFromPointId(pointId: string): string | null {
  // Handle known city prefixes
  if (pointId.startsWith('new-taipei-')) return 'new-taipei';
  if (pointId.startsWith('taipei-')) return 'taipei';
  if (pointId.startsWith('keelung-')) return 'keelung';
  if (pointId.startsWith('taoyuan-')) return 'taoyuan';
  if (pointId.startsWith('hsinchu-')) return 'hsinchu';
  if (pointId.startsWith('taichung-')) return 'taichung';
  if (pointId.startsWith('tainan-')) return 'tainan';
  if (pointId.startsWith('kaohsiung-')) return 'kaohsiung';
  if (pointId.startsWith('yilan-')) return 'yilan';
  if (pointId.startsWith('changhua-')) return 'changhua';
  if (pointId.startsWith('yunlin-')) return 'yunlin';
  return null;
}

/**
 * Remove point parameter from URL without page reload
 */
export function clearPointFromUrl(): void {
  const url = new URL(window.location.href);
  url.searchParams.delete('point');
  window.history.replaceState({}, '', url.toString());
}

/**
 * Copy URL to clipboard
 */
async function copyToClipboard(url: string, copy: ShareCopy): Promise<{ success: boolean; message: string }> {
  try {
    await navigator.clipboard.writeText(url);
    return { success: true, message: copy.copied };
  } catch {
    // Last resort: try creating a temporary textarea
    try {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      return { success: true, message: copy.copied };
    } catch {
      return { success: false, message: copy.copyFailed };
    }
  }
}

type ShareResult = { success: boolean; method: 'share' | 'clipboard' | 'error'; message: string };

/** Web Share sheet on phones, clipboard on desktop (and when the sheet fails). */
async function shareLink(url: string, title: string, text: string, copiedMessage: string, copy: ShareCopy): Promise<ShareResult> {
  if (!isDesktop() && navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return { success: true, method: 'share', message: copy.shared };
    } catch (error) {
      // User cancelled share - not an error
      if ((error as Error).name === 'AbortError') return { success: false, method: 'share', message: copy.cancelled };
      // Fall through to clipboard
    }
  }
  const result = await copyToClipboard(url, { ...copy, copied: copiedMessage });
  return { ...result, method: result.success ? 'clipboard' : 'error' };
}

/** Share a point: a link that opens the map on it. */
export function sharePoint(pointId: string, pointName: string, copy: ShareCopy): Promise<ShareResult> {
  return shareLink(generateShareUrl(pointId), copy.title, copy.text(pointName), copy.copied, copy);
}

/**
 * The site's home page, tagged so visits from shared links show up in GA as utm_source=share
 * (people sharing the app is the growth loop worth measuring).
 */
export function siteShareUrl(origin = window.location.origin): string {
  return `${origin}/?utm_source=share&utm_medium=${isDesktop() ? 'copy' : 'web_share'}`;
}

/** Share the site itself (menu, the returning-visitor card). */
export function shareSite(copy: ShareCopy): Promise<ShareResult> {
  return shareLink(siteShareUrl(), copy.siteTitle, copy.siteText, copy.siteCopied, copy);
}
