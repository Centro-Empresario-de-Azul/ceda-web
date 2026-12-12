// Serves the magazine's web PDFs and page images from R2. Everything else is a static
// asset: Cloudflare answers those before this Worker runs, and only requests that match
// no asset reach it — which is exactly the offloaded files, since dist/ omits them.
//
// _headers does not apply to Worker responses, so the headers below are set here.
import { offloadedContentType, offloadedIssue } from '../../scripts/lib/magazine-paths.mjs';

// The slice of the Workers runtime this file touches, declared locally so neither
// astro check nor the tests need @cloudflare/workers-types.
export interface R2ObjectLike {
  size: number;
  httpEtag: string;
  uploaded: Date;
  range?: { offset?: number; length?: number; suffix?: number };
  body?: ReadableStream | null;
}

export interface R2BucketLike {
  head(key: string): Promise<R2ObjectLike | null>;
  get(key: string, options?: { range?: Headers; onlyIf?: Headers }): Promise<R2ObjectLike | null>;
}

export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  MAGAZINE: R2BucketLike;
}

// Published issues never change; a re-render gets re-uploaded under the same key, and a
// returning reader may keep the old copy — acceptable for a fixed publication.
const CACHE_CONTROL = 'public, max-age=31536000, immutable';

function baseHeaders(pathname: string, object: R2ObjectLike): Headers {
  return new Headers({
    'Content-Type': offloadedContentType(pathname),
    'Cache-Control': CACHE_CONTROL,
    ETag: object.httpEtag,
    'Last-Modified': object.uploaded.toUTCString(),
    'Accept-Ranges': 'bytes',
    'X-Content-Type-Options': 'nosniff',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  });
}

// R2 reports an unsatisfiable range by throwing; its message ends in the error code.
const isInvalidRange = (error: unknown) => String(error).includes('10039');

// R2 resolves "bytes=100-" and "bytes=-500" to an offset and length today, but its
// R2Range type also allows an open end or a suffix; handle every shape.
export function resolveRange({ range, size }: R2ObjectLike): { offset: number; length: number } {
  if (!range) return { offset: 0, length: size };
  if (range.suffix !== undefined) {
    const length = Math.min(range.suffix, size);
    return { offset: size - length, length };
  }
  const offset = range.offset ?? 0;
  return { offset, length: range.length ?? size - offset };
}

export async function handle(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url);
  const method = request.method;
  if (offloadedIssue(pathname) === null || (method !== 'GET' && method !== 'HEAD')) {
    return env.ASSETS.fetch(request);
  }
  const key = pathname.slice(1);

  if (method === 'HEAD') {
    const object = await env.MAGAZINE.head(key);
    if (!object) return env.ASSETS.fetch(request);
    const headers = baseHeaders(pathname, object);
    headers.set('Content-Length', String(object.size));
    return new Response(null, { headers });
  }

  // PDF viewers fetch in ranges. If-Range is not supported by R2, so a request carrying
  // it gets the whole file — always correct, merely larger.
  const range = request.headers.has('If-Range') ? undefined : request.headers;
  let object: R2ObjectLike | null;
  try {
    object = await env.MAGAZINE.get(key, { range, onlyIf: request.headers });
  } catch (error) {
    if (!isInvalidRange(error)) throw error;
    const head = await env.MAGAZINE.head(key);
    if (!head) return env.ASSETS.fetch(request);
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': `bytes */${head.size}` },
    });
  }
  // Missing object: let the asset layer answer, so the visitor gets the site's 404 page.
  if (!object) return env.ASSETS.fetch(request);

  const headers = baseHeaders(pathname, object);
  if (!object.body) {
    // A failed precondition. If-None-Match / If-Modified-Since mean "unchanged" (304);
    // If-Match / If-Unmodified-Since mean the client's copy is stale (412).
    const revalidating =
      request.headers.has('If-None-Match') || request.headers.has('If-Modified-Since');
    return new Response(null, { status: revalidating ? 304 : 412, headers });
  }

  const { offset, length } = resolveRange(object);
  if (length > 0 && length < object.size) {
    headers.set('Content-Range', `bytes ${offset}-${offset + length - 1}/${object.size}`);
    headers.set('Content-Length', String(length));
    return new Response(object.body, { status: 206, headers });
  }
  headers.set('Content-Length', String(object.size));
  return new Response(object.body, { headers });
}

export default { fetch: handle };
