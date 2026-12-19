// The public catalog keeps its original media URL. Select a smaller rendition
// only at display time, after looking up the approved framing for the original.
const mediaPath = /^\/api\/catalog\/v1\/media\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const catalogWidths = [192, 384, 640, 960, 1280] as const;
type CatalogWidth = typeof catalogWidths[number];

export function catalogImage(src: string, width: CatalogWidth) {
  return mediaPath.test(src) ? src + '?w=' + width : src;
}

export function cardImage(src: string, scale = 1, cart = false) {
  if (!mediaPath.test(src)) return { src };
  // CSS zooms some photographs to compensate for whitespace in the original.
  // Include that scale before the browser selects a candidate for its pixel ratio.
  const size = (width: number) => Math.ceil(width * scale) + 'px';
  return {
    src: catalogImage(src, 384),
    srcSet: catalogWidths.map(w => catalogImage(src, w) + ' ' + w + 'w').join(', '),
    sizes: cart ? size(108) : '(max-width: 830px) ' + size(175) + ', ' + size(260),
  };
}

// Unknown or ambiguous image requests must not fall back to the original.
export function catalogWidth(query: URLSearchParams) {
  if (!query.size) return undefined;
  if (query.size !== 1) return null;
  return catalogWidths.find(w => String(w) === query.get('w')) ?? null;
}
