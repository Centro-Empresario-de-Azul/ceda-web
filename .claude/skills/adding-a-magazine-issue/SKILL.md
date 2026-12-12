---
name: adding-a-magazine-issue
description: Use when adding, re-rendering or back-filling an issue of Revista Imagen CEDA on the ceda-web site — a new PDF from CEDA, a corrected re-export, a batch of old issues, or a cover whose number, month or spelling looks wrong. Also when a CorelDRAW .cdr arrives instead of a PDF.
---

# Adding a magazine issue

Issues reach the site in four layers. Each one fails the build or `pre-push` if skipped,
so do them in order and never push between them.

| Layer                           | Where                                                                                                        | Made by                |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------- |
| Original PDF                    | `~/develop/ceda-assets/revistas/revista <n>.pdf` (outside the repo)                                          | CEDA                   |
| Web PDF, page images            | `public/revista/` — gitignored, served from R2                                                               | `prepare-magazine.mjs` |
| Cover, page text, page metadata | `src/assets/magazine/`, `public/revista/paginas/<n>/texto.json`, `src/data/magazine-pages/<n>.json` — in git | `prepare-magazine.mjs` |
| Upload record                   | `src/data/magazine-uploads.json` — in git                                                                    | `upload-magazine.mjs`  |
| Catalogue entry                 | `src/data/magazine.ts` — in git                                                                              | you                    |

## Procedure

1. **File the original.** Copy it to `~/develop/ceda-assets/revistas/revista <n>.pdf`.
   Never overwrite an existing original without comparing first: `pdfinfo` both
   (CreationDate, Pages) and diff `pdftotext` output. A later export of the same issue
   usually wins (it is what went to print); keep the replaced one beside it, renamed.
2. **Render:** `node scripts/prepare-magazine.mjs "<original>" <n>` (`--force` to redo).
   Needs `npm ci` first (sharp) and `brew install ghostscript poppler tesseract tesseract-lang`
   (page text merges the PDF text layer with Spanish OCR). ~1 min per issue;
   for a batch, loop in the background — one at a time, they are CPU-heavy.
3. **Upload:** `node scripts/upload-magazine.mjs <n...>` (or `--all`). Uses wrangler auth.
   It refuses an issue with missing renders and records fingerprints only on success.
   Re-run it after any `--force` re-render — `pre-push` compares fingerprints.
4. **Catalogue:** prepend to `src/data/magazine.ts`, newest first by `iso`, `pages` from
   the script output. See "Reading the cover" below.
5. **Content pass** (see CLAUDE.md and "Mining an issue for content" below): events from
   flyers, benefits and fee, `advocacy` for CEDA's own activities. Back-filled issues
   too when asked; they hold years of advocacy the site lacked.
6. `npm test && npm run build`, commit, push. The push deploys.

**From CI instead of steps 2–3:** publish a GitHub release tagged `revista-<n>` with the
original PDF attached. The `reduce-magazine` workflow renders it, uploads to R2 (needs the
`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets), swaps the raw PDF on the
release for the web PDF and cover, and leaves the site files as the run artifact
`revista-<n>-sitio`. Unzip it at the repo root (`gh run download <run-id> -n
revista-<n>-sitio`), run `node scripts/upload-magazine.mjs --record revista-<n>-upload.json`
(merges the run's receipt into the manifest after checking the files match), then go on
from step 4. Still file the original in step 1.

**Improving page text** for published issues: change `scripts/lib/page-text.mjs` (with
tests), then `node scripts/extract-magazine-text.mjs ~/develop/ceda-assets/revistas --all`
(~1 min per issue, parallel). Text is in git, so no re-upload. OCR adds ad and flyer
text, so `texto.json` mentions advertisers; that is expected.

## Mining an issue for content

- Search `public/revista/paginas/<n>/texto.json`, then **look at the page** (render
  `paginas/<n>/<pp>-1080.webp`): headings, flyers and dates often live only in images.
- An `advocacy` entry needs a day-exact date printed in the issue (`z.iso.date()`). Month
  only, "ayer" without a dateline, or an invitation to something not reported later:
  it waits. Cite it with `fromIssue(<n>)`, never a hand-written label.
- Credit whoever ran it (`by: 'Fundación CEDA'` when the Fundación did). Skip press and
  CAME reports, political acts and mere attendance.
- When agents mine issues, have them return the quote and page for every claim, then grep
  each quote in `texto.json` yourself before writing.
- Photos: `pdfimages -png -f <p> -l <p>` on the **original** (without `-png` most come out
  as PPM, which sharp can't read). Build a contact sheet to choose, confirm against the
  page render that the photo belongs to that article, and save it to
  `src/assets/img/advocacy/<yyyy-mm-dd>-<slug>.jpg` at most 1000px wide. Crop out any
  flyer that prints a retired phone number.

## Reading the cover

Agents reading many covers in parallel work well; give each a batch and a JSON schema, and
have them record _where_ each fact came from. Then verify every flag yourself.

- **date:** month and year as printed, capitalised (`Abril 2024`); `iso` is `YYYY-MM`.
  A cover with no month: take it from the inside pages' event dates, confirm with
  `pdfinfo` CreationDate and the neighbouring issues, and leave a comment on the entry.
- **number:** trust the sequence, not the cover. 287's cover prints "Nº 286"; the vertical
  "AÑO … mes año" line, inside dates, CreationDate and its neighbours settle it. Leave a
  comment so no one "fixes" it back.
- **Gaps in months are normal** when numbers are consecutive (no April 2023, no May 2026).
  A gap in _numbers_ is a missing issue — ask.
- **headline:** the cover's main line, one sentence, no final period. Two equal headlines
  → join them ("… y convocatoria a Asamblea General Ordinaria"). Greeting covers keep the
  greeting ("Felices fiestas, con optimismo y solidaridad").
- **Spell it right even when the cover doesn't:** accents (RENOVACION → Renovación,
  Angel → Ángel, DIA → Día), «comillas», ordinals as the rest of the site writes them (1.º de
  mayo, 2.ª Ronda — never the degree sign), months lowercase mid-sentence (12 de octubre), lowercase after a colon,
  holidays as proper names (Día del Niño, Año Nuevo). The magazine's known name
  misspellings are listed in CLAUDE.md.

## CorelDRAW files instead of a PDF

Files saved by CorelDRAW 2017+ (`unzip -l` shows `content/data/pageN.dat`) cannot be
converted faithfully. Inkscape's bundled libcdr imports a blank page; Homebrew's newer
`libcdr` (`cdr2xhtml`) reads them, but each page is a two-page spread, paragraph text loses
its wrapping and runs off the page, and the Frutiger fonts are substituted. The text is
recoverable; the layout is not. Ask for _File → Publish to PDF_ from CorelDRAW (or its
15-day trial). Issues 112, 162 and 163 are waiting on this.

## Infrastructure facts

- Bucket `ceda-revista`, binding `MAGAZINE`; Worker `src/worker/index.ts` runs only when no
  static asset matches. It handles Range (PDF viewers), conditional requests and HEAD.
- `scripts/lib/magazine-offload.mjs` defines which paths are R2-served; the build strips
  them from `dist/`, the dev server redirects missing ones to the live site.
- Free plan: 100k Worker requests/day ≈ 1,500 full reads. Static assets don't count.
- To check the live site has an issue: `curl -sI https://www.centroempresariodeazul.org.ar/revista/imagen-ceda-<n>-web.pdf`.
