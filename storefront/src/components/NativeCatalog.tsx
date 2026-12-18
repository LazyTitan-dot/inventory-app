import { HisenseMeasurements, HisenseRoomGuide, HisenseUltraDetails } from './HisenseUltraDetails';
import { isHisenseUltra } from '../data/hisense-ultra';
import { IphoneUltraDetails } from './IphoneUltraDetails';
import { isBurgundyUltra } from '../data/iphone-ultra';
import { SamsungUltraDetails, SamsungUltraIcon } from './SamsungUltraDetails';
import { SamsungMeasurements } from './SamsungMeasurements';
import { samsungDimensions, samsungSize, samsungU8000h } from '../data/samsung-u8000h';
import { EnhancedDescription } from "./EnhancedDescription";
import * as React from 'react';
import { ActionButton, BrandCheckbox, useCardEvents } from './NativeEvents';
import { selectProducts } from '../integration/shop-actions';
import type { CatalogFlowStore } from '../integration/catalog-flow-model';
import { commercialMoney, isCommercial } from '../data/commercial/contract';
import type { Product } from '../data/contracts';
import { productPath, storeOrigin } from '../integration/product-links';
const noopSubscribe = (_fn: () => void) => () => {};
const noSnapshot = () => undefined;
export interface HomeProduct {
  id: string;
  name: string;
  mobileName?: string;
  img: string;
  price: string;
  cat: string;
  brand?: string;
  available?: boolean;
  commercial?: boolean;
}
export interface Category {
  name: string;
  image: string;
  label: string;
}
export const money = (n: number) => 'RD$ ' + new Intl.NumberFormat('en-US').format(n);
export const samsungPrice = (p: Product) => isCommercial(p) ? 'RD$' + new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(p.priceMinor / 100) : money(p.price);
const priceOf = (p: Product) => (isCommercial(p) ? commercialMoney(p.priceMinor) : money(p.price));
export function Icon({
  name,
  size = 'small',
  hidden = true,
}: {
  name: string;
  size?: string;
  hidden?: boolean;
}) {
  return (
    <svg className={'icon ' + size} aria-hidden={hidden ? true : undefined}>
      <use href={'#' + name} />
    </svg>
  );
}
// Keep each original cover and apply only presentation-specific framing.
// The full-screen gallery deliberately bypasses these rules.
type CoverFraming = { image: string; catalog: number; featured: number; mobileFeatured: number; detail: number };
const cardCoverFraming: ReadonlyMap<string, CoverFraming> = new Map([
  ['481663ec-27d7-4bcf-b374-180b463ca8f5', {
    catalog: 2.4, featured: 2.65, mobileFeatured: 2.1, detail: 2.45,
    image: '/api/catalog/v1/media/02da9c8a-0cef-5193-4660-e7ad7eb305c7',
  }],
  ['ea906094-1f0a-43f8-9ca0-f1c9eedc68b9', {
    catalog: 1.5, featured: 2.55, mobileFeatured: 1.72, detail: 1.55,
    image: '/api/catalog/v1/media/f372e4de-ea91-9f69-df3d-e3ea10ed70f8',
  }],
]);
export function coverFraming(id: string, src: string) {
  const framing = cardCoverFraming.get(id);
  return framing?.image === src ? framing : undefined;
}
function HomeCard({
  p,
  favorites,
  mobile,
}: {
  p: HomeProduct;
  favorites: string[];
  mobile: boolean;
}) {
  const events = useCardEvents({ type: 'product', id: p.id });
  const title = cardName(p.name);
  const available = p.available === true;
  const meta = <div className="home-card-meta">
    <span className="home-card-brand">{p.brand || p.cat}</span>
    <span className="home-card-stock" data-available={available}>{available ? 'Disponible' : 'Agotado'}</span>
  </div>;
  const add = <ActionButton
    type="button" action={{ type: 'card-add', id: p.id }} className="home-card-add" disabled={!available}
    aria-label={available ? 'Agregar al carrito: ' + title : title + ': agotado'}
  >{available ? 'Agregar al carrito' : 'Agotado'}</ActionButton>;
  const framing = coverFraming(p.id, p.img);
  const scale = mobile ? framing?.mobileFeatured : framing?.featured;
  const photoStyle = scale ? {
    transform: 'scale(' + scale + ')',
    transformOrigin: 'center',
    ...(mobile ? { clipPath: 'inset(' + ((1 - 1 / scale) * 50) + '%)', transition: 'none' } : {}),
  } : undefined;
  const heart = (
    <ActionButton
      action={{ type: 'favorite', id: p.id }}
      className="heart"
      aria-label={'Añadir ' + p.name + ' a favoritos'}
      aria-pressed={favorites.includes(p.id)}
      data-fav={p.id}
    >
      <Icon name="heart" hidden={false} />
    </ActionButton>
  );
  const price = <div className="price">{p.price}</div>;
  const cardProps = {
    ...events,
    tabIndex: 0,
    role: 'link' as const,
    'aria-label': 'Ver detalle de ' + title,
    'data-card': p.id,
  };
  return mobile ? (
    <article className="mobile-product" {...cardProps}>
      {heart}
      <img src={p.img} alt={title} style={photoStyle} />
      <div className="info">
        {meta}
        <div className="name">{cardName(p.mobileName || p.name)}</div>
        {price}
        {add}
      </div>
    </article>
  ) : (
    <article className="product" {...cardProps}>
      <div className="image" style={scale ? { overflow: 'hidden' } : undefined}>
        <img src={p.img} alt={title} style={photoStyle} />
        {heart}
      </div>
      <div className="product-body">
        {meta}
        <h3>{title}</h3>
        {price}
        {add}
      </div>
    </article>
  );
}

