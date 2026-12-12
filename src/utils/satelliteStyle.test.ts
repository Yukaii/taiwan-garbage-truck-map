import { describe, expect, test } from 'bun:test';
import type { StyleSpecification } from 'maplibre-gl';
import { buildSatelliteStyle } from './satelliteStyle';
import { labelExpression } from './mapLabels';

// Trimmed from CARTO's Dark Matter style (Nov 2026)
const carto: StyleSpecification = {
  version: 8,
  glyphs: 'https://tiles.basemaps.cartocdn.com/v/x/fonts/{fontstack}/{range}.pbf',
  sprite: 'https://tiles.basemaps.cartocdn.com/v/x/gl/dark-matter-gl-style/sprite',
  sources: { protomaps: { type: 'vector', tiles: ['https://tiles.basemaps.cartocdn.com/v/x/{z}/{x}/{y}.mvt'] } },
  layers: [
    { id: 'background', type: 'background', paint: { 'background-color': '#0e0e0e' } },
    { id: 'water', type: 'fill', source: 'protomaps', 'source-layer': 'water' },
    { id: 'road_minor_fill', type: 'line', source: 'protomaps', 'source-layer': 'roads' },
    { id: 'boundary_county', type: 'line', source: 'protomaps', 'source-layer': 'boundaries' },
    {
      id: 'roadname_major',
      type: 'symbol',
      source: 'protomaps',
      'source-layer': 'roads',
      layout: { 'text-field': ['get', 'name'] },
      paint: { 'text-color': '#383838', 'text-halo-width': 1 },
    },
    {
      id: 'housenumber',
      type: 'symbol',
      source: 'protomaps',
      'source-layer': 'buildings',
      layout: { 'text-field': ['get', 'addr_housenumber'] },
    },
  ],
};

describe('buildSatelliteStyle', () => {
  const style = buildSatelliteStyle(carto);

  test('draws imagery first, then only labels and boundaries', () => {
    expect(style.layers.map(l => l.id)).toEqual(['satellite-layer', 'boundary_county', 'roadname_major']);
  });

  test('keeps the CARTO sources, glyphs and sprite next to the imagery', () => {
    expect(Object.keys(style.sources)).toEqual(['satellite-tiles', 'protomaps']);
    expect(style.glyphs).toBe(carto.glyphs);
    expect(style.sprite).toBe(carto.sprite);
  });

  test('labels are white on a dark halo, and still name labels the locale can retarget', () => {
    const road = style.layers.find(l => l.id === 'roadname_major');
    expect(road?.type).toBe('symbol');
    if (road?.type !== 'symbol') return;
    expect(road.paint?.['text-color']).toBe('#ffffff');
    expect(JSON.stringify(road.layout?.['text-field'])).toContain('"name');
    expect(labelExpression('ja')).toEqual(['coalesce', ['get', 'name:ja'], ['get', 'name']]);
  });
});
