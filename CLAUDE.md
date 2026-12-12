# CEDA — Centro Empresario de Azul

Institutional site for the **cámara empresarial** representing commerce, industry and
services in Azul, Buenos Aires. Founded 1917.

Astro 7 static output · Tailwind CSS v4 (CSS-first `@theme`) · astro-icon with Iconify ·
Fontsource self-hosted woff2 · Cloudflare Workers Static Assets.

Setup, content-editing and deploy walkthroughs live in [`README.md`](./README.md).

## Commands

`npm run dev` · `npm run build` (typechecks first) · `npm test` (Vitest) · `npm run check` ·
`npm run lint` · `npm run lint:fix` · `npm run format` · `npm run preview`

Git hooks install themselves on `npm install` (`core.hooksPath` → `.githooks/`).
`pre-commit` runs Prettier, ESLint, types and tests; `pre-push` builds and greps `dist/`
for the failure modes listed under Traps. ESLint carries the `astro/jsx-a11y` rules, and
`public/js/` is capped at **ES2019** because it ships untranspiled.

**Deploy:** pushing `main` deploys through Cloudflare Workers Builds; the _Weekly deploy_
workflow also rebuilds every Monday via a Deploy Hook. `npm run deploy` is the manual path.

Asset generators, run by hand when a source changes — they overwrite files in `public/`:

- `node scripts/prepare-logo.mjs` — logo, favicons, PWA icons
- `node scripts/generate-og.mjs` — Open Graph card
- `node scripts/prepare-magazine.mjs <pdf> <number> [--force]` — a magazine issue: web
  PDF, cover, the reader's page images and text, and `src/data/magazine-pages/<n>.json`.
  The `reduce-magazine` workflow runs it in CI for a release tagged `revista-<number>`
- `node scripts/upload-magazine.mjs <number...> | --all` — sends an issue's web PDF and
  page images to R2 and records it in `src/data/magazine-uploads.json`
- `node scripts/extract-magazine-text.mjs <dir> <number...> | --all` — rebuilds published
  issues' `texto.json` from the originals in `<dir>` after a change to
  `scripts/lib/page-text.mjs`. The text layer is kept where sound; OCR (tesseract, Spanish)
  adds image-only flyers and ads and restores ligatures some fonts lose ("par ciparon").

## A new magazine issue

The `adding-a-magazine-issue` skill (`.claude/skills/`) holds the full procedure, including
how to resolve cover misprints. In short:

1. Raw PDFs live outside the repo in `~/develop/ceda-assets/revistas/revista <n>.pdf`.
   Always render from that **original**, never the -web copy.
2. Run `prepare-magazine.mjs`, then `upload-magazine.mjs` (before any push), then prepend
   the issue to `src/data/magazine.ts` with the page count it prints (the build fails on
   a mismatch). The headline comes from the cover, spelled correctly even where the cover
   is not.
3. Read the issue (`public/revista/paginas/<n>/texto.json`, plus image-only pages such as
   event flyers) and update the site: `events` from flyers, `benefits` and the fee from the
   "Nuestros servicios" and "Sumate al CEDA" pages, `advocacy` for CEDA's own activities.
   Press and CAME reports are not CEDA's work; skip them.

## Where things live

- **Content is data.** `src/data/` holds `institutional` (subcommittees, foundation,
  benefits, membership, board, history), `advocacy` (public-record work), `magazine`
  (issues) and `events`. Edit there, not in markup — a teaser hardcoded in `index.astro`
  once kept advertising retracted benefits. Each module validates itself with **Zod**, so a
  malformed entry fails the build instead of rendering wrong.
- **Identity is `src/site.ts`**: name, acronym, address, contact, hours, slogan. Never
  hardcode them.
- `src/components/` — `SlashBand` · `PageHero` · `SectionHeader` · `ContactBand` ·
  `BusinessDirectory` · `ExternalLink` · `EventFeature` · `IssueCard`. `SectionHeader`
  picks the accessible orange for its background; `ExternalLink` is the only place
  `rel="noopener noreferrer"` is written.
