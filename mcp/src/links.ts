const SITE = 'https://garbage.yukai.dev';

/**
 * A link to the map, tagged so the website's analytics can tell which tool's answer a visitor
 * came from. `referral` is the medium GA4's default channel grouping understands.
 * Only for links to our own site: source-data links stay as published.
 */
export function mapLink(tool: string, params: Record<string, string>): string {
  const url = new URL('/', SITE);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  url.searchParams.set('utm_source', 'mcp');
  url.searchParams.set('utm_medium', 'referral');
  url.searchParams.set('utm_campaign', tool);
  return url.toString();
}

/** Opens the map on one stop. The position is included because a stop may be missing from today's map (Taichung's days off). */
export function stopLink(tool: string, point: { id: string; latitude: number; longitude: number }): string {
  return mapLink(tool, { point: point.id, lat: point.latitude.toFixed(6), lng: point.longitude.toFixed(6), zoom: '17' });
}
