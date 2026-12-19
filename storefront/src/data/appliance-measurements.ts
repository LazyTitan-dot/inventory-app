import type { Product } from './contracts';

type Measurements = {
  readonly dimensions: string;
  readonly clearance: string;
  readonly source: string;
};

// Samsung's series measurement guides supplement the Spanish manuals with
// side and wall allowances (3/8" and 3 3/4") for the RS28A and RS23A.
// https://www.manua.ls/samsung/rs28a500asr/manual?file=3215196
// https://www.manua.ls/samsung/rs23a500asr/manual?file=3214240
const samsungFridge = 'Deja 1 cm a cada lado y arriba, y 5.1 cm detrás. Junto a una pared, deja 9.6 cm de ese lado para abrir la puerta a 90°.';
const samsungFrench = 'Deja más de 5 cm detrás. Las puertas abiertas a 125° ocupan 148.5 cm de ancho.';
const samsungDryer = 'En un gabinete, deja 2.5 cm a cada lado, arriba y al frente, y 10.2 cm detrás. Requiere ventilación y salida al exterior.';
const frigidaire = 'Deja 1 cm a cada lado y arriba, y 2.6 cm detrás.';
const lgFridge = 'Deja 0.4 cm a cada lado, 2.6 cm arriba y 5.1 cm detrás.';
const lgWasher = 'Deja 2.6 cm a cada lado y 10.2 cm detrás para las mangueras y la ventilación.';
const topLoad = lgWasher + ' Reserva 147.4 cm de altura desde el piso para levantar la tapa.';
const lgDryer = 'Para la salida de aire trasera, deja 12.7 cm detrás y 2.6 cm a cada lado.';
const samsungDishwasher = 'El espacio de instalación debe medir al menos 61 × 86.7 × 61 cm.';
const lgMicrowave = 'Antes de instalar, verifica que haya al menos 76.2 cm de ancho y 76.2 cm desde la superficie de cocción hasta la base del gabinete superior. El gabinete debe tener un fondo máximo de 33.02 cm.';
const lgDishwasher = 'Reserva un espacio de 61 × 85.5 × 61 cm y 123.2 cm de fondo con la puerta abierta.';

// Exterior width × height × depth, including handles where applicable. Convert
// inches to the nearest millimeter. Round clearances UP to avoid undersizing.
function inches(width: number, height: number, depth: number): string {
  return [width, height, depth].map(n => Math.round(n * 25.4) / 10).join(' × ') + ' cm';
}

