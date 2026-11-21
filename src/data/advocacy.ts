// Institutional advocacy. Every entry traces to a named public source — keep it that way.
import { z } from 'zod';
import { issues } from './magazine';

export const entrySchema = z.object({
  /** ISO date. Orders the list, and the displayed year is derived from it. */
  date: z.iso.date(),
  title: z.string().min(1),
  /** Who ran it. Fundación CEDA is a separate entity with its own leadership. */
  by: z.enum(['CEDA', 'Fundación CEDA']).default('CEDA'),
  body: z.string().min(1),
  /** A photo of this very activity, taken from the cited magazine or source — never a
      stock or unrelated picture. */
  photo: z
    .object({
      file: z.string().regex(/^advocacy\/[\w-]+\.jpg$/, 'expected advocacy/<name>.jpg'),
      alt: z.string().min(1),
    })
    .optional(),
  // A claim without a source is the one thing that must never ship here. Most are
  // external; the magazine is cited as an internal path.
  source: z.object({
    label: z.string().min(1),
    href: z.union([z.url(), z.string().startsWith('/')]),
  }),
});

const issuePaths = new Set(issues.map((issue) => `/revista/${issue.number}`));

export const entriesSchema = z.array(entrySchema).superRefine((list, ctx) => {
  list.forEach((entry, i) => {
    const href = entry.source.href;
    if (href.startsWith('/') && !issuePaths.has(href)) {
      ctx.addIssue({
        code: 'custom',
        message: `source ${href} is not a published issue`,
        path: [i, 'source', 'href'],
      });
    }
  });
});

