import { useState, type RefObject } from 'react';
import { Boxes, History, Minus, Plus, ScanLine, Search, SearchX, ShoppingBag, X } from 'lucide-react';
import { NavigationChevron } from '../components/NavigationChevron';
import { ProductImage } from '../components/ProductImage';
import type { CashierLine } from '../lib/cashier';
import type { Product, Variant } from '../lib/contracts';
import { categoryName, integer, money } from '../lib/format';
import { parseProductImageSource } from '../lib/media';
import { calculateUnitPrice } from '../lib/pricing';
import { useRetail } from '../state/useRetail';
import Glide from './Glide';
import { storeDisplay } from './storeDisplay';
import { Categories, CategoryArt, Scan } from './Shelf';
import './Sales.css';
import './SaleCheckout.css';
export { default as SalesHistory } from './SalesHistory';

interface RegisterProps {
  variants: Variant[];
  filtered: Variant[];
  products: Map<string, Product>;
  stock: Map<string, number>;
  taxRate: number;
  query: string;
  category: string;
  searchInput: RefObject<HTMLInputElement | null>;
  onSearch: (text: string) => void;
  onCategory: (category: string) => void;
  onEnter: () => void;
  onAdd: (id: string) => boolean;
  onQuantity: (id: string, delta: number) => void;
  cart: CashierLine[];
  units: number;
  total: number;
  discount: number;
  onScan: () => void;
  onHistory: () => void;
  onCheckout: () => void;
  locked: boolean;
  message: string;
  warning: string | null;
  customer?: string;
}

function Photo({ product }: { product: Product }) {
  const source = product.images.find(image => parseProductImageSource(image));
  return source ? <ProductImage productId={product.id} source={source} alt="" /> :
    <span className="pv-fallback" title={categoryName(product.category)}><CategoryArt category={product.category} /></span>;
}

// A small copy of the selected photo travels to the visible order surface.
// The actual tile stays in place, including focus and the swipe position.
function showAddition(button: HTMLButtonElement) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const photo = button.querySelector('img');
  const target = Array.from(button.form?.querySelectorAll('.pv-float img, .pv-ticket .pl-head small') ?? [])
    .find(el => el.getClientRects().length);
  if (!photo?.naturalWidth || !target || !photo.animate) return;
  const from = photo.getBoundingClientRect(), to = target.getBoundingClientRect();
  const x = from.left + from.width / 2, y = from.top + from.height / 2;
  const dx = to.left + to.width / 2 - x, dy = to.top + to.height / 2 - y;
  const copy = photo.cloneNode() as HTMLImageElement;
  copy.className = 'pv-pickup';
  copy.alt = '';
  copy.loading = 'eager';
  copy.style.cssText = 'left:' + (x - 32) + 'px;top:' + (y - 32) + 'px';
  document.body.appendChild(copy);
  const flight = copy.animate([
    { transform: 'scale(.8)', opacity: .8 },
    { transform: 'translate(' + dx * .26 + 'px,' + (dy * .26 - 34) + 'px) scale(1.05)', offset: .38, opacity: 1 },
    { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.28)', opacity: .1 },
  ], { duration: 415, easing: 'cubic-bezier(.24,.58,.38,1)' });
  flight.onfinish = flight.oncancel = () => copy.remove();
}

function ProductTile({ variant, product, available, quantity, taxRate, onAdd, locked }: {
  variant: Variant; product: Product; available: number; quantity: number;
} & Pick<RegisterProps, 'taxRate' | 'onAdd' | 'locked'>) {
  const left = Math.max(0, available - quantity);
  const price = calculateUnitPrice(variant.price, taxRate);
  const name = (product.brand + ' ' + product.model).trim();
  const { size } = storeDisplay({ ...product, variantName: variant.name, name });
  const label = variant.price > 0 && price ? money(price.total) : 'Precio pendiente';
  const info = [name, variant.name, variant.sku, label].filter(Boolean).join(' · ');
  return (
    <button type="button" className="pv-product" data-cue="focus" data-added={quantity > 0}
      disabled={locked || !left || !price || variant.price <= 0} title={info}
      aria-label={'Agregar ' + info} aria-description={integer(left) + ' disponibles · ' + integer(quantity) + ' en el pedido'}
      onClick={event => { if (onAdd(variant.id)) showAddition(event.currentTarget); }}>
      <span className="pv-photo"><Photo product={product} /></span>
      <span className="pv-stock" data-empty={!left}>
        {left ? integer(left) + ' disp.' : quantity ? 'En pedido' : 'Agotado'}
      </span>
      {quantity > 0 && <span key={quantity} className="pv-added"><ShoppingBag size={13} />{integer(quantity)}</span>}
      <strong>{size ? product.brand + ' ' + size : name}</strong>
      <small>{size ? [product.model, variant.name].filter(Boolean).join(' · ') : variant.name || variant.sku}</small>
      <span className="pv-unit"><b>{label}</b><Plus size={17} aria-hidden="true" /></span>
    </button>
  );
}

