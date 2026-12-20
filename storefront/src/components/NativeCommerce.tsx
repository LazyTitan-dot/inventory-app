import {
  Check, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, Heart, Minus, Plus, ShoppingCart, Trash2, Truck,
} from 'lucide-react';
import { brandedPurchaseName, purchaseName } from '../data/product-facts';
import { cardImage } from '../integration/catalog-image';
import { useContext, useEffect, useId, useRef, useState } from 'react';
import type { Product } from '../data/contracts';
import { checkoutStyles } from './checkoutStyles';
import { WebOrderForm, type CheckoutStage, validOrderLines } from './WebOrderForm';
import { ActionButton } from './NativeEvents';
import { coverFraming } from './NativeCatalog';
import { commercialMoney } from '../data/commercial/contract';
import { CheckoutDraftContext, checkoutFulfillment, checkoutLocation } from './CheckoutDraft';
import { fulfillmentOptions, orderWhatsApp, paymentLabel, responseByWhatsApp, storeWhatsApp } from './orderFulfillment';

function chatItem(brand: string, name: string, variant: string | undefined, quantity: number, priceMinor: number) {
  const label = brandedPurchaseName(brand, name, variant);
  return { name: label, quantity, amount: commercialMoney(quantity * priceMinor) };
}

function WhatsAppButton({ message, receipt }: { message: string | (() => string); receipt?: boolean }) {
  function link(text: string) {
    const phone = new URL(storeWhatsApp.url);
    phone.searchParams.set('text', text);
    return phone.href;
  }
  const label = <>
    <svg viewBox="0 0 24 24" fill="currentColor" width="19" height="19" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.55 14.94L2 22l5.19-1.36a9.92 9.92 0 0 0 14.77-8.71A9.93 9.93 0 0 0 12.04 2Zm0 18.17a8.26 8.26 0 0 1-4.2-1.13l-.31-.18-3.08.8.82-3-.2-.32a8.24 8.24 0 1 1 6.97 3.83Zm4.53-6.16c-.25-.12-1.47-.72-1.7-.8-.22-.09-.39-.13-.55.12-.17.24-.64.8-.79.97-.14.16-.28.18-.53.06-1.53-.76-2.53-1.37-3.54-3.1-.27-.46.27-.43.77-1.42.09-.17.05-.31-.02-.44-.06-.12-.55-1.34-.75-1.83-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.66.3-.22.25-.86.85-.86 2.07s.88 2.4 1 2.56c.13.17 1.75 2.67 4.23 3.74 1.58.69 2.2.74 2.99.62.48-.07 1.46-.6 1.67-1.18.21-.58.21-1.08.15-1.18-.06-.1-.22-.16-.47-.28Z"/></svg>
    {receipt ? 'Consultar mi pedido' : <>WhatsApp <span>{storeWhatsApp.number}</span></>}
  </>;
  // Generate URLs containing the customer's delivery address only on activation.
  if (typeof message === 'function') return (
    <button type="button" className="checkout-whatsapp"
      onClick={() => window.open(link(message()), '_blank', 'noopener,noreferrer')}>{label}</button>
  );
  return <a className="checkout-whatsapp" href={link(message)} target="_blank" rel="noopener noreferrer">{label}</a>;
}

type Line = { p: Product; n: number };
const steps = ['Entrega', 'Pago', 'Revisión'] as const;
const stageTitles = ['Completa tu pedido', 'Formas de pago', 'Revisa tu pedido'];

function ItemControls({ p, n, busy, liked }: Line & { busy: boolean; liked?: boolean }) {
  const name = purchaseName(p.name, p.variantName);
  return (
    <div className="basket-edit">
      <div className="basket-step" role="group" aria-label={'Cantidad de ' + name}>
        <ActionButton action={{ type: 'cart-quantity', id: p.id, delta: -1 }} type="button"
          data-commerce-qty="-1" data-item={p.id} aria-label={'Disminuir cantidad de ' + name}
          disabled={busy || n <= 1}>
          <Minus size={17} />
        </ActionButton>
        <output>{n}</output>
        <ActionButton action={{ type: 'cart-quantity', id: p.id, delta: 1 }} type="button"
          data-commerce-qty="1" data-item={p.id} aria-label={'Aumentar cantidad de ' + name}
          disabled={busy || !p.available || n >= (p.maxQuantity ?? 9)}>
          <Plus size={17} />
        </ActionButton>
      </div>
      {liked !== undefined && (
        <ActionButton action={{ type: 'favorite', id: p.id }} type="button" disabled={busy}
          className="basket-fav" aria-pressed={liked}
          aria-label={(liked ? 'Quitar de favoritos ' : 'Añadir a favoritos ') + name}>
          <Heart size={18} fill={liked ? 'currentColor' : 'none'} />
          {liked ? 'En favoritos' : 'Guardar'}
        </ActionButton>
      )}
      <ActionButton action={{ type: 'cart-remove', id: p.id }} type="button" data-commerce-remove={p.id}
        aria-label={'Eliminar ' + name} disabled={busy} className="basket-remove">
        <Trash2 size={17} /> Eliminar
      </ActionButton>
    </div>
  );
}

