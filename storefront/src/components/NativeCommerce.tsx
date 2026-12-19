import { purchaseName } from '../data/product-facts';
import { cardImage } from '../integration/catalog-image';
import { useContext, useEffect, useId, useRef, useState } from 'react';
import type { Product } from '../data/contracts';
import { checkoutStyles } from './checkoutStyles';
import { WebOrderForm } from './WebOrderForm';
import { ActionButton } from './NativeEvents';
import { coverFraming, Icon } from './NativeCatalog';
import { commercialMoney } from '../data/commercial/contract';
import { CheckoutDraftContext, checkoutFulfillment } from './CheckoutDraft';
import { fulfillmentOptions, responseByWhatsApp, storeWhatsApp } from './orderFulfillment';

const cartWhatsAppMessage = 'Hola, necesito ayuda con mi carrito o quisiera facturar mi compra por WhatsApp.';

function WhatsAppButton({ reference, message }: { reference?: string; message?: string } = {}) {
  const phone = new URL(storeWhatsApp.url);
  const text = reference ? `Hola, quisiera consultar mi pedido. Referencia: ${reference}` : message;
  if (text) phone.searchParams.set('text', text);
  return <a className="checkout-whatsapp" href={phone.href} target="_blank" rel="noopener noreferrer">
    <svg viewBox="0 0 24 24" fill="currentColor" width="19" height="19" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.55 14.94L2 22l5.19-1.36a9.92 9.92 0 0 0 14.77-8.71A9.93 9.93 0 0 0 12.04 2Zm0 18.17a8.26 8.26 0 0 1-4.2-1.13l-.31-.18-3.08.8.82-3-.2-.32a8.24 8.24 0 1 1 6.97 3.83Zm4.53-6.16c-.25-.12-1.47-.72-1.7-.8-.22-.09-.39-.13-.55.12-.17.24-.64.8-.79.97-.14.16-.28.18-.53.06-1.53-.76-2.53-1.37-3.54-3.1-.27-.46.27-.43.77-1.42.09-.17.05-.31-.02-.44-.06-.12-.55-1.34-.75-1.83-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.66.3-.22.25-.86.85-.86 2.07s.88 2.4 1 2.56c.13.17 1.75 2.67 4.23 3.74 1.58.69 2.2.74 2.99.62.48-.07 1.46-.6 1.67-1.18.21-.58.21-1.08.15-1.18-.06-.1-.22-.16-.47-.28Z"/></svg>
    {reference ? 'Consultar mi pedido' : <>WhatsApp <span>{storeWhatsApp.number}</span></>}
  </a>;
}

