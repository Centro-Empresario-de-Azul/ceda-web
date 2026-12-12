import { describe, expect, it, vi } from 'vitest';
import { handle, resolveRange, type Env, type R2ObjectLike } from './index';

const BYTES = new TextEncoder().encode('0123456789');
const uploaded = new Date('2026-12-12T12:00:00Z');

// Mimics R2: parses a single "bytes=a-b" Range header, honours If-None-Match and If-Match, and throws
// error 10039 for a range past the end.
function bucket(objects: Record<string, Uint8Array>) {
  const meta = (data: Uint8Array): R2ObjectLike => ({
    size: data.length,
    httpEtag: '"etag-1"',
    uploaded,
  });
  return {
    head: vi.fn(async (key: string) => (objects[key] ? meta(objects[key]) : null)),
    get: vi.fn(async (key: string, options?: { range?: Headers; onlyIf?: Headers }) => {
      const data = objects[key];
      if (!data) return null;
      if (options?.onlyIf?.get('If-None-Match') === '"etag-1"') return meta(data);
      const ifMatch = options?.onlyIf?.get('If-Match');
      if (ifMatch && ifMatch !== '"etag-1"') return meta(data);
      const match = /^bytes=(\d+)-(\d*)$/.exec(options?.range?.get('Range') ?? '');
      if (!match) return { ...meta(data), body: new Blob([data]).stream() };
      const start = Number(match[1]);
      if (start >= data.length)
        throw new Error('get: The requested range is not satisfiable (10039)');
      const end = match[2] ? Math.min(Number(match[2]), data.length - 1) : data.length - 1;
      return {
        ...meta(data),
        range: { offset: start, length: end - start + 1 },
        body: new Blob([data.slice(start, end + 1)]).stream(),
      };
    }),
  };
}

function env(objects: Record<string, Uint8Array> = {}) {
  const assets = vi.fn(async () => new Response('asset', { status: 404 }));
  const e: Env = { ASSETS: { fetch: assets }, MAGAZINE: bucket(objects) };
  return { e, assets };
}

const PDF = 'revista/imagen-ceda-320-web.pdf';
const PAGE = 'revista/paginas/320/03-1080.webp';
const req = (path: string, init?: RequestInit) =>
  new Request(`https://www.example.org/${path}`, init);

describe('magazine Worker', () => {
  it('serves a whole PDF from R2 with immutable caching', async () => {
    const { e } = env({ [PDF]: BYTES });
    const res = await handle(req(PDF), e);
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('0123456789');
    expect(res.headers.get('Content-Type')).toBe('application/pdf');
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
    expect(res.headers.get('ETag')).toBe('"etag-1"');
    expect(res.headers.get('Accept-Ranges')).toBe('bytes');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  it('serves page images as WebP', async () => {
    const { e } = env({ [PAGE]: BYTES });
    const res = await handle(req(PAGE), e);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('image/webp');
  });

  it('answers a byte range with 206 and Content-Range, as PDF viewers need', async () => {
    const { e } = env({ [PDF]: BYTES });
    const res = await handle(req(PDF, { headers: { Range: 'bytes=2-5' } }), e);
    expect(res.status).toBe(206);
    expect(res.headers.get('Content-Range')).toBe('bytes 2-5/10');
    expect(res.headers.get('Content-Length')).toBe('4');
    expect(await res.text()).toBe('2345');
  });

  it('answers a range past the end with 416', async () => {
    const { e } = env({ [PDF]: BYTES });
    const res = await handle(req(PDF, { headers: { Range: 'bytes=50-' } }), e);
    expect(res.status).toBe(416);
    expect(res.headers.get('Content-Range')).toBe('bytes */10');
  });

  it('ignores Range when If-Range is present and sends the whole file', async () => {
    const { e } = env({ [PDF]: BYTES });
    const res = await handle(
      req(PDF, { headers: { Range: 'bytes=2-5', 'If-Range': '"etag-1"' } }),
      e,
    );
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('0123456789');
  });

  it('answers a matching If-None-Match with 304', async () => {
    const { e } = env({ [PAGE]: BYTES });
    const res = await handle(req(PAGE, { headers: { 'If-None-Match': '"etag-1"' } }), e);
    expect(res.status).toBe(304);
    expect(res.headers.get('ETag')).toBe('"etag-1"');
  });

  it('answers HEAD with the size and no body, without downloading the object', async () => {
    const { e } = env({ [PDF]: BYTES });
    const res = await handle(req(PDF, { method: 'HEAD' }), e);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Length')).toBe('10');
    expect(e.MAGAZINE.get).not.toHaveBeenCalled();
  });

  it('falls back to the asset layer (the 404 page) for a missing object', async () => {
    const { e, assets } = env();
    const res = await handle(req(PDF), e);
    expect(res.status).toBe(404);
    expect(assets).toHaveBeenCalledOnce();
  });

  it('never reads R2 for paths outside the offloaded set', async () => {
    for (const path of [
      'no-existe',
      'revista/paginas/320/texto.json',
      'revista/../secret.pdf',
      'revista/otra.pdf',
    ]) {
      const { e, assets } = env({ [PDF]: BYTES });
      await handle(req(path), e);
      expect(assets).toHaveBeenCalledOnce();
      expect(e.MAGAZINE.get).not.toHaveBeenCalled();
    }
  });

  it('passes non-GET methods to the asset layer', async () => {
    const { e, assets } = env({ [PDF]: BYTES });
    await handle(req(PDF, { method: 'POST' }), e);
    expect(assets).toHaveBeenCalledOnce();
  });

  it('answers a failed If-Match with 412', async () => {
    const { e } = env({ [PDF]: BYTES });
    const res = await handle(req(PDF, { headers: { 'If-Match': '"etag-0"' } }), e);
    expect(res.status).toBe(412);
    expect(res.body).toBeNull();
  });

  it('answers a suffix range R2 echoes back unresolved', async () => {
    const e: Env = {
      ASSETS: { fetch: vi.fn() },
      MAGAZINE: {
        head: vi.fn(),
        get: vi.fn(async () => ({
          size: 10,
          httpEtag: '"etag-1"',
          uploaded,
          range: { suffix: 3 },
          body: new Blob(['789']).stream(),
        })),
      },
    };
    const res = await handle(req(PDF, { headers: { Range: 'bytes=-3' } }), e);
    expect(res.status).toBe(206);
    expect(res.headers.get('Content-Range')).toBe('bytes 7-9/10');
    expect(res.headers.get('Content-Length')).toBe('3');
  });
});

describe('resolveRange', () => {
  const object = (range?: R2ObjectLike['range']): R2ObjectLike => ({
    size: 10,
    httpEtag: '"e"',
    uploaded,
    range,
  });

  it('resolves every R2Range shape to an offset and length', () => {
    expect(resolveRange(object())).toEqual({ offset: 0, length: 10 });
    expect(resolveRange(object({ offset: 2, length: 3 }))).toEqual({ offset: 2, length: 3 });
    expect(resolveRange(object({ offset: 4 }))).toEqual({ offset: 4, length: 6 });
    expect(resolveRange(object({ suffix: 3 }))).toEqual({ offset: 7, length: 3 });
    expect(resolveRange(object({ suffix: 50 }))).toEqual({ offset: 0, length: 10 });
  });
});
