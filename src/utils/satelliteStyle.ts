import type { LayerSpecification, RasterSourceSpecification, StyleSpecification } from 'maplibre-gl';

/**
 * Satellite view: Esri imagery under CARTO's own vector labels. Esri's label overlay is a raster
 * (pictures of text, English or Chinese only), so it can't follow the app's language; CARTO's
 * labels are symbol layers that `localizeMapLabels` points at `name:en/ja/ko/zh-Hant` like the
 * street map's. The labels come from Dark Matter, whose light text on dark halos reads on imagery.
 */
export const SATELLITE_LABEL_STYLE_URL = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

const IMAGERY_ATTRIBUTION =
  '&copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community';

const imagery: RasterSourceSpecification = {
  type: 'raster',
  tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
  tileSize: 256,
  attribution: IMAGERY_ATTRIBUTION,
};

const imageryLayer: LayerSpecification = { id: 'satellite-layer', type: 'raster', source: 'satellite-tiles' };

/** Dark Matter's greys (some #383838) vanish on imagery; every label gets white text on a dark halo. */
const LABEL_PAINT = {
  'text-color': '#ffffff',
  'text-halo-color': 'rgba(0, 0, 0, 0.75)',
  'text-halo-width': 1.5,
} as const;

/** Labels worth keeping on imagery: place, road, water and park names, plus boundary lines. House numbers are left out. */
function keepLayer(layer: LayerSpecification): boolean {
  if (layer.type === 'line') return layer.id.startsWith('boundary_');
  return layer.type === 'symbol' && layer.id !== 'housenumber';
}

/** Imagery plus the CARTO style's label layers, with its sources, glyphs and sprite. */
export function buildSatelliteStyle(carto: StyleSpecification): StyleSpecification {
  const labels = carto.layers.filter(keepLayer).map(layer =>
    layer.type === 'symbol' ? { ...layer, paint: { ...layer.paint, ...LABEL_PAINT } } : layer,
  );
  return {
    version: 8,
    glyphs: carto.glyphs,
    sprite: carto.sprite,
    sources: { 'satellite-tiles': imagery, ...carto.sources },
    layers: [imageryLayer, ...labels],
  };
}

/** If CARTO's style can't be fetched: the old Esri raster labels (fixed language, but still a map). */
export const FALLBACK_SATELLITE_STYLE: StyleSpecification = {
  version: 8,
  // For the app's own symbol layers (cluster counts, bin counts)
  glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
  sources: {
    'satellite-tiles': imagery,
    'labels-tiles': {
      type: 'raster',
      tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'],
      tileSize: 256,
      attribution: '&copy; Esri',
    },
  },
  layers: [imageryLayer, { id: 'labels-layer', type: 'raster', source: 'labels-tiles' }],
};

let pending: Promise<StyleSpecification> | null = null;

/** The satellite style, fetched once per session (a failed fetch is retried next time). */
export function loadSatelliteStyle(): Promise<StyleSpecification> {
  pending ??= fetch(SATELLITE_LABEL_STYLE_URL)
    .then(response => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json() as Promise<StyleSpecification>;
    })
    .then(buildSatelliteStyle)
    .catch(() => {
      pending = null;
      return FALLBACK_SATELLITE_STYLE;
    });
  return pending;
}