- `src/lib/` holds the logic, each file with its test; `src/lib/reader/` is the reader.
- Images resolved by name go through a scoped eager glob — `event-posters.ts`
  (`assets/img/events/`), `advocacy-photos.ts` (`assets/img/advocacy/`),
  `magazine-covers.ts` (`assets/magazine/`). A missing file throws at build time.
- `/revista` grids the newest issue's year and folds earlier years into native `<details>`.
- The reader (`/revista/<n>`) is a native scroll-snap strip of pre-rendered WebP pages:
  one page per view on phones, cover + spreads on wide screens, a CSS 3D page turn for
  mouse/keyboard turns only. No pdf.js and no page-flip library at runtime — the old
  StPageFlip reader reordered DOM nodes mid-turn and jumped the window on every page.
- Pages crossfade with cross-document view transitions (CSS only, in `global.css`), and a
  cover morphs into the reader through a per-issue `view-transition-name`
  (`src/lib/cover-transition.ts`).
- The home hero plays `public/video/hero-<yyyy-mm>.{webm,mp4}`, rendered from the
  HyperFrames project in `~/develop/ceda-assets/hero-video`. A new render gets a new dated
  filename: `/video/*` is cached as immutable. `public/js/hero-video.js` starts it — never
  for reduced motion or data saver — and owns the pause control.
- `src/pages/` — `index` · `nosotros` · `programas` · `beneficios` · `revista` ·
  `contacto` · `404`.
- `public/` is passthrough and unfingerprinted; `dist/` is what wrangler deploys. Workers
  Static Assets, free plan: **20,000 files**, **25 MiB per file**. Raw magazine scans run
  ~60 MB, which is why `prepare-magazine.mjs` exists.
- **Magazine PDFs and page images are in R2** (bucket `ceda-revista`), not git: they are
  gitignored, stripped from `dist/`, and served at their usual URLs by the Worker in
  `src/worker/index.ts`, which only runs for requests no static asset answers.
  `scripts/lib/magazine-offload.mjs` is the one definition of which paths those are. Page
  text (`texto.json`) stays in git — the build reads it. In dev, a file not rendered
  locally redirects to the live site.

## Language

- **English** for everything internal: filenames, identifiers, comments, commits.
- **Spanish** for everything a user sees or clicks: copy, routes, downloadable files.

So `src/data/magazine.ts` exports `issues`, while the route is `/revista` and the download
is `/revista/imagen-ceda-316-web.pdf`. Files in `src/pages/` are routes, so they stay
Spanish.

> Never bulk-rename with a bare regex. Spanish copy contains the same words as the
> identifiers — a pattern for `beneficios` rewrites "Ver beneficios" in the markup too.
> Verify against the built HTML in `dist/`; a corrupted string still compiles.

## Events

`events.ts` drives the home teaser, the agenda on `/programas` (every upcoming event) and
the `Event` schema. Upcoming is decided **at build time**, so a finished event lingers
until the next build — the Monday rebuild, or a manual deploy to drop it sooner.

- Publish only what is on CEDA's own flyer. Leave ticket prices and speaker counts to
  WhatsApp; they move until the last minute. Mark free events `free`.
- Credit the organiser the flyer credits. Many activities belong to the Subcomisión de
  Jóvenes (branded "Jóvenes en Movimiento"); outside co-organisers go in `partners`.
- Posters are extracted from the issue's PDF at native size (`pdfimages`), not cropped
  from a rendered page.

## Editorial rules

- CEDA is a _cámara empresarial_, never an _entidad gremial_ — its own Instagram bio says
  the latter and is wrong.
- CEDA has one phone line, WhatsApp **2281 58-3969**, attended 8–15 h (the magazine has
  printed other hours; `site.ts` is right). 2281 47-7297 and the landline 02281 42-4028
  are retired and still appear in the magazine; `pre-push` fails on either.
- Publish only what traces to CEDA material or a named source. Every `advocacy` entry
  carries its source and a real date; an entry with no findable date waits.
- An `advocacy` photo shows that very activity, taken from the cited issue. No photo
  beats a generic one.
