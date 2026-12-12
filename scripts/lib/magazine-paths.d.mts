export function pagesDir(issue: number | string): string;
export function pageFile(page: number, width: number): string;
export function issuePdf(issue: number | string): string;
export const MAGAZINE_BUCKET: string;
export function offloadedIssue(pathname: string): number | null;
export function offloadedContentType(pathname: string): string;
