import {
  ChevronLeft, ChevronRight, CircleCheck, Heart, Minus, MoveHorizontal, Plus,
  Ruler, ShieldCheck, ShoppingCart, Store, Truck, Wallet,
} from 'lucide-react';
import { ProductGallery } from './ProductGallery';
import { FeatureBanner, productFeatures } from './ProductFeatures';
import { productDetailStyles } from './productDetailStyles';
import { ScreenTV, crystalFront } from './ScreenTV';
import { astraCardStyles } from './astraCardStyles';
import { productPaymentTerms } from './orderFulfillment';
import { cardImage, catalogImage } from '../integration/catalog-image';
import { DeferredImage } from './DeferredImage';
import { HisenseMeasurements, HisenseRoomGuide, HisenseUltraDetails } from './HisenseUltraDetails';
import { isHisenseUltra } from '../data/hisense-ultra';
import { IphoneUltraDetails } from './IphoneUltraDetails';
import { isBurgundyUltra } from '../data/iphone-ultra';
import { SamsungUltraDetails, SamsungUltraIcon } from './SamsungUltraDetails';
import { SamsungMeasurements } from './SamsungMeasurements';
import { samsungDimensions, samsungSize, samsungU8000h } from '../data/samsung-u8000h';
import { EnhancedDescription } from './EnhancedDescription';
import { oledMeasurements } from '../data/samsung-oled';
import { productFacts, purchaseName } from '../data/product-facts';
import { applianceMeasurements } from '../data/appliance-measurements';
import * as React from 'react';
import { ActionButton, BrandCheckbox, NativeEvents, useCardEvents } from './NativeEvents';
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
export const money = (n: number) => commercialMoney(Math.round(n * 100));
export const priceOf = (p: Product) => isCommercial(p) ? commercialMoney(p.priceMinor) : money(p.price);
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
// Keep informative published conditions like “Nuevo y sellado” and “Usado A+”.
export function cardName(name: string) {
  return name.split(/\s*·\s*/).filter((part) => !/^nuevo$/i.test(part.trim())).join(' · ') || name;
}

function cardFacts(p: Product, featured: boolean) {
  const facts = productFacts(p);
  const size = p.productId === samsungU8000h ? samsungSize(p.variantName || p.name) : null;
  let title = facts.title;
  let detail = facts.configuration;
  if (size) {
    title = featured ? 'Smart TV 4K de ' + size + '″' : 'Smart TV Crystal UHD 4K';
    detail = facts.title;
  } else if (p.brand === 'Samsung' && p.model === 'S90FD') {
    title = 'Smart TV OLED 4K';
    detail = facts.title;
  } else if (featured && p.cat === 'Aires' && /^\d[\d,]* BTU$/i.test(detail)) {
    title = 'Aire de ' + detail;
  }
  const tags = [
    !featured && detail,
    !featured && facts.model !== title && facts.model,
    (p.cat === 'Celulares' || !featured) && facts.condition,
    p.tag && !/^(nuevo|destacado)$/i.test(p.tag.trim()) && p.tag,
  ];
  return { title, detail: [...new Set(tags.filter(Boolean))].join(' · '), warranty: facts.warranty };
}