function CartItem({ p, n, busy, liked }: Line & { busy: boolean; liked?: boolean }) {
  const scale = coverFraming(p.id, p.img)?.catalog;
  const image = <img {...cardImage(p.img, scale, true)} alt={p.name}
    style={scale ? { transform: `scale(${scale})` } : undefined} />;
  const name = purchaseName(p.name, p.variantName);
  const [title, ...rest] = name.split(' · ');
  const detail = rest.join(' · ') || (p.model && !title.includes(p.model) ? p.model : '');
  const price = p.priceMinor ?? Math.round(p.price * 100);
  const amount = commercialMoney(price * n);
  if (liked === undefined) return (
    <li>
      <div className="co-thumb commerce-photo">{image}</div>
      <div className="co-item">
        <span>{p.brand}</span>
        <b>{title}</b>
        {detail && <small>{detail}</small>}
        <div className="co-line-price"><span>{n} × {commercialMoney(price)}</span><b>{amount}</b></div>
        <ItemControls p={p} n={n} busy={busy} />
      </div>
    </li>
  );
  return (
    <li className="basket-line">
      <ActionButton className="basket-pic commerce-photo" type="button" aria-label={'Ver ' + name}
        action={{ type: 'product', id: p.id }}>{image}</ActionButton>
      <div className="basket-info">
        <span>{p.brand}</span>
        <h2><ActionButton type="button" action={{ type: 'product', id: p.id }}>{title}</ActionButton></h2>
        {detail && <p>{detail}</p>}
        {!p.available || n > (p.maxQuantity ?? 9)
          ? <small className="basket-alert">Revisa la disponibilidad.</small>
          : n === p.maxQuantity && <small>{n === 1 ? 'Límite de 1 unidad' : 'Máximo por pedido'}</small>}
      </div>
      <div className="basket-price">
        <b className={n === 1 ? 'commerce-item-price' : undefined}>{amount}</b>
        {n > 1 && <span><span className="commerce-item-price">{commercialMoney(price)}</span> c/u</span>}
      </div>
      <ItemControls p={p} n={n} busy={busy} liked={liked} />
    </li>
  );
}

