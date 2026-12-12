// Runs the extractors behind page-text.mjs: pdftotext (poppler) for the text layer and
// tesseract, with its Spanish model, for OCR of the rendered page.
import { execFile, spawnSync } from 'node:child_process';
import { promisify } from 'node:util';
import { ocrTextFromTsv, pageText } from './page-text.mjs';

const run = promisify(execFile);
const BUFFER = 64 * 1024 * 1024;

/** Why the tools are unusable, or null when they are ready. */
export function textToolsProblem() {
  if (spawnSync('pdftotext', ['-v']).error?.code === 'ENOENT') {
    return 'pdftotext not found. Install poppler: brew install poppler';
  }
  const langs = spawnSync('tesseract', ['--list-langs'], { encoding: 'utf8' });
  if (langs.error?.code === 'ENOENT') {
    return 'tesseract not found. Install it: brew install tesseract tesseract-lang';
  }
  if (!/^spa$/m.test(langs.stdout)) {
    return "tesseract has no Spanish model ('spa'). Install it: brew install tesseract-lang";
  }
  return null;
}

/** The searchable text of page `page` of `pdf`, OCR'd from `raster`, an image of it. */
export async function extractPageText(pdf, page, raster) {
  const [layer, tsv] = await Promise.all([
    run('pdftotext', ['-f', String(page), '-l', String(page), '-enc', 'UTF-8', pdf, '-'], {
      maxBuffer: BUFFER,
    }),
    // One thread per process: callers run pages in parallel.
    run('tesseract', [raster, '-', '-l', 'spa', 'tsv'], {
      maxBuffer: BUFFER,
      env: { ...process.env, OMP_THREAD_LIMIT: '1' },
    }),
  ]);
  return pageText(layer.stdout, ocrTextFromTsv(tsv.stdout));
}

/** Maps `items` through `fn` with at most `limit` calls in flight, keeping order. */
export async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}
