import { describe, expect, test } from 'bun:test';
import { place } from './Tooltip';

const rect = (left: number, top: number, width: number, height: number) =>
  ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top }) as DOMRect;

const tip = rect(0, 0, 80, 24);

// A 400×800 viewport
describe('place', () => {
  test('centres above the trigger', () => {
    expect(place(rect(160, 400, 36, 36), tip, 'top', 400, 800)).toEqual({ top: 400 - 6 - 24, left: 178 - 40, side: 'top' });
  });

  test('flips to the other side when there is no room', () => {
    expect(place(rect(160, 10, 36, 36), tip, 'top', 400, 800).side).toBe('bottom');
    expect(place(rect(340, 400, 36, 36), tip, 'right', 400, 800).side).toBe('left');
  });

  test('keeps the requested side when neither side fits', () => {
    expect(place(rect(0, 0, 400, 800), tip, 'top', 400, 800).side).toBe('top');
  });

  test('slides along the edge to stay on screen', () => {
    expect(place(rect(0, 400, 36, 36), tip, 'top', 400, 800).left).toBe(8);
    expect(place(rect(380, 400, 20, 36), tip, 'bottom', 400, 800).left).toBe(400 - 8 - 80);
  });

  test('vertical centring for side placements', () => {
    expect(place(rect(12, 100, 36, 36), tip, 'right', 400, 800)).toEqual({ top: 106, left: 54, side: 'right' });
  });
});
