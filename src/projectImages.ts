type LocalVariant = { thumbnail: string; width: number; thumbnailWidth: number };
declare const __LOCAL_IMAGE_VARIANTS__: Record<string, LocalVariant>;
const localVariants = __LOCAL_IMAGE_VARIANTS__;

function localVariant(source: string) {
  try {
    const origin = typeof location === "undefined" ? "https://local.invalid" : location.origin;
    const url = new URL(source, origin);
    return url.origin === origin ? localVariants[url.pathname] : undefined;
  } catch {
    return undefined;
  }
}

// Local variants are included only when both files exist at build time.
export function projectImage(source: string, width: number) {
  const variant = localVariant(source);
  if (variant && width <= variant.thumbnailWidth) return variant.thumbnail;
  try {
    const url = new URL(source);
    if (url.hostname !== "images.unsplash.com") return source;
    url.searchParams.set("w", String(width));
    url.searchParams.set("auto", "format");
    return url.href;
  } catch {
    return source;
  }
}

export function projectImageSet(source: string) {
  const variant = localVariant(source);
  if (variant && variant.width > variant.thumbnailWidth)
    return `${variant.thumbnail} ${variant.thumbnailWidth}w, ${source} ${variant.width}w`;
  try {
    if (new URL(source).hostname !== "images.unsplash.com") return undefined;
  } catch {
    return undefined;
  }
  return [480, 768, 1024, 1400]
    .map((width) => `${projectImage(source, width)} ${width}w`)
    .join(", ");
}
