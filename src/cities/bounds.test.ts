import { describe, expect, test } from 'bun:test';
import { type City, cityRegistry } from './cityRegistry';

// Real stops at the edge of each city. The map and the MCP only load a city whose bounds meet the
// viewport, so a stop outside them is invisible. The data pipeline also checks this on every
// refresh (scripts/data/validate.ts); these pin the cases that were once missed.
const EDGE_STOPS: Array<[City, string, number, number]> = [
  ['taichung', '大甲區 順帆路 (north)', 24.43596, 120.62615],
  ['taichung', '龍井區 龍昌路 (west coast)', 24.21402, 120.49452],
  ['taichung', '和平區 環山部落 (east)', 24.3562, 121.32574],
  ['kaohsiung', '林園區 東汕路 (south)', 22.47673, 120.41429],
  ['yilan', '頭城鎮 (north)', 24.984031, 121.9],
  ['yilan', '蘇澳鎮 (east)', 24.6, 121.956568],
];

describe('city bounds', () => {
  test.each(EDGE_STOPS)('%s covers %s', (city, _label, lat, lng) => {
    const b = cityRegistry.getCityBounds(city);
    expect(lat).toBeGreaterThanOrEqual(b.south);
    expect(lat).toBeLessThanOrEqual(b.north);
    expect(lng).toBeGreaterThanOrEqual(b.west);
    expect(lng).toBeLessThanOrEqual(b.east);
  });
});
