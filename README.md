# CEDA — Centro Empresario de Azul

Sitio institucional del **Centro Empresario de Azul (CEDA)**, la cámara empresarial que
representa al comercio, la industria y los servicios de Azul, Buenos Aires. Fundado en
1917, integra CAME y FEBA.

**Sitio:** [www.centroempresariodeazul.org.ar](https://www.centroempresariodeazul.org.ar) —
dominio provisorio hasta que se pueda registrar `ceda.org.ar` (ver [Dominio](#dominio)).

Astro 7 (salida estática) · Tailwind CSS v4 · Cloudflare Workers Static Assets.
Las convenciones del proyecto están en [`CLAUDE.md`](./CLAUDE.md).

## Empezar

Requiere **Node ≥ 22.12** (lo pide Astro 7; hay un `.nvmrc` con la versión que usamos) y,
solo para preparar revistas, **Ghostscript**, **Poppler** y **Tesseract** con español
(`brew install ghostscript poppler tesseract tesseract-lang`).

```bash
npm install
npm run dev        # desarrollo, con URLs limpias y hot reload
npm run build      # verifica tipos y genera dist/
npm run preview    # sirve dist/ tal como se va a publicar
```

Para probar los headers y los 404 como los sirve Cloudflare, usá `npx wrangler dev`.

## Calidad

```bash
npm test           # tests (Vitest)
npm run lint       # ESLint sobre .astro, .ts y los scripts (incluye accesibilidad)
npm run lint:fix   # arregla lo que se pueda solo
npm run format     # Prettier sobre todo el proyecto
npm run check      # tipos (lo corre también el build)
```

Los hooks de Git se instalan solos con `npm install` (`core.hooksPath` → `.githooks/`):

| Hook         | Qué corre                               |
| ------------ | --------------------------------------- |
| `pre-commit` | formato + lint + tipos + tests          |
| `pre-push`   | build + chequeos sobre el HTML generado |

El `pre-push` busca errores que el linter no puede ver porque producen código válido:

- palabras pegadas por el colapso de espacios de Astro (`solo.Desde`),
- los teléfonos viejos, links `bit.ly` y la frase "entidad gremial",
- links internos o imágenes que no existen en el build,
- un `view-transition-name` repetido en una página (cancela la animación de la tapa),
- un `.DS_Store` en `public/`, que se publicaría.

También rechaza links externos escritos a mano en lugar de `<ExternalLink>`.

> `public/js/` se sirve **sin compilar**, así que ahí el linter limita la sintaxis a
> ES2019. En `src/` no hace falta: lo compila Astro.

## Actualizar contenido

Casi todo el texto vive en módulos, no en el markup.

| Qué querés cambiar                              | Dónde                                                 |
| ----------------------------------------------- | ----------------------------------------------------- |
| Teléfono, correo, dirección, redes, lema        | `src/site.ts`                                         |
| Subcomisiones, Fundación, beneficios, Comisión  | `src/data/institutional.ts`                           |
| Gestiones                                       | `src/data/advocacy.ts`                                |
| Ediciones de la revista                         | `src/data/magazine.ts`                                |
| Charlas y jornadas                              | `src/data/events.ts`                                  |
| Textos de una página puntual                    | `src/pages/<página>.astro`                            |
| Fotos de las páginas                            | `src/assets/img/`                                     |
| Fotos de las gestiones / afiches de actividades | `src/assets/img/advocacy/` · `src/assets/img/events/` |

Cada gestión en `advocacy.ts` lleva su fuente y su fecha real. Si no hay fuente pública o
no se sabe la fecha, no se publica todavía.

Cada módulo se valida con **Zod** al compilar: si a una entrada le falta un campo o una
fecha está mal escrita, el build falla y dice cuál es. No hace falta revisarlo a ojo.

### Publicar una edición de la revista

Guardá el PDF **original** que manda CEDA en `~/develop/ceda-assets/revistas/` como
`revista <número>.pdf` (fuera del repo: pesa ~60 MB) y corré:

```bash
node scripts/prepare-magazine.mjs ~/develop/ceda-assets/revistas/revista\ 320.pdf 320
```

Si CEDA manda una versión corregida de la misma edición, reemplazá el original y volvé a
correrlo con `--force`: pisa lo generado antes. El script:

- comprime el PDF para descargar (el original ronda los 58 MB, queda en ~2,5 MB),
- extrae la tapa,
- convierte cada página en imágenes WebP (640, 1080 y 1600 px) en
  `public/revista/paginas/<número>/`, más el texto de cada página (`texto.json`) para el
  buscador, y guarda las proporciones en `src/data/magazine-pages/<número>.json`.

Tarda ~30 segundos por edición. El PDF y las imágenes **no van a git**: se sirven desde el
bucket R2 `ceda-revista`. Subilos (necesita `wrangler login` o `CLOUDFLARE_API_TOKEN`):

```bash
node scripts/upload-magazine.mjs 320
```

El script anota la edición en `src/data/magazine-uploads.json`: el build falla con una
edición que no esté ahí, y el `pre-push` falla si el PDF o las imágenes cambiaron desde la
última subida (por ejemplo, tras un `--force`). Subí **antes** de pushear, así el sitio
nunca muestra una edición sin sus páginas.

Después agregá la edición arriba de todo en `src/data/magazine.ts`, con la cantidad de
páginas que indica el script (el build falla si no coinciden) y el título de la tapa, con
la ortografía corregida (tildes, «comillas», ordinales 1.º/2.ª) aunque la tapa la tenga mal.
Si la tapa trae un error de número o no trae el mes, verificá con las páginas de adentro y
la fecha del PDF (`pdfinfo`), y dejá un comentario en la entrada explicando la decisión.

Por último, leé la edición y actualizá el resto del sitio con lo que traiga: los afiches de
"Próximos eventos" van a `events.ts`, los cambios en "Nuestros servicios" y "Sumate al
CEDA" a los beneficios y la cuota, y las actividades del propio CEDA a las gestiones. Los
informes de CAME y las notas de otras instituciones no se publican como gestiones.

El lector online muestra esas imágenes: no carga el PDF ni pdf.js. En el celular las
páginas se pasan deslizando; en la compu se ven de a dos, como la revista impresa. Para
volver a generar solo las imágenes: `node scripts/render-magazine-pages.mjs <pdf> <número>
--force`.

#### Sin instalar nada: desde GitHub

Si solo necesitás la versión reducida, GitHub la genera:

1. En el repo, **Releases → Draft a new release**.
2. Tag: `revista-<número>` (por ejemplo `revista-319`), creado sobre `main`. Adjuntá el PDF
   original (hasta 2 GB) y tocá **Publish release**.
3. En unos minutos el workflow _Reduce magazine_ (pestaña **Actions**) reemplaza en la
   release el PDF original por `imagen-ceda-<número>-web.pdf` y la tapa, listos para
   descargar.

El run también sube el PDF y las páginas a R2 (necesita los secrets del repo
`CLOUDFLARE_API_TOKEN`, con permiso de escritura en R2, y `CLOUDFLARE_ACCOUNT_ID`), pero no
publica nada en el sitio. Guarda además el artifact `revista-<número>-sitio`, con el PDF, la
tapa, las páginas y el texto en sus rutas del repo, más un recibo de la subida. Descomprimilo en
la raíz (`gh run download <id-del-run> -n revista-<número>-sitio`), anotá la subida con
`node scripts/upload-magazine.mjs --record revista-<número>-upload.json` (comprueba que los
archivos son los que subió el run) y agregá la edición a `src/data/magazine.ts`. Las releases son
públicas, como el sitio; cuando ya no la necesites, podés borrarla.

### Publicar una charla o jornada

Agregá la actividad en `src/data/events.ts` con la fecha, el horario y el lugar tal como
figuran en el afiche, y guardá el afiche en `src/assets/img/events/`. Todas las
actividades próximas aparecen en `/programas`; el inicio muestra la más cercana y cuenta
las demás.

- Si el afiche sale de la revista, extraelo del PDF original con
  `pdfimages -png -f <página> -l <página> <pdf> <prefijo>`: viene en su resolución real.
- En `organiser` va quien firma el afiche. Muchas son de la **Subcomisión de Jóvenes**
  (las de "Jóvenes en Movimiento"). Si coorganiza otra institución, va en `partners`.
- Si es gratuita, marcala con `free: true`: el sitio dice "Entrada libre y gratuita".
- No publiques el precio de la entrada ni la cantidad de oradores: cambian hasta último
  momento y la consulta va por WhatsApp.

> Una actividad desaparece sola cuando pasa la fecha, **pero recién en el próximo build**.
> El sitio se vuelve a publicar solo todos los lunes (ver [Deploy](#deploy)); si querés que
> desaparezca antes, publicalo a mano.

### Fotos de las gestiones

Una gestión puede llevar `photo` con el archivo en `src/assets/img/advocacy/` y un texto
alternativo. Tiene que ser una foto de **esa** actividad, sacada de la revista que se cita
(con `pdfimages`, como los afiches); si no hay, va sin foto. Alcanza con ~500 px de ancho:
se muestra chica.

### Video de la portada

El fondo del inicio es un loop de 15 segundos con fotos de CEDA, hecho con HyperFrames.
El proyecto está en `~/develop/ceda-assets/hero-video` (fuera del repo). Para cambiar las
fotos o el orden, editá su `index.html`, renderizá y comprimí:

```bash
cd ~/develop/ceda-assets/hero-video
npm run render -- --quality high -o renders/hero-master.mp4
cd renders
ffmpeg -i hero-master.mp4 -an -c:v libvpx-vp9 -crf 42 -b:v 0 hero.webm
ffmpeg -i hero-master.mp4 -an -c:v libx264 -preset slow -crf 30 -movflags +faststart hero.mp4
ffmpeg -i hero-master.mp4 -vframes 1 -q:v 4 hero-poster.jpg
```

Copiá los videos a `public/video/` con un nombre **nuevo** (`hero-<año>-<mes>.webm/.mp4`:
se cachean para siempre, así que reusar el nombre dejaría el viejo en los navegadores),
el póster a `src/assets/img/hero-video-poster.jpg`, y actualizá las rutas en
`src/pages/index.astro`. Con "reducir movimiento" o ahorro de datos el video no se
descarga y se ve el póster.

### Cambiar el logo

Reemplazá los originales en `src/assets/brand/` y corré `node scripts/prepare-logo.mjs`.
Regenera el logo, los favicons y los iconos de la PWA. Si cambiás el logo, corré también
`node scripts/generate-og.mjs` para rehacer la imagen que se ve al compartir el sitio.

## Deploy

El sitio está conectado a Cloudflare Workers Builds: **cada push a `main` lo publica**.
Para publicar a mano desde la compu:

```bash
npm run deploy
```

Workers Builds corre solo el comando de deploy, así que `wrangler.jsonc` define un hook
`build` que genera `dist/` antes de publicar.

Los PDF de la revista y las imágenes de sus páginas viven en el bucket R2 `ceda-revista`, no
en el repo (66 ediciones pesan ~1 GB). Un Worker chico (`src/worker/index.ts`) los sirve en
las mismas URLs de siempre (`/revista/imagen-ceda-320-web.pdf`,
`/revista/paginas/320/…webp`); todo lo demás sigue siendo un archivo estático. En
`npm run dev`, lo que no tengas renderizado en tu compu se pide al sitio publicado. En el
plan gratuito, el Worker atiende hasta 100.000 pedidos por día (~1.500 lecturas completas
de la revista); los archivos estáticos no cuentan.

### Deploy semanal

El workflow _Weekly deploy_ vuelve a publicar el sitio todos los lunes a las 6 de la mañana,
aunque nadie haya hecho push: así se van las actividades que ya pasaron. También se puede
correr a mano desde la pestaña **Actions** (**Run workflow**). Para activarlo, una sola vez:

1. En Cloudflare: **Workers & Pages → ceda-web → Settings → Builds → Deploy Hooks**, creá
   un hook para la rama `main` y copiá la URL.
2. En GitHub: **Settings → Secrets and variables → Actions → New repository secret**,
   con el nombre `CLOUDFLARE_DEPLOY_HOOK_URL` y la URL como valor.

La URL funciona como contraseña: no la pegues en ningún otro lado. GitHub pausa los
workflows programados de un repo sin actividad durante 60 días; si pasa, reactivalo desde
**Actions**.

> En Cloudflare hay que dejar **Caching → Configuration → Browser Cache TTL** en
> _"Respect Existing Headers"_. Si no, Cloudflare pisa los `Cache-Control` de `_headers`.

### Google Search Console

No requiere tocar la CSP. Lo más simple, una vez delegado el dominio, es verificar por
registro TXT en el DNS. Si hiciera falta el método de etiqueta, completá
`googleSiteVerification` en `src/site.ts` y se agrega sola al `<head>`.

### Dominio

Un problema administrativo entre ARCA y NIC Argentina impide por ahora registrar
`ceda.org.ar`. Mientras tanto el sitio se publica en un dominio provisorio:

| Dirección                                   | Qué hace                                  |
| ------------------------------------------- | ----------------------------------------- |
| `https://www.centroempresariodeazul.org.ar` | Sirve el sitio (Custom Domain del Worker) |
| `https://centroempresariodeazul.org.ar`     | 301 a `www`, conservando ruta y query     |

- `wrangler deploy` crea solo el registro DNS de `www`. El apex necesita un registro
  propio **proxied** (A `192.0.2.1`, una IP de documentación que nunca recibe tráfico)
  para que la Redirect Rule tenga dónde correr.
- La Redirect Rule vive en la zona de Cloudflare (_Rules → Redirect Rules_) y corre
  antes que el Worker: `http.host eq "centroempresariodeazul.org.ar"` →
  `concat("https://www.centroempresariodeazul.org.ar", http.request.uri.path)`, 301.
- El dominio figura en dos archivos: `wrangler.jsonc` (`routes`) y `src/site.ts`
  (`origin`). De `origin` salen el `site` de `astro.config.mjs`, las URLs canónicas, el
  sitemap y `robots.txt` (`src/pages/robots.txt.ts`).

#### Pasar a `www.ceda.org.ar`

Cuando `ceda.org.ar` esté registrado, el dominio provisorio **no se da de baja**: pasa a
redirigir con 301 al definitivo, así no se pierden los links compartidos ni lo indexado.

1. Agregar la zona `ceda.org.ar` en Cloudflare y delegar sus nameservers en NIC.ar.
2. Reemplazar el dominio en los dos archivos de arriba: en `wrangler.jsonc` activar el
   bloque `routes` comentado (`www.ceda.org.ar`) en lugar del actual.
3. `npm run deploy`. Cloudflare crea el DNS y el certificado de `www.ceda.org.ar`.
4. En la zona `ceda.org.ar`: registro A `192.0.2.1` proxied para el apex y la misma
   Redirect Rule de apex → `www` que usa hoy el dominio provisorio.
5. En la zona `centroempresariodeazul.org.ar`:
   - Quitar el Custom Domain `www` del Worker si sigue asociado (_Workers → ceda-web →
     Settings → Domains & Routes_) y crear un registro A `192.0.2.1` proxied para `www`.
   - Cambiar la Redirect Rule para que tome los dos hosts y apunte al dominio nuevo:
     `http.host in {"centroempresariodeazul.org.ar" "www.centroempresariodeazul.org.ar"}`
     → `concat("https://www.ceda.org.ar", http.request.uri.path)`, 301, conservando la
     query.
6. Verificar: `curl -I https://www.centroempresariodeazul.org.ar/nosotros` debe devolver
   `301` con `location: https://www.ceda.org.ar/nosotros`.
7. En Google Search Console, verificar `ceda.org.ar` y usar **Cambio de dirección** desde
   la propiedad del dominio provisorio.
8. Mantener `centroempresariodeazul.org.ar` renovado al menos un año más, mientras los
   buscadores y los links impresos (revista, afiches) terminan de migrar.

## Estructura

```text
src/
  data/          Contenido en módulos tipados y validados con Zod
                 (institutional · advocacy · magazine · events)
  layouts/       Base.astro — head, nav, footer, schema
  components/    SlashBand · PageHero · SectionHeader · ContactBand
                 BusinessDirectory · ExternalLink · EventFeature · IssueCard
  lib/           Lógica con sus tests; reader/ es el lector de la revista
  pages/         index · nosotros · programas · beneficios · revista · contacto · 404
  assets/        img/ (fotos; events/ afiches, advocacy/ fotos de gestiones,
                 business-directory/) · brand/ (logo) · magazine/ (tapas)
  styles/        global.css — tokens de marca y transiciones
  site.ts        Identidad, contacto, lema y navegación
scripts/         Generadores de assets (logo, OG, revista)
public/          Passthrough: _headers, site.webmanifest, img/, js/, revista/, video/
dist/            Salida del build — lo que publica wrangler (gitignored)

~/develop/ceda-assets/   Fuera del repo: revistas/ (PDF originales) y hero-video/
```

## Contacto

España 620, Azul, Buenos Aires ·
WhatsApp [2281 58-3969](https://wa.me/5492281583969) ·
[comunicacionceda@gmail.com](mailto:comunicacionceda@gmail.com)
