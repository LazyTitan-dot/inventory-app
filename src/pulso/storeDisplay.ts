// One display identity for the shelf, its accessible name, the flat view and Quick Look.
// Product descriptions can list several variants. Only read measurements attached
// to this variant, or explicitly included in a single model name.
type Item = {
  brand: string;
  category: string;
  model: string;
  variantName: string;
  name: string;
};

const labels = {
  tv: 'Televisor', monitor: 'Monitor', refrigerator: 'Nevera', freezer: 'Congelador',
  washing_machine: 'Lavadora', dryer: 'Secadora', dishwasher: 'Lavavajillas',
  microwave: 'Microondas', stove: 'Estufa', air_conditioner: 'Aire acondicionado',
  phone: 'Celular', fan: 'Abanico', iron: 'Plancha', blender: 'Licuadora',
  air_fryer: 'Freidora de aire', speaker: 'Bocina', stacking: 'Kit de apilamiento',
  pedestal: 'Pedestal', bbq: 'Set de BBQ', small_appliance: 'Electrodoméstico',
  other: 'Accesorio',
};
type Kind = keyof typeof labels;

const aliases: [RegExp, Kind][] = [
  [/apilamiento|kit (?:para |de )?apilar|stacking kit|\bkstk\d|\bskk-?\d/, 'stacking'],
  [/pedestal|\bwdp\d/, 'pedestal'],
  [/\bbbq\b|parrillada/, 'bbq'],
  [/iphone|celular|smartphone|\bphone\b|telefono movil|galaxy (s|a|z)\d/, 'phone'],
  [/monitor/, 'monitor'],
  [/televisor|smart tv|\btv\b|pantallas|uhd|oled|qled/, 'tv'],
  [/aire acondicionado|split|btu|ac122|acondicionador/, 'air_conditioner'],
  [/nevera|refrigerador|refrigerator|fridge/, 'refrigerator'],
  [/congelador|freezer/, 'freezer'],
  [/lavadora|lavaseca|washer/, 'washing_machine'],
  [/secadora|dryer/, 'dryer'],
  [/lavavajillas|dishwasher/, 'dishwasher'],
  [/estufa|stove/, 'stove'],
  [/abanico|ventilador/, 'fan'],
  [/microondas|microwave/, 'microwave'],
  [/plancha/, 'iron'],
  [/licuadora|blender/, 'blender'],
  [/freidora|air fryer|airfryer/, 'air_fryer'],
  [/altavoz|speaker|bocina|jbl flip/, 'speaker'],
];

const normalize = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

function productKind(category: string, text: string): Kind {
  if (category === 'tv' && /\bmonitor\b/.test(text)) return 'monitor';
  if (category !== 'other' && category !== 'small_appliance' && Object.hasOwn(labels, category)) {
    return category as Kind;
  }
  return aliases.find(([re]) => re.test(text))?.[1] ??
    (category === 'small_appliance' ? 'small_appliance' : 'other');
}

// Verified, single-size manufacturer references for items sold without a
// measurement in the variant. Never infer a size from the digits of a SKU.
const references = new Map([
  // https://www.samsung.com/us/business/laundry/dryers/electric-4-cu-ft-compact-dryer-in-white-sku-dv25fg60bvbea2/
  ['dryer:samsung:dv25fg60bvbe', '4.0 pies³'],
  // https://www.lg.com/ca_en/dishwashers/top-control/ldnth753s/
  ['dishwasher:lg:ldnth753s', '24″'],
  // Dishwasher labels use the nominal installation width.
  // https://www.lg.com/us/dishwashers/lg-ldnpq555s-top-control-dishwasher
  ['dishwasher:lg:ldnpq555s', '24″'],
  // https://image-us.samsung.com/SamsungUS/home/my-assets/05-2024/13475DW80CG5450_V3.pdf
  ['dishwasher:samsung:dw80cg5450sr', '24″'],
  // https://image-us.samsung.com/SamsungUS/home/home-appliances/dishwashers/rotary/dw80cg4051sraa/12122025/13475_DW80CG4051_V6.pdf
  ['dishwasher:samsung:dw80cg4051sr', '24″'],
  // https://www.kitchenaid.com/major-appliances/dishwashers/integrated-control/p.kitchenaid-360%C2%B0-max-jets-third-rack-dishwasher-with-90-minute-normal-cycle.kdts464sps.html
  ['dishwasher:kitchenaid:kdts464sps', '24″'],
  // https://www.bosch-home.com/us/en/product/dishwashers/top-controls/SHP65DC5N
  ['dishwasher:bosch:shp65dc5n', '24″'],
  // https://www.samsung.com/us/laundry/washers/front-load-2-5-cu-ft-smart-dial-compact-washer-in-white-sku-ww25fg6b34bea2/
  ['washing_machine:samsung:ww25fg6b34be', '2.5 pies³'],
  // https://www.lg.com/us/washers-dryers/lg-dle8480le-electric-dryer
  ['dryer:lg:dle8480le', '7.3 pies³'],
  // https://www.lg.com/cac/lavadoras-y-secadoras/lg-wkex200hba
  ['washing_machine:lg:wkex200hba', '4.5/7.4 pies³'],
  // https://www.lg.com/cac/lavadoras-y-secadoras/lg-WD200CV
  ['washing_machine:lg:wd200cv', '3.5 kg'],
  // https://www.samsung.com/us/refrigerators/french-door/bespoke-4-door-french-door-refrigerator-29-cu-ft-with-beverage-center-in-white-glass-sku-rf29bb860012aa/
  ['refrigerator:samsung:rf29bb860012', '29 pies³'],
  // https://www.samsung.com/us/home-appliance-accessories/27-pedestal-2019-sku-we402nv-a3/
  ['pedestal:samsung:we402nv', '27″'],
]);

