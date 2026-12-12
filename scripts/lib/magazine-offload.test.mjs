import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  devRedirect,
  fingerprint,
  issueObjects,
  mergeReceipt,
  offloadedFilesIn,
  serializeUploads,
} from './magazine-offload.mjs';
import { offloadedContentType, offloadedIssue } from './magazine-pages.mjs';

describe('offloaded paths', () => {
  it('recognises an issue PDF and its page images', () => {
    expect(offloadedIssue('/revista/imagen-ceda-320-web.pdf')).toBe(320);
    expect(offloadedIssue('/revista/paginas/255/03-1080.webp')).toBe(255);
    expect(offloadedIssue('/revista/paginas/255/100-1080.webp'), 'page 100').toBe(255);
  });

  it('leaves everything else to static assets', () => {
    for (const path of [
      '/revista/paginas/320/texto.json',
      '/revista/320',
      '/revista/imagen-ceda-320.pdf',
      '/revista/paginas/320/03-1080.webp/x',
      '/img/logo.webp',
      'revista/imagen-ceda-320-web.pdf',
    ]) {
      expect(offloadedIssue(path), path).toBeNull();
    }
  });

  it('types PDFs and images', () => {
    expect(offloadedContentType('/revista/imagen-ceda-1-web.pdf')).toBe('application/pdf');
    expect(offloadedContentType('/revista/paginas/1/01-640.webp')).toBe('image/webp');
  });
});

describe('issueObjects', () => {
  it('lists the PDF, then every page at every width, as R2 keys and public/ files', () => {
    const objects = issueObjects('/repo', 7, 2, [640, 1080]);
    expect(objects.map((o) => o.key)).toEqual([
      'revista/imagen-ceda-7-web.pdf',
      'revista/paginas/7/01-640.webp',
      'revista/paginas/7/01-1080.webp',
      'revista/paginas/7/02-640.webp',
      'revista/paginas/7/02-1080.webp',
    ]);
    expect(objects[0].file).toBe('/repo/public/revista/imagen-ceda-7-web.pdf');
    for (const o of objects) expect(offloadedIssue(`/${o.key}`)).toBe(7);
  });
});

describe('fingerprint', () => {
  const objects = [
    { key: 'a', file: 'fa' },
    { key: 'b', file: 'fb' },
  ];

  it('is stable for the same bytes', () => {
    const read = (f) => Buffer.from(f);
    expect(fingerprint(objects, read)).toBe(fingerprint(objects, read));
  });

  it('changes when one file is re-rendered', () => {
    const before = fingerprint(objects, (f) => Buffer.from(f));
    const after = fingerprint(objects, (f) => Buffer.from(f === 'fb' ? 'new' : f));
    expect(after).not.toBe(before);
  });

  it('changes when a file is added', () => {
    const read = (f) => Buffer.from(f);
    expect(fingerprint([...objects, { key: 'c', file: 'fc' }], read)).not.toBe(
      fingerprint(objects, read),
    );
  });
});

describe('offloadedFilesIn', () => {
  it('finds the PDFs and page images in a build, and nothing else', () => {
    const dir = mkdtempSync(join(tmpdir(), 'offload-'));
    mkdirSync(join(dir, 'revista/paginas/9'), { recursive: true });
    for (const f of [
      'revista/imagen-ceda-9-web.pdf',
      'revista/paginas/9/01-640.webp',
      'revista/paginas/9/texto.json',
      'revista/9.html',
      'index.html',
    ]) {
      writeFileSync(join(dir, f), '');
    }
    expect(offloadedFilesIn(dir).sort()).toEqual([
      'revista/imagen-ceda-9-web.pdf',
      'revista/paginas/9/01-640.webp',
    ]);
  });
});

describe('devRedirect', () => {
  const publicDir = mkdtempSync(join(tmpdir(), 'public-'));
  mkdirSync(join(publicDir, 'revista'), { recursive: true });
  writeFileSync(join(publicDir, 'revista/imagen-ceda-1-web.pdf'), '');
  const middleware = devRedirect(publicDir, 'https://www.example.org');

  const run = (url) => {
    const res = { statusCode: 200, setHeader: vi.fn(), end: vi.fn() };
    const next = vi.fn();
    middleware({ url }, res, next);
    return { res, next };
  };

  it('sends a file missing on this machine to the live site', () => {
    const { res, next } = run('/revista/imagen-ceda-2-web.pdf?x=1');
    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(302);
    expect(res.setHeader).toHaveBeenCalledWith(
      'Location',
      'https://www.example.org/revista/imagen-ceda-2-web.pdf',
    );
  });

  it('serves a locally rendered file from public/', () => {
    expect(run('/revista/imagen-ceda-1-web.pdf').next).toHaveBeenCalled();
  });

  it('ignores every other path', () => {
    expect(run('/revista/2').next).toHaveBeenCalled();
    expect(run('/revista/paginas/2/texto.json').next).toHaveBeenCalled();
  });
});

describe('upload receipts', () => {
  it('writes the manifest in numeric issue order', () => {
    expect(serializeUploads({ 320: 'c', 99: 'a', 255: 'b' })).toBe(
      '{\n  "99": "a",\n  "255": "b",\n  "320": "c"\n}\n',
    );
  });

  it('merges a receipt into the current manifest without dropping other issues', () => {
    const merged = mergeReceipt({ 255: 'old', 300: 'x' }, { 321: 'new' }, () => 'new');
    expect(merged).toEqual({ uploads: { 255: 'old', 300: 'x', 321: 'new' } });
  });

  it('refuses a receipt whose files are not the ones on disk', () => {
    const merged = mergeReceipt({}, { 321: 'uploaded' }, () => 'different');
    expect(merged.error).toMatch(/Issue 321/);
  });
});
