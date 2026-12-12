// The web PDFs and page images live in R2 (see src/worker/index.ts). This module keeps
// the build, the dev server, the upload script and the pre-push check in agreement on
// which files those are and whether an issue's current files have been uploaded.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { issuePdf, offloadedIssue, pageFile, pagesDir } from './magazine-pages.mjs';

/** Issue number → fingerprint of the files uploaded for it. Written only by
    scripts/upload-magazine.mjs, after the upload succeeded. */
export const UPLOADS_MANIFEST = 'src/data/magazine-uploads.json';

/** R2 key and public/ file of every offloaded file of an issue, in a stable order. */
export function issueObjects(root, issue, pageCount, widths) {
  const keys = [issuePdf(issue)];
  for (let page = 1; page <= pageCount; page += 1) {
    for (const width of widths) keys.push(`${pagesDir(issue)}/${pageFile(page, width)}`);
  }
  return keys.map((key) => ({ key, file: join(root, 'public', key) }));
}

/** Changes whenever any file's bytes, or the set of files, change — so a re-rendered
    issue that was not re-uploaded is caught before it ships. */
export function fingerprint(objects, read = readFileSync) {
  const hash = createHash('sha256');
  for (const { key, file } of objects) {
    hash.update(`${key}\0${createHash('sha256').update(read(file)).digest('hex')}\n`);
  }
  return hash.digest('hex').slice(0, 16);
}

/** The issue's objects, given its page metadata in src/data/magazine-pages/. */
export function objectsFor(root, issue) {
  const meta = JSON.parse(
    readFileSync(join(root, 'src/data/magazine-pages', `${issue}.json`), 'utf8'),
  );
  return issueObjects(root, issue, meta.ratios.length, meta.widths);
}

export function readUploads(root) {
  const path = join(root, UPLOADS_MANIFEST);
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
}

/** The manifest as written to disk: issues in numeric order, one per line. */
export function serializeUploads(uploads) {
  const sorted = Object.entries(uploads).sort(([a], [b]) => Number(a) - Number(b));
  return `${JSON.stringify(Object.fromEntries(sorted), null, 2)}\n`;
}

/** Merges a CI upload receipt (issue → fingerprint) into the manifest, after checking
    that the local files are the very ones CI uploaded. `current` gives a local
    fingerprint. Returns the merged manifest, or an error for the first mismatch. */
export function mergeReceipt(uploads, receipt, current) {
  for (const [issue, uploaded] of Object.entries(receipt)) {
    const local = current(issue);
    if (local !== uploaded) {
      return {
        error: `Issue ${issue}: local files (${local}) differ from what CI uploaded (${uploaded}). Unzip the same run's artifact.`,
      };
    }
  }
  return { uploads: { ...uploads, ...receipt } };
}

/** dist/-relative paths of offloaded files, which must not ship as static assets. */
export function offloadedFilesIn(dir) {
  return readdirSync(dir, { recursive: true })
    .map((f) => String(f).split('\\').join('/'))
    .filter((f) => offloadedIssue(`/${f}`) !== null);
}

/** Dev server: a PDF or page image not rendered on this machine is fetched from the live
    site, so a fresh clone shows every issue without rendering 66 of them. */
export function devRedirect(publicDir, origin) {
  return (req, res, next) => {
    const path = decodeURIComponent((req.url ?? '').split(/[?#]/)[0]);
    if (offloadedIssue(path) === null || existsSync(join(publicDir, path))) return next();
    res.statusCode = 302;
    res.setHeader('Location', `${origin}${path}`);
    res.end();
  };
}

/** Astro integration: strips offloaded files from dist/ (so a local `npm run deploy`
    matches the CI build, which never has them) and wires the dev redirect. */
export function magazineOffload({ origin }) {
  return {
    name: 'magazine-offload',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use(devRedirect(server.config.publicDir, origin));
      },
      'astro:build:done': ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        const files = offloadedFilesIn(out);
        for (const f of files) rmSync(join(out, f));
        if (files.length) logger.info(`left ${files.length} R2-served files out of dist/`);
      },
    },
  };
}