function measurement(kind: Kind, text: string): string {
  if (kind === 'air_conditioner') {
    const btu = text.match(/\b(\d{1,3}(?:[, .]\d{3})|\d{4,6})\s*btu\b/);
    return btu ? Number(btu[1]!.replace(/\D/g, '')).toLocaleString('en-US') + ' BTU' : '';
  }
  if (['tv','monitor','stove','dishwasher','stacking','pedestal'].includes(kind)) {
    const inches = text.match(/\b(\d{1,3}(?:[.,]\d+)?)\s*(?:″|"|”|''|pulg(?:ada)?s?\b|in(?:ch(?:es)?)?\b)/);
    if (inches) return inches[1]!.replace(',', '.') + '″';
  }
  if (['refrigerator','freezer','microwave','dryer','washing_machine'].includes(kind)) {
    const volume = text.match(/\b(\d{1,3}(?:[.,]\d+)?)\s*(?:pies?\b(?:\s*(?:cubicos?|³|3))?|pies?3\b|ft\s*[³3]|cu\.?\s*ft\b)/);
    if (volume) return volume[1]!.replace(',', '.') + ' pies³';
  }
  const capacity = text.match(/\b(\d{1,4}(?:[.,]\d+)?)\s*(kg|kilogramos?|lb|lbs|libras?|litros?|l|piezas?)\b/);
  if (!capacity) return '';
  const unit = capacity[2]!;
  return capacity[1]!.replace(',', '.') + ' ' +
    (unit.startsWith('k') ? 'kg' : unit.startsWith('p') ? 'pzas.' : /^(lb|lib)/.test(unit) ? 'lb' : 'L');
}

// The authored device is Black Titanium. Don't assign it to a different finish.
export function isDetailedPhone(p: Item) {
  const text = normalize([p.model, p.variantName, p.name].filter(Boolean).join(' '));
  return (p.category === 'phone' || p.category === 'other') &&
    /\biphone\s*16\s*pro\s*max\b/.test(text) &&
    /\b(?:black titanium|titanio negro|negro titanio)\b/.test(text);
}

export function storeDisplay(p: Item) {
  const brand = (p.brand || '').trim().replace(/^hisense$/i,'Hisense');
  const model = normalize(p.model || '');
  const variant = normalize(p.variantName || '');
  const text = normalize([model, variant, p.name, p.category].filter(Boolean).join(' '));
  const kind = productKind(p.category, text);
  if (kind === 'phone') {
    const full = (p.name || p.model || p.category).replace(/\s+/g,' ').trim();
    const title = p.model || full;
    return { kind, title: isDetailedPhone(p) ? 'iPhone 16 Pro Max' : title.length <= 14 ? title : title.slice(0, 13).trim() + '…',
      subtitle: '', pin: full, size: '' };
  }
  const size = measurement(kind, variant) || measurement(kind, model) ||
    references.get([kind, normalize(brand), model].join(':')) || '';
  let type: string = labels[kind];
  if (kind === 'tv') {
    const panel = text.match(/\b(?:oled|qled|mini led)\b/)?.[0];
    if (panel) type = 'TV ' + panel.toUpperCase();
  }
  if (kind === 'washing_machine' && /lavaseca|torre de lavado/.test(text)) {
    type = text.includes('torre') ? 'Torre de lavado' : 'Lavasecadora';
  }
  if (kind === 'washing_machine' && /lavadora de pedestal/.test(text)) type = 'Lavadora pedestal';
  if (kind === 'stove' && /\bgas\b/.test(text)) type = 'Estufa de gas';
  if (kind === 'dryer' && /electrica/.test(text)) type = 'Secadora eléctrica';
  if (kind === 'dryer' && /\bgas\b/.test(text)) type = 'Secadora de gas';
  if (kind === 'other' || kind === 'small_appliance') {
    const name = (p.variantName || '').split('·')[0]?.trim();
    if (name && /[a-záéíóú]{3}/i.test(name) && !/^(unica|estandar|nuevo|nueva|default)$/i.test(normalize(name))) type = name;
  }
  const headline = [brand, size].filter(Boolean).join(' ');
  // Long brands keep the measurement on the adjacent line without clipping.
  const split = headline.length > 18 && !!size;
  const title = (split ? brand : headline) || type;
  const subtitle = split ? (kind === 'air_conditioner' ? 'Aire' : type) + ' · ' + size :
    title === type ? '' : type;
  return { kind, title, subtitle, pin: [title, subtitle].filter(Boolean).join(' · '), size };
}
