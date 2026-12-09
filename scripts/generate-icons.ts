import sharp from 'sharp';

// public/logo.svg is the hand-drawn source (full-bleed, maskable-safe); the favicon
// (public/favicon.svg) is a separate, simpler mark that is served as SVG directly.
const svg = Buffer.from(await Bun.file('./public/logo.svg').arrayBuffer());

const sizes = {
  'icon-192.png': 192,
  'icon-512.png': 512,
  'apple-touch-icon.png': 180,
};

for (const [name, size] of Object.entries(sizes)) {
  // Rasterise above the target size so curves stay sharp after downscaling.
  await sharp(svg, { density: 300 })
    .resize(size, size)
    .png({ compressionLevel: 9, palette: true })
    .toFile(`./public/icons/${name}`);
  console.log(`Generated ${name} (${size}x${size})`);
}
