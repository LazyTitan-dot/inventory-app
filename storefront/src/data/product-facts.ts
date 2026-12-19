import type { Product } from './contracts';

// Use the same published label in the cart, receipt, sharing and metadata.
// Some records already include the full configuration in their name.
export function purchaseName(name: string, variant?: string) {
  const full = variant && !name.includes(variant) ? name + ' · ' + variant : name;
  return full.replace(/ · Nuevo y sellado · Nuevo(?= ·|$)/i, ' · Nuevo y sellado');
}

export function brandedPurchaseName(brand: string, name: string, variant?: string) {
  const product = purchaseName(name, variant);
  // Match complete words so "pulgadas" and DLG7001W do not hide the LG brand.
  const words = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const key = words(brand);
  return !key || (' ' + words(product) + ' ').includes(' ' + key + ' ') ? product : brand.trim() + ' ' + product;
}

// Present only fields published for this variant. A missing condition or
// warranty duration does not imply a new item or a warranty commitment.
export function productFacts(p: Product) {
  const variant = p.variantName?.trim() || '';
  const parts = [...new Set(variant.split(/\s*·\s*/).map(s => s.trim()).filter(Boolean))];
  const conditionPattern = /^(?:usad[oa]\b|nuev[oa]\b|reacondicionad[oa]\b)/i;
  const conditions = parts.filter(part => conditionPattern.test(part));
  const condition = conditions.find(label => /sellad[oa]/i.test(label)) ?? conditions[0];
  const options = parts.filter(part => !conditionPattern.test(part));
  const model = p.model?.trim() || '';
  const warranty = p.warrantyMonths && p.warrantyMonths > 0
    ? p.warrantyMonths + (p.warrantyMonths === 1 ? ' mes de garantía' : ' meses de garantía')
    : undefined;
  const phone = p.cat === 'Celulares';
  const air = p.cat === 'Aires';
  const storage = phone ? options.find(item => /^\d+\s*(GB|TB)$/i.test(item)) : undefined;
  return {
    model,
    title: air ? 'Aire acondicionado' : phone && model ? model : options[0] || model || p.name,
    configuration: (air || (phone && model) ? options : options.slice(1)).join(' · '),
    condition, storage, warranty,
  };
}