const arrow = <Icon name="chevron-right" />;
function CartItem({ p, n, busy }: { p: Product; n: number; busy: boolean }) {
  const scale = coverFraming(p.id, p.img)?.catalog;
  return (
    <article className="commerce-item">
      <div className="commerce-photo">
        <img {...cardImage(p.img, scale, true)} alt={p.name} style={scale ? { transform: `scale(${scale})` } : undefined} />
      </div>
      <div className="commerce-item-info">
        <span className="commerce-item-brand">
          {p.brand} · {p.cat}
        </span>
        <div className="commerce-item-name">{purchaseName(p.name, p.variantName)}</div>
        <strong className="commerce-item-price">
          {p.priceMinor !== undefined
            ? commercialMoney(p.priceMinor)
            : commercialMoney(Math.round(p.price * 100))}
        </strong>
        <small className="checkout-compact-quantity">{n} {n === 1 ? 'unidad' : 'unidades'}</small>
      </div>
      <div className="commerce-item-actions">
        <div className="commerce-quantity">
          <ActionButton
            action={{ type: 'cart-quantity', id: p.id, delta: -1 }}
            type="button"
            data-commerce-qty="-1"
            data-item={p.id}
            aria-label={'Disminuir ' + p.name}
            disabled={busy || n === 1}
          >
            −
          </ActionButton>
          <span aria-live="polite">{n}</span>
          <ActionButton
            action={{ type: 'cart-quantity', id: p.id, delta: 1 }}
            type="button"
            data-commerce-qty="1"
            data-item={p.id}
            aria-label={'Aumentar ' + p.name}
            disabled={busy || n >= (p.maxQuantity ?? 9)}
          >
            +
          </ActionButton>
        </div>
        <ActionButton
          action={{ type: 'cart-remove', id: p.id }}
          type="button"
          data-commerce-remove={p.id}
          disabled={busy}
          className="commerce-remove"
        >
          Eliminar
        </ActionButton>
      </div>
    </article>
  );
}
export function Commerce(props: { lines: { p: Product; n: number }[]; subtotal: number }) {
  const { draft, order } = useContext(CheckoutDraftContext)!;
  const { receipt } = order;
  const busy = order.phase === 'sending' || order.phase === 'reviewing';
  const fulfillment = checkoutFulfillment(draft);
  const [checkout, setCheckout] = useState(false);
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const summaryId = useId();
  const title = useRef<HTMLHeadingElement>(null);
  const changeStep = useRef(false);
  const step = receipt ? 'receipt' : !props.lines.length ? 'empty' : (checkout || busy) ? 'checkout' : 'cart';
  const total = commercialMoney(Math.round(props.subtotal * 100));
  const count = props.lines.reduce((sum, line) => sum + line.n, 0);
  useEffect(() => {
    if (!changeStep.current && step !== 'receipt') return;
    changeStep.current = false;
    title.current?.focus();
  }, [step]);
  const go = (open: boolean) => {
    changeStep.current = true;
    setCheckout(open);
    setSummaryExpanded(false);
  };
  const items = props.lines.map((l) => <CartItem key={l.p.id} {...l} busy={busy} />);
  return (
    <div className="checkout-shell">
      <style>{checkoutStyles}</style>
      <div className="checkout-path" aria-label="Etapas del pedido">
        {step === 'checkout'
          ? <button className="checkout-back" type="button" disabled={busy} onClick={() => go(false)}>‹ Volver al carrito</button>
          : <ActionButton action={{ type: 'checkout', action: 'catalog' }} className="checkout-back">
              {arrow} Volver al catálogo
            </ActionButton>}
        {(step === 'cart' || step === 'checkout') && <span className="checkout-steps">
          <span aria-current={step === 'cart' ? 'step' : undefined}>1. Carrito</span>
          <span aria-hidden="true">›</span>
          <span aria-current={step === 'checkout' ? 'step' : undefined}>2. Recibir pedido</span>
        </span>}
      </div>
      <h2 ref={title} tabIndex={-1} className="checkout-title">
        {step === 'receipt' ? 'Pedido recibido' : step === 'checkout' ? 'Completa tu pedido' : 'Tu carrito'}
      </h2>
      {receipt ? (
        <div className="checkout-panel checkout-message" role="status">
          {receipt.lines.map(line => <p key={line.variantId}>
            <b>{purchaseName(line.name, line.variant)}</b>
            <br />{line.quantity} × {commercialMoney(line.priceMinor)} · {commercialMoney(line.quantity * line.priceMinor)}
          </p>)}
          <p><b>Total de productos {commercialMoney(receipt.total)}</b></p>
          <p>{fulfillmentOptions.find(choice => choice.id === receipt.fulfillment)?.title}
            {receipt.fulfillment === 'outside' && ' · Envío por cotizar'}
          </p>
          <p><b>Referencia del pedido</b></p>
          <p className="checkout-reference">{receipt.id}</p>
          <p>{responseByWhatsApp} Confirmaremos la disponibilidad, la entrega o el retiro y la forma de pago. No se ha realizado ningún cobro.</p>
          <WhatsAppButton reference={receipt.id} />
          <button type="button" className="commerce-secondary" onClick={() => { setCheckout(false); order.dismiss(); }}>Cerrar confirmación</button>
        </div>
      ) : step === 'empty' ? (
        <div className="checkout-panel checkout-message">
          <p>Tu carrito está vacío.</p>
          <ActionButton action={{ type: 'checkout', action: 'catalog' }} className="commerce-primary">Seguir explorando</ActionButton>
        </div>
      ) : (
        <div className={`checkout-grid checkout-grid--${step}`}>
          {step === 'cart' && <section className="checkout-panel checkout-items" aria-label="Productos en tu carrito">
            <h3>Productos <span>{count}</span></h3>
            {items}
          </section>}
          <aside className="checkout-panel checkout-summary commerce-summary" aria-label="Resumen del pedido"
            data-summary-expanded={step === 'checkout' ? summaryExpanded : undefined}>
            <div className="checkout-summary-heading">
              <h3>Resumen del pedido</h3>
              {step === 'checkout' && <button type="button" className="checkout-summary-toggle"
                aria-expanded={summaryExpanded} aria-controls={`${summaryId}-subtotal ${summaryId}-payment`}
                onClick={() => setSummaryExpanded(value => !value)}>
                {summaryExpanded ? 'Ocultar detalles' : 'Ver detalles'}
                <Icon name="chevron-right" />
              </button>}
            </div>
            {step === 'checkout' && <div className="checkout-summary-items">{items}</div>}
            <div className="checkout-totals">
              <div className="checkout-subtotal" id={`${summaryId}-subtotal`}><span>Subtotal</span><b>{total}</b></div>
              {step==='cart'||fulfillment==='santo-domingo'
                ? <div><span>Entrega en Santo Domingo</span><b className="checkout-free">Gratis</b></div>
                : fulfillment==='outside' ? <div><span>Envío fuera de Santo Domingo</span><b>Por cotizar</b></div>
                : fulfillment==='pickup' ? <div><span>Retiro</span><b>Por coordinar</b></div>
                : null}
              <div className="checkout-total"><span>{step==='cart'||!fulfillment||fulfillment==='outside'?'Total de productos':'Total'} <small>ITBIS incluido</small></span><strong>{total}</strong></div>
            </div>
            <div className="checkout-payment" id={`${summaryId}-payment`}>
              <b>Formas de pago</b>
              <p>{step==='checkout'&&fulfillment==='pickup'?'Transferencia bancaria o efectivo al retirar.':step==='checkout'&&fulfillment==='outside'?'Transferencia. Contra entrega por confirmar.':'Transferencia bancaria o efectivo contra entrega.'}</p>
              <p>{responseByWhatsApp}</p>
              {step==='cart'&&<small>Retiro disponible. Envíos nacionales por cotizar.</small>}
              {step==='checkout'&&fulfillment==='outside'&&<p>Envío por cotizar vía WhatsApp.</p>}
              <WhatsAppButton message={step === 'cart' ? cartWhatsAppMessage : undefined} />
            </div>
            {step === 'cart' && <button type="button" className="commerce-primary web-order-submit" disabled={busy} onClick={() => go(true)}>Continuar con el pedido</button>}
          </aside>
          {step === 'checkout' && <section className="checkout-panel checkout-details" aria-label="Contacto y entrega">
            <WebOrderForm lines={props.lines} total={total} onBack={() => go(false)} />
          </section>}
        </div>
      )}
    </div>
  );
}
