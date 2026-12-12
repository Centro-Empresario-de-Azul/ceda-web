// Rebuilds the searchable text (public/revista/paginas/<n>/texto.json) of issues already
// published, without re-rendering their pages: the images and PDFs in R2 stay as they are.
// Run it after improving scripts/lib/page-text.mjs. Reads CEDA's original PDFs.
// Usage: node scripts/extract-magazine-text.mjs <dir-with-"revista N.pdf"> <issue...> | --all
// Requires poppler and tesseract with Spanish (brew install poppler tesseract tesseract-lang).

import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pagesDir } from './lib/magazine-pages.mjs';
import { extractPageText, mapLimit, textToolsProblem } from './lib/page-text-io.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// Enough for tesseract; the pages' text is small type, so lower loses accents.
const OCR_DPI = 200;

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

const [sourceDir, ...rest] = process.argv.slice(2);
if (!sourceDir || !rest.length) {
  fail(
    'Usage: node scripts/extract-magazine-text.mjs <dir-with-"revista N.pdf"> <issue...> | --all',
  );
}
const problem = textToolsProblem();
if (problem) fail(problem);

const metaDir = join(root, 'src/data/magazine-pages');
const issues =
  rest[0] === '--all'
    ? readdirSync(metaDir)
        .map((f) => f.match(/^(\d+)\.json$/)?.[1])
        .filter(Boolean)
        .map(Number)
        .sort((a, b) => a - b)
    : rest.map(Number);
for (const issue of issues) {
  if (!Number.isInteger(issue) || !existsSync(join(metaDir, `${issue}.json`))) {
    fail(`Issue ${issue} has no rendered pages (src/data/magazine-pages/${issue}.json)`);
  }
  if (!existsSync(join(resolve(sourceDir), `revista ${issue}.pdf`))) {
    fail(`Missing ${join(resolve(sourceDir), `revista ${issue}.pdf`)}`);
  }
}

for (const issue of issues) {
  const pdf = join(resolve(sourceDir), `revista ${issue}.pdf`);
  const pageCount = JSON.parse(readFileSync(join(metaDir, `${issue}.json`), 'utf8')).ratios.length;
  const tmp = mkdtempSync(join(tmpdir(), 'ceda-text-'));
  try {
    execFileSync('pdftoppm', ['-r', String(OCR_DPI), '-gray', '-png', pdf, join(tmp, 'p')]);
    const rasters = readdirSync(tmp)
      .filter((f) => f.endsWith('.png'))
      .sort();
    if (rasters.length !== pageCount) {
      throw new Error(
        `Issue ${issue}: the PDF has ${rasters.length} pages, the reader ${pageCount}`,
      );
    }
    const texts = await mapLimit(rasters, availableParallelism(), (raster, i) =>
      extractPageText(pdf, i + 1, join(tmp, raster)),
    );
    const out = join(root, 'public', pagesDir(issue), 'texto.json');
    const before = existsSync(out) ? readFileSync(out, 'utf8').length : 0;
    const json = JSON.stringify(texts.map((text, i) => ({ page: i + 1, text })));
    writeFileSync(out, json);
    console.log(`${issue}  ${pageCount} pages  ${before} → ${json.length} chars`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
