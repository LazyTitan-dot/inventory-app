import { useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Check, ChevronDown, Minus, Plus, ScanLine, Search, ShoppingBag, Trash2, UserRound } from 'lucide-react';
import { NavigationChevron } from '../components/NavigationChevron';
import { SaleSerialPicker } from '../components/SerialSalePicker';
import type { CashierLine } from '../lib/cashier';
import type { Contact, Product } from '../lib/contracts';
import { integer, matches, money } from '../lib/format';
import { calculateUnitPrice } from '../lib/pricing';
import { useRetail } from '../state/useRetail';
import { Photo } from './Shelf';
import Payment from './Payment';
import { storeDisplay } from './storeDisplay';
import './SaleCheckout.css';

interface Order extends ComponentProps<typeof Payment> {
  paying: boolean;
  onBack: () => void;
  onClear: () => void;
  busy: boolean;
  locked: boolean;
  cart: CashierLine[];
  units: number;
  products: Map<string, Product>;
  stock: Map<string, number>;
  onQuantity: (id: string, delta: number) => void;
  contacts: Contact[];
  contactId: string;
  setContactId: (id: string) => void;
  serialEnabled: boolean;
  serials: Record<string, string[]>;
  onSerials: (id: string, ids: string[]) => void;
  adjustments: ReactNode;
  priceUpdate: ReactNode;
  error: string;
  subtotal: number;
  taxRate: number;
  tax: number;
  discount: number;
}

function Customers({ order, close }: { order: Order; close: () => void }) {
  const [query, setQuery] = useState('');
  const options = [{ id: '', name: 'Cliente de mostrador', phone: '' }, ...order.contacts]
    .filter(c => matches(query, c.name, c.phone));
  return (
    <div className="pv-people">
      <label className="ice14"><Search size={19} />
        <input type="search" placeholder="Nombre o teléfono" aria-label="Buscar cliente"
          value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      <div className="pv-options ice14">
        {options.map(c => (
          <button type="button" key={c.id} aria-label={c.name} aria-description={c.phone ?? undefined}
            data-cue="step" aria-pressed={order.contactId === c.id}
            onClick={() => { order.setContactId(c.id); close(); }}>
            <UserRound size={20} />
            <span>{c.name}{c.phone && <small>{c.phone}</small>}</span>
            {order.contactId === c.id && <Check size={21} />}
          </button>
        ))}
        {!options.length && <p>No hay coincidencias</p>}
      </div>
    </div>
  );
}

