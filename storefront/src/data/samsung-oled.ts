import type { Product } from './contracts';

// Samsung lists the installation sheet BN68-21441A-00 for QN55S90FDFXZA.
// https://www.samsung.com/us/support/model/QN55S90FDFXZA/
// The 55-inch dimensions do not apply to the other sizes in this family.
export function oledMeasurements(p: Pick<Product, 'brand' | 'model' | 'variantName' | 'cat'>) {
  if (p.cat !== 'Televisores' || p.brand !== 'Samsung' || p.model !== 'S90FD'
      || !/^55\s*(?:["″”]|pulgadas?\b)/i.test(p.variantName?.trim() ?? '')) return;
  return {
    dimensions: '122.54 × 77.36 × 26.52 cm con base',
    clearance: 'Sin base mide 122.54 × 70.86 × 3.99 cm. Deja al menos 10 cm alrededor para ventilación.',
    source: 'https://downloadcenter.samsung.com/content/EM/202503/20250317034115001/BN68-21441A-00_IG_S90F%2048-65inch_ZA_Eng_241216.0.pdf#page=2',
    // Ventilation guidance, page 1 of BN68-24365A-00.
    // https://downloadcenter.samsung.com/content/EM/202511/20251101033733001/BN68-24365A-00_SUG_Y25%20TV%20ALL_ZA_ENG_251013.0.pdf
  };
}
