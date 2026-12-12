// URL and key rules for an issue's files, free of Node and npm imports: the Worker
// (src/worker/index.ts) and the browser reader bundle this module, so it must stay
// dependency-free. magazine-pages.mjs re-exports it for the build scripts.

/** public/-relative directory for an issue's page images and text. */
export const pagesDir = (issue) => `revista/paginas/${issue}`;

/** "03-1080.webp" — zero-padded so a directory listing sorts in reading order. */
export const pageFile = (page, width) => `${String(page).padStart(2, '0')}-${width}.webp`;

/** public/-relative path of an issue's downloadable web PDF. */
export const issuePdf = (issue) => `revista/imagen-ceda-${issue}-web.pdf`;

/** R2 bucket that serves the web PDFs and page images (see src/worker/index.ts). */
export const MAGAZINE_BUCKET = 'ceda-revista';

// The heavy files live in R2, not in git or dist/: an issue's PDF and page images run
// ~16MB, and 66 issues would push the repo past 1GB. Their URLs are unchanged — the
// Worker answers them from the bucket under a key equal to the path without its slash.
const OFFLOADED = /^\/revista\/(?:imagen-ceda-(\d+)-web\.pdf|paginas\/(\d+)\/\d{2,}-\d+\.webp)$/;

/** The issue a URL path serves from R2, or null when the path is an ordinary asset. */
export function offloadedIssue(pathname) {
  const match = OFFLOADED.exec(pathname);
  return match ? Number(match[1] ?? match[2]) : null;
}

export function offloadedContentType(pathname) {
  return pathname.endsWith('.pdf') ? 'application/pdf' : 'image/webp';
}
