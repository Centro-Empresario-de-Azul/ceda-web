// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import icon from 'astro-icon';
import tailwindcss from '@tailwindcss/vite';
import { site } from './src/site.ts';
import { magazineOffload } from './scripts/lib/magazine-offload.mjs';

export default defineConfig({
  // Canonicals, og:url and og:image are absolute and built from this. Override it to
  // preview link cards on a temporary host, e.g.
  //   SITE_URL=https://ceda-web.<account>.workers.dev npm run build
  // Leave unset for real deploys so canonicals point at the production domain, site.origin.
  site: process.env.SITE_URL ?? site.origin,
  trailingSlash: 'never',
  // The one stylesheet is ~10 KB: inlining it saves a render-blocking round trip on
  // mobile. The CSP allows it ('unsafe-inline' in style-src).
  build: { format: 'file', inlineStylesheets: 'always' },
  integrations: [
    // Magazine PDFs and page images are served from R2, not dist/. In dev, ones not
    // rendered locally come from the live site.
    magazineOffload({ origin: site.origin }),
    // Brand marks come from simple-icons, interface glyphs from lucide. Both are inlined
    // as SVG at build time, so no icon font and no client JS ship.
    icon({
      include: {
        'simple-icons': ['whatsapp', 'instagram', 'facebook'],
        ph: ['diamond-fill'],
        lucide: [
          'mail',
          'map-pin',
          'map',
          'arrow-right',
          'menu',
          'x',
          'check',
          'download',
          'calendar',
          'chevron-down',
          'chevron-left',
          'chevron-right',
          'book-open',
          'zoom-in',
          'building-2',
          'credit-card',
          'landmark',
          'shield-check',
          'truck',
          'briefcase',
          'dumbbell',
          'megaphone',
          'calendar-days',
          'newspaper',
          'pause',
          'play',
          'handshake',
        ],
      },
    }),
    // No lastmod: the build time would mark every page changed on every deploy, and search
    // engines learn to ignore a lastmod that is always "now".
    sitemap({
      // 404 is reachable but should never be indexed.
      filter: (page) => !page.endsWith('/404'),
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
