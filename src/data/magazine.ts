// Issues of Revista Imagen CEDA, newest first. To add one: run
// `node scripts/prepare-magazine.mjs <source.pdf> <number>`, then
// `node scripts/upload-magazine.mjs <number>`, then prepend an entry here;
// `cover` must match a file in src/assets/magazine/.

import { z } from 'zod';
import uploads from './magazine-uploads.json';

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
      // The PDF and page images are served from R2; the upload script records each issue
      // it sent. Without this an unuploaded issue would build fine and 404 live.
      if (!Object.hasOwn(uploads, String(issue.number))) {
        ctx.addIssue({
          code: 'custom',
          message: `issue ${issue.number} was never uploaded to R2. Run: node scripts/upload-magazine.mjs ${issue.number}`,
          path: [i, 'number'],
        });
      }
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
    number: 315,
    date: 'Junio 2026',
    iso: '2026-06',
    headline:
      'Ideas para que los Centros Comerciales Abiertos y los comercios de cercanía transformen el 21 de junio en una oportunidad de encuentro y afecto',
    pages: 22,
    pdf: '/revista/imagen-ceda-315-web.pdf',
    cover: 'cover-315.jpg',
  },
  {
    number: 314,
    date: 'Abril 2026',
    iso: '2026-04',
    headline: '2.ª Ronda de Negocios en Azul',
    pages: 22,
    pdf: '/revista/imagen-ceda-314-web.pdf',
    cover: 'cover-314.jpg',
  },
  {
    number: 313,
    date: 'Marzo 2026',
    iso: '2026-03',
    headline: 'Convocatoria a Asamblea General Ordinaria',
    pages: 24,
    pdf: '/revista/imagen-ceda-313-web.pdf',
    cover: 'cover-313.jpg',
  },
  {
    number: 312,
    date: 'Febrero 2026',
    iso: '2026-02',
    headline: '2.ª Ronda de Negocios',
    pages: 24,
    pdf: '/revista/imagen-ceda-312-web.pdf',
    cover: 'cover-312.jpg',
  },
  {
    number: 311,
    date: 'Enero 2026',
    iso: '2026-01',
    headline: 'Comenzar el año, fortalecer el rumbo',
    pages: 23,
    pdf: '/revista/imagen-ceda-311-web.pdf',
    cover: 'cover-311.jpg',
  },
  {
    number: 310,
    date: 'Diciembre 2025',
    iso: '2025-12',
    headline: '¡Papá Noel vuelve al centro!',
    pages: 26,
    pdf: '/revista/imagen-ceda-310-web.pdf',
    cover: 'cover-310.jpg',
  },
  {
    number: 309,
    date: 'Noviembre 2025',
    iso: '2025-11',
    headline: 'Cata Gourmet: éxito en la primera jornada de la Subcomisión de Eventos del CEDA',
    pages: 26,
    pdf: '/revista/imagen-ceda-309-web.pdf',
    cover: 'cover-309.jpg',
  },
  {
    number: 308,
    date: 'Octubre 2025',
    iso: '2025-10',
    headline:
      'Sedería Marión: la emotiva despedida de un ciclo comercial y el reconocimiento de todos',
    pages: 26,
    pdf: '/revista/imagen-ceda-308-web.pdf',
    cover: 'cover-308.jpg',
  },
  {
    number: 307,
    date: 'Septiembre 2025',
    iso: '2025-09',
    headline: 'Comenzó la renovación de la iluminación en el microcentro de Azul',
    pages: 24,
    pdf: '/revista/imagen-ceda-307-web.pdf',
    cover: 'cover-307.jpg',
  },
  {
    number: 306,
    date: 'Agosto 2025',
    iso: '2025-08',
    headline: 'Día del Niño: ideas para vender más y sumar sonrisas',
    pages: 26,
    pdf: '/revista/imagen-ceda-306-web.pdf',
    cover: 'cover-306.jpg',
  },
  {
    number: 305,
    date: 'Julio 2025',
    iso: '2025-07',
    headline: 'Fundación CEDA: construir territorios dinámicos',
    pages: 22,
    pdf: '/revista/imagen-ceda-305-web.pdf',
    cover: 'cover-305.jpg',
  },
  {
    number: 304,
    date: 'Junio 2025',
    iso: '2025-06',
    headline: 'Primera Ronda de Negocios en Azul: más de 170 empresas participantes',
    pages: 23,
    pdf: '/revista/imagen-ceda-304-web.pdf',
    cover: 'cover-304.jpg',
  },
  {
    number: 303,
    date: 'Mayo 2025',
    iso: '2025-05',
    headline: '1.ª Ronda de Negocios en Azul: más de 100 empresas inscriptas de todo el país',
    pages: 24,
    pdf: '/revista/imagen-ceda-303-web.pdf',
    cover: 'cover-303.jpg',
  },
  {
    number: 302,
    date: 'Abril 2025',
    iso: '2025-04',
    headline: 'Sé parte de la primera Ronda de Negocios de Azul',
    pages: 24,
    pdf: '/revista/imagen-ceda-302-web.pdf',
    cover: 'cover-302.jpg',
  },
  {
    number: 301,
    date: 'Marzo 2025',
    iso: '2025-03',
    headline: 'Día Internacional de la Mujer y convocatoria a Asamblea General Ordinaria',
    pages: 24,
    pdf: '/revista/imagen-ceda-301-web.pdf',
    cover: 'cover-301.jpg',
  },
  {
    number: 300,
    date: 'Febrero 2025',
    iso: '2025-02',
    headline: '7.º aniversario: Mucca, un gustito diferente',
    pages: 19,
    pdf: '/revista/imagen-ceda-300-web.pdf',
    cover: 'cover-300.jpg',
  },
  {
    number: 299,
    date: 'Enero 2025',
    iso: '2025-01',
    headline: 'Viajá tranquilo: ¡Felices vacaciones!',
    pages: 19,
    pdf: '/revista/imagen-ceda-299-web.pdf',
    cover: 'cover-299.jpg',
  },
  {
    number: 298,
    date: 'Diciembre 2024',
    iso: '2024-12',
    headline: 'Feliz Navidad y próspero Año Nuevo les desea el Centro Empresario de Azul',
    pages: 26,
    pdf: '/revista/imagen-ceda-298-web.pdf',
    cover: 'cover-298.jpg',
  },
  {
    number: 297,
    date: 'Noviembre 2024',
    iso: '2024-11',
    headline: 'Se firmó un convenio para la creación del centro comercial abierto en Azul',
    pages: 26,
    pdf: '/revista/imagen-ceda-297-web.pdf',
    cover: 'cover-297.jpg',
  },
  {
    number: 296,
    date: 'Octubre 2024',
    iso: '2024-10',
    headline: 'Celebramos nuestros 107 años: 12 de octubre, 1917/2024',
    pages: 24,
    pdf: '/revista/imagen-ceda-296-web.pdf',
    cover: 'cover-296.jpg',
  },
  {
    number: 295,
    date: 'Septiembre 2024',
    iso: '2024-09',
    headline:
      'Día del Empleado de Comercio 2024: se traslada oficialmente al lunes 30 de septiembre',
    pages: 20,
    pdf: '/revista/imagen-ceda-295-web.pdf',
    cover: 'cover-295.jpg',
  },
  {
    number: 294,
    date: 'Agosto 2024',
    iso: '2024-08',
    headline: '¡Feliz Día del Niño!',
    pages: 18,
    pdf: '/revista/imagen-ceda-294-web.pdf',
    cover: 'cover-294.jpg',
  },
  {
    number: 293,
    date: 'Julio 2024',
    iso: '2024-07',
    headline: 'Feliz día: 10 de julio, Día del Comercio y Comerciante',
    pages: 19,
    pdf: '/revista/imagen-ceda-293-web.pdf',
    cover: 'cover-293.jpg',
  },
  {
    number: 292,
    date: 'Junio 2024',
    iso: '2024-06',
    headline: '7 de junio: Feliz Día del Periodista',
    pages: 19,
    pdf: '/revista/imagen-ceda-292-web.pdf',
    cover: 'cover-292.jpg',
  },
  {
    number: 291,
    date: 'Mayo 2024',
    iso: '2024-05',
    headline: '¡Acercate y sé parte! Nuevos aires',
    pages: 21,
    pdf: '/revista/imagen-ceda-291-web.pdf',
    cover: 'cover-291.jpg',
  },
  {
    // The cover prints only "2024". April comes from the inside pages (events of 25 March
    // to 9 April, a workshop announced for 20 April) and from 289 March / 291 May.
    number: 290,
    date: 'Abril 2024',
    iso: '2024-04',
    headline:
      'Renovación de autoridades: Ramiro Layús asumió la presidencia del Centro Empresario de Azul',
    pages: 22,
    pdf: '/revista/imagen-ceda-290-web.pdf',
    cover: 'cover-290.jpg',
  },
  {
    number: 289,
    date: 'Marzo 2024',
    iso: '2024-03',
    headline: '8 de marzo: Día Internacional de la Mujer',
    pages: 22,
    pdf: '/revista/imagen-ceda-289-web.pdf',
    cover: 'cover-289.jpg',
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
    // The cover misprints "Revista digital Nº 286". It is 287: it prints "AÑO XXVII enero 2024",
    // its pages report January 2024, and it sits between 286 (Dec 2023) and 288 (Feb 2024).
    number: 287,
    date: 'Enero 2024',
    iso: '2024-01',
    headline: '2024: Juntos es mejor',
    pages: 24,
    pdf: '/revista/imagen-ceda-287-web.pdf',
    cover: 'cover-287.jpg',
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
    number: 285,
    date: 'Noviembre 2023',
    iso: '2023-11',
    headline: 'En defensa de los derechos de nuestros ciudadanos',
    pages: 29,
    pdf: '/revista/imagen-ceda-285-web.pdf',
    cover: 'cover-285.jpg',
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
  {
    number: 281,
    date: 'Julio 2023',
    iso: '2023-07',
    headline: 'Emprendedores',
    pages: 27,
    pdf: '/revista/imagen-ceda-281-web.pdf',
    cover: 'cover-281.jpg',
  },
  {
    number: 280,
    date: 'Junio 2023',
    iso: '2023-06',
    headline: '7 de junio, Día del Periodista',
    pages: 30,
    pdf: '/revista/imagen-ceda-280-web.pdf',
    cover: 'cover-280.jpg',
  },
  {
    number: 279,
    date: 'Mayo 2023',
    iso: '2023-05',
    headline: '1.º de mayo, Día Internacional del Trabajador',
    pages: 24,
    pdf: '/revista/imagen-ceda-279-web.pdf',
    cover: 'cover-279.jpg',
  },
  {
    number: 278,
    date: 'Marzo 2023',
    iso: '2023-03',
    headline: 'Mujeres empresarias',
    pages: 26,
    pdf: '/revista/imagen-ceda-278-web.pdf',
    cover: 'cover-278.jpg',
  },
  {
    number: 277,
    date: 'Febrero 2023',
    iso: '2023-02',
    headline:
      '«Argentina está mal, pero Azul está peor»: entrevista a Federico García, presidente del Centro Empresario de Azul',
    pages: 29,
    pdf: '/revista/imagen-ceda-277-web.pdf',
    cover: 'cover-277.jpg',
  },
  {
    number: 276,
    date: 'Enero 2023',
    iso: '2023-01',
    headline: 'Verano en Azul 2023',
    pages: 29,
    pdf: '/revista/imagen-ceda-276-web.pdf',
    cover: 'cover-276.jpg',
  },
  {
    number: 275,
    date: 'Diciembre 2022',
    iso: '2022-12',
    headline: 'Te deseamos felices fiestas y próspero Año Nuevo 2023',
    pages: 28,
    pdf: '/revista/imagen-ceda-275-web.pdf',
    cover: 'cover-275.jpg',
  },
  {
    number: 274,
    date: 'Noviembre 2022',
    iso: '2022-11',
    headline: 'Avances en la obra de los altos del Salón Soler',
    pages: 28,
    pdf: '/revista/imagen-ceda-274-web.pdf',
    cover: 'cover-274.jpg',
  },
  {
    number: 273,
    date: 'Octubre 2022',
    iso: '2022-10',
    headline: '12 de octubre: feliz cumpleaños, 105 años juntos',
    pages: 27,
    pdf: '/revista/imagen-ceda-273-web.pdf',
    cover: 'cover-273.jpg',
  },
  {
    number: 272,
    date: 'Septiembre 2022',
    iso: '2022-09',
    headline: 'La industria nacional, motor del país',
    pages: 29,
    pdf: '/revista/imagen-ceda-272-web.pdf',
    cover: 'cover-272.jpg',
  },
  {
    number: 271,
    date: 'Agosto 2022',
    iso: '2022-08',
    headline: '¡Feliz Día del Niño!',
    pages: 24,
    pdf: '/revista/imagen-ceda-271-web.pdf',
    cover: 'cover-271.jpg',
  },
  {
    number: 270,
    date: 'Julio 2022',
    iso: '2022-07',
    headline: '10 de julio, Día del Comerciante: feliz día',
    pages: 24,
    pdf: '/revista/imagen-ceda-270-web.pdf',
    cover: 'cover-270.jpg',
  },
  {
    number: 269,
    date: 'Junio 2022',
    iso: '2022-06',
    headline:
      'Noche Solidaria: tradicional cena a beneficio del Hospital Municipal Ángel Pintos, 5ta. edición',
    pages: 24,
    pdf: '/revista/imagen-ceda-269-web.pdf',
    cover: 'cover-269.jpg',
  },
  {
    number: 268,
    date: 'Mayo 2022',
    iso: '2022-05',
    headline: 'Residuos sólidos urbanos: «La mejor ordenanza posible»',
    pages: 22,
    pdf: '/revista/imagen-ceda-268-web.pdf',
    cover: 'cover-268.jpg',
  },
  {
    number: 267,
    date: 'Abril 2022',
    iso: '2022-04',
    headline: 'Asamblea General Ordinaria CEDA: renovación de la Comisión Directiva',
    pages: 24,
    pdf: '/revista/imagen-ceda-267-web.pdf',
    cover: 'cover-267.jpg',
  },
  {
    number: 266,
    date: 'Marzo 2022',
    iso: '2022-03',
    headline: 'Convocatoria a Asamblea General Ordinaria',
    pages: 22,
    pdf: '/revista/imagen-ceda-266-web.pdf',
    cover: 'cover-266.jpg',
  },
  {
    number: 265,
    date: 'Febrero 2022',
    iso: '2022-02',
    headline: 'Renovación del cartel: víctimas de siniestros viales en la Ruta Nacional 3',
    pages: 22,
    pdf: '/revista/imagen-ceda-265-web.pdf',
    cover: 'cover-265.jpg',
  },
  {
    number: 264,
    date: 'Enero 2022',
    iso: '2022-01',
    headline: 'Disfrutemos el verano responsablemente: recomendaciones y cuidados',
    pages: 24,
    pdf: '/revista/imagen-ceda-264-web.pdf',
    cover: 'cover-264.jpg',
  },
  {
    number: 263,
    date: 'Diciembre 2021',
    iso: '2021-12',
    headline: '¡Muchas felicidades!',
    pages: 25,
    pdf: '/revista/imagen-ceda-263-web.pdf',
    cover: 'cover-263.jpg',
  },
  {
    number: 262,
    date: 'Noviembre 2021',
    iso: '2021-11',
    headline: '20 de noviembre: Día de la Construcción',
    pages: 25,
    pdf: '/revista/imagen-ceda-262-web.pdf',
    cover: 'cover-262.jpg',
  },
  {
    number: 261,
    date: 'Octubre 2021',
    iso: '2021-10',
    headline: 'Residuos: por un Azul más sano y más limpio',
    pages: 23,
    pdf: '/revista/imagen-ceda-261-web.pdf',
    cover: 'cover-261.jpg',
  },
  {
    number: 260,
    date: 'Septiembre 2021',
    iso: '2021-09',
    headline: 'Perros de asistencia: Ley 26.858',
    pages: 22,
    pdf: '/revista/imagen-ceda-260-web.pdf',
    cover: 'cover-260.jpg',
  },
  {
    number: 259,
    date: 'Agosto 2021',
    iso: '2021-08',
    headline: 'Autoservicio San Jorge: su primera sucursal en 9 de Julio y Bolívar',
    pages: 22,
    pdf: '/revista/imagen-ceda-259-web.pdf',
    cover: 'cover-259.jpg',
  },
  {
    number: 258,
    date: 'Julio 2021',
    iso: '2021-07',
    headline: 'Obras en la planta alta del Salón Soler: en marcha, cumpliendo un sueño',
    pages: 24,
    pdf: '/revista/imagen-ceda-258-web.pdf',
    cover: 'cover-258.jpg',
  },
  {
    number: 257,
    date: 'Junio 2021',
    iso: '2021-06',
    headline: 'Comerciantes en la calle',
    pages: 22,
    pdf: '/revista/imagen-ceda-257-web.pdf',
    cover: 'cover-257.jpg',
  },
  {
    number: 256,
    date: 'Mayo 2021',
    iso: '2021-05',
    headline: 'Encuesta Participativa de Instituciones Azuleñas: participá, tu información cuenta',
    pages: 24,
    pdf: '/revista/imagen-ceda-256-web.pdf',
    cover: 'cover-256.jpg',
  },
  {
    number: 255,
    date: 'Abril 2021',
    iso: '2021-04',
    headline: 'No resistimos un cierre más',
    pages: 24,
    pdf: '/revista/imagen-ceda-255-web.pdf',
    cover: 'cover-255.jpg',
  },
]);

export const latest = issues[0];

/** Cites a magazine issue, labelled with the month it was published. */
export function fromIssue(number: number) {
  const issue = issues.find((i) => i.number === number);
  if (!issue) throw new Error(`Issue ${number} is not published`);
  return {
    label: `Revista Imagen CEDA N.º ${number}, ${issue.date.toLowerCase()}`,
    href: `/revista/${number}`,
  };
}
