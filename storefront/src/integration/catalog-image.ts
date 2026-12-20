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

// Keep each original cover and apply only presentation-specific framing.
// The full-screen gallery deliberately bypasses these rules.
type CoverFraming = { image: string; crop: 'blue' | 'burgundy'; catalog: number; featured: number; mobileFeatured: number; detail: number };
const cardCoverFraming: ReadonlyMap<string, CoverFraming> = new Map([
  ['481663ec-27d7-4bcf-b374-180b463ca8f5', {
    crop: 'blue', catalog: 2.4, featured: 2.45, mobileFeatured: 2.35, detail: 2.45,
    image: '/api/catalog/v1/media/02da9c8a-0cef-5193-4660-e7ad7eb305c7',
  }],
  ['ea906094-1f0a-43f8-9ca0-f1c9eedc68b9', {
    crop: 'burgundy', catalog: 1.5, featured: 1.55, mobileFeatured: 1.55, detail: 1.55,
    image: '/api/catalog/v1/media/f372e4de-ea91-9f69-df3d-e3ea10ed70f8',
  }],
]);
export function coverFraming(id: string, src: string) {
  const framing = cardCoverFraming.get(id);
  return framing?.image === src ? framing : undefined;
}

// Use the same candidates in the initial HTML and interactive gallery. The
// fullscreen viewer still loads the original only after an explicit zoom.
export function detailImage(src: string, scale = 1, story = false) {
  if (!mediaPath.test(src)) return { src };
  const phone = Math.ceil((story ? 100 : 80) * scale);
  const desktop = Math.ceil((story ? 960 : 640) * scale);
  return {
    sizes: '(max-width: 830px) ' + phone + 'vw, ' + desktop + 'px',
    srcSet: catalogWidths.filter(w => w >= 640).map(w => catalogImage(src, w) + ' ' + w + 'w').join(', '),
    src: catalogImage(src, 640),
  };
}

// Unknown or ambiguous image requests must not fall back to the original.
export function catalogWidth(query: URLSearchParams) {
  if (!query.size) return undefined;
  if (query.size !== 1) return null;
  return catalogWidths.find(w => String(w) === query.get('w')) ?? null;
}
