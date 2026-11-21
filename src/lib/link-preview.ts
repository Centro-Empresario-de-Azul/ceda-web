// Link previews (og:image) are rendered at a fixed width; the height follows the source's
// proportions so WhatsApp and the like reserve the right box before the image arrives.
export const PREVIEW_WIDTH = 600;

export function previewSize(source: { width: number; height: number }, width = PREVIEW_WIDTH) {
  return { width, height: Math.round((width * source.height) / source.width) };
}