type CardProps = {
  p: Product | HomeProduct;
  product?: Product;
  favorite: boolean;
  price: string;
  featured?: boolean;
  scale?: number;
  catalog?: readonly Product[];
};
function StoreCard({ p, product, favorite, price, featured, scale, catalog }: CardProps) {
  const dispatch = React.useContext(NativeEvents);
  const href = product && productPath(product, catalog);
  const events = useCardEvents({ type: 'product', id: p.id });
  const label = cardName(purchaseName(p.name, product?.variantName));
  const facts = product && cardFacts(product, !!featured);
  const available = p.available === true;
  const tv = p.img === crystalFront;
  const air = p.img === '/api/catalog/v1/media/c041c207-2b21-f3a9-08f0-16164f5e3a74';
  const photo = <DeferredImage {...cardImage(p.img, scale)} alt={label} style={scale ? { scale } : undefined} />;
  const openProduct = (event: React.SyntheticEvent<HTMLElement>) => {
    if (!dispatch) return;
    event.preventDefault();
    event.stopPropagation();
    dispatch({ type: 'product', id: p.id }, event.currentTarget);
  };
  return (
    <article
      {...events}
      className="astra-card"
      data-card={featured ? p.id : undefined}
      data-card-product={featured ? undefined : p.id}
      tabIndex={-1}
      aria-label={'Ver detalle de ' + label}
    >
      <div className="ac-content">
        <div className="ac-photo" data-air={air || undefined} data-framed={scale && coverFraming(p.id, p.img)?.crop}>
          {tv ? <ScreenTV>{photo}</ScreenTV> : photo}
        </div>
        <div className="ac-info">
          <span className="ac-brand">{p.brand || p.cat}</span>
          <h3 className="ac-title">
            <a
              href={href || undefined}
              tabIndex={0}
              role="link"
              aria-label={'Ver detalle de ' + label}
              onClick={event => {
                if (!event.altKey && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.button)
                  openProduct(event);
              }}
              onKeyDown={event => {
                if (event.key === ' ' || (!href && event.key === 'Enter')) openProduct(event);
              }}
            >{facts?.title || label}</a>
          </h3>
          {facts?.detail && <span className="ac-detail">{facts.detail}</span>}
          <div className="ac-note">
            <span className="ac-stock" data-available={available}>{available ? 'Disponible' : 'Agotado'}</span>
            {facts?.warranty && <span className="ac-warranty">· {facts.warranty}</span>}
          </div>
        </div>
      </div>
      <ActionButton
        action={{ type: 'favorite', id: p.id }}
        type="button"
        data-fav={featured ? p.id : undefined}
        data-favorite={featured ? undefined : p.id}
        aria-label={(favorite ? 'Quitar de' : 'Agregar a') + ' favoritos ' + label}
        aria-pressed={favorite}
        className="ac-favorite"
      >
        <Heart size={19} aria-hidden="true" fill={favorite ? 'currentColor' : 'none'} />
      </ActionButton>
      <div className="ac-pay">
        <strong className="price">{price}</strong>
        <ActionButton
          type="button" className={featured ? 'home-card-add ac-buy' : 'card-add ac-buy'} disabled={!available}
          action={{ type: 'card-add', id: p.id }}
          aria-label={available ? 'Agregar al carrito: ' + label : label + ': agotado'}
        >
          <Plus className="ac-plus" aria-hidden="true" size={20} strokeWidth={2.3} />
          <ShoppingCart className="ac-cart" aria-hidden="true" size={18} />
          <span>{available ? 'Agregar al carrito' : 'Agotado'}</span>
        </ActionButton>
      </div>
    </article>
  );
}

export function HomeCards({
  items,
  favorites,
  mobile,
  catalog,
}: {
  items: HomeProduct[];
  favorites: string[];
  mobile: boolean;
  catalog?: readonly Product[];
}) {
  const products = new Map(catalog?.map(p => [p.id, p]));
  if (!items.length) return <p>Aún no hay productos destacados.</p>;
  return (
    <>
      <style>{astraCardStyles}</style>
      <div className="astra-cards astra-featured">
        {items.map(p => {
          const framing = coverFraming(p.id, p.img);
          return (
            <StoreCard
              key={p.id}
              p={p}
              product={products.get(p.id)}
              catalog={catalog}
              favorite={favorites.includes(p.id)}
              price={p.price}
              featured
              scale={mobile ? framing?.mobileFeatured : framing?.featured}
            />
          );
        })}
      </div>
    </>
  );
}

export function ProductCard({
  p,
  favorite,
  frameCatalogCover = false,
  catalog,
}: {
  p: Product;
  favorite: boolean;
  frameCatalogCover?: boolean;
  catalog?: readonly Product[];
}) {
  return (
    <StoreCard
      p={p}
      product={p}
      catalog={catalog}
      price={priceOf(p)}
      favorite={favorite}
      scale={frameCatalogCover ? coverFraming(p.id, p.img)?.catalog : undefined}
    />
  );
}

