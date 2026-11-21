// Scoped to advocacy/ for the same reason as event-posters.ts: an eager glob imports
// everything it matches.
const photos = import.meta.glob<{ default: ImageMetadata }>('../assets/img/advocacy/*.jpg', {
  eager: true,
});

/** `file` is the path under src/assets/img/ given in src/data/advocacy.ts. */
export function photoFor(file: string, title: string): ImageMetadata {
  const entry = photos[`../assets/img/${file}`];
  if (!entry) {
    throw new Error(
      `Photo not found: src/assets/img/${file} (referenced by "${title}" in src/data/advocacy.ts) — photos must live under src/assets/img/advocacy/`,
    );
  }
  return entry.default;
}