- CEDA and **Fundación CEDA** are different entities. Martín Picaroni presides CEDA;
  Ramiro Layús presides the Fundación and is CEDA's secretario. Attribute each activity to
  whichever ran it. Press that calls Guillermo Andrich the Fundación's president is wrong.
- CEDA does **not** sit on the Ente Mixto de Turismo (EMTUR) — _Mixto_, even where a
  magazine prints _Municipal_. It hosts meetings and articulates the private side of the
  offer.
- The magazine misspells three board members: they are **Martha Marquís**, **Silvio
  Ciuffardi** and **Raúl Nóbili** (in full Raúl Guido Nóbili; the site uses the short form). It also
  misspells the municipal official **Nicolás Tumminaro** (in full Nicolás Emilio Tumminaro) as
  "Tuminaro". Confirmed as printed on the site, though they look like typos: **Rubén
  Juménez** (not Jiménez), **Federico Belleza** (not Bellezza), **Cristian Severiens**,
  **Clotilde Benéitez** and **Carlos Cappelletti** (FEBA). Gustavo Del Curto (CEDA board) and
  Manuel del Curto (Sociedad Rural, Fundación) are different people.

## Brand

Colours are sampled from CEDA's own artwork — never approximate them.

| Token                   | Hex       | Use                                                    |
| ----------------------- | --------- | ------------------------------------------------------ |
| `--color-navy`          | `#1c3a70` | Primary                                                |
| `--color-navy-deep`     | `#14284f` | Footer, hero, gradient floor                           |
| `--color-orange`        | `#ed7016` | **Graphics only** — 3.03:1 on white, fails AA for text |
| `--color-orange-deep`   | `#b8480f` | Orange text and button fills on light — 5.3:1 on white |
| `--color-orange-bright` | `#f9903f` | Orange text on navy — 4.8:1                            |
| `--color-sky`           | `#eff4fa` | Alternating sections                                   |

- The signature device is the **slash band**, from CEDA's print material. Use it
  sparingly, and always on its white base: over navy the navy stripes vanish.
- The slogan is `site.slogan`, from the "Sumate al CEDA" page of the current magazine.
  "Juntos es mejor" is the 2023–24 one. The orange marker circle is gone for good — the
  owner disliked it and nothing CEDA published backs it.

## Traps

Each of these has already cost a debugging cycle:

- Tailwind's `--text-*` keys generate font-size _utilities_: write `text-display`, never
  `text-[var(--text-display)]`.
- The minifier silently drops CSS it folds into something invalid. Scroll-driven
  animations need longhand `animation-*`; after adding modern CSS (`@view-transition`,
  `view-transition-class`), grep the built HTML in `dist/` to confirm it survived — the
  stylesheet is inlined into every page (`inlineStylesheets: 'always'`).
- Astro strips the space between an expression and an adjacent tag:
  `{site.slogan.lead} <span>` renders fused. Write `{' '}`; `pre-push` catches it.
- A `view-transition-name` used twice on one page makes the browser abandon the whole
  transition, silently. The home page shows the latest cover twice, so only the hero
  carries it; `pre-push` fails on a duplicate.
- astro-icon emits repeated icons as `<symbol>` + `<use>`. CSS cannot reach into a `<use>`
  shadow tree, so an icon needing a fill must be intrinsically filled — hence
  `ph:diamond-fill`. New icon names must also be listed in `astro.config.mjs`.
- `build.format: 'file'` emits `/index.html`, so the path normaliser in `Base.astro` must
  fold `/index` back to `/` or the home page canonicalises to a URL that does not exist.
- Executable JS must be an external file. The CSP is `script-src 'self'`, so an inline
  script is blocked and fails silently in production while working in `astro preview`.
- `_headers` does not apply to Worker responses: the R2-served files get their headers
  in `src/worker/index.ts`. And a deploy fails if the bucket in `wrangler.jsonc` doesn't
  exist, so create it before a first deploy on a new account.
- Finder drops `.DS_Store` into `public/`; it is gitignored but would ship. `pre-push`
  fails on it — delete it.