export function CatalogCards({
  items,
  favorites,
  store,
  products,
  frameCatalogCovers = false,
  view = 'list',
}: {
  items: Product[];
  favorites: string[];
  store?: CatalogFlowStore;
  products?: Product[];
  frameCatalogCovers?: boolean;
  view?: 'grid' | 'list';
}) {
  const snapshot = React.useSyncExternalStore(
    store?.subscribe ?? noopSubscribe,
    store?.getSnapshot ?? noSnapshot,
  );
  const visible = snapshot && products ? selectProducts(products, snapshot.state) : items;
  return (
    <div className={'astra-cards ' + (view === 'list' ? 'astra-rows' : 'astra-grid')}>
      <style>{astraCardStyles}</style>
      {visible.map(p => (
        <ProductCard
          key={p.id}
          p={p}
          favorite={favorites.includes(p.id)}
          catalog={products || items}
          frameCatalogCover={frameCatalogCovers}
        />
      ))}
    </div>
  );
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
              src={catalogImage(c.image, 192)}
              alt={kind === 'desktop' ? 'Imagen representativa de la categoría ' + c.label : ''}
              loading="lazy"
              decoding="async"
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
const deliveryRows = [
  {
    icon: Truck, name: 'Entrega gratis en Santo Domingo', summary: 'Envío nacional por cotizar',
    text: 'Para otras localidades cotizamos el envío por WhatsApp antes de facturar.',
  },
  {
    icon: Store, name: 'Retiro coordinado', summary: '',
    text: 'Elige «Pasar a retirar» al completar tu pedido. Coordinamos el punto y el horario por WhatsApp.',
  },
  { icon: Wallet, name: 'Métodos de pago', summary: '', text: productPaymentTerms },
];

type DetailSection = 'Características' | 'Especificaciones' | 'Dimensiones' | 'Envíos y garantía';

export function Detail({
  p,
  related,
  images,
  view,
  qty,
  favorites,
  onHome,
  onGallery,
  onQuantity,
  store,
  desktop = false,
  variants = [],
  allProducts = [],
  inCart = 0,
}: {
  p: Product;
  related: Product[];
  variants?: Product[];
  allProducts?: Product[];
  images: string[];
  view: number;
  qty: number;
  favorites: string[];
  onHome?: () => void;
  onGallery?: (index: number, source: HTMLElement) => void;
  onQuantity?: (delta: number, source: HTMLElement) => void;
  store?: CatalogFlowStore;
  desktop?: boolean;
  inCart?: number;
}) {
  const snapshot = React.useSyncExternalStore(
    store?.subscribe ?? noopSubscribe,
    store?.getSnapshot ?? noSnapshot,
  );
  if (snapshot?.flow.currentProduct?.id === p.id) {
    view = snapshot.flow.galleryView;
    qty = snapshot.flow.qty;
  }
  const remaining = Math.max(0, (p.maxQuantity ?? 9) - inCart);
  const full = remaining === 0 && inCart > 0;
  const count = Math.max(1, Math.min(qty, remaining));
  const adjust = (delta: number, e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onQuantity?.(count + delta - qty, e.currentTarget);
  };
  const tvSize = p.productId === samsungU8000h ? samsungSize(p.variantName || p.name) : null;
  const iphoneUltra = isBurgundyUltra(p);
  const hisenseUltra = isHisenseUltra(p);
  const feature = tvSize ? productFeatures.tv : iphoneUltra ? productFeatures.phone : hisenseUltra ? productFeatures.ac : null;
  const tvVariants = tvSize ? variants.flatMap(v => {
    const size = samsungSize(v.variantName || v.name);
    return size ? [{ v, size }] : [];
  }).sort((a,b) => a.size - b.size) : [];
  const facts = productFacts(p);
  const measurements = oledMeasurements(p) ?? applianceMeasurements(p);
  const warranty = p.warrantyMonths && p.warrantyMonths > 0 ? p.warrantyMonths : null;
  const title = tvSize ? 'Smart TV Crystal UHD 4K' : hisenseUltra ? 'Aire acondicionado mini split de 12,000 BTU/h' : facts.title;
  const model = facts.model && facts.model !== title ? facts.model : '';
  const detailLine = [
    model.length >= 24 ? model : '',
    !tvSize && !hisenseUltra ? facts.configuration : '',
  ].filter(Boolean).join(' · ');
  const rows = [
    ['Categoría', p.cat], ['Marca', p.brand], ['Modelo', facts.model],
    ['Variante', p.variantName], ['Ancho × alto × fondo', measurements?.dimensions], ['Garantía', facts.warranty],
  ].filter((row): row is [string, string] => Boolean(row[1]?.trim()));

  const sections: DetailSection[] = ['Características', 'Especificaciones'];
  if (tvSize || hisenseUltra || measurements) sections.push('Dimensiones');
  sections.push('Envíos y garantía');
  const [active, setActive] = React.useState<DetailSection>('Características');
  const selected = sections.includes(active) ? active : 'Características';
  const specifications = selected === 'Especificaciones';
  const tabs = React.useRef<HTMLDivElement>(null);
  const uid = React.useId();
  const show = (target: DetailSection, scroll = true) => {
    setActive(target);
    tabs.current?.querySelectorAll('button')[sections.indexOf(target)]?.focus({ preventScroll: true });
    if (scroll) tabs.current?.scrollIntoView({
      block: 'start',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  };
  const openMeasurements = () => show('Dimensiones');
  return <div className="pd">
    <style>{productDetailStyles}</style>
    {desktop && <nav className="pd-crumbs" aria-label="Ruta del producto">
      <ActionButton action={{ type: 'detail-back' }} data-pdp-back="" aria-label="Volver al catálogo">
        <ChevronLeft size={17} />
      </ActionButton>
      <a href="/" onClick={e => {
        if (!onHome || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
        e.preventDefault();
        onHome();
      }}>Inicio</a>
      <ChevronRight size={14} />
      <ActionButton action={{ type: 'category', category: 'Todos' }}>Catálogo</ActionButton>
      <ChevronRight size={14} />
      <ActionButton action={{ type: 'category', category: p.cat }}>{p.cat}</ActionButton>
      <ChevronRight size={14} />
      <span aria-current="page">{p.brand} {facts.model || title}</span>
    </nav>}
    <div className="pdp-grid pd-layout">
      <ProductGallery title={p.name} images={images} view={view} onGallery={onGallery} desktop={desktop}
        favorite={favorites.includes(p.id)} scale={coverFraming(p.id, images[0])?.detail ?? (hisenseUltra ? 1.12 : undefined)}>
        <ProductSharing key={p.id} p={p} variants={allProducts} />
      </ProductGallery>
      <div className="pdp-info">
        <div className="pd-synopsis">
          <div className="pd-title">
            <div className="pd-brand">
              <b>{p.brand}</b>
              {model && model.length < 24 && <span>{model}</span>}
              <span role="status" className="pd-status" data-stock={p.available}>{p.available ? 'Disponible' : 'Agotado'}</span>
            </div>
            <h1 className="pdp-title" tabIndex={-1}>{title}</h1>
            {detailLine && <p className={iphoneUltra ? 'iphone-option-grid' : 'pdp-configuration'}>{detailLine}</p>}
          </div>
          <div className="pd-warranty">
            <ShieldCheck size={19} />
            <span>{facts.warranty ?? 'Consulta la garantía'}{facts.condition && ' · ' + facts.condition}</span>
          </div>
          {tvSize ? <section className="pd-options">
            <div className="pd-split">
              <b>Tamaño de pantalla</b>
              <button type="button" className="pd-link" onClick={openMeasurements}><Ruler size={17} /> Medidas</button>
            </div>
            <div className="pd-sizes" role="group" aria-label="Tamaño de pantalla">
              {tvVariants.map(({ v, size }) => (
                <ActionButton key={v.id} action={{type:'detail-variant', id:v.id}} data-variant={v.id} aria-pressed={p.id === v.id}>
                  <b>{size}″</b><span>{priceOf(v)}</span>{!v.available && <span>Agotado</span>}
                  {v.id === p.id && <CircleCheck size={15} />}
                </ActionButton>
              ))}
            </div>
            <button type="button" className="pd-fit" onClick={openMeasurements}><MoveHorizontal size={16} />
              {[samsungDimensions[tvSize].width, samsungDimensions[tvSize].standHeight].map(n => (n / 10).toLocaleString('es-DO', { maximumFractionDigits: 1 }) + ' cm').join(' de ancho · ')} de alto con base
            </button>
          </section> : variants.length > 1 && <section className="pd-options">
            <div className="pd-split"><b>Elige una variante</b></div>
            <div className="pd-sizes pd-variants" role="group" aria-label="Variantes">
              {variants.map(v => <ActionButton key={v.id} action={{ type: 'product', id: v.id }}
                data-variant={v.id} aria-pressed={v.id === p.id}>
                <b>{v.variantName || v.name}</b><span>{priceOf(v)}</span>{!v.available && <span>Agotado</span>}
              </ActionButton>)}
            </div>
          </section>}
          {measurements && <details className="pdp-measurements">
            <summary className="pd-measure-link">
              <Ruler size={20} />
              <span><b>{measurements.clearance ? 'Medidas e instalación' : 'Medidas'}</b>{measurements.dimensions}</span>
              <ChevronRight size={17} />
            </summary>
            <p>Ancho × alto × fondo</p>
            {measurements.clearance && <p>{measurements.clearance}</p>}
            <a href={measurements.source} target="_blank" rel="noopener noreferrer">Ver guía de {p.brand}</a>
          </details>}
          {hisenseUltra && <button type="button" className="pd-measure-link" onClick={openMeasurements}>
            <Ruler size={20} /><span><b>Medidas del equipo</b>Ver medidas y calcular el área</span><ChevronRight size={17} />
          </button>}
          {p.cat === 'Aires' && !hisenseUltra && <p className="pdp-installation">
            Confirma con el instalador las medidas de ambas unidades y el espacio libre para ventilación antes de comprar.
          </p>}
          {feature ? <div className="pd-highlights">
            {feature.highlights.map(([Symbol, label, text]) => (
              <div key={label}><Symbol size={22} /><span><b>{label}</b>{text}</span></div>
            ))}
          </div> : <div className="pd-summary">
            <p>{p.spec || measurements?.clearance || p.variantName || p.name}</p>
            <button type="button" className="pd-link" onClick={() => show('Especificaciones')}>
              Ver especificaciones <ChevronRight size={17} />
            </button>
          </div>}
        </div>
        <aside className="pd-actions" aria-label="Opciones de compra">
          {desktop && <div className="pd-price" aria-live="polite">
            <b className="pdp-price">{priceOf(p)}</b>
            <span>{count > 1 ? 'Por unidad · ' : ''}ITBIS incluido</span>
          </div>}
          {p.available && remaining > 0 && <div className="pd-qty">
            <span>Cantidad</span>
            <div>
              <button type="button" data-qty="-1" aria-label="Reducir cantidad" disabled={count <= 1}
                onClick={e => adjust(-1, e)}><Minus size={17} /></button>
              <output aria-live="polite" aria-label="Cantidad seleccionada">{count}</output>
              <button type="button" data-qty="1" aria-label="Aumentar cantidad" disabled={count >= remaining}
                onClick={e => adjust(1, e)}><Plus size={17} /></button>
            </div>
            {count > 1 && <small>Subtotal <b>{commercialMoney(count * (p.priceMinor ?? Math.round(p.price * 100)))}</b></small>}
          </div>}
          {desktop && <div className="pd-purchase">
            <ActionButton action={full ? { type: 'shop-dialog', kind: 'carrito' } : { type: 'detail-add' }}
              className="pdp-add pd-buy" data-pdp-add="" disabled={!full && (!p.available || !remaining)}>
              <ShoppingCart size={20} /> {full ? 'Ver carrito' : p.available ? 'Añadir al carrito' : 'Agotado'}
            </ActionButton>
          </div>}
          {inCart > 0 && <ActionButton action={{ type:'shop-dialog', kind:'carrito' }} className="pd-incart">
            {inCart === 1 ? '1 unidad' : inCart + ' unidades'} en tu carrito <ChevronRight size={16} />
          </ActionButton>}
          <div className="pd-fulfill">
            {deliveryRows.map(({ icon: Symbol, name, summary, text }) => (
              <details key={name} className={summary ? 'tv-delivery' : undefined}>
                <summary><Symbol size={22} /><span><b>{name}</b>{summary}</span><ChevronRight size={16} /></summary>
                <p>{summary ? productPaymentTerms : text}</p>
              </details>
            ))}
          </div>
        </aside>
      </div>
    </div>
    <div className="pdp-lower">
      <div className="pd-tabs" ref={tabs} role="tablist" aria-label="Detalles">
        {sections.map((section, i) => (
          <button type="button" id={uid + '-item-' + i} key={section} role="tab"
            aria-controls={uid + '-panel'} tabIndex={selected === section ? 0 : -1}
            aria-selected={selected === section} onClick={() => setActive(section)}
            onKeyDown={e => {
              const to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1
                : e.key === 'Home' ? 0 : e.key === 'End' ? sections.length - 1 : null;
              if (to === null) return;
              e.preventDefault();
              show(sections[(to + sections.length) % sections.length], false);
            }}>
            {section}
          </button>
        ))}
      </div>
      <section className="pd-content" role="tabpanel" tabIndex={0} id={uid + '-panel'}
        aria-labelledby={uid + '-item-' + sections.indexOf(selected)}>
        {selected === 'Envíos y garantía' ? <div className="pd-notes">
          {deliveryRows.map(({ icon: Symbol, name, text }) => (
            <article key={name}><Symbol /><h3>{name}</h3><p>{text}</p></article>
          ))}
          <article><ShieldCheck /><h3>{facts.warranty ?? 'Garantía por confirmar'}</h3>
            <p>Consulta con S-Mart Living la cobertura para este modelo antes de comprar.</p>
          </article>
        </div> : selected === 'Dimensiones' ? (
          tvSize ? <SamsungMeasurements size={tvSize} />
            : hisenseUltra ? <div className="pd-measure"><HisenseMeasurements /><HisenseRoomGuide /></div>
            : measurements && <div className="pd-notes pd-two">
              <article><Ruler /><h3>{measurements.dimensions}</h3><p>Ancho × alto × fondo del equipo.</p></article>
              <article><MoveHorizontal /><h3>Espacio para instalarlo</h3>
                {measurements.clearance && <p>{measurements.clearance}</p>}
                <a href={measurements.source} target="_blank" rel="noopener noreferrer">Ver guía de {p.brand}</a>
              </article>
            </div>
        ) : <>
          {feature && !specifications && <FeatureBanner feature={feature} onSpecs={() => show('Especificaciones')} />}
          {tvSize ? <SamsungUltraDetails size={tvSize} warranty={warranty} specifications={specifications} />
            : iphoneUltra ? <IphoneUltraDetails key={selected} warranty={warranty} specifications={specifications} />
            : hisenseUltra ? <HisenseUltraDetails warranty={warranty} onMeasures={openMeasurements} specifications={specifications} />
            : specifications ? <dl className="pd-table">
              {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl> : <>
              {!p.spec && <div className="pd-notes pd-two">
                <article><h3>{p.brand} {facts.model}</h3><p>{p.variantName || p.name}</p></article>
                {measurements ? <article><h3>{measurements.dimensions}</h3><p>{measurements.clearance || 'Ancho × alto × fondo del equipo.'}</p></article>
                  : <article><h3>{facts.warranty ?? 'Garantía por confirmar'}</h3>
                    <p>Consulta la cobertura y los accesorios incluidos con S-Mart Living.</p></article>}
              </div>}
            </>}
        </>}
        {!feature && <div hidden={selected !== 'Características'}>
          <EnhancedDescription key={p.id} product={p} />
        </div>}
      </section>
      {!!related.length && <section className="pd-related">
        <h3>También te puede interesar</h3>
        <CatalogCards view="grid" items={related} products={allProducts} favorites={favorites} frameCatalogCovers />
      </section>}
    </div>
  </div>;
}

function ProductSharing({ p, variants }: { p: Product; variants: Product[] }) {
  const [message, setMessage] = React.useState('');
  React.useEffect(() => {
    if (!message) return;
    const timeout = window.setTimeout(() => setMessage(''), 2400);
    return () => window.clearTimeout(timeout);
  }, [message]);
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
      await navigator.share({ title: p.brand + ' ' + purchaseName(p.name, p.variantName), text: priceOf(p), url });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) await copy();
    }
  };
  return (
    <>
      <button type="button" className="pd-icon pdp-share" onClick={share} aria-label="Compartir producto">
        <SamsungUltraIcon name="share" />
      </button>
      {message && <span className="pdp-share-message" role="status">{message}</span>}
    </>
  );
}