// Match only the published brand and full model. Never infer a measurement
// from a similar model, the category, or a volume quoted in cubic feet.
const measurements = new Map<string, Measurements>([
  // Refrigerators and freezers
  ['samsung/RS28A500ASR', {
    dimensions: '91.2 × 178 × 85.1 cm',
    clearance: samsungFridge,
    source: 'https://downloadcenter.samsung.com/content/UM/202102/20210216063222924/DA68-03958P-00_RS5300T-ND__EN-MES-CFR__USA.pdf#page=84',
  }],
  ['samsung/RS23A500ASR', {
    dimensions: '91.2 × 178 × 72.6 cm',
    clearance: samsungFridge,
    source: 'https://downloadcenter.samsung.com/content/UM/202102/20210216063222924/DA68-03958P-00_RS5300T-ND__EN-MES-CFR__USA.pdf#page=84',
  }],
  ['samsung/RF29BB86004M', {
    dimensions: '90.8 × 177.8 × 86.8 cm',
    clearance: samsungFrench,
    source: 'https://downloadcenter.samsung.com/content/UM/202604/20260429143959486/DA68-04402B-01_FDR_RF8000B_MES_260422.pdf#page=20',
  }],
  ['samsung/RF29BB860012', {
    dimensions: '90.8 × 177.8 × 86.8 cm',
    clearance: samsungFrench,
    source: 'https://downloadcenter.samsung.com/content/UM/202604/20260429143959486/DA68-04402B-01_FDR_RF8000B_MES_260422.pdf#page=20',
  }],
  ['samsung/RF90F23AECR', {
    dimensions: '90.8 × 178.5 × 73 cm',
    clearance: samsungFrench,
    source: 'https://downloadcenter.samsung.com/content/UM/202605/20260514093536385/DA68-04835A-01_FDR_RF8000F_MES_260430.pdf#page=18',
  }],
  ['samsung/RF23B7671SR', {
    dimensions: '91.2 × 177.9 × 72.3 cm',
    clearance: 'Deja más de 5 cm detrás. Las puertas abiertas a 125° ocupan 147.2 cm de ancho. A 90°, el fondo es de 109.3 cm.',
    source: 'https://downloadcenter.samsung.com/content/UM/202604/20260429140722785/OID55400-05_T-TYPE_RF7000AC_MES_260417.pdf#page=17',
  }],
  ['lg/LRYKC2606S', {
    dimensions: inches(35.75, 70.25, 29.125),
    clearance: lgFridge,
    source: 'https://media.us.lg.com/m/6631e78deef0e872/original/LRYKC2606_-Spec-Sheet.pdf',
  }],
  ['lg/LB26H2200S', {
    dimensions: inches(32.9375, 69.9375, 35.9375),
    clearance: lgFridge,
    source: 'https://media.us.lg.com/m/72408f1e9e3b373/original/LB26H2200_2026_Spec_Sheet_Refrigeration_021126.pdf',
  }],
  ['lg/LF24Z6530S', {
    dimensions: inches(35.75, 70.25, 29.875),
    clearance: lgFridge,
    source: 'https://www.lg.com/us/refrigerators/lg-lf24z6530s-french-3-door-refrigerator',
  }],
  ['lg/LRFLS3216S', {
    dimensions: inches(35.75, 70.25, 34.375),
    clearance: lgFridge,
    source: 'https://media.us.lg.com/asset/bbbbf6cb-d033-4cb5-9538-0f5f53aff601/LRFLS3216S_LG_Pro_Builder_Spec_Sheet.pdf',
  }],
  ['lg/LF30S8210S', {
    dimensions: inches(35.75, 70.375, 34.375),
    clearance: lgFridge,
    source: 'https://media.us.lg.com/m/58c962d699bb7e0c/original/LF30S8210S-Spec-Sheet.pdf',
  }],
  ['lg/LRFLC2716S', {
    dimensions: inches(35.75, 70.25, 29.125),
    clearance: lgFridge,
    source: 'https://media.us.lg.com/asset/fec891d7-f66c-44ca-b2a0-cd699d4da556/LRFLC2716D_LRFLC2716S_2025_Spec_Sheet_Refrigerator_100825.pdf',
  }],
  ['midea/MRT21D3BST', {
    dimensions: inches(29.7, 66.6, 32.7),
    clearance: 'Deja más de 10 cm de separación con cada pared cercana.',
    source: 'https://www.midea.com/us/Support/mrt21d3bst',
  }],
  ['frigidaire/GRMS2773AF', {
    dimensions: inches(36, 70.2, 36.8),
    clearance: frigidaire,
    source: 'https://www.frigidaire.com/en/p/kitchen/refrigerators/french-door-refrigerators/GRMS2773AF',
  }],
  // https://frigidaire.bynder.com/m/2708985193c6550/original/A17856403sp-pdf.pdf#page=8
  ['frigidaire/GRFN2853AF', {
    dimensions: inches(36, 70, 35.7),
    clearance: frigidaire + ' Si las bisagras quedan junto a una pared, la puerta puede necesitar más espacio.',
    source: 'https://www.frigidaire.ca/Owner-Centre/Product-Support/GRFN2853AF',
  }],
  // https://frigidaire.bynder.com/asset/a6cae4e5-d9ef-4309-80d3-e608ae6d3b51/A12735809_sp-pdf.pdf#page=8
  ['frigidaire/FFUE2024AN', {
    dimensions: inches(32.625, 71.75, 29.875),
    clearance: frigidaire + ' Con la puerta abierta a 90°, reserva 147.4 cm de fondo.',
    source: 'https://www.frigidaire.ca/Owner-Centre/Product-Support/FFUE2024AN',
  }],
  ['hisense/HFU171N1AVE', {
    dimensions: '83 × 161.7 × 78.3 cm',
    clearance: 'El esquema de Hisense indica 10 cm arriba y a cada lado, 5–7 cm detrás y espacio para abrir la puerta a 135°.',
    source: 'https://assets.hisense-canada.com/assets/ProductDownloads/602/f3751d894e/User-Manual-EN-FR.pdf#page=5',
  }],

  // Washers and dryers
  ['lg/WM4000HWA', {
    dimensions: inches(27, 39, 30.25),
    clearance: lgWasher,
    source: 'https://media.us.lg.com/m/7c006eed0b7fa70b/original/WM4000H_A-LG-Builder-Spec-Sheet.pdf',
  }],
  ['lg/WT7000CW', {
    dimensions: inches(27, 44.5, 28.375),
    clearance: topLoad,
    source: 'https://media.us.lg.com/m/33cc7ba5561f841b/original/WT7000CW-LG-Builder-Spec-Sheet.pdf',
  }],
  ['lg/WKEX200HBA', {
    dimensions: inches(27, 74.375, 30.375),
    clearance: lgWasher,
    source: 'https://media.us.lg.com/m/7a23c27a39174a1d/original/WKEX200H_A-_-WKGX201H_A-LG-Builder-Spec-Sheet.pdf',
  }],
  ['lg/WT8600CB', {
    dimensions: inches(27, 43, 28.375),
    clearance: topLoad,
    source: 'https://media.us.lg.com/asset/236e5497-4ac2-42bc-b9ce-b36852ed2a06/WT8600CB_LG_Pro_Builder_Spec_Sheet_070725.pdf',
  }],
  ['lg/WD200CV', {
    dimensions: inches(29, 14.125, 30.875),
    clearance: lgWasher,
    source: 'https://media.us.lg.com/m/b08e4543e84b98f/original/WD100-WD200-User-Manual.pdf',
  }],
  ['lg/WM6500HWA', {
    dimensions: inches(27, 39, 33.125),
    clearance: lgWasher,
    source: 'https://media.us.lg.com/m/52e456f39e161161/original/WM6500H_A-LG-Builder-Spec-Sheet.pdf',
  }],
  ['samsung/WW25FG6B34BE', {
    dimensions: '60 × 85 × 64.5 cm',
    clearance: 'En un gabinete, deja 2.5 cm a cada lado, arriba y al frente, y 5 cm detrás.',
    source: 'https://downloadcenter.samsung.com/content/UM/202604/20260423100333729/B700_IB_WW6000F_WASHER-MD_SimpleUX_EN_CFR_MES_0415.pdf#page=162',
  }],
  ['samsung/WA44A3205AW', {
    dimensions: '68.6 × 111.7 × 74.4 cm',
    clearance: 'En un gabinete, deja 2.5 cm a cada lado y al frente, 15 cm detrás y 53.3 cm arriba.',
    source: 'https://downloadcenter.samsung.com/content/UM/202606/20260616083004564/DC68-03850D-09_IB_WA3200T_EN_CFR_MES_260609.pdf#page=154',
  }],
  ['lg/DLG7001W', {
    dimensions: inches(27, 44.25, 29.5),
    clearance: lgDryer,
    source: 'https://media.us.lg.com/m/3cf6dd5cb0d8510e/original/DLE7000W-DLG7001W-LG-Builder-Spec-Sheet.pdf',
  }],
  ['lg/DLEX6500W', {
    dimensions: inches(27, 39, 29.75),
    clearance: lgDryer,
    source: 'https://media.us.lg.com/m/271a0145e2c95d15/original/DLEX6500_-DLGX6501_-LG-Builder-Spec-Sheet.pdf',
  }],
  ['lg/DLEX8980V', {
    dimensions: inches(29, 40.75, 32.125),
    clearance: 'Con la puerta abierta, reserva 149.9 cm de fondo.',
    source: 'https://www.lg.com/us/washers-dryers/lg-dlex8980v-front-load-electric-dryer',
  }],
  ['lg/DLGX4081W', {
    dimensions: inches(27, 39, 30.125),
    clearance: 'Con la puerta abierta, reserva 130.5 cm de fondo.',
    source: 'https://www.lg.com/us/washers-dryers/lg-dlgx4081w-front-load-gas-dryer',
  }],
  ['lg/DLE8480LE', {
    dimensions: inches(27, 42.75, 29.25),
    clearance: lgDryer,
    source: 'https://media.us.lg.com/asset/d188f214-2f4e-4daf-8cc3-a2f078d7478a/DLE8480_DLG8481_2025_Spec_Sheet_Laundry_072825.pdf',
  }],
  ['samsung/DVE53BB8700V', {
    dimensions: '68.6 × 98.4 × 79.8 cm',
    clearance: samsungDryer,
    source: 'https://downloadcenter.samsung.com/content/UM/202612/20261203065531933/OID55762_IB_DV8900B_SimpleUX_MES_260522.pdf#page=15',
  }],
  ['samsung/DVG50BG8300E', {
    dimensions: '68.6 × 98.4 × 79.8 cm',
    clearance: samsungDryer,
    source: 'https://downloadcenter.samsung.com/content/UM/202612/20261203070805373/OID55766_IB_DV8300B_MES_260522.pdf#page=15',
  }],

  // Dishwashers and microwaves
  ['lg/LDNTH753S', {
    dimensions: inches(23.75, 33.625, 23.75),
    clearance: lgDishwasher,
    source: 'https://www.lg.com/us/dishwashers/lg-ldnth753s-top-control-dishwasher',
  }],
  ['lg/LDNPQ555S', {
    dimensions: inches(23.75, 33.625, 23.75),
    clearance: lgDishwasher,
    source: 'https://media.us.lg.com/asset/6a0f5533-e718-4dd0-8b27-c749e6655f54/LDNPQ555S_2026_Spec_Sheet_Dishwasher.pdf',
  }],
  ['bosch/SHP65DC5N', {
    dimensions: inches(23.5625, 33.875, 23.75),
    clearance: 'El espacio de instalación debe medir al menos 61 × 86.1 × 61 cm.',
    source: 'https://www.bosch-home.com/us/en/product/dishwashers/top-controls/SHP65DC5N',
  }],
  ['samsung/DW80CG5450SR', {
    dimensions: '60.5 × 86–89 × 63.6 cm',
    clearance: samsungDishwasher,
    source: 'https://downloadcenter.samsung.com/content/EM/202407/20240725151429905/DW5000C_DW80CB507012AA_DD68-00260A-01_EN_MES_CFR_231215.pdf#page=51',
  }],
  ['samsung/DW80CG4051SR', {
    dimensions: '60.4 × 85.8 × 62.5 cm',
    clearance: samsungDishwasher,
    source: 'https://downloadcenter.samsung.com/content/EM/202411/20241120145117964/DW3000_6000_DD81-04332A_IM_final_version_241113.pdf#page=53',
  }],
  // https://www.samsung.com/ca/microwave-ovens/over-the-range/over-the-range-microwave-with-finger-print-resistant-finish-2-1-cu-ft-me21dg6300srac/
  ['samsung/ME21DG6300SR', {
    dimensions: '75.9 × 43.4 × 41.9 cm',
    clearance: 'Reserva 76.2 cm de ancho y al menos 76.2 cm entre la superficie de cocción y la base del gabinete superior. Fondo máximo de los gabinetes superiores y laterales de 30.48 cm.',
    source: 'https://downloadcenter.samsung.com/content/EM/202403/20240318131137239/DE68-04108B-07_IM_ME18H704SFB_AC_EN_CFR_240306.pdf#page=7',
  }],
  // https://www.lg.com/us/cooking-appliances/lg-mvem1825x-over-the-range-microwave
  ['lg/MVEM1825X', {
    dimensions: inches(29.875, 16.4375, 15.875),
    clearance: lgMicrowave,
    source: 'https://gscs-b2c.lge.com/open/downloadFile?fileId=oVrpJJAUMLFFGBL3JDbwA#page=5',
  }],
  ['lg/MVEL2035X', {
    dimensions: inches(29.875, 16.4375, 15.875),
    clearance: lgMicrowave + ' Deja libre la manija del lado derecho.',
    source: 'https://gscs-b2c.lge.com/open/downloadFile?fileId=417a8HJaaLFFYm3e06ew#page=10',
  }],

  // Laundry pedestals
  ['lg/WDP6W', {
    dimensions: inches(27, 13.625, 28),
    clearance: 'Con el cajón abierto, reserva 111.5 cm de fondo.',
    source: 'https://media.us.lg.com/m/39b82a535935c1ae/original/WDP6_-LG-Builder-Spec-Sheet.pdf',
  }],
  // Samsung's datasheet lists the fractional inches rounded on the product page.
  // https://www.manua.ls/samsung/we402nv/manual?file=2916409
  // https://downloadcenter.samsung.com/content/UM/202207/20220708152818939/PEDESTAL-DC68-02931D-03.pdf
  ['samsung/WE402NV', {
    dimensions: inches(27, 14.1875, 28.125),
    clearance: 'Durante la instalación, deja espacio en las cuatro esquinas para ajustar las patas del pedestal.',
    source: 'https://www.samsung.com/us/home-appliance-accessories/27-pedestal-2019-sku-we402nv-a3/',
  }],
]);

export function applianceMeasurements(product: Pick<Product, 'brand' | 'model'>): Measurements | undefined {
  if (!product.model || !product.brand) return;
  const brand = product.brand.trim().toLowerCase();
  const model = product.model.trim().toUpperCase();
  return measurements.get(brand + '/' + model);
}