function OrderSummary({ lines, count, total, busy, stage, start }: {
  lines: Line[]; count: number; total: string; busy: boolean; stage: CheckoutStage | null; start: () => void;
}) {
  const { draft, order: { pendingReference } } = useContext(CheckoutDraftContext)!;
  const fulfillment = checkoutFulfillment(draft);
  const checkout = stage !== null;
  const items = lines.map(({ p, n }) => chatItem(p.brand, p.name, p.variantName, n, p.priceMinor ?? Math.round(p.price * 100)));
  const message = pendingReference
    ? () => orderWhatsApp(items, total, { step: 'unresolved', id: pendingReference })
    : (stage === 1 || stage === 2) && fulfillment
    ? () => orderWhatsApp(items, total, { step: 'payment', payment: draft.payment, fulfillment, address: checkoutLocation(draft) })
    : orderWhatsApp(items, total, { step: checkout ? 'delivery' : 'cart' });
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const valid = validOrderLines(lines);
  return (
    <aside className={'commerce-summary ' + (checkout ? 'co-panel co-summary' : 'basket-summary')}
      aria-label="Resumen del pedido" data-summary-expanded={checkout ? expanded : undefined}>
      <h2>{checkout ? <>Tu pedido<span>{count} {count === 1 ? 'artículo' : 'artículos'}</span></> : 'Resumen del pedido'}</h2>
      {checkout && <ul className="co-lines" id={id + '-lines'}>
        {lines.map(line => <CartItem key={line.p.id} {...line} busy={busy} />)}
      </ul>}
      {checkout && <button type="button" className="checkout-summary-toggle co-link co-expand" data-more={lines.length > 2}
        aria-controls={[id + '-lines', id + '-subtotal', id + '-payment'].join(' ')}
        aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? 'Ocultar detalles' : lines.length > 2 ? 'Ver el pedido completo' : 'Ver detalles'}<ChevronDown size={16} />
      </button>}
      <div className="checkout-totals">
        <div className={'checkout-subtotal ' + (checkout ? 'co-cost' : 'basket-pair')} id={id + '-subtotal'}>
          <span>Subtotal</span><b>{total}</b>
        </div>
        {!checkout ? (
          <div className="basket-ship">
            <Truck size={21} />
            <span><b>Entrega en Santo Domingo <span className="co-green">Gratis</span></b>
              <small>Envío nacional por cotizar o retiro coordinado.</small></span>
          </div>
        ) : fulfillment && (
          <div className="co-cost">
            {fulfillment === 'santo-domingo' ? <><span>Entrega en Santo Domingo</span><b className="co-green">Gratis</b></>
              : fulfillment === 'outside' ? <><span>Envío fuera de Santo Domingo</span><b>Por cotizar</b></>
              : <><span>Retiro</span><b>Por coordinar</b></>}
          </div>
        )}
        <div className={'checkout-total ' + (checkout ? 'co-total' : 'basket-pair basket-total')} aria-live="polite">
          <span>{!checkout || !fulfillment || fulfillment === 'outside' ? 'Total de productos' : 'Total'}
            <small>ITBIS incluido</small></span>
          <strong>{total}</strong>
        </div>
      </div>
      {!checkout && <>
        {!valid && <p role="alert" className="basket-alert">{lines.length > 20
          ? 'Elige hasta 20 productos distintos por pedido.'
          : 'Revisa los productos y las cantidades disponibles.'}</p>}
        <button type="button" className="co-next web-order-submit" disabled={busy || !valid} onClick={start}>
          Continuar con el pedido <ChevronRight size={19} />
        </button>
        <ActionButton type="button" className="co-link" action={{ type: 'checkout', action: 'catalog' }}>
          <ChevronLeft size={17} /> Seguir comprando
        </ActionButton>
      </>}
      {pendingReference && !busy && <p className="checkout-reference">Referencia: {pendingReference}</p>}
      <div className="checkout-payment" id={id + '-payment'}>
        <p>{pendingReference ? 'Consulta por WhatsApp si recibimos tu solicitud.'
          : typeof message === 'function' && draft.payment ? paymentLabel(draft.payment, fulfillment) + ' · Por confirmar'
          : checkout && fulfillment === 'pickup' ? 'Transferencia bancaria o efectivo al retirar.'
          : checkout && fulfillment === 'outside' ? 'Transferencia. Contra entrega por confirmar.'
          : 'Transferencia bancaria o efectivo contra entrega.'}</p>
        <p>{responseByWhatsApp}</p>
        <WhatsAppButton message={message} />
        {!pendingReference && typeof message === 'function' && !draft.pickup &&
          <small>El mensaje incluirá tu dirección de entrega.</small>}
      </div>
    </aside>
  );
}

