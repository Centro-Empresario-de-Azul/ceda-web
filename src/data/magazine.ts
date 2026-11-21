// Issues of Revista Imagen CEDA, newest first. To add one: run
// `node scripts/prepare-magazine.mjs <source.pdf> <number>`, then prepend an entry here;
// `cover` must match a file in src/assets/magazine/.

import { z } from 'zod';

const issueSchema = z.object({
  number: z.number().int().positive(),
  /** Month and year as printed on the cover. */
  date: z.string().min(1),
  /** ISO form, for <time datetime>. Also groups the archive by year. */
  iso: z.string().regex(/^\d{4}-\d{2}$/, 'expected YYYY-MM'),
  /** Cover headline of the issue. */
  headline: z.string().min(1),
  pages: z.number().int().positive(),
  /** Served from public/revista/ — see scripts/prepare-magazine.mjs. */
  pdf: z.string().startsWith('/revista/').endsWith('.pdf'),
  /** Filename in src/assets/magazine/. */
  cover: z.string().endsWith('.jpg'),
});

export type Issue = z.infer<typeof issueSchema>;

export const issuesSchema = z
  // Newest first — the page takes issues[0] as the featured edition and groups the rest.
  .array(issueSchema)
  .nonempty()
  .superRefine((list, ctx) => {
    const seen = new Set<number>();
    list.forEach((issue, i) => {
      if (seen.has(issue.number)) {
        ctx.addIssue({ code: 'custom', message: `duplicate issue ${issue.number}`, path: [i] });
      }
      seen.add(issue.number);
      // Files are named after the issue by prepare-magazine.mjs; a copied entry that
      // keeps the previous issue's files would show the wrong edition.
      const expected = {
        pdf: `/revista/imagen-ceda-${issue.number}-web.pdf`,
        cover: `cover-${issue.number}.jpg`,
      };
      for (const key of ['pdf', 'cover'] as const) {
        if (issue[key] !== expected[key]) {
          ctx.addIssue({
            code: 'custom',
            message: `expected ${expected[key]}`,
            path: [i, key],
          });
        }
      }
    });
    for (let i = 1; i < list.length; i += 1) {
      if (list[i - 1].iso < list[i].iso) {
        ctx.addIssue({
          code: 'custom',
          message: 'issues must be ordered newest first by `iso`',
          path: [i, 'iso'],
        });
      }
    }
  });

export const issues = issuesSchema.parse([
  {
    number: 320,
    date: 'Noviembre 2026',
    iso: '2026-11',
    headline: 'IX Cena Solidaria: la gran fiesta solidaria del Hospital Dr. Ángel Pintos',
    pages: 30,
    pdf: '/revista/imagen-ceda-320-web.pdf',
    cover: 'cover-320.jpg',
  },
  {
    number: 319,
    date: 'Octubre 2026',
    iso: '2026-10',
    headline: 'Mesa de trabajo con 20 cámaras en la EXPOTAN 2026',
    pages: 25,
    pdf: '/revista/imagen-ceda-319-web.pdf',
    cover: 'cover-319.jpg',
  },
  {
    number: 318,
    date: 'Septiembre 2026',
    iso: '2026-09',
    headline: 'Septiembre, un CEDA generando encuentros y oportunidades',
    pages: 21,
    pdf: '/revista/imagen-ceda-318-web.pdf',
    cover: 'cover-318.jpg',
  },
  {
    number: 317,
    date: 'Agosto 2026',
    iso: '2026-08',
    headline:
      'El tercer domingo de agosto mueve Azul: claves para aprovechar el Día de las Infancias',
    pages: 20,
    pdf: '/revista/imagen-ceda-317-web.pdf',
    cover: 'cover-317.jpg',
  },
  {
    number: 316,
    date: 'Julio 2026',
    iso: '2026-07',
    headline: 'Vacaciones de invierno: el receso escolar como oportunidad de ventas',
    pages: 22,
    pdf: '/revista/imagen-ceda-316-web.pdf',
    cover: 'cover-316.jpg',
  },
  {
    number: 288,
    date: 'Febrero 2024',
    iso: '2024-02',
    headline: 'Nuestro Balneario Municipal: obras que inspiran',
    pages: 28,
    pdf: '/revista/imagen-ceda-288-web.pdf',
    cover: 'cover-288.jpg',
  },
  {
    number: 286,
    date: 'Diciembre 2023',
    iso: '2023-12',
    headline: 'Felices fiestas, con optimismo y solidaridad',
    pages: 26,
    pdf: '/revista/imagen-ceda-286-web.pdf',
    cover: 'cover-286.jpg',
  },
  {
    number: 284,
    date: 'Octubre 2023',
    iso: '2023-10',
    headline: 'Propuestas para el sector productivo de los candidatos a intendentes de Azul',
    pages: 32,
    pdf: '/revista/imagen-ceda-284-web.pdf',
    cover: 'cover-284.jpg',
  },
  {
    number: 283,
    date: 'Septiembre 2023',
    iso: '2023-09',
    headline: '¡Viva la Vida!: alimentación consciente',
    pages: 27,
    pdf: '/revista/imagen-ceda-283-web.pdf',
    cover: 'cover-283.jpg',
  },
  {
    number: 282,
    date: 'Agosto 2023',
    iso: '2023-08',
    headline: 'Todos podemos emprender',
    pages: 25,
    pdf: '/revista/imagen-ceda-282-web.pdf',
    cover: 'cover-282.jpg',
  },
]);

export const latest = issues[0];