function Item({ line, order }: { line: CashierLine; order: Order }) {
  const { data } = useRetail();
  const { variantId: id, quantity } = line;
  const variant = data.variants.find(v => v.id === id);
  const product = variant && order.products.get(variant.product_id);
  const available = order.stock.get(id) ?? 0;
  const unit = calculateUnitPrice(line.expectedPrice, order.taxRate)?.total ?? 0;
  const selected = order.serials[id] ?? [];
  const name = [product?.model, variant?.name].filter(Boolean).join(' ');
  const display = product && storeDisplay({ ...product, name, variantName: variant?.name ?? '' });
  const heading = display?.size ? display.pin : [product?.brand, product?.model].filter(Boolean).join(' ');
  const subtitle = variant?.name.split('·').map(part => part.trim()).filter(part => part !== display?.size).join(' · ');
  const [info, setInfo] = useState(false);
  // Leave the number field blank while typing without removing a line or its serials.
  const [draft, setDraft] = useState<string>();
  return (
    <article className="pv-entry ice14">
      <div className="pv-entry-top">
        <button type="button" className="pv-identity" aria-expanded={info} data-cue="focus"
          onClick={() => setInfo(!info)} aria-label={'Detalles de ' + name}>
          <span className="pv-picture">{product ? <Photo product={product} /> : <ShoppingBag />}</span>
          <span><strong>{heading || 'Artículo no disponible'}</strong>
            <small>{subtitle || product?.model || variant?.sku}</small>
            <b>{money(unit)}{quantity > 1 && <small> / ud.</small>}</b>
          </span>
        </button>
        <button type="button" className="pv-remove" aria-label={'Quitar ' + name} data-cue="close"
          onClick={() => order.cart.length === 1 ? order.onClear() : order.onQuantity(id, -quantity)}><Trash2 size={18} /></button>
      </div>
      {info && <div className="pv-codes">
        {product?.model && <span>Modelo · {product.model}</span>}
        {variant?.sku && <span>SKU · {variant.sku}</span>}
        <span>{integer(available)} disponibles</span>
      </div>}
      <div className="pv-entry-controls">
        <div className="pv-stepper" role="group" aria-label={'Cantidad de ' + name}>
          <button type="button" aria-label={'Reducir ' + name} data-cue="step" disabled={quantity <= 1}
            onClick={() => { setDraft(undefined); order.onQuantity(id, -1); }}><Minus size={18} /></button>
          <input aria-label={'Cantidad de ' + name} type="number" inputMode="numeric" required
            value={draft ?? quantity} min={1} max={available} step={1}
            onBlur={() => { if (draft === '') setDraft(undefined); }}
            onChange={event => {
              const value = event.target.valueAsNumber;
              if (!Number.isSafeInteger(value) || value < 1 || value > available) {
                setDraft(event.target.value);
                return;
              }
              setDraft(undefined);
              order.onQuantity(id, value - quantity);
            }} />
          <button type="button" aria-label={'Aumentar ' + name} data-cue="step" disabled={quantity >= available}
            onClick={() => { setDraft(undefined); order.onQuantity(id, 1); }}><Plus size={18} /></button>
        </div>
        {quantity > 1 && <strong>{money(quantity * unit)}</strong>}
      </div>
      {quantity > available ? <p role="alert">Solo quedan {integer(available)} disponibles.</p>
        : draft && <p role="alert">Ingresa una cantidad entre 1 y {integer(available)}.</p>}
      {order.serialEnabled && (
        <details className="sale-serial-details">
          <summary><ScanLine size={19} />Series / IMEI <small>{selected.length ? selected.length + ' de ' + quantity : 'Opcional'}</small><ChevronDown size={17} /></summary>
          <SaleSerialPicker variantId={id} quantity={quantity} selected={selected}
            onChange={ids => order.onSerials(id, ids)} disabled={order.locked} />
        </details>
      )}
    </article>
  );
}

function Summary({ order, customer }: { order: Order; customer: string }) {
  const { cart, paying, taxRate, tax, subtotal, total, discount, units, busy, locked, payment, tendered } = order;
  const [expanded, setExpanded] = useState(false);
  const short = paying && payment === 'cash' && (!tendered || Number(tendered) < total);
  return (
    <aside className="pv-bill ice14" aria-label="Resumen del pedido" data-expanded={expanded}>
      <div className="pv-bill-head">
        <h2>Resumen</h2>
        <small>{integer(units)} {units === 1 ? 'unidad' : 'unidades'}</small>
      </div>
      <div className="pv-bill-art">
        <img src="/assets/pulso/bag.webp" alt="" />
        <span>{customer}</span>
      </div>
      <div className="pv-costs" id="pv-costs">
        <div>Subtotal antes de ITBIS <span>{money(subtotal)}</span></div>
        <div>Descuento <span>{discount > 0 && '−'}{money(discount)}</span></div>
        <div>ITBIS ({taxRate}%) <span>{money(tax)}</span></div>
      </div>
      {(order.error || (paying && order.priceUpdate)) &&
        <p role="alert">{order.error || 'Vuelve al pedido para revisar los precios actualizados.'}</p>}
      <div className="pv-bill-bottom">
        <div className="pv-flow-total">
          <span>Total a cobrar</span>
          <button type="button" aria-expanded={expanded} aria-controls="pv-costs" data-cue="soft"
            onClick={() => setExpanded(!expanded)}>Total <ChevronDown size={16} /></button>
          <strong aria-live="polite">{money(total)}</strong>
        </div>
        {paying ? (
          <button key="pay" type="submit" data-checkout="confirm" data-cue="rise"
            className="pl-save" disabled={locked || short || !cart.length || Boolean(order.priceUpdate)}>
            <Check size={18} />{busy ? 'Guardando…' : 'Completar venta'}
          </button>
        ) : (
          <button key="next" type="submit" data-checkout="review" data-cue="panel" className="pl-save"
            disabled={locked || !cart.length || Boolean(order.priceUpdate)}>Ir al cobro <NavigationChevron /></button>
        )}
      </div>
    </aside>
  );
}