export function Commerce({ lines, subtotal, favorites }: {
  lines: Line[]; subtotal: number; favorites: readonly string[];
}) {
  const { order } = useContext(CheckoutDraftContext)!;
  const { receipt, pendingReference, recoveredReference } = order;
  const reference = pendingReference ?? recoveredReference;
  const busy = order.phase === 'sending' || order.phase === 'reviewing';
  const [stage, setStage] = useState<CheckoutStage | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const changeStep = useRef(false);
  const checkout = !!lines.length && !receipt && (stage !== null || busy);
  const current = stage ?? (busy ? 2 : 0);
  const total = commercialMoney(Math.round(subtotal * 100));
  const count = lines.reduce((sum, line) => sum + line.n, 0);
  const go = (next: CheckoutStage | null) => {
    changeStep.current = true;
    setStage(next);
  };
  useEffect(() => {
    if (!changeStep.current && !receipt) return;
    changeStep.current = false;
    title.current?.focus({ preventScroll: true });
    // Desktop scrolls the shop portal, mobile scrolls the document.
    const scroller = window.matchMedia('(max-width: 830px)').matches
      ? window : title.current?.closest('.shop-viewport');
    scroller?.scrollTo({ top: 0, behavior: 'instant' });
  }, [stage, receipt, recoveredReference]);
  const summary = <OrderSummary lines={lines} count={count} total={total} stage={checkout ? current : null}
    busy={busy} start={() => go(0)} />;
  return (
    <div className="checkout-shell">
      <style>{checkoutStyles}</style>
      <section className={'co-root' + (checkout || receipt ? '' : ' basket')}>
        {(checkout || receipt) && <div className="checkout-path">
          {checkout
            ? <button className="co-link co-back checkout-back" type="button" disabled={busy} onClick={() => go(null)}>
                <ChevronLeft size={17} /> Volver al carrito
              </button>
            : <ActionButton action={{ type: 'checkout', action: 'catalog' }} className="co-link co-back checkout-back">
                <ChevronLeft size={17} /> Volver al catálogo
              </ActionButton>}
        </div>}
        {(receipt || lines.length > 0) && <div className="co-top">
          <h1 ref={title} tabIndex={-1}>{receipt ? 'Pedido recibido' : checkout ? stageTitles[current] : 'Mi carrito'}</h1>
          {checkout ? <ol className="co-steps" aria-label="Pasos del pedido">
            {steps.map((label, index) => {
              const content = <><span>{index < current ? <Check size={15} strokeWidth={3} /> : index + 1}</span>{label}</>;
              return <li key={label} className={index <= current ? 'co-reached' : ''}
                aria-current={current === index ? 'step' : undefined}>
                {index < current
                  ? <button type="button" disabled={busy} onClick={() => go(index === 0 ? 0 : 1)}>{content}</button>
                  : <div>{content}</div>}
              </li>;
            })}
          </ol> : !receipt && <span aria-live="polite">{count} {count === 1 ? 'artículo' : 'artículos'}</span>}
        </div>}
        {receipt ? (
          <div className="checkout-message co-grid" role="status">
            <div className="co-content">
              <div className="co-success">
                <CircleCheck size={37} />
                <div><b>Recibimos tu solicitud.</b><p>{responseByWhatsApp}</p></div>
              </div>
              <section className="co-panel">
                <h2>Referencia del pedido</h2>
                <p className="checkout-reference">{receipt.id}</p>
                <p>Confirmaremos la disponibilidad, la entrega o el retiro y la forma de pago. No se ha realizado ningún cobro.</p>
                <WhatsAppButton receipt message={orderWhatsApp(
                  receipt.lines.map(item => chatItem(item.brand, item.name, item.variant, item.quantity, item.priceMinor)),
                  commercialMoney(receipt.total),
                  { step: 'receipt', id: receipt.id, payment: receipt.payment, fulfillment: receipt.fulfillment },
                )} />
              </section>
            </div>
            <div className="co-aside">
              <aside className="co-panel co-summary">
                <h2>Tu pedido</h2>
                <ul className="co-lines">
                  {receipt.lines.map(line => <li key={line.variantId}><div className="co-item">
                    <b>{purchaseName(line.name, line.variant)}</b>
                    <div className="co-line-price">
                      <span>{line.quantity} × {commercialMoney(line.priceMinor)}</span>
                      <b>{commercialMoney(line.quantity * line.priceMinor)}</b>
                    </div>
                  </div></li>)}
                </ul>
                <p>{fulfillmentOptions.find(choice => choice.id === receipt.fulfillment)?.title}
                  {receipt.fulfillment === 'outside' && ' · Envío por cotizar'}</p>
                <p>Forma de pago: {paymentLabel(receipt.payment, receipt.fulfillment)} · Por confirmar</p>
                <div className="co-total"><span>Total de productos</span><strong>{commercialMoney(receipt.total)}</strong></div>
              </aside>
              <button type="button" className="co-next" onClick={() => { go(null); order.dismiss(); }}>Cerrar confirmación</button>
            </div>
          </div>
        ) : !lines.length && reference ? (
          <div className="basket-empty">
            <h1 ref={title} tabIndex={-1}>{pendingReference ? 'Solicitud por verificar' : 'Referencia de tu pedido'}</h1>
            <div className="co-panel" role="status">
              <p className="checkout-reference">{reference}</p>
              <p>{pendingReference
                ? 'Consulta si recibimos tu solicitud antes de volver a enviarla o hacer un pago.'
                : 'Conserva este número para consultar tu solicitud. La referencia no confirma un pago.'}</p>
            </div>
            <WhatsAppButton receipt message={orderWhatsApp([], '', {
              step: pendingReference ? 'unresolved' : 'recovered', id: reference,
            })} />
            {!pendingReference && <button type="button" className="co-link" onClick={() => { go(null); order.dismiss(); }}>Cerrar confirmación</button>}
            <ActionButton action={{ type: 'checkout', action: 'catalog' }} className="co-next">
              Ver catálogo <ChevronRight size={19} />
            </ActionButton>
          </div>
        ) : !lines.length ? (
          <div className="basket-empty">
            <span><ShoppingCart size={42} strokeWidth={1.7} /></span>
            <h1 ref={title} tabIndex={-1}>Tu carrito está vacío</h1>
            <p>Explora el catálogo y añade los productos que te interesan.</p>
            <ActionButton action={{ type: 'checkout', action: 'catalog' }} className="co-next">
              Ver catálogo <ChevronRight size={19} />
            </ActionButton>
            {!!favorites.length && <ActionButton className="co-link" action={{ type: 'shop-dialog', kind: 'favoritos' }}>
              <Heart size={18} /> Ver favoritos
            </ActionButton>}
          </div>
        ) : checkout ? (
          <WebOrderForm lines={lines} stage={current} go={go} summary={summary} />
        ) : (
          <div className="basket-layout">
            <ul className="basket-list checkout-items" aria-label="Productos en tu carrito">
              {lines.map(line => <CartItem key={line.p.id} {...line} busy={busy} liked={favorites.includes(line.p.id)} />)}
            </ul>
            {summary}
          </div>
        )}
      </section>
    </div>
  );
}
