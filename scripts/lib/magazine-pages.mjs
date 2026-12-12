// Shared by the page renderer (scripts/render-magazine-pages.mjs) and the site, which
// builds the same URLs in src/lib/reader/page-images.ts. Keep the two in step.

/** Widths each page is published at. The reader's srcset picks among them. */
export const PAGE_WIDTHS = [640, 1080, 1600];

/** Rendering DPI that yields at least the widest PAGE_WIDTHS for a page `widthPt` wide. */
export function dpiFor(widthPt, targetWidth = Math.max(...PAGE_WIDTHS)) {
  return Math.ceil((targetWidth / widthPt) * 72);
}

export {
  MAGAZINE_BUCKET,
  issuePdf,
  offloadedContentType,
  offloadedIssue,
  pageFile,
  pagesDir,
} from './magazine-paths.mjs';

/** The page-meta JSON as the repo's Prettier config would write it, so the pre-commit
    format check passes without a manual `prettier --write`. */
export async function formatPageMeta(meta, filepath) {
  const { format, resolveConfig } = await import('prettier');
  const config = (await resolveConfig(filepath)) ?? {};
  return format(JSON.stringify(meta), { ...config, filepath });
}
