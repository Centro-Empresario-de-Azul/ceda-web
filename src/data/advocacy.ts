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

/** Cites a magazine issue, labelled with the month it was published. */
export function fromIssue(number: number) {
  const issue = issues.find((i) => i.number === number);
  if (!issue) throw new Error(`Issue ${number} is not published`);
  return {
    label: `Revista Imagen CEDA N.º ${number}, ${issue.date.toLowerCase()}`,
    href: `/revista/${number}`,
  };
}

const entries = entriesSchema.parse([
  {
    title: 'Nuevo equipamiento para el Hospital Pintos',
    date: '2026-10-08',
    body: 'CEDA, la Sociedad Rural, la Cooperadora del Hospital Municipal Dr. Ángel Pintos y un grupo de médicos entregaron al hospital un electrobisturí de argón de alta potencia para el quirófano, comprado con lo recaudado en la Cena Anual Solidaria 2025.',
    source: fromIssue(319),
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
    source: fromIssue(320),
  },
  {
    title: 'IX Cena Solidaria del Hospital Pintos',
    date: '2026-11-07',
    body: 'CEDA, la Sociedad Rural, la Cooperadora del Hospital Municipal Dr. Ángel Pintos y un grupo de médicos organizaron la novena Cena Solidaria, que recaudó $98.417.529,14 para comprar aparatología y equipamiento para el hospital.',
    photo: {
      file: 'advocacy/2026-11-07-solidarity-dinner.jpg',
      alt: 'El salón de la cena solidaria bajo una carpa con guirnaldas de luces, con cientos de asistentes en mesas a ambos lados de un pasillo central.',
    },
    source: fromIssue(320),
  },
  {
    title: 'Concurso de ideas emprendedoras',
    date: '2026-10-21',
    body: 'CEDA y la Fundación CEDA acompañaron el concurso de ideas emprendedoras de estudiantes secundarios en la Jornada a Campo de la Facultad de Agronomía (UNCPBA). Sus presidentes, Martín Picaroni (CEDA) y Ramiro Layús (Fundación CEDA), dieron una charla motivacional y entregaron los premios.',
    source: fromIssue(320),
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
    source: fromIssue(319),
  },
  {
    title: 'Bienvenida a la Primavera en el centro',
    date: '2026-09-18',
    body: 'Por iniciativa de CEDA, el 18 y 19 de septiembre los comercios del centro de Azul recibieron la primavera con descuentos, promociones, productos en las veredas y adornos alusivos.',
    source: fromIssue(319),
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
    source: fromIssue(318),
  },
  {
    title: 'Reclamo por la autovía de la Ruta 3',
    date: '2026-08-09',
    body: 'Vecinos autoconvocados se manifestaron en el acceso a Azul, sobre la Ruta Nacional N.º 3 y Av. Piazza, para reclamar el avance de la obra de la autovía. El CEDA continúa acompañando el reclamo.',
    source: fromIssue(317),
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
    source: fromIssue(317),
  },
  {
    title: '2.ª Ronda de Negocios',
    date: '2026-04-10',
    body: 'CEDA organizó la segunda Ronda de Negocios multisectorial en la Sociedad Rural de Azul, con el acompañamiento de CAME, FEBA y el Municipio. Hubo más de 1.040 entrevistas comerciales entre 98 empresas, y cerca del 30 % concretó negocios durante la jornada.',
    photo: {
      file: 'advocacy/2026-04-10-business-round.jpg',
      alt: 'Cinco hombres en el escenario de la Sociedad Rural durante la apertura, junto a un banner de CEDA Jóvenes.',
    },
    source: fromIssue(314),
  },
  {
    title: 'Intervención urbana del centro',
    date: '2026-05-26',
    body: 'La subcomisión de gestión del centro presentó, junto al Municipio y a los comerciantes, el proyecto de intervención de las calles Yrigoyen y San Martín: ordenamiento del tránsito y del estacionamiento, sendas peatonales, mobiliario urbano y espacios verdes, con proyección al resto del radio céntrico.',
    source: fromIssue(315),
  },
  {
    title: '1.ª Ronda de Negocios',
    date: '2025-05-30',
    body: 'CEDA y CAME organizaron en la Sociedad Rural, con el acompañamiento del Municipio y de FEBA, la primera Ronda de Negocios multisectorial de Azul. Participaron más de 170 empresas locales, regionales, nacionales y de países vecinos.',
    photo: {
      file: 'advocacy/2025-05-30-business-round.jpg',
      alt: 'El galpón de la Sociedad Rural colmado de mesas de reuniones entre empresarios.',
    },
    source: fromIssue(304),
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
    source: fromIssue(316),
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
    photo: {
      file: 'advocacy/2024-10-25-mall-agreement.jpg',
      alt: 'Ramiro Layús, el intendente Nelson Sombra y Carlos Cappelletti, de FEBA, firman el convenio.',
    },
    source: fromIssue(297),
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
  {
    title: 'Pedido de ayuda a la Provincia',
    date: '2021-04-23',
    body: 'Integrantes de la comisión directiva del CEDA, junto a más de 70 directivos de cámaras del centro de la provincia y de la Región Empresaria del Salado (REMSAL), pidieron en una reunión virtual con funcionarios del Ministerio de Producción bonaerense apoyo para los comercios y las empresas afectados por las restricciones de la pandemia.',
    photo: {
      file: 'advocacy/2021-04-23-province-meeting.jpg',
      alt: 'Captura de la videollamada, con decenas de participantes en mosaico.',
    },
    source: fromIssue(256),
  },
  {
    title: 'Petitorio al intendente por la pandemia',
    date: '2021-05-26',
    body: 'El presidente del CEDA, Federico García, y un grupo de comerciantes entregaron al intendente un petitorio. El Municipio descontó un bimestre de la tasa de Seguridad e Higiene a los comercios que no pudieron abrir durante los nueve días de aislamiento estricto, y la mitad a los que trabajaron a medias, y condonó hasta fin de año el uso del espacio público a bares y restaurantes.',
    photo: {
      file: 'advocacy/2021-05-26-mayor-petition.jpg',
      alt: 'Reunión con barbijos alrededor de una mesa con un mapa del partido de Azul.',
    },
    source: fromIssue(257),
  },
  {
    title: 'Renovación del cartel de la Ruta 3',
    date: '2022-01-28',
    by: 'Fundación CEDA',
    body: 'La Fundación CEDA hizo, junto a Vecinos Autoconvocados, Estrellas Amarillas y los Bomberos Voluntarios de Olavarría y Cacharí, la séptima actualización del cartel de víctimas de la Ruta Nacional 3, con un homenaje a Juan Manuel Crocco. Desde 2006 y hasta octubre de 2021, el cartel registraba 303 accidentes, 550 heridos y 196 muertos.',
    photo: {
      file: 'advocacy/2022-01-28-route3-sign.jpg',
      alt: 'El cartel «Por una autopista en la Ruta 3», con las cifras actualizadas de accidentes, heridos y muertos.',
    },
    source: fromIssue(265),
  },
  {
    title: '5.ª Fiesta Solidaria del Hospital Pintos',
    date: '2022-10-15',
    body: 'La Asociación Cooperadora del Hospital Pintos, la Sociedad Rural, el CEDA y un grupo de médicos organizaron en la Sociedad Rural la quinta fiesta anual a beneficio del hospital, que dejó $ 5.171.680 netos para invertir en él.',
    source: fromIssue(274),
  },
  {
    title: 'Nuevas cifras de siniestros en la Ruta 3',
    date: '2023-04-02',
    by: 'Fundación CEDA',
    body: 'La Fundación CEDA presentó en la Hemeroteca de Casa Ronco, con Vecinos Autoconvocados por la Autovía Ya y Estrellas Amarillas, las cifras de siniestralidad del tramo Monte–Azul de la Ruta Nacional 3: de 2006 a 2022, 309 accidentes, 559 heridos y 201 muertos.',
    photo: {
      file: 'advocacy/2023-04-02-route3-figures.jpg',
      alt: 'Integrantes de la Fundación y vecinos sentados en la Hemeroteca durante la presentación.',
    },
    source: fromIssue(279),
  },
  {
    title: 'Inauguración del Salón Soler',
    date: '2023-04-28',
    body: 'El CEDA inauguró el Salón Soler, en la planta alta de su edificio de Rauch 629, ante referentes de la ciudad, concejales, socios y ex presidentes. La obra acondicionó el espacio para generar un nuevo ingreso para la institución.',
    photo: {
      file: 'advocacy/2023-04-28-soler-hall.jpg',
      alt: 'Cinco hombres posan junto a un banner de CEDA en la inauguración del salón.',
    },
    source: fromIssue(279),
  },
  {
    title: 'Nace la Subcomisión de Emprendedores',
    date: '2023-10-26',
    body: 'En la sede del CEDA se creó la Subcomisión de Emprendedores, para identificar y abordar los desafíos que enfrentan los emprendedores locales en su camino hacia el crecimiento.',
    photo: {
      file: 'advocacy/2023-10-26-entrepreneurs.jpg',
      alt: 'Emprendedores reunidos alrededor de la mesa larga de la sala de reuniones del CEDA.',
    },
    source: fromIssue(285),
  },
  {
    title: 'Charla de turismo estratégico',
    date: '2023-11-02',
    body: 'Lala Baciocco, secretaria de Turismo de Tapalqué, habló en el CEDA ante prestadores turísticos del partido de Azul sobre el complejo termal de su ciudad, inaugurado ese año.',
    photo: {
      file: 'advocacy/2023-11-02-tourism-talk.jpg',
      alt: 'Prestadores turísticos escuchan la charla frente a una pantalla con el logo de Termas Tapalqué.',
    },
    source: fromIssue(285),
  },
  {
    title: 'El intendente en el CEDA',
    date: '2024-04-18',
    body: 'La comisión directiva recibió al intendente Nelson Sombra y a su equipo para conversar sobre los temas del sector y llegar a consensos que impulsen el desarrollo de la ciudad, sus comercios y sus empresas.',
    photo: {
      file: 'advocacy/2024-04-18-mayor-visit.jpg',
      alt: 'La comisión directiva y el equipo municipal reunidos alrededor de la mesa larga del CEDA.',
    },
    source: fromIssue(291),
  },
  {
    title: 'Ventanilla única de habilitación',
    date: '2024-05-02',
    body: 'En el CEDA, el secretario de Desarrollo, Nicolás Tumminaro, y su equipo trabajaron con Ramiro Layús, Federico García, Aldo Rossi y Raúl Nóbili en la organización de una ventanilla única para las habilitaciones comerciales.',
    source: fromIssue(291),
  },
  {
    title: 'Campaña «Azul sin plástico»',
    date: '2024-07-03',
    body: 'En el Día Internacional Libre de Bolsas de Plástico, el CEDA presentó la campaña «Azul sin plástico», que venía preparando con AECA, Punto Verde, IPPA y el Centro de Almaceneros de Azul.',
    photo: {
      file: 'advocacy/2024-07-03-plastic-free.jpg',
      alt: 'Representantes de las instituciones posan con bolsas reutilizables de la campaña.',
    },
    source: fromIssue(293),
  },
  {
    title: 'Mesa de trabajo con comerciantes del microcentro',
    date: '2024-07-12',
    body: 'El CEDA reunió a comerciantes del microcentro para analizar la situación del sector y las mejoras necesarias: veredas, macetas, domos de vigilancia, cartelería con colores distintivos por calle, cestos de basura, luminarias y un horario más corto de estacionamiento pago.',
    photo: {
      file: 'advocacy/2024-07-12-downtown-merchants.jpg',
      alt: 'Comerciantes conversan alrededor de una mesa con tazas de café.',
    },
    source: fromIssue(293),
  },
  {
    title: 'Charla sobre energías renovables',
    date: '2024-08-07',
    body: 'El CEDA organizó una charla sobre energías renovables aplicadas al comercio y la industria, ante una numerosa concurrencia de socios, referentes del sector energético y público en general.',
    photo: {
      file: 'advocacy/2024-08-07-renewables-talk.jpg',
      alt: 'El público sentado en el salón del CEDA durante la charla.',
    },
    source: fromIssue(294),
  },
  {
    title: 'Presentación de los Centros Comerciales a Cielo Abierto',
    date: '2024-08-14',
    body: 'En el CEDA se presentó el programa de CAME para modernizar el centro comercial de Azul, ante el intendente Nelson Sombra, funcionarios, concejales y entidades de la ciudad. Encabezaron Ramiro Layús, Carlos Cappelletti, de FEBA, y Oscar Antonione, de CAME.',
    photo: {
      file: 'advocacy/2024-08-14-open-air-mall.jpg',
      alt: 'Un expositor de pie habla ante una mesa, con banners de CEDA y de CEDA Jóvenes detrás.',
    },
    source: fromIssue(294),
  },
  {
    title: 'Ordenanza del Instituto Mixto de Turismo',
    date: '2024-10-22',
    body: 'La Subcomisión de Turismo del CEDA consensuó con el secretario de Producción, Nicolás Tumminaro, y el director de Turismo, Pedro Stancanelli, las modificaciones que venía proponiendo al proyecto de ordenanza del Instituto Mixto de Turismo de Azul.',
    photo: {
      file: 'advocacy/2024-10-22-tourism-board.jpg',
      alt: 'Integrantes de la Subcomisión de Turismo y funcionarios alrededor de una mesa, en una selfie.',
    },
    source: fromIssue(297),
  },
  {
    title: 'Nuevo Consejo de la Fundación CEDA',
    date: '2024-12-10',
    by: 'Fundación CEDA',
    body: 'La Fundación CEDA renovó su Consejo de Administración, presidido por Ramiro Layús, y abrió su primera reunión a sectores y vecinos comprometidos con el desarrollo de la ciudad. Sus fundadores contaron cómo nació, treinta años atrás.',
    photo: {
      file: 'advocacy/2024-12-10-foundation-council.jpg',
      alt: 'Vecinos y representantes de instituciones reunidos en la mesa larga del CEDA.',
    },
    source: fromIssue(298),
  },
  {
    title: 'Comunicado por las tasas municipales',
    date: '2024-12-29',
    body: 'El CEDA expresó su firme oposición a que la Asamblea de Concejales y Mayores Contribuyentes modificara las ordenanzas Fiscal e Impositiva 2025, y advirtió que los mayores contribuyentes habían sido designados por decreto, cambiando la lista aprobada por el Concejo Deliberante.',
    source: fromIssue(299),
  },
  {
    title: 'Plan de trabajo 2025 de la Fundación',
    date: '2025-02-26',
    by: 'Fundación CEDA',
    body: 'La Fundación CEDA fijó en la sede del CEDA sus lineamientos para 2025, con proyectos de corto, mediano y largo plazo: designó un secretario administrativo, organizó su comunicación y planificó un ciclo de conversatorios, el primero sobre el concepto de «ciudades parque».',
    photo: {
      file: 'advocacy/2025-02-26-foundation-plan.jpg',
      alt: 'Integrantes de la Fundación reunidos alrededor de la mesa larga del CEDA.',
    },
    source: fromIssue(301),
  },
  {
    title: 'Charla «Construir territorios dinámicos»',
    date: '2025-07-11',
    by: 'Fundación CEDA',
    body: 'La Fundación CEDA organizó una charla abierta de Pedro Espondaburu, magíster en Desarrollo Local, sobre cómo pensar el desarrollo de Azul. La abrieron Ramiro Layús, presidente de la Fundación, y el intendente Nelson Sombra.',
    source: fromIssue(306),
  },
  {
    title: '«El centro es tu amigo»',
    date: '2025-07-19',
    body: 'La comisión del Centro Comercial de Azul hizo su primera acción en el centro por el Día del Amigo, con promociones, descuentos, sorteos, música, danza y cuentacuentos. Los comerciantes hicieron una evaluación positiva de la experiencia.',
    source: fromIssue(306),
  },
  {
    title: 'Debate de candidatos a concejales',
    date: '2025-08-28',
    by: 'Fundación CEDA',
    body: 'La Fundación CEDA organizó, ante un salón colmado de vecinos, el debate entre los candidatos que encabezaban las listas locales para las elecciones legislativas del 7 de septiembre. Se transmitió en vivo por el canal de YouTube de la Fundación.',
    photo: {
      file: 'advocacy/2025-08-28-candidates-debate.jpg',
      alt: 'Vista del salón colmado de vecinos durante el debate.',
    },
    source: fromIssue(307),
  },
  {
    title: 'VIII Noche Solidaria del Hospital Pintos',
    date: '2025-11-01',
    body: 'La Cooperadora del Hospital Pintos, el CEDA, la Sociedad Rural y los médicos del hospital organizaron la octava cena show a beneficio del Hospital Municipal «Dr. Ángel Pintos».',
    photo: {
      file: 'advocacy/2025-11-01-solidarity-night.jpg',
      alt: 'Una cantante actúa en la pista, entre las mesas del salón decorado con guirnaldas de luces.',
    },
    source: fromIssue(309),
  },
  {
    title: 'Cata Gourmet',
    date: '2025-11-07',
    body: 'Primera actividad de la nueva Subcomisión de Eventos del CEDA: una degustación de quesos, aceite de oliva, pizzas y vermú en la sede de España 620, con cupo completo.',
    photo: {
      file: 'advocacy/2025-11-07-gourmet-tasting.jpg',
      alt: 'Una expositora presenta los productos ante el público sentado, con un banner de CEDA detrás.',
    },
    source: fromIssue(309),
  },
  {
    title: 'Equipamiento para el Hospital Pintos',
    date: '2026-01-08',
    body: 'Con lo recaudado en la cena solidaria del 1 de noviembre, que organizan la Cooperadora, el CEDA, la Sociedad Rural y los médicos del hospital, la Cooperadora entregó al Hospital Pintos aparatología y equipamiento por más de 56 millones de pesos.',
    photo: {
      file: 'advocacy/2026-01-08-hospital-equipment.jpg',
      alt: 'Integrantes de la Cooperadora y médicos del hospital durante la entrega.',
    },
    source: fromIssue(311),
  },
  {
    title: 'Planificación del centro con el Municipio',
    date: '2026-05-05',
    body: 'El presidente del CEDA, Martín Picaroni, el de la Fundación, Ramiro Layús, la subcomisión del centro, comerciantes y funcionarios de Obras Públicas siguieron planificando el desarrollo del centro, para hacerlo más ordenado, accesible y atractivo para vecinos, comerciantes y visitantes.',
    photo: {
      file: 'advocacy/2026-05-05-downtown-meeting.jpg',
      alt: 'Dirigentes, comerciantes y funcionarios reunidos alrededor de una mesa con papeles.',
    },
    source: fromIssue(315),
  },
  {
    title: 'La Fundación reúne a las instituciones',
    date: '2026-05-27',
    by: 'Fundación CEDA',
    body: 'La Fundación CEDA reunió al CEDA, la Facultad de Agronomía, el Banco de Alimentos Azul y el Cluster Tecnológico de Azul para dar continuidad a los proyectos en marcha e impulsar iniciativas para el desarrollo de la comunidad.',
    source: fromIssue(315),
  },
]);

/** Newest first. */
export const advocacy = [...entries].sort((a, b) => b.date.localeCompare(a.date));

/** Newest year first; the year is derived from `date` so the two can't disagree. */
export const advocacyByYear = [...new Set(advocacy.map((e) => e.date.slice(0, 4)))].map((year) => ({
  year,
  entries: advocacy.filter((e) => e.date.startsWith(year)),
}));