function Ticket({ sale }: { sale: RegisterProps }) {
  const { data } = useRetail();
  const { cart, units, customer, locked, stock, products, taxRate, discount, total, onCheckout, onQuantity } = sale;
  const savings = discount > 0 ? cart.reduce((sum, line) =>
    sum + (calculateUnitPrice(line.expectedPrice, taxRate)?.total ?? 0) * line.quantity, 0) - total : 0;
  const count = integer(units) + (units === 1 ? ' unidad' : ' unidades');
  return (
    <section className="pv-ticket ice14 board14" aria-label="Pedido actual">
      <header className="pl-head"><h2>Pedido actual</h2>
        <small key={units}>{count}</small>
      </header>
      {cart.length ? (
        <div className="pv-lines">
          {cart.map(line => {
            const variant = data.variants.find(entry => entry.id === line.variantId);
            const product = variant && products.get(variant.product_id);
            const name = product ? product.brand + ' ' + product.model : 'Producto no disponible';
            const unit = calculateUnitPrice(line.expectedPrice, taxRate)?.total;
            return (
              <div className="pv-line" key={line.variantId}>
                <button type="button" className="pv-line-info" data-cue="panel" onClick={onCheckout}
                  aria-label={'Revisar ' + name + ' ' + (variant?.name ?? '')}>
                  {product && <Photo product={product} />}
                  <span><strong>{name}</strong><small>{variant?.name || variant?.sku}</small></span>
                </button>
                <div className="pv-amount">
                  <b>{unit && money(unit * line.quantity)}</b>
                  <div>
                    <button type="button" data-cue="step" aria-label={'Restar una unidad de ' + name}
                      disabled={locked} onClick={() => onQuantity(line.variantId, -1)}><Minus size={15} /></button>
                    <span>{integer(line.quantity)}</span>
                    <button type="button" data-cue="step" aria-label={'Agregar otra unidad de ' + name}
                      disabled={locked || (stock.get(line.variantId) ?? 0) <= line.quantity}
                      onClick={() => onQuantity(line.variantId, 1)}><Plus size={15} /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="pv-bag">
          <img src="/assets/pulso/bag.webp" alt="" draggable={false} />
          <span>Selecciona o escanea un producto</span>
        </div>
      )}
      <div className="pv-totals">
        {customer && <small>{customer}</small>}
        {savings > 0 && <div><span>Ahorro total</span><b>−{money(savings)}</b></div>}
        <div><strong>Total</strong><strong>{money(total)}</strong></div>
      </div>
      <button type="button" aria-label="Ver pedido" aria-haspopup="dialog" className="pl-save"
        disabled={locked} data-cue="panel" onClick={onCheckout}>
        <ShoppingBag size={19} />{units ? 'Revisar y cobrar' : 'Ver pedido'}<NavigationChevron size={17} />
      </button>
    </section>
  );
}

export default function Sales(sale: RegisterProps) {
  const { variants, products, filtered, stock, taxRate, category, query, searchInput, onCategory, onSearch,
    onEnter, cart, units, total, onScan, onCheckout, onHistory, locked, warning, message } = sale;
  const [all, setAll] = useState(false);
  const rows = variants.map(variant => ({ product: products.get(variant.product_id)! }));
  const categories = new Set(rows.map(({ product }) => product.category)).size;
  const browsing = !query && !all && category === 'all' && categories > 1;
  const title = category !== 'all' ? categoryName(category) : browsing || categories <= 1 ? 'Ventas' : 'Productos';
  const cartUnits = new Map(cart.map(line => [line.variantId, line.quantity]));
  function home() {
    setAll(false);
    onCategory('all');
  }
  return (
    <>
      <section className="pi-stage pv-stage" aria-label="Caja de ventas">
        <header className="pi-title">
          {!browsing && categories > 1 && (
            <button type="button" className="pl-round" aria-label="Volver a categorías" onClick={home} data-cue="close">
              <NavigationChevron direction="back" />
            </button>
          )}
          <div className="pi-heading">
            <h1 title={title}>{title}</h1>
            <small>{browsing && integer(categories) + ' categorías · '}{integer(filtered.length)} {filtered.length === 1 ? 'variante' : 'variantes'}</small>
          </div>
          <button type="button" className="pi-mobile pl-round" onClick={onScan} data-cue="panel" aria-label="Escanear código de barras"><ScanLine /></button>
          <button type="button" className="pi-mobile pl-round" onClick={onHistory} data-cue="panel" aria-label="Historial de ventas"><History /></button>
          <div className="pi-controls">
            <label className="pi-search ice14">
              <Search size={18} aria-hidden="true" />
              <input ref={searchInput} type="search" autoFocus={window.matchMedia('(pointer:fine)').matches}
                aria-label="Buscar productos" placeholder="Nombre, SKU o código" value={query}
                onChange={event => onSearch(event.target.value)}
                onKeyDown={event => {
                  if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
                  event.preventDefault();
                  if (!locked) onEnter();
                }} />
            </label>
            {browsing && <button type="button" className="pi-see ice14" onClick={() => setAll(true)} data-cue="step"><Boxes size={17} />Ver todo</button>}
            {query && <button type="button" className="pl-round" aria-label="Limpiar búsqueda" data-cue="close"
              onClick={() => { onSearch(''); searchInput.current?.focus(); }}><X /></button>}
          </div>
        </header>
        <div className="pi-stage-body">
          {browsing ? <Categories rows={rows} onPick={onCategory} /> : filtered.length ? (
            <Glide twoRowHeight={345} key={JSON.stringify([category, query])} kind="products" label={title}>
              {filtered.map(variant => (
                <ProductTile key={variant.id} variant={variant} product={products.get(variant.product_id)!}
                  available={stock.get(variant.id) ?? 0} quantity={cartUnits.get(variant.id) ?? 0}
                  taxRate={taxRate} onAdd={sale.onAdd} locked={locked} />
              ))}
            </Glide>
          ) : (
            <div className="pi-empty ice14">
              <SearchX size={30} />
              <h2>{variants.length ? 'Sin coincidencias' : 'Sin productos activos'}</h2>
              {!!variants.length && <button type="button" onClick={home}>Volver al catálogo</button>}
            </div>
          )}
        </div>
        <div className="pv-feedback" role="status" aria-live="polite" data-error={Boolean(warning)}>
          {warning || message || <><span>{taxRate ? 'Precios finales con ITBIS' : 'Precios finales'}</span><span>Lector USB o Bluetooth · Enter para agregar</span></>}
        </div>
        <button type="button" className="pv-float ice14" aria-haspopup="dialog" aria-label="Ver pedido" data-cue="panel"
          disabled={locked} onClick={onCheckout} data-filled={!!units}>
          <img src="/assets/pulso/bag.webp" alt="" draggable={false} />
          <span key={units}><b>{units ? integer(units) + (units === 1 ? ' unidad' : ' unidades') : 'Pedido actual'}</b>
            <strong>{money(total)}</strong></span>
          <span>{units ? 'Revisar y cobrar' : 'Ver pedido'} <NavigationChevron size={16} /></span>
        </button>
      </section>
      <aside className="pl-boards pv-rail" aria-label="Herramientas de venta">
        <Scan scan={onScan} label="Escanear código de barras" />
        <Ticket sale={sale} />
        <button type="button" className="pv-history ice14" data-cue="panel" aria-label="Historial de ventas" onClick={onHistory}>
          <History size={22} />Historial de ventas<NavigationChevron size={19} />
        </button>
      </aside>
    </>
  );
}