const entries = entriesSchema.parse([
  {
    title: 'Nuevo equipamiento para el Hospital Pintos',
    date: '2026-10-08',
    body: 'CEDA, la Sociedad Rural, la Cooperadora del Hospital Municipal Dr. Ángel Pintos y un grupo de médicos entregaron al hospital un electrobisturí de argón de alta potencia para el quirófano, comprado con lo recaudado en la Cena Anual Solidaria 2025.',
    source: {
      label: 'Revista Imagen CEDA N.º 319, octubre 2026',
      href: '/revista/319',
    },
  },
  {
    title: 'Convenio del Centro Comercial Abierto',
    date: '2026-10-22',
    body: 'El presidente de CEDA, Martín Picaroni, y el intendente Nelson Sombra firmaron el convenio para el desarrollo del Centro Comercial Abierto, con participación de CAME y FEBA. La nueva etapa de obras suma pavimento, ensanche de veredas, bancos, cestos, bicicleteros, bolardos y forestación, y arranca por cuadra después de las fiestas, con un plazo estimado de 120 días.',
    photo: {
      file: 'advocacy/2026-10-22-mall-agreement.jpg',
      alt: 'Reunión alrededor de una mesa cubierta de planos del centro de Azul, en un despacho con banderas.',
    },
    source: {
      label: 'Séptima Sección, 22/10/2026',
      href: 'https://septimaseccion.com.ar/en-azul-el-municipio-y-empresarios-avanzan-con-la-concrecion-del-centro-comercial-abierto/',
    },
  },
  {
    // Issue 320 reprints an El Tiempo note calling Guillermo Andrich the Fundación's
    // president; other press calls him its referente. Layús presides it, so name neither.
    title: 'Actualización del cartel de la Ruta 3',
    date: '2026-11-15',
    by: 'Fundación CEDA',
    body: 'La Fundación CEDA renovó, junto a Estrellas Amarillas y Vecinos Autoconvocados, el cartel con las víctimas del tramo Monte–Chillar de la Ruta Nacional 3: desde 2006, 675 siniestros, 1004 heridos y 247 muertos. El reclamo por la autovía sigue, porque el nuevo pliego de licitación no la contempla.',
    photo: {
      file: 'advocacy/2026-11-15-route3-sign.jpg',
      alt: 'Un grupo de vecinos posa frente al cartel «Por una autovía en la Ruta 3», con las cifras de siniestros del tramo Monte–Chillar.',
    },
    source: {
      label: 'Central de Noticias, 17/11/2026',
      href: 'https://cdnoticias.com/index.php/2026/11/17/acto-por-el-dia-mundial-de-las-victimas-de-siniestros-viales-en-azul/',
    },
  },
  {
    title: 'Taller de Atención al Cliente',
    date: '2026-11-14',
    body: 'La Subcomisión de Jóvenes de CEDA organizó, a sala llena, el primer Taller de Atención al Cliente, a cargo del Lic. Néstor Rabinovich, especialista de CAME, en el Auditorio de Ciencias Económicas.',
    source: {
      label: 'Revista Imagen CEDA N.º 320, noviembre 2026',
      href: '/revista/320',
    },
  },
  {
    title: 'IX Cena Solidaria del Hospital Pintos',
    date: '2026-11-07',
    body: 'CEDA, la Sociedad Rural, la Cooperadora del Hospital Municipal Dr. Ángel Pintos y un grupo de médicos organizaron la novena Cena Solidaria, que recaudó $98.417.529,14 para comprar aparatología y equipamiento para el hospital.',
    photo: {
      file: 'advocacy/2026-11-07-solidarity-dinner.jpg',
      alt: 'El salón de la cena solidaria bajo una carpa con guirnaldas de luces, con cientos de asistentes en mesas a ambos lados de un pasillo central.',
    },
    source: {
      label: 'Revista Imagen CEDA N.º 320, noviembre 2026',
      href: '/revista/320',
    },
  },
  {
    title: 'Concurso de ideas emprendedoras',
    date: '2026-10-21',
    body: 'CEDA y la Fundación CEDA acompañaron el concurso de ideas emprendedoras de estudiantes secundarios en la Jornada a Campo de la Facultad de Agronomía (UNCPBA). Sus presidentes, Martín Picaroni (CEDA) y Ramiro Layús (Fundación CEDA), dieron una charla motivacional y entregaron los premios.',
    source: {
      label: 'Revista Imagen CEDA N.º 320, noviembre 2026',
      href: '/revista/320',
    },
  },
  {
    title: 'Habilitaciones comerciales',
    date: '2026-10-09',
    body: 'CEDA participó de una nueva reunión ampliada en el Concejo Deliberante sobre los proyectos de habilitaciones comerciales, junto a concejales, el Departamento Ejecutivo, electricistas matriculados, el Colegio de Martilleros y el Centro de Almaceneros. Se trabajó sobre cambios a la normativa, el circuito administrativo y la recepción de trámites, con el compromiso de llegar a una ordenanza consensuada.',
    photo: {
      file: 'advocacy/2026-10-09-business-permits.jpg',
      alt: 'Concejales, funcionarios y representantes de CEDA reunidos alrededor de una mesa de madera en el Concejo Deliberante.',
    },
    source: {
      label: 'Concejo Deliberante de Azul, 09/10/2026',
      href: 'https://concejodeliberantedeazul.gob.ar/index.php/2026/10/09/habilitaciones-se-avanza-en-la-reglamentacion-de-una-nueva-ordenanza/',
    },
  },
  {
    title: 'Convenio con la UNICEN por el Banco de Alimentos',
    date: '2026-09-29',
    by: 'Fundación CEDA',
    body: 'La Fundación CEDA firmó un convenio marco con la Universidad Nacional del Centro y uno específico con su Facultad de Agronomía: docentes de la Licenciatura en Tecnología de los Alimentos capacitarán a los voluntarios del Banco de Alimentos de Azul en manipulación e inocuidad, y asesorarán sobre los espacios de acopio.',
    photo: {
      file: 'advocacy/2026-09-29-unicen-agreement.jpg',
      alt: 'Firma del convenio entre la Fundación CEDA y la UNICEN, en un despacho con la bandera argentina.',
    },
    source: {
      label: 'Revista Imagen CEDA N.º 319, octubre 2026',
      href: '/revista/319',
    },
  },
  {
    title: 'Bienvenida a la Primavera en el centro',
    date: '2026-09-18',
    body: 'Por iniciativa de CEDA, el 18 y 19 de septiembre los comercios del centro de Azul recibieron la primavera con descuentos, promociones, productos en las veredas y adornos alusivos.',
    source: {
      label: 'Revista Imagen CEDA N.º 319, octubre 2026',
      href: '/revista/319',
    },
  },
  {
    title: 'Sesión especial por la autovía de la Ruta 3',
    date: '2026-09-06',
    by: 'Fundación CEDA',
    body: 'La Fundación CEDA participó de la sesión especial que el Concejo Deliberante realizó sobre la Ruta Nacional 3, a quince años del reclamo por la autovía. Junto a Vecinos Autoconvocados y Estrellas Amarillas, la Fundación levantó el monolito del espacio memorial en ese tramo de la ruta.',
    source: {
      label: 'Séptima Sección, 07/09/2026',
      href: 'https://septimaseccion.com.ar/el-concejo-de-azul-realizo-una-sesion-especial-en-la-ruta-n-3-y-renovo-un-reclamo-historico/',
    },
  },
  {
    title: 'Reunión con el Concejo Deliberante',
    date: '2026-08-31',
    body: 'Referentes de CEDA se reunieron con el Concejo Deliberante para plantear que lo recaudado por la Tasa de Seguridad e Higiene se aplique en forma gradual a mejoras de infraestructura, y para avanzar con la ordenanza de revalorización del entorno urbano del centro comercial, en estudio en comisiones.',
    source: {
      label: 'Concejo Deliberante de Azul, 31/08/2026',
      href: 'https://concejodeliberantedeazul.gob.ar/index.php/2026/08/31/reunion-con-referentes-del-centro-empresario/',
    },
  },
  {
    // CEDA hosts the EMTUR's meetings but does not sit on it — word it as hosting.
    title: 'Reunión constitutiva del EMTUR en la sede del CEDA',
    date: '2026-08-12',
    body: 'En la sede del CEDA se realizó la primera reunión constitutiva del Ente Mixto de Turismo (EMTUR), con representantes públicos y privados del sector: el Municipio, el Concejo Deliberante, el Colegio de Profesionales en Turismo y referentes de alojamiento y de actividades turísticas complementarias.',
    photo: {
      file: 'advocacy/2026-08-12-emtur-meeting.jpg',
      alt: 'Representantes públicos y privados del turismo reunidos alrededor de una mesa larga en la sede de CEDA, con computadoras y un proyector.',
    },
    source: {
      label: 'Revista Imagen CEDA N.º 318, septiembre 2026',
      href: '/revista/318',
    },
  },
  {
    title: 'Reclamo por la autovía de la Ruta 3',
    date: '2026-08-09',
    body: 'Vecinos autoconvocados se manifestaron en el acceso a Azul, sobre la Ruta Nacional N.º 3 y Av. Piazza, para reclamar el avance de la obra de la autovía. El CEDA continúa acompañando el reclamo.',
    source: {
      label: 'Revista Imagen CEDA N.º 317, agosto 2026',
      href: '/revista/317',
    },
  },
  {
    title: 'Mesa de Seguimiento del Proyecto Ciudad Parque',
    date: '2026-07-07',
    by: 'Fundación CEDA',
    body: 'La Fundación CEDA formalizó la Mesa de Seguimiento del Proyecto Ciudad Parque, un espacio de trabajo permanente que se reunirá mensualmente para avanzar en la planificación, el análisis y el seguimiento de las distintas etapas de la iniciativa.',
    photo: {
      file: 'advocacy/2026-07-07-ciudad-parque-board.jpg',
      alt: 'Reunión de trabajo alrededor de una mesa larga, en un salón con cuadros y diplomas en la pared.',
    },
    source: {
      label: 'Revista Imagen CEDA N.º 317, agosto 2026',
      href: '/revista/317',
    },
  },
  {
    title: '2.ª Ronda de Negocios',
    date: '2026-04-10',
    body: 'CEDA organizó la segunda Ronda de Negocios multisectorial en la Sociedad Rural de Azul, con alrededor de cien inscriptos. Acompañaron CAME, FEBA, la Cooperativa Eléctrica de Azul y el Municipio.',
    source: {
      label: 'CAME',
      href: 'https://www.redcame.org.ar/novedades/14495/excelente-oportunidad-conecta-con-proveedores-y-clientes-en-la-2-ronda-de-negocios-multisectorial-azul-2026',
    },
  },
  {
    title: 'Intervención urbana del centro',
    date: '2026-04-21',
    body: 'La subcomisión de gestión del centro presentó, junto al Municipio y a los comerciantes, el proyecto de intervención de las calles Yrigoyen y San Martín: ordenamiento del tránsito y del estacionamiento, sendas peatonales, mobiliario urbano y espacios verdes, con proyección al resto del radio céntrico.',
    source: { label: 'CEDA, abril de 2026', href: 'https://www.instagram.com/cedaazul/' },
  },
  {
    title: '1.ª Ronda de Negocios',
    date: '2025-05-30',
    body: 'La primera Ronda de Negocios multisectorial de Azul, organizada por CAME junto a CEDA con el auspicio de FEBA, y presentada por la Fundación CEDA en su agenda de trabajo.',
    source: {
      label: 'CAME',
      href: 'https://www.redcame.org.ar/novedades/14211/convocatoria-abierta-a-la-ronda-de-negocios-multisectorial-comercial-industrial-y-de-servicios-azul-2025',
    },
  },
  {
    title: 'Planificación urbana',
    date: '2026-06-05',
    by: 'Fundación CEDA',
    body: 'La Fundación CEDA participó de una nueva reunión con la Municipalidad de Azul para avanzar en proyectos de planificación urbana y desarrollo de la ciudad.',
    photo: {
      file: 'advocacy/2026-06-05-urban-planning.jpg',
      alt: 'Reunión frente a una pantalla que proyecta un plano de la ciudad, junto a un banner de la Fundación CEDA.',
    },
    source: {
      label: 'Revista Imagen CEDA N.º 316, julio 2026',
      href: '/revista/316',
    },
  },
  {
    title: 'Tasa de Seguridad e Higiene',
    date: '2026-06-30',
    body: 'CEDA presentó ante el Concejo Deliberante un proyecto de ordenanza para crear un fondo destinado a obras de infraestructura, con asignación progresiva y un comité de gestión. Está en análisis conjunto de las comisiones de Interpretación, Legislación y Seguridad Pública y de Presupuesto y Hacienda.',
    source: {
      label: 'Concejo Deliberante de Azul, 30/06/2026',
      href: 'https://concejodeliberantedeazul.gob.ar/index.php/2026/06/30/tasa-de-seguridad-e-higiene-se-analizo-un-proyecto-presentado-por-el-ceda/',
    },
  },
  {
    title: 'Ordenanza del centro comercial',
    date: '2025-05-21',
    body: 'CEDA participó del trabajo sobre el uso del espacio público, veredas, fachadas y publicidad en el centro de Azul, y convocó a los comerciantes a una reunión informativa sobre el proyecto.',
    source: {
      label: 'Concejo Deliberante de Azul, 21/05/2025',
      href: 'https://concejodeliberantedeazul.gob.ar/index.php/2025/05/21/el-concejo-deliberante-continua-trabajando-en-el-proyecto-de-ordenanza-sobre-el-centro/',
    },
  },
  {
    title: 'Convenio del Centro Comercial a Cielo Abierto',
    date: '2024-10-25',
    body: 'En la sede de CEDA se firmó el convenio que da inicio al desarrollo del primer centro comercial a cielo abierto de la ciudad, entre la Municipalidad de Azul, CEDA, CAME y FEBA.',
    source: {
      label: 'Noticias de Azul, 25/10/2024',
      href: 'https://noticiasdeazul.com/contenido/11062/convenio-para-la-creacion-del-centro-comercial-abierto-en-azul',
    },
  },
  {
    title: 'Iluminación del centro comercial',
    date: '2025-08-28',
    body: 'En el marco del proyecto de Centro Comercial a Cielo Abierto que CEDA impulsa junto al Municipio, la Cooperativa Eléctrica comenzó a reemplazar la iluminación colgante del centro por cuarenta columnas con luminarias modernas.',
    source: {
      label: 'El Tiempo, 28/08/2025',
      href: 'https://www.diarioeltiempo.com.ar/2025/08/28/se-trabaja-en-la-obra-de-iluminacion-del-centro-comercial-de-azul',
    },
  },
  {
    title: 'ExpoAzul 2032',
    date: '2024-11-30',
    body: 'CEDA fue una de las diez instituciones de la comunidad que acompañaron la muestra de producción, comercio e innovación organizada por el municipio, camino al Bicentenario de Azul.',
    source: {
      label: 'Municipio de Azul',
      href: 'https://azuldigital.gob.ar/instituciones-de-la-comunidad-acompanan-la-expo-azul-2032/',
    },
  },
]);

/** Newest first. */
export const advocacy = [...entries].sort((a, b) => b.date.localeCompare(a.date));

/** Newest year first; the year is derived from `date` so the two can't disagree. */
export const advocacyByYear = [...new Set(advocacy.map((e) => e.date.slice(0, 4)))].map((year) => ({
  year,
  entries: advocacy.filter((e) => e.date.startsWith(year)),
}));
