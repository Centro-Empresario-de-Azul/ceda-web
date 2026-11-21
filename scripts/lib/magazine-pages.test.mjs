import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { check, resolveConfig } from 'prettier';
import { describe, expect, it } from 'vitest';
import { cleanPageText, dpiFor, formatPageMeta, pageFile, pagesDir } from './magazine-pages.mjs';

describe('magazine page helpers', () => {
  it('picks a DPI that reaches the widest published width', () => {
    // An A5 page is 419.5pt wide; 1600px needs ~275dpi.
    expect(dpiFor(419.528, 1600)).toBe(275);
    expect((dpiFor(419.528, 1600) / 72) * 419.528).toBeGreaterThanOrEqual(1600);
  });

  it('names files so they sort in reading order', () => {
    expect(pagesDir(318)).toBe('revista/paginas/318');
    expect(pageFile(3, 1080)).toBe('03-1080.webp');
    expect(pageFile(21, 640)).toBe('21-640.webp');
  });

  it('rejoins hyphenated line breaks and folds whitespace', () => {
    expect(cleanPageText('nuevas formas de comercia-\nlización.\n\n  Hola\f')).toBe(
      'nuevas formas de comercialización. Hola',
    );
  });

  it('keeps a real hyphen before a capital', () => {
    expect(cleanPageText('Ruta-\nNacional')).toBe('Ruta- Nacional');
  });
});

describe('formatPageMeta', () => {
  const filepath = join(process.cwd(), 'src/data/magazine-pages/999.json');

  it('writes JSON that already passes the repo format check', async () => {
    const meta = { issue: 999, widths: [640, 1080, 1600], ratios: [1.4142, 1.4142, 1.4143] };
    const out = await formatPageMeta(meta, filepath);
    const config = (await resolveConfig(filepath)) ?? {};
    expect(await check(out, { ...config, filepath })).toBe(true);
    expect(JSON.parse(out)).toEqual(meta);
  });

  it('matches how a committed issue is formatted', async () => {
    const committed = readFileSync(join(process.cwd(), 'src/data/magazine-pages/320.json'), 'utf8');
    expect(await formatPageMeta(JSON.parse(committed), filepath)).toBe(committed);
  });
});
