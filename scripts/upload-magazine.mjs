// Uploads issues' web PDFs and page images to the R2 bucket the site serves them from,
// then records each issue's fingerprint in src/data/magazine-uploads.json — the build
// refuses an issue that is not listed there, and pre-push refuses one whose local files
// changed since. Run after prepare-magazine.mjs (or render-magazine-pages.mjs).
// Usage: node scripts/upload-magazine.mjs <issue...> | --all  [--local] [--receipt <file>]
//        node scripts/upload-magazine.mjs --record <file>
//   --local    writes to wrangler's local R2 (for `wrangler dev`); the manifest is untouched.
//   --receipt  also writes the uploaded issues' fingerprints to <file>. CI ships that instead
//              of the manifest, which at the tagged commit may be older than main's.
//   --record   uploads nothing: merges a CI receipt into the manifest, once the local files
//              (unzipped from the same run's artifact) prove to be the ones CI uploaded.
// Needs wrangler auth: `wrangler login`, or CLOUDFLARE_API_TOKEN with R2 write access.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAGAZINE_BUCKET, offloadedContentType } from './lib/magazine-pages.mjs';
import {
  UPLOADS_MANIFEST,
  fingerprint,
  mergeReceipt,
  objectsFor,
  readUploads,
  serializeUploads,
} from './lib/magazine-offload.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const USAGE =
  'Usage: node scripts/upload-magazine.mjs <issue...> | --all  [--local] [--receipt <file>]\n' +
  '       node scripts/upload-magazine.mjs --record <file>';

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

const args = process.argv.slice(2);
const valueOf = (flag) => {
  const i = args.indexOf(flag);
  if (i === -1) return undefined;
  const value = args[i + 1];
  if (!value || value.startsWith('--')) fail(`${flag} needs a file\n${USAGE}`);
  args.splice(i, 2);
  return resolve(value);
};
const receiptOut = valueOf('--receipt');
const recordFrom = valueOf('--record');
const local = args.includes('--local');
const unknown = args.filter((a) => a.startsWith('--') && !['--local', '--all'].includes(a));
if (unknown.length) fail(`Unknown option: ${unknown.join(', ')}\n${USAGE}`);

const writeUploads = (uploads) =>
  writeFileSync(join(root, UPLOADS_MANIFEST), serializeUploads(uploads));

if (recordFrom) {
  if (args.length || receiptOut) fail(`--record takes only the receipt file\n${USAGE}`);
  const receipt = JSON.parse(readFileSync(recordFrom, 'utf8'));
  const merged = mergeReceipt(readUploads(root), receipt, (issue) =>
    fingerprint(objectsFor(root, issue)),
  );
  if (merged.error) fail(merged.error);
  writeUploads(merged.uploads);
  console.log(`recorded issue(s) ${Object.keys(receipt).join(', ')} in ${UPLOADS_MANIFEST}`);
  process.exit(0);
}

const issues = args.includes('--all')
  ? readdirSync(join(root, 'src/data/magazine-pages')).map((f) => f.replace(/\.json$/, ''))
  : args.filter((a) => !a.startsWith('--'));
if (!issues.length || issues.some((n) => !/^\d+$/.test(n))) fail(USAGE);
if (local && receiptOut) fail(`--receipt records a real upload; drop --local\n${USAGE}`);

// Everything is checked before anything is sent, so a missing render can't leave an
// issue half-uploaded and recorded as done.
const plan = issues.map((issue) => {
  const objects = objectsFor(root, issue);
  const missing = objects.filter((o) => !existsSync(o.file));
  if (missing.length) {
    fail(
      `Issue ${issue} is missing ${missing.length} file(s), e.g. ${missing[0].file.replace(root + '/', '')}.\n` +
        `Render it first: node scripts/prepare-magazine.mjs <original.pdf> ${issue}`,
    );
  }
  return { issue, objects };
});

const tmp = mkdtempSync(join(tmpdir(), 'ceda-upload-'));
try {
  // One bulk call per content type: wrangler sets the type per call, not per file.
  const all = plan.flatMap((p) => p.objects);
  for (const type of ['application/pdf', 'image/webp']) {
    const batch = all.filter((o) => offloadedContentType(`/${o.key}`) === type);
    const list = join(tmp, `${type.replace('/', '-')}.json`);
    writeFileSync(list, JSON.stringify(batch));
    console.log(`upload ${batch.length} ${type} → ${MAGAZINE_BUCKET}${local ? ' (local)' : ''}`);
    execFileSync(
      'npx',
      [
        'wrangler',
        'r2',
        'bulk',
        'put',
        MAGAZINE_BUCKET,
        '--filename',
        list,
        local ? '--local' : '--remote',
        '--content-type',
        type,
        '--cache-control',
        'public, max-age=31536000, immutable',
        '--force',
      ],
      { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] },
    );
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

if (local) {
  console.log(`done   ${plan.length} issue(s) in local R2; manifest unchanged`);
} else {
  const uploaded = Object.fromEntries(plan.map((p) => [p.issue, fingerprint(p.objects)]));
  writeUploads({ ...readUploads(root), ...uploaded });
  if (receiptOut) writeFileSync(receiptOut, `${JSON.stringify(uploaded)}\n`);
  console.log(`done   ${plan.length} issue(s); recorded in ${UPLOADS_MANIFEST}`);
}