const homeCardStyles = `
:is(.product,.mobile-product) .home-card-meta{display:flex;justify-content:space-between;align-items:center;gap:4px;font-size:10px;font-weight:750;line-height:1.2}
:is(.product,.mobile-product) .home-card-brand{color:#075a98;min-width:0;overflow-wrap:anywhere}
:is(.product,.mobile-product) .home-card-stock{color:#116a51;white-space:nowrap}
:is(.product,.mobile-product) .home-card-stock[data-available=false]{color:#8b5d12}
:is(.product,.mobile-product) .home-card-add{width:100%;min-height:44px;margin-top:4px;padding:6px 4px;border:1px solid transparent;border-radius:9px;background:#075fac;color:#fff;font-size:11px;font-weight:750;text-align:center;line-height:1.2;cursor:pointer}
:is(.product,.mobile-product) .home-card-add:focus-visible{outline:2px solid #0078b7;outline-offset:2px}
:is(.product,.mobile-product) .home-card-add:not(:disabled):hover{background:#074d87}
:is(.product,.mobile-product) .home-card-add:disabled{color:#55718b;background:#edf2f7;cursor:default}
`;

export function HomeCards({
  items,
  favorites,
  mobile,
}: {
  items: HomeProduct[];
  favorites: string[];
  mobile: boolean;
}) {
  return items.length ? (
    <><style>{homeCardStyles}</style>{items.map((p) => <HomeCard key={p.id} p={p} favorites={favorites} mobile={mobile} />)}</>
  ) : (
    <p style={{ fontSize: mobile ? 11 : 12, color: '#526b82', padding: mobile ? undefined : 10 }}>
      Aún no hay productos destacados.
    </p>
  );
}
// Keep condition in source data and preserve informative labels like “Nuevo y sellado” and “Usado A+”.
export function cardName(name: string) {
  return name.split(/\s*·\s*/).filter((part) => !/^nuevo$/i.test(part.trim())).join(' · ') || name;
}
const catalogCardStyles = `
/* The controls get their own row. Cropping and zoom stay inside the picture below it. */
.catalog-product[data-shop-card-v2] .card-media { display:flex; flex-direction:column; min-width:0 }
.catalog-product[data-shop-card-v2] .card-top {
  display:flex; align-items:center; justify-content:space-between; gap:4px;
  min-height:48px; padding:2px 5px 2px 12px; background:#fff;
}
.catalog-product[data-shop-card-v2] .card-top .favorite {
  position:static; flex:0 0 44px; width:44px; height:44px; margin-left:auto;
}
.catalog-product[data-shop-card-v2] .card-top .product-status {
  position:static; min-width:0; max-width:none; line-height:1.25;
}
.catalog-product[data-shop-card-v2] .card-media .photo { height:136px; padding:0 }
.catalog-product[data-shop-card-v2] .card-media .photo img { inset:4px 12px 12px; height:calc(100% - 16px) }
.catalog-product-grid.list .catalog-product[data-shop-card-v2] .card-media { border-right:1px solid #f0f3f7 }
.catalog-product-grid.list .catalog-product[data-shop-card-v2] .card-media .photo {
  flex:1; height:auto; min-height:132px; border-right:0;
}
@media(max-width:1090px){.desk .catalog-product[data-shop-card-v2] .card-media .photo{height:114px}}
.pdp-related .catalog-product[data-shop-card-v2] .card-media .photo { height:100px }
.phone .catalog-product[data-shop-card-v2] .card-top { padding-inline:7px 1px }
.phone .catalog-product[data-shop-card-v2] .card-media .photo { height:88px }
.phone .catalog-product[data-shop-card-v2] .card-media .photo img {
  inset:2px 8px 8px; width:calc(100% - 16px); height:calc(100% - 10px);
}
.phone .pdp-related .catalog-product[data-shop-card-v2] .card-media .photo { height:68px }
.catalog-product[data-shop-card-v2] .details { gap:8px; padding-bottom:14px }
.catalog-product[data-shop-card-v2] .card-meta { display:flex; align-items:center; justify-content:space-between; gap:4px 8px; min-height:18px }
.catalog-product[data-shop-card-v2] .product-type { color:#075a98; font-weight:750; min-width:0; overflow-wrap:anywhere }
.catalog-product[data-shop-card-v2] .availability { flex:none; white-space:nowrap; font-weight:650 }
.catalog-product[data-shop-card-v2] h4 { min-height:2.6em }
.catalog-product[data-shop-card-v2] .price { padding-top:4px }
.catalog-product[data-shop-card-v2] .card-add {
  display:flex; align-items:center; justify-content:center; gap:7px; min-height:44px;
  margin-top:3px; padding:7px 6px; width:100%; color:#fff; background:#075fac;
  border:1px solid transparent; border-radius:10px; font-size:12px; font-weight:720;
  text-align:center; line-height:1.15; cursor:pointer
}
.catalog-product[data-shop-card-v2] .card-add:not(:disabled):hover { background:#074d87 }
.catalog-product[data-shop-card-v2] .card-add:focus-visible { outline:2px solid #0078b7; outline-offset:2px }
.catalog-product[data-shop-card-v2] .card-add:disabled { color:#55718b; background:#edf2f7; cursor:default }
.catalog-product[data-shop-card-v2] .card-add .icon { width:14px; height:14px; flex:none }
.phone .catalog-product[data-shop-card-v2] .details { gap:7px; padding-bottom:11px }
.phone .catalog-product[data-shop-card-v2] .card-add { font-size:11px; gap:4px }
@media(max-width:360px){.phone .catalog-product[data-shop-card-v2] .card-add .icon{display:none}}
`;
export function ProductCard({
  p,
  favorite,
  frameCatalogCover = false,
}: {
  p: Product;
  favorite: boolean;
  frameCatalogCover?: boolean;
}) {
  const events = useCardEvents({ type: 'product', id: p.id });
  const scale = frameCatalogCover ? coverFraming(p.id, p.img)?.catalog : undefined;
  const title = cardName(p.name);
  return (
    <article
      {...events}
      className="catalog-product"
      data-card-product={p.id}
      data-shop-card-v2=""
      tabIndex={0}
      role="link"
      aria-label={'Ver detalle de ' + title}
    >
      <div className="card-media">
        <div className="card-top">
          {p.tag && !/^nuevo$/i.test(p.tag.trim()) ? <span className="product-status">{p.tag}</span> : null}
          <ActionButton
            action={{ type: 'favorite', id: p.id }}
            type="button"
            data-favorite={p.id}
            aria-label={(favorite ? 'Quitar de' : 'Agregar a') + ' favoritos ' + title}
            aria-pressed={favorite}
            className="favorite"
          >
            <Icon name="heart" />
          </ActionButton>
        </div>
        <div className="photo">
          <img src={p.img} alt={title} loading="lazy" style={scale ? { scale } : undefined} />
        </div>
      </div>
      <div className="details">
        <div className="card-meta">
          <span className="product-type">{p.brand || p.cat}</span>
          <span className={'availability ' + (p.available ? '' : 'ask')}>
            <span className="dot" aria-hidden="true" />
            {p.available ? 'Disponible' : 'Agotado'}
          </span>
        </div>
        <h4>{title}</h4>
        <strong className="price">{priceOf(p)}</strong>
        <ActionButton
          type="button" className="card-add" disabled={!p.available}
          action={{ type: 'card-add', id: p.id }}
          aria-label={p.available ? 'Agregar al carrito: ' + title : title + ': agotado'}
        >
          {p.available ? <><Icon name="cart" />Agregar al carrito</> : 'Agotado'}
        </ActionButton>
      </div>
    </article>
  );
}
export function CatalogCards({
  items,
  favorites,
  store,
  products,
  frameCatalogCovers = false,
}: {
  items: Product[];
  favorites: string[];
  store?: CatalogFlowStore;
  products?: Product[];
  frameCatalogCovers?: boolean;
}) {
  const snapshot = React.useSyncExternalStore(
    store?.subscribe ?? noopSubscribe,
    store?.getSnapshot ?? noSnapshot,
  );
  const visible = snapshot && products ? selectProducts(products, snapshot.state) : items;
  return <>
    <style>{catalogCardStyles}</style>
    {visible.map((p) => (
    <ProductCard
      key={p.id}
      p={p}
      favorite={favorites.includes(p.id)}
      frameCatalogCover={frameCatalogCovers}
    />
    ))}
  </>;
}
export function BrandFilters({
  brands,
  selected,
  store,
  draft = false,
}: {
  brands: string[];
  selected: readonly string[];
  store?: CatalogFlowStore;
  draft?: boolean;
}) {
  const snapshot = React.useSyncExternalStore(
    store?.subscribe ?? noopSubscribe,
    store?.getSnapshot ?? noSnapshot,
  );
  selected = (draft ? snapshot?.flow.draft?.brands : snapshot?.state.brands) ?? selected;
  return brands.map((b) => (
    <label key={b}>
      <BrandCheckbox brand={b} checked={selected.includes(b)} />
      <span>{b}</span>
    </label>
  ));
}
export function Categories({
  cards,
  items,
  kind,
  selected,
}: {
  cards: Category[];
  items: Product[];
  kind: 'desktop' | 'mobile' | 'filter' | 'sheet';
  selected?: string;
}) {
  return kind === 'desktop' || kind === 'mobile'
    ? cards.map((c) => (
        <ActionButton
          action={{ type: 'category', category: c.name }}
          key={c.name}
          type="button"
          className={
            (kind === 'desktop' ? 'catalog-cat' : 'mobile-cat') +
            (selected === c.name ? ' selected' : '')
          }
          data-cat={c.name}
          aria-pressed={selected === c.name}
        >
          <span className={kind === 'desktop' ? 'thumb' : 'category-photo'}>
            <img
              src={c.image}
              alt={kind === 'desktop' ? 'Imagen representativa de la categoría ' + c.label : ''}
              loading={kind === 'desktop' ? 'lazy' : undefined}
            />
          </span>
          <span className={kind === 'desktop' ? 'label' : undefined}>{c.label}</span>
        </ActionButton>
      ))
    : ['Todos', ...cards.map((c) => c.name)].map((c) =>
        kind === 'filter' ? (
          <ActionButton
            action={{ type: 'category', category: c }}
            key={c}
            type="button"
            className={'filter-cat' + (selected === c ? ' selected' : '')}
            data-cat={c}
            aria-pressed={selected === c}
          >
            <span>{c}</span>
            <span className="filter-cat-meta">
              {c === 'Todos' ? items.length : items.filter((p) => p.cat === c).length}
              <Icon name="chevron-right" />
            </span>
          </ActionButton>
        ) : (
          <ActionButton
            action={{ type: 'category', category: c }}
            key={c}
            type="button"
            className={selected === c ? 'selected' : undefined}
            data-cat={c}
            aria-pressed={selected === c}
          >
            {c}
          </ActionButton>
        ),
      );
}
export function FilterChips({ active }: { active: [string, string][] }) {
  return [
    ...active.map(([label, key]) => (
      <ActionButton
        action={{ type: 'filter-remove', key }}
        key={key}
        data-remove={key}
        aria-label={'Quitar filtro ' + label}
      >
        {label} <Icon name="close" />
      </ActionButton>
    )),
    active.length ? (
      <ActionButton
        action={{ type: 'filter-reset' }}
        key="clear"
        className="clear-all"
        data-reset=""
      >
        Limpiar todo
      </ActionButton>
    ) : null,
  ];
}
export function Detail({
  p,
  related,
  images,
  view,
  qty,
  favorites,
  onGallery,
  onQuantity,
  store,
  desktop = false,
  variants = [],
  allProducts = [],
}: {
  p: Product;
  related: Product[];
  variants?: Product[];
  allProducts?: Product[];
  images: string[];
  view: number;
  qty: number;
  favorites: string[];
  onGallery?: (index: number, source: HTMLElement) => void;
  onQuantity?: (delta: number, source: HTMLElement) => void;
  store?: CatalogFlowStore;
  desktop?: boolean;
}) {
  const snapshot = React.useSyncExternalStore(
    store?.subscribe ?? noopSubscribe,
    store?.getSnapshot ?? noSnapshot,
  );
  if (snapshot?.flow.currentProduct?.id === p.id) {
    view = snapshot.flow.galleryView;
    qty = snapshot.flow.qty;
  }
  const [measurements, showMeasurements] = React.useState(false);
  const measurementSlot = React.useRef<HTMLDivElement>(null);
  const tvSize = p.productId === samsungU8000h ? samsungSize(p.variantName || p.name) : null;
  const iphoneUltra = isBurgundyUltra(p);
  const hisenseUltra = isHisenseUltra(p);
  const ultra = tvSize || iphoneUltra || hisenseUltra;
  const tvVariants = tvSize ? variants.flatMap(v => {
    const size = samsungSize(v.variantName || v.name);
    return size ? [{ v, size }] : [];
  }).sort((a,b) => a.size - b.size) : [];
  const openMeasurements = () => {
    showMeasurements(true);
    requestAnimationFrame(() => measurementSlot.current?.scrollIntoView({block:'nearest', behavior:'instant'}));
  };
  const fav = favorites.includes(p.id);
  const coverScale = coverFraming(p.id, images[view])?.detail;
  const compactBurgundy = desktop && p.productId === '98b211d2-5489-4a5d-a229-9d8013ca3dc6'
    && p.variantId === 'ea906094-1f0a-43f8-9ca0-f1c9eedc68b9'
    && /256 GB\s*·\s*Burgundy/i.test(p.variantName ?? '');
  const warranty = p.warrantyMonths && p.warrantyMonths > 0 ? p.warrantyMonths : null;
  const purchaseFacts = compactBurgundy ? [
    /nuevo y sellado/i.test(p.variantName ?? '') ? 'Nuevo y sellado' : null,
    /sin restricción(?: de)? SIM/i.test(p.variantName ?? '') ? 'Liberado' : null,
    warranty ? warranty + (warranty === 1 ? ' mes de garantía' : ' meses de garantía') : null,
  ].filter(Boolean).join(' · ') : '';
  return [
    <ActionButton action={{ type: 'detail-back' }} key="back" className="pdp-back" data-pdp-back="">
      <Icon name="chevron-right" /> Volver al catálogo
    </ActionButton>,
    <div key="path" className="pdp-path">
      Tienda <Icon name="chevron-right" /> {p.cat} <Icon name="chevron-right" /> Detalle
    </div>,
    <div key="grid" className={ultra ? "pdp-grid tv-pdp-grid" : "pdp-grid"}>
      <div className="pdp-gallery" ref={measurementSlot}>
        {measurements && tvSize ? <SamsungMeasurements size={tvSize} /> : measurements && hisenseUltra ? <HisenseMeasurements /> : <ActionButton
          action={{ type: 'detail-zoom' }}
          className="pdp-photo"
          data-pdp-zoom=""
          aria-label="Ver imagen a pantalla completa"
        >
          <img src={images[view]} alt={p.name + ' — fotografía'} style={iphoneUltra ? { scale: view === 2 ? 1 : 1.23 } : coverScale ? { scale: coverScale } : undefined} />
          <span className="pdp-zoom-label">
            <Icon name="search" /> Ampliar
          </span>
        </ActionButton>}
        <div className="pdp-gallery-controls" role="group" aria-label="Fotografías del producto">
          {images.map((src, i) => (
            <button
              key={i}
              className="pdp-thumb"
              data-gallery={i}
              onClick={(e) => {
                e.stopPropagation();
                showMeasurements(false);
                onGallery?.(i, e.currentTarget);
              }}
              aria-pressed={!measurements && view === i}
              aria-label={'Ver imagen ' + (i + 1)}
            >
              <img src={src} alt="" />
            </button>
          ))}
          {(tvSize || hisenseUltra) && <button type="button" className="tv-measure-tab" aria-pressed={measurements} onClick={() => showMeasurements(m => !m)}><SamsungUltraIcon name="ruler" /> Medidas</button>}
          <span className="pdp-gallery-note">
            {images.length} {images.length === 1 ? 'foto' : 'fotos'}
          </span>
        </div>
      </div>
      <div className="pdp-info">
        {tvSize ? <>
          <div className="tv-identity">
            <img src="/brand/samsung.png" alt="Samsung" />
            <span>U8000H · 2026</span>
            <span role="status" className={'pdp-stock ' + (p.available ? '' : 'no')}><i />{p.available ? 'Disponible' : 'Agotado'}</span>
          </div>
          <h2 className="pdp-title" tabIndex={-1}>Smart TV Crystal UHD 4K</h2>
          <p className="tv-facts">{warranty && <><SamsungUltraIcon name="shield" />{warranty + (warranty === 1 ? ' mes de garantía' : ' meses de garantía')}</>}
            {/\bnuevo\b/i.test(p.variantName ?? '') && <>{warranty && <i aria-hidden="true" />}Nuevo</>}</p>
          <div className="tv-choice" role="group" aria-label="Elige el tamaño">
            <div className="tv-choice-head"><h3>Elige el tamaño</h3><button type="button" onClick={openMeasurements}><SamsungUltraIcon name="ruler" /> Medidas</button></div>
            <div className="tv-choices">{tvVariants.map(({v, size}) => <ActionButton key={v.id} action={{type:'detail-variant', id:v.id}}
              data-variant={v.id} aria-pressed={p.id === v.id}>
              {p.id === v.id && <span aria-hidden="true" className="tv-mark"><SamsungUltraIcon name="check" /></span>}
              <strong>{size}″</strong><span>{samsungPrice(v)}</span>{!v.available && <span>Agotado</span>}
            </ActionButton>)}</div>
            <button type="button" className="tv-metric-link" onClick={openMeasurements}><SamsungUltraIcon name="width" />{[samsungDimensions[tvSize].width, samsungDimensions[tvSize].standHeight].map(n => (n / 10).toLocaleString('es-DO', { maximumFractionDigits: 1 }) + ' cm').join(' de ancho · ')} de alto con base <SamsungUltraIcon name="arrow" /></button>
          </div>
          <div className="tv-buy">
            <div aria-live="polite"><div className="pdp-price">{samsungPrice(p)}</div><p className="pdp-tax">ITBIS incluido</p></div>
            <div className="pdp-actions"><ActionButton action={{type:'detail-add'}} className="pdp-add" data-pdp-add="" disabled={!p.available}>
              <SamsungUltraIcon name="add" /> {p.available ? 'Añadir al carrito' : 'Agotado'}
            </ActionButton></div>
          </div>
          <details className="tv-delivery"><summary><SamsungUltraIcon name="truck" /><span><b>Entrega y pago</b><small>Entrega gratis en Santo Domingo</small></span><SamsungUltraIcon name="arrow" /></summary>
            <p>Puedes pagar por transferencia o en efectivo contra entrega. También puedes coordinar un retiro. Para entregas fuera de Santo Domingo, confirmamos el costo y la opción de envío antes de facturar.</p>
          </details>
        </> : iphoneUltra ? <>
          <div className="tv-identity iphone-identity">
            <img src="/brand/apple-wordmark.png" alt="Apple" />
            <span role="status" className={'pdp-stock ' + (p.available ? '' : 'no')}><i />{p.available ? 'Disponible' : 'Agotado'}</span>
          </div>
          <h2 className="pdp-title" tabIndex={-1}>iPhone 18 Pro Max</h2>
          <p className="tv-facts">{warranty && <><SamsungUltraIcon name="shield" />{warranty + (warranty === 1 ? ' mes de garantía' : ' meses de garantía')}<i aria-hidden="true" /></>}Nuevo y sellado</p>
          <div className="tv-choice iphone-config" role="group" aria-label="Configuración">
            <div className="tv-choice-head"><h3>Configuración</h3></div>
            <div className="iphone-option-grid">
              <div className="iphone-option"><small>Color</small><strong><i aria-hidden="true" /> Burgundy</strong></div>
              <div className="iphone-option"><small>Capacidad</small><strong>256 GB</strong></div>
            </div>
            <p className="iphone-sim"><SamsungUltraIcon name="check" /> Sin restricción de SIM</p>
          </div>
          <div className="tv-buy">
            <div aria-live="polite"><div className="pdp-price">{samsungPrice(p)}</div><p className="pdp-tax">ITBIS incluido</p></div>
            <div className="pdp-actions"><ActionButton action={{type:'detail-add'}} className="pdp-add" data-pdp-add="" disabled={!p.available}>
              <SamsungUltraIcon name="add" /> {p.available ? 'Añadir al carrito' : 'Agotado'}
            </ActionButton></div>
          </div>
          <details className="tv-delivery"><summary><SamsungUltraIcon name="truck" /><span><b>Entrega y pago</b><small>Entrega gratis en Santo Domingo</small></span><SamsungUltraIcon name="arrow" /></summary>
            <p>Puedes pagar por transferencia o en efectivo contra entrega. También puedes coordinar un retiro. Para entregas fuera de Santo Domingo, confirmamos el costo y la opción de envío antes de facturar.</p>
          </details>
        </> : hisenseUltra ? <>
          <div className="tv-identity">
            <img src="/brand/hisense.png" alt="Hisense" />
            <span>AC122CE</span>
            <span role="status" className={'pdp-stock ' + (p.available ? '' : 'no')}><i />{p.available ? 'Disponible' : 'Agotado'}</span>
          </div>
          <h2 className="pdp-title" tabIndex={-1}>Aire acondicionado mini split de 12,000 BTU/h</h2>
          {warranty && <p className="tv-facts"><SamsungUltraIcon name="shield" />{warranty + (warranty === 1 ? ' mes de garantía' : ' meses de garantía')}</p>}
          <div className="hisense-spec-strip"><span>Solo frío</span><span>220 V / 60 Hz</span></div>
          <div className="pdp-quantity hisense-quantity">
            <span>Cantidad</span>
            <div className="pdp-stepper">
              <button type="button" data-qty="-1" aria-label="Reducir cantidad" disabled={qty <= 1 || !p.available}
                onClick={e => { e.stopPropagation(); onQuantity?.(-1, e.currentTarget); }}>−</button>
              <output aria-live="polite">{qty}</output>
              <button type="button" data-qty="1" aria-label="Aumentar cantidad" disabled={qty >= (p.maxQuantity ?? 9) || !p.available}
                onClick={e => { e.stopPropagation(); onQuantity?.(1, e.currentTarget); }}>+</button>
            </div>
          </div>
          <div className="tv-buy">
            <div aria-live="polite"><div className="pdp-price">{samsungPrice(p)}</div><p className="pdp-tax">ITBIS incluido</p></div>
            <div className="pdp-actions"><ActionButton action={{type:'detail-add'}} className="pdp-add" data-pdp-add="" disabled={!p.available}>
              <SamsungUltraIcon name="add" /> {p.available ? 'Añadir al carrito' : 'Agotado'}
            </ActionButton></div>
          </div>
          <details className="tv-delivery"><summary><SamsungUltraIcon name="truck" /><span><b>Entrega y pago</b><small>Entrega gratis en Santo Domingo</small></span><SamsungUltraIcon name="arrow" /></summary>
            <p>Puedes pagar por transferencia o en efectivo contra entrega. También puedes coordinar un retiro. Fuera de Santo Domingo, confirmamos el costo de envío antes de facturar.</p>
          </details>
          <HisenseRoomGuide />
        </> : <>
        <span className="pdp-brand">{p.brand}</span>
        <h2 className={compactBurgundy ? 'pdp-title pdp-buy-title' : 'pdp-title'} tabIndex={-1}>
          {compactBurgundy ? 'iPhone 18 Pro Max' : p.name}
        </h2>
        {compactBurgundy && <p className="pdp-buy-identity">256 GB · Borgoña</p>}
        <div className="pdp-meta">
          <span className={'pdp-stock ' + (p.available ? '' : 'no')}>
            <i />
            {p.available ? 'Disponible' : 'Agotado'}
          </span>
          {!compactBurgundy && <><span>·</span><span>{p.variantName}</span></>}
        </div>
        <div className="pdp-price">{priceOf(p)}</div>
        <p className={purchaseFacts ? 'pdp-tax pdp-buy-tax' : 'pdp-tax'}>Precio en RD$ · ITBIS incluido</p>
        {purchaseFacts && <p className="pdp-buy-facts">{purchaseFacts}</p>}
        {isCommercial(p) && <p className="pdp-tax">Entrega gratis en Santo Domingo · Transferencia o efectivo contra entrega</p>}
        {variants.length > 1 ? (
          <div className="pdp-quantity" role="group" aria-label="Variantes">
            <span>Variante</span>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {variants.map((v) => (
                <ActionButton
                  key={v.id}
                  action={{ type: 'product', id: v.id }}
                  data-variant={v.id}
                  aria-pressed={v.id === p.id}
                  className="pdp-secondary"
                  style={{ fontWeight: v.id === p.id ? 700 : 400 }}
                >
                  {v.variantName}
                  {v.available ? '' : ' · Agotado'}
                </ActionButton>
              ))}
            </div>
          </div>
        ) : null}
        </>}
        {!ultra && <><hr className="pdp-divider" />
        <div className="pdp-quantity">
          <span>Cantidad</span>
          <div className="pdp-stepper">
            <button
              data-qty="-1"
              onClick={
                onQuantity
                  ? (e) => {
                      e.stopPropagation();
                      onQuantity(-1, e.currentTarget);
                    }
                  : undefined
              }
              aria-label="Reducir cantidad"
              disabled={qty === 1 || !p.available}
            >
              −
            </button>
            <output aria-live="polite">{qty}</output>
            <button
              data-qty="1"
              onClick={
                onQuantity
                  ? (e) => {
                      e.stopPropagation();
                      onQuantity(1, e.currentTarget);
                    }
                  : undefined
              }
              aria-label="Aumentar cantidad"
              disabled={qty >= (p.maxQuantity ?? 9) || !p.available}
            >
              +
            </button>
          </div>
        </div>
        <div className="pdp-actions">
          <ActionButton
            action={{ type: 'detail-add' }}
            className="pdp-add"
            data-pdp-add=""
            disabled={!p.available}
          >
            <Icon name="cart" /> Añadir al carrito
          </ActionButton>
          <ActionButton
            action={{ type: 'detail-save' }}
            className="pdp-save"
            data-pdp-save=""
            aria-pressed={fav}
            aria-label={fav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
          >
            <Icon name="heart" size="large" />
          </ActionButton>
        </div>
        <ProductSharing p={p} variants={allProducts} /></>}
      </div>
    </div>,
    <div key="lower" className={ultra ? "pdp-lower tv-pdp-lower" : "pdp-lower"}>
      {tvSize ? <SamsungUltraDetails size={tvSize} warranty={warranty} /> : iphoneUltra ? <IphoneUltraDetails warranty={warranty} /> : hisenseUltra ? <HisenseUltraDetails warranty={warranty} onMeasures={openMeasurements} /> : <>
      <h3>Conoce el producto</h3>
      <details open>
        <summary>
          Descripción <Icon name="chevron-right" />
        </summary>
        <EnhancedDescription key={p.id} product={p} />
      </details>
      <details>
        <summary>
          Especificaciones <Icon name="chevron-right" />
        </summary>
        <dl>
          <div>
            <dt>Categoría</dt>
            <dd>{p.cat}</dd>
          </div>
          <div>
            <dt>Características</dt>
            <dd>{p.spec}</dd>
          </div>
          <div>
            <dt>Marca y modelo</dt>
            <dd>
              {p.brand} · {p.model ?? 'modelo por integrar'}
            </dd>
          </div>
        </dl>
      </details>
      <details>
        <summary>
          Garantía <Icon name="chevron-right" />
        </summary>
        <p>
          {p.warrantyMonths
            ? p.warrantyMonths + ' meses'
            : 'Consulta las condiciones de garantía de este producto.'}
        </p>
      </details>
      </>}
      {related.length ? <h3 style={{ marginTop: 24 }}>También te puede interesar</h3> : null}
      {related.length ? (
        <div className="pdp-related">
          <CatalogCards items={related} favorites={favorites} />
        </div>
      ) : null}
    </div>,
  ];
}

function ProductSharing({ p, variants }: { p: Product; variants: Product[] }) {
  const [message, setMessage] = React.useState('');
  const path = productPath(p, variants);
  if (!path) return null;
  const url = storeOrigin + path;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setMessage('Enlace copiado');
    } catch {
      setMessage('No se pudo copiar automáticamente.');
      window.prompt('Copia el enlace del producto:', url);
    }
  };
  const share = async () => {
    if (!navigator.share) return copy();
    try {
      await navigator.share({ title: p.brand + ' ' + p.name, text: priceOf(p), url });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) await copy();
    }
  };
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 10 }}>
      <button type="button" className="pdp-secondary" onClick={copy} style={{ minHeight: 40, cursor: 'pointer', padding: '8px 12px', border: '1px solid #cedce9', borderRadius: 10, background: 'transparent', color: 'inherit' }}>Copiar enlace</button>
      <button type="button" className="pdp-secondary" onClick={share} style={{ minHeight: 40, cursor: 'pointer', padding: '8px 12px', border: '1px solid #cedce9', borderRadius: 10, background: 'transparent', color: 'inherit' }}>Compartir</button>
      <span role="status" style={{ fontSize: 12 }}>{message}</span>
    </div>
  );
}
