import type { Map as MapLibreMap } from 'maplibre-gl';

/** Lucide's "truck" icon (24×24, stroke-based), the same one the route view uses. */
const TRUCK_PATHS = [
  'M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2',
  'M15 18H9',
  'M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14',
];
const TRUCK_CIRCLES: Array<[number, number, number]> = [
  [7, 18, 2],
  [17, 18, 2],
];

/** Lucide's "trash-2" icon, for the street-bin layer. */
const BIN_PATHS = [
  'M3 6h18',
  'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6',
  'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',
  'M10 11v6',
  'M14 11v6',
];

/** Lucide's "warehouse" icon, for drop-off points (清潔隊 sites). */
const DROPOFF_PATHS = [
  'M18 21V10a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v11',
  'M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 1.132-1.803l7.95-3.974a2 2 0 0 1 1.837 0l7.948 3.974A2 2 0 0 1 22 8z',
  'M6 13h12',
  'M6 17h12',
];

/** Street-bin violet, used nowhere else on the map so bins never read as stops. */
export const BIN_COLOR = '#7c3aed';
/** Drop-off blue, also unique on the map: these take household waste, street bins don't. */
export const DROPOFF_COLOR = '#2563eb';

interface Glyph {
  paths: string[];
  circles?: Array<[number, number, number]>;
  color: string;
  /** A rounded square behind the glyph, so the image is the whole marker (not drawn over a circle) */
  tile?: { fill: string; stroke: string };
}

/**
 * Map images by id. Trucks: white on the live (green) dot, green on the estimate (white) dot.
 * Bins: white on a street bin (violet dot), violet on a venue (white dot with a violet ring).
 */
const ICONS: Record<string, Glyph> = {
  'truck-white': { paths: TRUCK_PATHS, circles: TRUCK_CIRCLES, color: '#ffffff' },
  'truck-green': { paths: TRUCK_PATHS, circles: TRUCK_CIRCLES, color: '#16a34a' },
  'bin-white': { paths: BIN_PATHS, color: '#ffffff' },
  'bin-violet': { paths: BIN_PATHS, color: BIN_COLOR },
  // Drop-off points: solid blue while open, white with a blue outline while closed
  'dropoff-open': { paths: DROPOFF_PATHS, color: '#ffffff', tile: { fill: DROPOFF_COLOR, stroke: '#ffffff' } },
  'dropoff-closed': { paths: DROPOFF_PATHS, color: DROPOFF_COLOR, tile: { fill: '#ffffff', stroke: DROPOFF_COLOR } },
};

const PIXEL_RATIO = 2;
const SIZE = 14; // CSS pixels
const TILE_SIZE = 24; // CSS pixels: the glyph inset in a rounded square

function draw({ paths, circles = [], color, tile }: Glyph): ImageData | null {
  const size = tile ? TILE_SIZE : SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size * PIXEL_RATIO;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  if (tile) {
    // 24 CSS px square, 1.5 px border, glyph scaled into the middle 14 px
    const px = PIXEL_RATIO;
    ctx.fillStyle = tile.fill;
    ctx.strokeStyle = tile.stroke;
    ctx.lineWidth = 1.5 * px;
    ctx.beginPath();
    ctx.roundRect(px, px, (size - 2) * px, (size - 2) * px, 6 * px);
    ctx.fill();
    ctx.stroke();
    ctx.translate(((size - SIZE) / 2) * px, ((size - SIZE) / 2) * px);
  }
  ctx.scale((SIZE * PIXEL_RATIO) / 24, (SIZE * PIXEL_RATIO) / 24);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const path of paths) ctx.stroke(new Path2D(path));
  for (const [cx, cy, r] of circles) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

/**
 * Draw the map's icons (trucks, bins) when a layer first asks for them. A style reload
 * (dark/light, satellite) drops added images, and the resolver brings them back the same way.
 * MapLibre 6 resolves missing images here (a `styleimagemissing` listener is too late for the
 * current request), and a map has only one resolver, so every icon goes through this one.
 * Returns the cleanup.
 */
export function registerMapIcons(map: MapLibreMap): () => void {
  map.setMissingStyleImageResolver(id => {
    const glyph = ICONS[id];
    if (!glyph || map.hasImage(id)) return;
    const image = draw(glyph);
    if (image) map.addImage(id, image, { pixelRatio: PIXEL_RATIO });
  });
  return () => {
    map.setMissingStyleImageResolver(null);
  };
}
