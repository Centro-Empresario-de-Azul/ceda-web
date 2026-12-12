// A magazine page's text, for the reader's search and its "Leer el texto" panel. The PDF's
// text layer is exact where it is sound; OCR covers what it misses: flyers and ads placed as
// images, display type drawn as curves, and the ti/fi ligatures some fonts map to a space
// ("par ciparon") or to nothing ("benecios").

const WORD = /\p{L}{2,}/gu;
const words = (text) => text.toLowerCase().match(WORD) ?? [];

/** Below this share of OCR's word count, the text layer is missing most of the page. */
const SPARSE_LAYER = 0.5;
/** An OCR block is new when this share of its words is absent from the text layer. */
const NOVEL_BLOCK = 0.6;
const LIGATURES = ['ti', 'fi', 'tt', 'ft', 'fl', 'ff', 'ffi', 'ffl', 'tf'];

/** Collapses extracted text to searchable prose. */
export function cleanPageText(text) {
  return (
    text
      .replace(/\f/g, '')
      .replace(/(\p{L})-\s*\n\s*(\p{Ll})/gu, '$1$2')
      .replace(/\s+/g, ' ')
      // Letter-spaced display type, "P I Z Z A S", "e l e c c i o n e s". Five letters at least,
      // in one case, as Spanish has one-letter words (a, e, o, u, y).
      .replace(
        /(?<![\p{L}\p{N}])(?:\p{Lu}(?: \p{Lu}){4,}|\p{L}(?: \p{Ll}){4,})(?![\p{L}\p{N}])/gu,
        (m) => m.replace(/ /g, ''),
      )
      // A hyphenated line break that came out as a space: "Funda- ción". Lowercase on both
      // sides and not before a one-letter word, so "pre- y posventa" and "CEDA- con" stay.
      .replace(/(\p{Ll})- (\p{Ll}{2})/gu, '$1$2')
      .trim()
  );
}

const withCase = (ligature, sample) =>
  sample.length > 1 && sample === sample.toUpperCase() ? ligature.toUpperCase() : ligature;

/** Restores ligatures the text layer lost, using words `reference` (the page's OCR) knows. */
export function repairLigatures(text, reference) {
  const known = new Set(words(reference));
  const tokens = text.split(' ');
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    let token = tokens[i];
    const head = token.match(/^(.*?)(\p{L}+)$/u);
    const tail = tokens[i + 1]?.match(/^(\p{L}+)(.*)$/u);
    if (head && tail && !(known.has(head[2].toLowerCase()) && known.has(tail[1].toLowerCase()))) {
      const ligature = LIGATURES.find((l) => known.has((head[2] + l + tail[1]).toLowerCase()));
      if (ligature) {
        token = head[1] + head[2] + withCase(ligature, head[2]) + tail[1] + tail[2];
        i++;
      }
    }
    out.push(repairDroppedLigature(token, known));
  }
  return out.join(' ');
}

function repairDroppedLigature(token, known) {
  const [, lead, word, trail] = token.match(/^(\P{L}*)(\p{L}*)(.*)$/u);
  if (word.length < 5 || known.has(word.toLowerCase())) return token;
  for (let at = 1; at < word.length; at++) {
    for (const l of LIGATURES) {
      const fixed = word.slice(0, at) + withCase(l, word) + word.slice(at);
      if (known.has(fixed.toLowerCase())) return lead + fixed + trail;
    }
  }
  return token;
}

/** A block of OCR output worth keeping: mostly real words, not noise read off a photo. */
function isLegible(block) {
  const tokens = block.split(' ');
  return words(block).length >= 3 && words(block).length / tokens.length >= 0.6;
}

/** Merges a page's text layer (pdftotext) with its OCR (tesseract). */
export function pageText(layerRaw, ocrRaw) {
  const layer = cleanPageText(layerRaw);
  const ocr = cleanPageText(ocrRaw);
  if (words(layer).length < words(ocr).length * SPARSE_LAYER) return ocr;

  const repaired = repairLigatures(layer, ocr);
  const known = new Set(words(repaired));
  const novel = ocrRaw
    .split(/\n\s*\n/)
    .map(cleanPageText)
    .filter((block) => {
      if (!isLegible(block)) return false;
      const w = words(block);
      return w.filter((x) => !known.has(x)).length / w.length >= NOVEL_BLOCK;
    });
  return [repaired, ...novel].join(' ').trim();
}

/** Below this confidence (0–100) tesseract is usually reading noise off a photo. */
export const MIN_OCR_CONFIDENCE = 60;

/** Text from `tesseract … tsv` output, confident words only: lines joined by newlines,
    blocks by blank lines, as `pageText` expects. */
export function ocrTextFromTsv(tsv, minConfidence = MIN_OCR_CONFIDENCE) {
  const blocks = new Map();
  for (const row of tsv.split('\n').slice(1)) {
    const cols = row.split('\t');
    if (cols[0] !== '5' || Number(cols[10]) < minConfidence || !cols[11]?.trim()) continue;
    const block = blocks.get(cols[2]) ?? new Map();
    const line = `${cols[3]}.${cols[4]}`;
    block.set(line, [...(block.get(line) ?? []), cols[11].trim()]);
    blocks.set(cols[2], block);
  }
  return [...blocks.values()]
    .map((lines) => [...lines.values()].map((w) => w.join(' ')).join('\n'))
    .join('\n\n');
}
