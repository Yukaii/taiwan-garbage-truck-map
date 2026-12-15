import { expect, test } from 'bun:test';
import { mapLink, stopLink } from './links';

test('mapLink adds the UTM tags and keeps the map parameters', () => {
  const url = new URL(mapLink('find_street_bins', { lat: '25.041300', lng: '121.516800', zoom: '18', bins: '1' }));
  expect(url.origin + url.pathname).toBe('https://garbage.yukai.dev/');
  expect(Object.fromEntries(url.searchParams)).toEqual({
    lat: '25.041300',
    lng: '121.516800',
    zoom: '18',
    bins: '1',
    utm_source: 'mcp',
    utm_medium: 'referral',
    utm_campaign: 'find_street_bins',
  });
});

test('stopLink escapes the id and opens the map at the stop', () => {
  const url = new URL(stopLink('get_schedule', { id: 'taipei-a&b=c', latitude: 25.04, longitude: 121.5 }));
  expect(url.searchParams.get('point')).toBe('taipei-a&b=c');
  expect(url.searchParams.get('lat')).toBe('25.040000');
  expect(url.searchParams.get('zoom')).toBe('17');
  expect(url.searchParams.get('utm_campaign')).toBe('get_schedule');
});
