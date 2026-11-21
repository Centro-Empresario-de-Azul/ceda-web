// Promoted on the home page until it passes, then disappears on the next build — rebuild
// after an event or it lingers as "upcoming". Only publish what's on CEDA's own flyer;
// prices and speaker counts move until the last minute, so leave those to WhatsApp.

import { z } from 'zod';
import { site } from '../site';

// The offset is required: the fallback end below reuses it to find the event's local day.
const dateTime = z
  .string()
  .regex(
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?[+-]\d{2}:\d{2}$/,
    'expected YYYY-MM-DDTHH:MM±HH:MM',
  )
  .refine((s) => !Number.isNaN(new Date(s).getTime()), 'not a parseable date-time');

const eventSchema = z
  .object({
    title: z.string().min(1),
    tagline: z.string().min(1),
    body: z.string().min(1),
    /** Local time with offset, for schema.org and for the visible date. */
    startISO: dateTime,
    /** Only when the flyer prints one — never guess an end time. */
    endISO: dateTime.optional(),
    dateLabel: z.string().min(1),
    timeLabel: z.string().min(1),
    venue: z.string().min(1),
    address: z.string().min(1),
    /** What attendees will hear about. Indicative — the programme is not final. */
    topics: z.array(z.string().min(1)).nonempty(),
    /** Path under src/assets/img/. EventFeature throws if it resolves to nothing. */
    poster: z.string().min(1),
    /** Whoever the flyer credits. Many activities are the Subcomisión de Jóvenes' own — a
        flyer branded "Jóvenes en Movimiento" is theirs, not CEDA's at large. */
    organiser: z.string().min(1),
    /** Outside organisations that co-organise it. Unlike a subcomisión, not part of CEDA. */
    partners: z.array(z.string().min(1)).optional(),
    /** The flyer says it is free, so the page must not mention an entry fee. */
    free: z.boolean().optional(),
  })
  // An inverted range would silently make `upcoming` behave as if the event were over.
  .refine((e) => !e.endISO || new Date(e.endISO) > new Date(e.startISO), {
    message: 'endISO must come after startISO',
    path: ['endISO'],
  });

export type CedaEvent = z.infer<typeof eventSchema>;

export const events = z.array(eventSchema).parse([
  {
    title: 'Cena de Fin de Año',
    tagline: '¡Compartamos un momento juntos para cerrar el año!',
    body: 'La cena para despedir el año con socios y amigos de CEDA. La tarjeta incluye entrada, asado con ensaladas y postre; cada uno trae su vajilla y su bebida. Confirmá tu lugar hasta el miércoles 25 de noviembre.',
    startISO: '2026-11-27T21:00:00-03:00',
    dateLabel: '27 de noviembre',
    timeLabel: '21:00',
    venue: 'Sede del CEDA',
    address: `${site.street}, ${site.city}`,
    topics: ['Entrada', 'Asado y ensaladas', 'Postre'],
    poster: 'events/year-end-dinner-2026.jpg',
    organiser: 'Subcomisión de Jóvenes',
  },
  {
    title: 'Tarde de Cerámica y Café',
    tagline: '¡Vení a pasar una tarde diferente!',
    body: "Pintamos una taza de cerámica de la mano de Irene de Mora y compartimos un café con budines de Antonio's Cafetería. Los cupos son limitados.",
    startISO: '2026-11-28T13:30:00-03:00',
    dateLabel: '28 de noviembre',
    timeLabel: '13:30',
    venue: "Antonio's Cafetería",
    address: 'Bolívar 543, Azul',
    topics: ['Pintura de cerámica', 'Café y budines'],
    poster: 'events/ceramics-2026.jpg',
    organiser: 'CEDA',
  },
  {
    title: 'Tiempos de cambios, nuevas herramientas',
    tagline: 'Charla gratuita de Gustavo "Lacha" Lazzari',
    body: 'El empresario y economista Gustavo "Lacha" Lazzari llega a Azul con una charla abierta a toda la comunidad. Colaboran Elena Hotel y Flix Cinema.',
    startISO: '2026-12-01T19:30:00-03:00',
    dateLabel: '1 de diciembre',
    timeLabel: '19:30',
    venue: 'Flix Cinema',
    address: 'Bolívar 416, Azul',
    topics: ['Tiempos de cambios', 'Nuevas herramientas'],
    poster: 'events/lazzari-2026.jpg',
    organiser: 'CEDA',
    partners: ['Fundazul'],
    free: true,
  },
  {
    title: 'Conocé. Escuchá. Probá...',
    tagline: 'Sabores, historias y proyectos azuleños',
    body: 'Una noche para conocer emprendimientos locales, escuchar sus historias y disfrutar de una experiencia única de sabores y proyectos azuleños, con degustación de sushi, vinos, jamón crudo y miel, y la presentación del grupo fotográfico La Ronda.',
    startISO: '2026-09-24T20:00:00-03:00',
    dateLabel: '24 de septiembre',
    timeLabel: '20:00',
    venue: 'Sede del CEDA',
    address: `${site.street}, ${site.city}`,
    topics: ['Sushi', 'Vinos', 'Jamón crudo', 'Miel', 'Fotografía local'],
    poster: 'events/cep-2026.jpg',
    organiser: 'CEDA',
  },
  {
    title: 'Jornada de Comercio Digital',
    tagline: 'Inspirate, aprendé, conectá',
    body: 'Una tarde para descubrir herramientas digitales, escuchar experiencias reales y compartir ideas que te ayudarán a hacer crecer tu negocio.',
    startISO: '2026-08-29T15:00:00-03:00',
    endISO: '2026-08-29T19:00:00-03:00',
    dateLabel: '29 de agosto',
    timeLabel: '15:00 a 19:00',
    venue: 'Auditorio del Consejo Profesional de Ciencias Económicas',
    address: 'Av. Perón 800, Azul',
    topics: ['E-commerce', 'Publicidad audiovisual', 'Marketing y redes sociales', 'Logística'],
    poster: 'events/jcd-2026.jpg',
    organiser: 'Subcomisión de Jóvenes',
  },
]);

/** When the event is over: its end time, or midnight closing its local day if the flyer
    gives only a start. */
export function eventEnd(e: Pick<CedaEvent, 'startISO' | 'endISO'>): Date {
  if (e.endISO) return new Date(e.endISO);
  const day = e.startISO.slice(0, 10);
  const offset = e.startISO.slice(-6);
  return new Date(`${day}T23:59:59${offset}`);
}

/** Every event that has not finished by `now`, soonest first, whatever order the data is in. */
export function pickUpcomingAll<E extends Pick<CedaEvent, 'startISO' | 'endISO'>>(
  list: readonly E[],
  now: Date,
): E[] {
  return [...list]
    .filter((e) => eventEnd(e) > now)
    .sort((a, b) => new Date(a.startISO).getTime() - new Date(b.startISO).getTime());
}

/** The soonest event that has not finished by `now`. */
export function pickUpcoming<E extends Pick<CedaEvent, 'startISO' | 'endISO'>>(
  list: readonly E[],
  now: Date,
): E | null {
  return pickUpcomingAll(list, now)[0] ?? null;
}

/** Suffix for a teaser that names one event but has `n` more behind it. */
export function moreEventsLabel(n: number): string {
  if (n <= 0) return '';
  return n === 1 ? ' · y una actividad más' : ` · y ${n} actividades más`;
}

/** Evaluated at build time. */
export const upcomingEvents = pickUpcomingAll(events, new Date());
export const upcoming = upcomingEvents[0] ?? null;
