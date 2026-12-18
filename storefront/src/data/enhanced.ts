export interface Enhanced {
  headline: string;
  hero: number;
  hero_zoom?: number;
  features: { title: string; text: string; image: number; zoom?: number }[];
  specs: { label: string; value: string }[];
}
const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown, n: number): v is string =>
  typeof v === 'string' && v.trim().length > 0 && v.length <= n && !/[\x00-\x1f<>]/.test(v);
export function enhancedContent(value: unknown, count = 8): Enhanced | null {
  const zoom = (n: unknown) => typeof n === 'number' && n >= 1 && n <= 3 ? n : 1;
  const slot = (n: unknown): n is number =>
    typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < count;
  if (!record(value) || !text(value.headline, 140) || !slot(value.hero) ||
      !Array.isArray(value.features) || !value.features.length || value.features.length > 8 ||
      !Array.isArray(value.specs) || value.specs.length > 32) return null;
  const features: Enhanced['features'] = [], specs: Enhanced['specs'] = [];
  for (const item of value.features) {
    if (!record(item) || !text(item.title, 90) || !text(item.text, 500) || !slot(item.image)) return null;
    features.push({ title: item.title, text: item.text, image: item.image, zoom: zoom(item.zoom) });
  }
  for (const item of value.specs) {
    if (!record(item) || !text(item.label, 80) || !text(item.value, 220)) return null;
    specs.push({ label: item.label, value: item.value });
  }
  return { headline: value.headline, hero: value.hero, hero_zoom: zoom(value.hero_zoom), features, specs };
}
