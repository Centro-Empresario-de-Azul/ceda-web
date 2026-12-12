import { describe, expect, it } from 'vitest';
import { advocacy, entriesSchema, fromIssue } from './advocacy';

const entry = (over: Record<string, unknown> = {}) => ({
  date: '2026-08-31',
  title: 'T',
  body: 'B',
  source: { label: 'L', href: 'https://example.test/' },
  ...over,
});

describe('advocacy', () => {
  it('rejects impossible dates', () => {
    expect(entriesSchema.safeParse([entry({ date: '2026-13-45' })]).success).toBe(false);
    expect(entriesSchema.safeParse([entry()]).success).toBe(true);
  });

  it('only cites magazine issues that are published', () => {
    const cite = (href: string) => entry({ source: { label: 'Revista', href } });
    expect(entriesSchema.safeParse([cite('/revista/318')]).success).toBe(true);
    expect(entriesSchema.safeParse([cite('/revista/1')]).success).toBe(false);
  });

  it('credits CEDA unless told otherwise', () => {
    expect(entriesSchema.parse([entry()])[0].by).toBe('CEDA');
  });

  it('credits the Fundación wherever the entry says it ran the activity', () => {
    for (const g of advocacy.filter((e) => e.body.startsWith('La Fundación CEDA'))) {
      expect(g.by, g.title).toBe('Fundación CEDA');
    }
  });
});

describe('advocacy photos', () => {
  const withPhoto = (file: string, alt = 'Foto') => entry({ photo: { file, alt } });

  it('keeps photos under src/assets/img/advocacy/', () => {
    expect(entriesSchema.safeParse([withPhoto('advocacy/2026-10-22-convenio.jpg')]).success).toBe(
      true,
    );
    expect(entriesSchema.safeParse([withPhoto('events/cep-2026.jpg')]).success).toBe(false);
    expect(entriesSchema.safeParse([withPhoto('advocacy/../asamblea.jpg')]).success).toBe(false);
  });

  it('requires alt text', () => {
    expect(entriesSchema.safeParse([withPhoto('advocacy/a.jpg', '')]).success).toBe(false);
  });
});

describe('fromIssue', () => {
  it('labels a citation with the issue and the month it was published', () => {
    expect(fromIssue(296)).toEqual({
      label: 'Revista Imagen CEDA N.º 296, octubre 2024',
      href: '/revista/296',
    });
  });

  it('refuses an issue that is not published', () => {
    expect(() => fromIssue(1)).toThrow(/not published/);
  });
});
