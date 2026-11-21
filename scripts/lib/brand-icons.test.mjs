import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

// Outputs of scripts/prepare-logo.mjs, checked as shipped.
const pub = (f) => join(process.cwd(), 'public', f);

describe('favicon.ico', () => {
  const ico = readFileSync(pub('favicon.ico'));

  it('holds PNG images at 16, 32 and 48 px', () => {
    expect(ico.readUInt16LE(2)).toBe(1); // type: icon
    const count = ico.readUInt16LE(4);
    const entries = Array.from({ length: count }, (_, i) => {
      const e = 6 + 16 * i;
      const offset = ico.readUInt32LE(e + 12);
      return { size: ico.readUInt8(e), png: ico.subarray(offset, offset + 8).toString('hex') };
    });
    expect(entries.map((e) => e.size)).toEqual([16, 32, 48]);
    for (const e of entries) expect(e.png).toBe('89504e470d0a1a0a');
  });
});

describe('icons', () => {
  it.each([
    ['img/favicon-32.png', 32],
    ['img/favicon-48.png', 48],
    ['img/apple-touch-icon.png', 180],
    ['img/icon-192.png', 192],
    ['img/icon-512.png', 512],
    ['img/icon-maskable-512.png', 512],
  ])('%s is %i px square', async (file, size) => {
    const meta = await sharp(pub(file)).metadata();
    expect([meta.width, meta.height]).toEqual([size, size]);
  });

  it('launcher icons are full-bleed navy, since iOS and Android round them', async () => {
    for (const file of ['img/apple-touch-icon.png', 'img/icon-maskable-512.png']) {
      const { data } = await sharp(pub(file))
        .extract({ left: 0, top: 0, width: 1, height: 1 })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      expect([...data]).toEqual([0x1c, 0x3a, 0x70, 255]);
    }
  });
});