export default function SaleCheckout(order: Order) {
  const { cart, paying, locked, onBack, contacts, contactId } = order;
  const [choosing, setChoosing] = useState(false);
  const customer = contactId ? contacts.find(c => c.id === contactId)?.name ?? 'Selecciona otro cliente' : 'Cliente de mostrador';
  const back = choosing ? () => setChoosing(false) : onBack;
  const view = choosing ? 'Cliente' : paying ? 'Cobro' : 'Tu pedido';
  const title = useRef<HTMLHeadingElement>(null);
  const gesture = useRef<{ x: number; y: number } | null>(null);
  useLayoutEffect(() => { title.current?.focus({ preventScroll: true }); }, [view]);
  return (
    <section className="pv-flow" aria-label="Pedido y cobro" data-choosing={choosing}
      onTouchStart={e => {
        const touch = e.touches[0];
        // Leave edge gestures to the browser and text editing to the keyboard.
        gesture.current = touch && e.touches.length === 1 && touch.clientX > 24 &&
          touch.clientX < window.innerWidth - 24 && !(e.target as Element).closest('input,textarea,select,dialog,.pv-bill')
          ? { x: touch.clientX, y: touch.clientY } : null;
      }}
      onTouchCancel={() => { gesture.current = null; }}
      onTouchEnd={e => {
        const start = gesture.current;
        gesture.current = null;
        const touch = e.changedTouches[0];
        if (!start || !touch || locked || e.touches.length) return;
        const dx = touch.clientX - start.x;
        if (Math.abs(dx) < Math.max(68, 2 * Math.abs(touch.clientY - start.y))) return;
        // Swiping navigates only. Completing a sale always requires an explicit tap.
        if (dx > 0) back();
        else if (!paying && !choosing) e.currentTarget.querySelector<HTMLButtonElement>('[data-checkout="review"]')?.click();
      }}
      onKeyDown={e => {
        if (!locked && e.key === 'Escape' && !document.querySelector('dialog[open]')) {
          e.preventDefault();
          back();
        }
      }}>
      <div className="pi-stage pv-review">
        <header className="pi-title">
          <button type="button" className="pl-round" data-cue="close" disabled={locked}
            aria-label={paying || choosing ? 'Volver al pedido' : 'Seguir agregando'} onClick={back}>
            <NavigationChevron direction="back" size={22} />
          </button>
          <div className="pi-heading">
            <h1 ref={title} tabIndex={-1}>{view}</h1>
            {paying && <small>{customer}</small>}
          </div>
          {!choosing && <span className="pv-progress" aria-label={paying ? 'Paso 2 de 2' : 'Paso 1 de 2'}>
            <i data-current={!paying} /><i data-current={paying} />
          </span>}
          {!choosing && !paying && cart.length > 1 && (
            <button type="button" className="pv-empty-order" aria-label="Vaciar pedido" data-cue="panel"
              onClick={order.onClear} disabled={locked}>Vaciar</button>
          )}
        </header>
        <div key={view} className="pv-flow-body">
          <fieldset disabled={locked} className="pv-pane" data-pay={paying}>
            {choosing ? <Customers order={order} close={back} /> : paying ? <Payment {...order} /> : (
              <>
                {order.priceUpdate}
                {cart.map(line => <Item key={line.variantId} order={order} line={line} />)}
                {!cart.length && <div className="pv-blank">
                  <img src="/assets/pulso/bag.webp" alt="" /><h2>Tu pedido está vacío</h2>
                  <button type="button" className="pl-save" onClick={onBack}>Agregar productos <NavigationChevron /></button>
                </div>}
                {cart.length > 0 && <>
                  <button type="button" className="pv-customer ice14" aria-label="Cliente" aria-description={customer}
                    data-cue="panel" onClick={() => setChoosing(true)}>
                    <img src="/assets/pulso/people.webp" alt="" />
                    <span><small>Cliente</small><strong>{customer}</strong></span>
                    <NavigationChevron />
                  </button>
                  <div className="pv-adjust ice14">{order.adjustments}</div>
                </>}
              </>
            )}
          </fieldset>
        </div>
      </div>
      {!choosing && !!cart.length && <Summary key={view} order={order} customer={customer} />}
    </section>
  );
}
