// Derives every brand raster from CEDA's HD master, src/assets/brand/logo-hd.jpg.
// Run: node scripts/prepare-logo.mjs
// logo.png is full colour (JSON-LD only); logo-white.png is the flat silhouette the nav/footer render.

import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (f) => join(root, 'src/assets/brand', f);
const out = (f) => join(root, 'public/img', f);
// palette: false — sharp's `effort` option implicitly enables palette mode, banding the gradient.
const PNG = { compressionLevel: 9, palette: false };

const report = [];
const write = async (pipeline, name) => {
  const info = await pipeline.toFile(out(name));
  report.push([name, `${info.width}x${info.height}`, `${(info.size / 1024).toFixed(1)}KB`]);
};

// Alpha comes from distance to white. Solid artwork stays fully opaque with its colour
// untouched; only the narrow anti-aliased rim ramps, keeping the navy and the blue/orange
// swoosh true rather than washed out.
const WHITE = 246;
const SOLID = 228;

async function cutout(file) {
  const { data, info } = await sharp(src(file))
    .flatten({ background: '#ffffff' })
    .trim({ background: '#ffffff', threshold: 12 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const px = Buffer.from(data);
  for (let i = 0; i < px.length; i += info.channels) {
    const min = Math.min(px[i], px[i + 1], px[i + 2]);
    px[i + 3] =
      min >= WHITE ? 0 : min <= SOLID ? 255 : Math.round(((WHITE - min) / (WHITE - SOLID)) * 255);
  }
  return { px, info };
}

const { px, info } = await cutout('logo-hd.jpg');
const raw = { raw: { width: info.width, height: info.height, channels: info.channels } };

// Full colour, for structured data.
await write(sharp(px, raw).resize({ width: 800 }).png(PNG), 'logo.png');

// White silhouette, for the navy chrome. Alpha is preserved; RGB is forced to white.
const white = Buffer.from(px);
for (let i = 0; i < white.length; i += info.channels) {
  white[i] = white[i + 1] = white[i + 2] = 255;
}
await write(sharp(white, raw).resize({ width: 640 }).png(PNG), 'logo-white.png');

// Icons: the logo's "A" with its swoosh and orange tip, the letter in white on a navy
// tile. The full lockup is unreadable at tab sizes and a bare letter loses the brand; the
// swoosh survives down to 16 px and the navy tile stands out among white tabs.
const NAVY = '#1c3a70';

// The A overlaps the D in the artwork, so it is cut along its left stroke rather than by a
// rectangle: in logo-hd.jpg that stroke runs from (930, 357) up to (1135, 17).
const art = await sharp(src('logo-hd.jpg'))
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const ap = Buffer.from(art.data);
const { width: aw, channels: ac } = art.info;
// Every ink in the logo (navy, blue, orange) has its darkest channel near 0–15, so a pixel's
// distance from white says how much ink it holds. Unmixing each pixel from the white it was
// printed on gives true colour and true alpha; the usual cutout keeps the pale rim opaque,
// which on navy reads as a light outline.
const LETTER = [15, 46, 93]; // the logo's navy, sampled from logo-hd.jpg
for (let i = 0; i < ap.length; i += ac) {
  const x = (i / ac) % aw;
  const y = Math.floor(i / ac / aw);
  const strokeX = 930 + ((357 - y) * (1135 - 930)) / (357 - 17);
  const a = Math.min(1, (255 - Math.min(ap[i], ap[i + 1], ap[i + 2])) / 240);
  if (x < strokeX - 2 || y > 362 || a < 0.04) {
    ap[i + 3] = 0;
    continue;
  }
  const rgb = [0, 1, 2].map((c) =>
    Math.max(0, Math.min(255, Math.round((ap[i + c] - (1 - a) * 255) / a))),
  );
  // Once unmixed, the letter is the logo's navy; the swoosh's darkest blue is ~24 away.
  const isLetter = Math.hypot(rgb[0] - LETTER[0], rgb[1] - LETTER[1], rgb[2] - LETTER[2]) < 14;
  [ap[i], ap[i + 1], ap[i + 2]] = isLetter ? [255, 255, 255] : rgb;
  ap[i + 3] = Math.round(a * 255);
}
const aMark = await sharp(ap, { raw: art.info }).trim().png(PNG).toBuffer();

// A navy canvas with the mark centred at `scale` of its width. `radius` rounds the corners
// (transparent outside) for icons shown as-is; launchers that mask icons get a square.
const tileIcon = async (scale, radius) => {
  const size = 1024;
  const shape = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">` +
      `<rect width="${size}" height="${size}" rx="${radius * size}" fill="${NAVY}"/></svg>`,
  );
  const mark = await sharp(aMark)
    .resize({ width: Math.round(size * scale) })
    .toBuffer();
  return sharp(shape)
    .composite([{ input: mark, gravity: 'center' }])
    .png(PNG)
    .toBuffer();
};

const tab = await tileIcon(0.78, 0.22);
const square = await tileIcon(0.7, 0);
// Maskable icons are cropped to a circle: the mark stays inside the inner safe zone.
const maskable = await tileIcon(0.56, 0);

for (const [name, size] of [
  ['favicon-32.png', 32],
  ['favicon-48.png', 48],
]) {
  await write(sharp(tab).resize(size, size).png(PNG), name);
}
for (const [name, size] of [
  ['apple-touch-icon.png', 180],
  ['icon-192.png', 192],
  ['icon-512.png', 512],
]) {
  await write(sharp(square).resize(size, size).png(PNG), name);
}
await write(sharp(maskable).resize(512, 512).png(PNG), 'icon-maskable-512.png');

// favicon.ico, still requested by default by browsers and crawlers: PNG-compressed
// entries, which every current browser reads. sharp cannot write ICO, so it is assembled
// here: a 6-byte header, a 16-byte directory entry per image, then the PNGs.
const icoSizes = [16, 32, 48];
const icoImages = await Promise.all(
  icoSizes.map((size) => sharp(tab).resize(size, size).png(PNG).toBuffer()),
);
const header = Buffer.alloc(6 + 16 * icoSizes.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(icoSizes.length, 4);
let offset = header.length;
icoSizes.forEach((size, i) => {
  const entry = 6 + 16 * i;
  header.writeUInt8(size, entry);
  header.writeUInt8(size, entry + 1);
  header.writeUInt16LE(1, entry + 4);
  header.writeUInt16LE(32, entry + 6);
  header.writeUInt32LE(icoImages[i].length, entry + 8);
  header.writeUInt32LE(offset, entry + 12);
  offset += icoImages[i].length;
});
const ico = Buffer.concat([header, ...icoImages]);
await writeFile(join(root, 'public/favicon.ico'), ico);
report.push(['favicon.ico', icoSizes.join('/'), `${(ico.length / 1024).toFixed(1)}KB`]);

const pad = (s, n) => String(s).padEnd(n);
for (const [n, d, s] of report) console.log(`${pad(n, 22)} ${pad(d, 10)} ${s}`);
