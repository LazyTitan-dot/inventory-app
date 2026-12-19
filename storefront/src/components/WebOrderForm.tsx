import {
  Banknote, Check, ChevronLeft, ChevronRight, Landmark, LocateFixed, MapPin, Package,
  Pencil, ShoppingCart, Store, Truck, UserRound, Wallet,
} from 'lucide-react';
import { CheckoutSector } from './CheckoutSector';
import { useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { Product } from '../data/contracts';
import { CheckoutDraftContext, checkoutFulfillment, checkoutLocation, dominicanProvinces, matchProvince, type CheckoutDraft } from './CheckoutDraft';
import { orderDeliveryDetails, paymentLabel, responseByWhatsApp } from './orderFulfillment';
type Line = {p: Product; n: number};

export type CheckoutStage = 0 | 1 | 2;

export function validOrderLines(lines: Line[]) {
  return lines.length > 0 && lines.length <= 20 && lines.every(({ p, n }) =>
    p.available && p.source === 'commercial' && typeof p.variantId === 'string' &&
    Number.isSafeInteger(p.priceMinor) && Number.isInteger(n) && n >= 1 && n <= (p.maxQuantity ?? 0));
}

export function WebOrderForm({ lines, stage, go, summary }: {
  lines: Line[];
  stage: CheckoutStage;
  go: (stage: CheckoutStage | null) => void;
  summary: ReactNode;
}) {
  const { draft, setDraft, order } = useContext(CheckoutDraftContext)!;
  const busy = order.phase === 'sending';
  const reviewing = order.phase === 'reviewing';
  const conflict = order.phase === 'conflict';
  const fulfillment = checkoutFulfillment(draft);
  const [gpsBusy,setGpsBusy] = useState(false);
  const [gpsStatus,setGpsStatus] = useState('');
  const lookup = useRef<AbortController|null>(null);
  const request = useRef(0);
  const stopPosition = useRef<(()=>void)|null>(null);
  useEffect(()=>()=>{lookup.current?.abort();stopPosition.current?.();request.current++;},[]);
  function cancelGps(){
    lookup.current?.abort(); stopPosition.current?.(); request.current++;
    setGpsBusy(false); setGpsStatus('');
  }
  function update(field: 'name'|'phone'|'address'|'unit'|'sector'|'city'|'province'|'postal', value:string){
    if (field !== 'name' && field !== 'phone' && (gpsBusy || gpsStatus)) cancelGps();
    setDraft(d=>({...d,[field]:value}));
  }
  function togglePickup(){
    cancelGps();
    setDraft(d=>({...d,pickup:!d.pickup}));
  }
  function autocomplete(){
    if(!navigator.geolocation){setGpsStatus('GPS no disponible. Escribe tu dirección.');return;}
    const id=++request.current;
    lookup.current?.abort();stopPosition.current?.();
    setGpsBusy(true);setGpsStatus('');
    const geo=navigator.geolocation;
    let best:GeolocationCoordinates|undefined, watch:number|undefined, wait:number|undefined, stopped=false;
    const stop=()=>{
      if(stopped)return;
      stopped=true;
      if(watch!==undefined)geo.clearWatch(watch);
      if(wait!==undefined)window.clearTimeout(wait);
      if(stopPosition.current===stop)stopPosition.current=null;
    };
    stopPosition.current=stop;
    const fallback='No pudimos identificar la dirección. Puedes escribirla o usar la ubicación de tu teléfono.';
    const resolve=async (coords:GeolocationCoordinates)=>{
      if(stopped||request.current!==id)return;
      stop();
      // A rough network location is not a reliable street or delivery address.
      const area=coords.accuracy>150;
      if(coords.latitude<17.4||coords.latitude>20.1||coords.longitude< -72.1||coords.longitude> -68.2||coords.accuracy>1500){
        setGpsBusy(false);setGpsStatus(fallback);return;
      }
      const controller=new AbortController();lookup.current=controller;
      const timeout=window.setTimeout(()=>controller.abort(),10000);
      try{
        const digits=area?3:6;
        const r=await fetch('/api/geocode/reverse',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lat:Number(coords.latitude.toFixed(digits)),lng:Number(coords.longitude.toFixed(digits)),...(area?{mode:'area'}:{})}),cache:'no-store',signal:controller.signal});
        if(!r.ok)throw Error('Address unavailable');
        const data=await r.json();
        if(request.current!==id)return;
        const c=data?.components;
        const part=(value:unknown,max=100)=>typeof value==='string'?value.trim().slice(0,max):'';
        const street=area?'':part(c?.street,240), city=part(c?.city), province=matchProvince(part(c?.province),part(c?.provinceCode));
        if(area?data?.precision!=='area'||!city||!province:!street){setGpsStatus(fallback);return;}
        const suggested: Pick<CheckoutDraft,'address'|'sector'|'city'|'province'|'postal'> = {
          address:street, sector:area?'':part(c?.neighborhood,130), city, province, postal:area?'':part(c?.postalCode,12),
        };
        // Treat the destination as a whole. A sector or postcode from a different
        // location must never be grafted onto a manually entered street.
        const fields = Object.keys(suggested) as (keyof typeof suggested)[];
        const normalize = (s:string) => s.trim().replace(/\s+/g, ' ').normalize('NFC').toLowerCase();
        if (fields.some(key => draft[key].trim() && normalize(draft[key]) !== normalize(suggested[key]))) {
          setGpsStatus('La ubicación no coincide con la dirección. Conservamos tus datos. Completa los campos que falten.');
          return;
        }
        setDraft(d=>{
          if (d.pickup || fields.some(key => d[key] !== draft[key])) return d;
          const next = {...d};
          for (const key of fields) if (suggested[key] && !d[key].trim()) next[key] = suggested[key];
          return next;
        });
        setGpsStatus(area?'Ubicación aproximada. Verifica la ciudad y la provincia y escribe la calle.':'Revisa la dirección y añade el número si falta.');
      }catch{if(request.current===id)setGpsStatus(fallback);}
      finally{window.clearTimeout(timeout);if(request.current===id){lookup.current=null;setGpsBusy(false);}}
    };
    watch=geo.watchPosition(({coords})=>{
      if(stopped||request.current!==id)return;
      if(!Number.isFinite(coords.accuracy)||coords.accuracy<0)return;
      if(!best||coords.accuracy<best.accuracy)best=coords;
      if(best.accuracy<=150){void resolve(best);return;}
      if(wait===undefined)wait=window.setTimeout(()=>{if(best)void resolve(best);},4000);
    },({code})=>{
      if(stopped||request.current!==id)return;
      if(best&&code!==1){void resolve(best);return;}
      stop();setGpsBusy(false);
      setGpsStatus(code===1?'Permiso de ubicación denegado. Escribe tu dirección.':fallback);
    },{enableHighAccuracy:true,timeout:12000,maximumAge:0});
    if(stopped)geo.clearWatch(watch);
  }
  const [error, setError] = useState('');
  const valid = validOrderLines(lines);
  const outside = fulfillment === 'outside';
  const conditions = draft.pickup
    ? 'El punto y la hora de retiro se coordinan por WhatsApp.'
    : outside
      ? 'El costo del envío se cotiza por WhatsApp antes de facturar.'
      : fulfillment
        ? 'Entrega gratis en Santo Domingo y el Distrito Nacional.'
        : 'Entrega gratis en Santo Domingo. Envíos nacionales por cotizar.';
  const location = checkoutLocation(draft);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (order.phase !== 'idle' || !valid || gpsBusy) return;
    const name = draft.name.trim();
    const phone = draft.phone.trim();
    if (name.length < 2 || !/\p{L}/u.test(name)) {
      setError('Escribe tu nombre completo.');
      return;
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 8 || digits.length > 15 || !/^\+?[\d .()-]+$/.test(phone)) {
      setError('Escribe un teléfono de WhatsApp de 8 a 15 dígitos.');
      return;
    }
    if (!fulfillment) { setError('Selecciona la provincia de entrega.'); return; }
    if (!draft.pickup && (draft.address.trim().length < 5 || draft.city.trim().length < 2)) {
      setError('Completa la dirección y la ciudad.');
      return;
    }
    const address = orderDeliveryDetails(fulfillment, location);
    if (address.length > 1000) { setError('Reduce la longitud de la dirección.'); return; }
    setError('');
    if (stage === 0) return go(1);
    if (!draft.payment) { setError('Elige una forma de pago.'); return; }
    if (stage === 1) return go(2);
    // This is the customer's preference. Staff confirm receipt of payment separately.
    const items = lines.map(({ p, n }) => ({ variantId: p.variantId!, quantity: n, priceMinor: p.priceMinor! }));
    const input = { name, phone, email: '', address, paymentMethod: draft.payment, items,
      expectedTotalMinor: items.reduce((sum, item) => sum + item.quantity * item.priceMinor, 0) };
    await order.submit(input, lines.map(line => line.p), fulfillment);
  }

  if (!valid) return <p role="status">Revisa los artículos y cantidades antes de solicitar un pedido.</p>;
  const locked = busy || reviewing;
  return (
    <form className="web-order-form co-grid checkout-grid--checkout" onSubmit={e => void submit(e)}>
      <div className="co-content">
        {stage === 0 ? (
          <section className="co-panel">
            <h2>{draft.pickup ? 'Datos para retirar' : 'Datos de contacto'}</h2>
            <div className="co-fields">
              <label className="co-field">Nombre completo
                <input name="name" autoComplete="name" value={draft.name} onChange={e => update('name', e.target.value)}
                  placeholder="Nombre y apellido" required minLength={2} maxLength={160} />
              </label>
              <label className="co-field">Teléfono de WhatsApp
                <input name="phone" type="tel" autoComplete="tel" value={draft.phone} onChange={e => update('phone', e.target.value)}
                  placeholder="809-555-0100" required minLength={8} maxLength={30} />
              </label>
            </div>
            <fieldset className="co-delivery">
              <legend>¿Cómo quieres recibir tu pedido?</legend>
              <div className="co-choices">
                {[false, true].map(pickup => (
                  <button key={String(pickup)} type="button" className="co-choice" aria-pressed={draft.pickup === pickup}
                    aria-label={pickup ? 'Pasar a retirar' : 'A domicilio'}
                    onClick={() => { if (pickup !== draft.pickup) { togglePickup(); setError(''); } }}>
                    {pickup ? <Store size={21} /> : <Truck size={21} />}
                    <b>{pickup ? 'Retiro' : 'A domicilio'}</b>
                  </button>
                ))}
              </div>
            </fieldset>
            {!draft.pickup && <>
              <div className="co-locator">
                <span>República Dominicana</span>
                <input name="country" type="hidden" value="DO" />
                <button className="checkout-gps" type="button" aria-label="Autocompletar con GPS" aria-busy={gpsBusy}
                  title="Geoapify usa tu ubicación solo para sugerir la dirección."
                  aria-description="Geoapify usa tu ubicación solo para sugerir la dirección."
                  onClick={autocomplete} disabled={gpsBusy}>
                  <LocateFixed size={19} /> {gpsBusy ? 'Buscando…' : 'Autocompletar con GPS'}
                </button>
              </div>
              {gpsStatus && <p role="status" className="co-disclosure">{gpsStatus}</p>}
              <div className="co-fields">
                <label className="co-field">Provincia
                  <select name="province" autoComplete="address-level1" value={draft.province}
                    onChange={e => update('province', e.target.value)} required>
                    <option value="" disabled>Selecciona una provincia</option>
                    {dominicanProvinces.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </label>
                <label className="co-field">Ciudad o municipio
                  <input name="city" autoComplete="address-level2" value={draft.city} placeholder="Ciudad"
                    onChange={e => update('city', e.target.value)} required minLength={2} maxLength={100} />
                </label>
                <label className="co-field co-address">Dirección
                  <input name="address" autoComplete="address-line1" value={draft.address}
                    onChange={e => update('address', e.target.value)} placeholder="Calle y número" required minLength={5} maxLength={240} />
                </label>
                <label className="co-field co-address"><span>Edificio o apartamento <small>(opcional)</small></span>
                  <input name="unit" autoComplete="address-line2" value={draft.unit} placeholder="Edificio y número"
                    onChange={e => update('unit', e.target.value)} maxLength={160} />
                </label>
                <CheckoutSector value={draft.sector} province={draft.province} city={draft.city}
                  onChange={v => update('sector', v)} onChoose={({name}) => update('sector', name)} />
                <label className="co-field"><span>Código postal <small>(opcional)</small></span>
                  <input name="postal" autoComplete="postal-code" inputMode="numeric" value={draft.postal}
                    onChange={e => update('postal', e.target.value)} maxLength={12} />
                </label>
              </div>
            </>}
            <p className="co-conditions" aria-live="polite"><MapPin size={17} />{conditions}</p>
          </section>
        ) : stage === 1 ? (
          <section className="co-panel co-pay">
            <h2>Elige tu forma de pago</h2>
            <p className="co-disclosure">Coordinaremos el pago por WhatsApp. No se hará ningún cobro al enviar el pedido.</p>
            <fieldset aria-label="Forma de pago" disabled={locked}>
              {(['transfer', 'cash'] as const).map(payment => (
                <label key={payment} className="co-choice">
                  {payment === 'transfer' ? <Landmark size={23} /> : <Banknote size={23} />}
                  <span><b>{paymentLabel(payment, fulfillment)}</b>
                    <small>{payment === 'transfer' ? 'Te confirmaremos la disponibilidad y el total antes del pago.'
                      : outside ? 'Fuera de Santo Domingo debemos confirmar esta opción antes de facturar.'
                      : draft.pickup ? 'Paga al recoger tus productos.' : 'Paga cuando recibas tus productos.'}</small></span>
                  <input type="radio" name="payment" value={payment} checked={draft.payment === payment} required
                    onChange={() => { setDraft(d => ({ ...d, payment })); setError(''); }} />
                </label>
              ))}
            </fieldset>
            <p className="co-conditions"><Package size={17} />{conditions}</p>
          </section>
        ) : (
          <section className="co-panel co-review">
            <h2>Datos del pedido</h2>
            {[
              { label: 'Contacto', icon: UserRound, text: draft.name.trim(), description: draft.phone.trim(), step: 0 as const },
              { label: draft.pickup ? 'Retiro' : 'Entrega a domicilio', icon: draft.pickup ? Store : Truck,
                text: draft.pickup ? conditions : location, description: draft.pickup ? '' : conditions, step: 0 as const },
              { label: 'Forma de pago', icon: Wallet, text: draft.payment && paymentLabel(draft.payment, fulfillment),
                description: outside && draft.payment === 'cash' ? 'Sujeto a confirmación por WhatsApp.' : responseByWhatsApp, step: 1 as const },
            ].map(({ label, icon: Icon, text, description, step }) => (
              <div key={label} className="co-review-row">
                <Icon size={21} />
                <div>
                  <b>{label}</b><p>{text}</p>
                  {description && <small>{description}</small>}
                </div>
                <button type="button" disabled={locked} className="co-link"
                  aria-label={'Editar ' + label.toLowerCase()} onClick={() => go(step)}>
                  <Pencil size={16} /> Editar
                </button>
              </div>
            ))}
            <button type="button" className="co-link" disabled={locked} onClick={() => go(null)}>
              <ShoppingCart size={17} /> Editar carrito
            </button>
          </section>
        )}
      </div>
      <div className="co-aside">
        {summary}
        <div className="checkout-submit">
          {(error || order.error) && <p role="alert" className="co-error">{error || order.error}</p>}
          {(conflict || reviewing) && <button type="button" className="co-link"
            disabled={reviewing} onClick={() => void order.review()}>
            {reviewing ? 'Actualizando…' : 'Actualizar carrito'}
          </button>}
          <small id="checkout-data-use">Usaremos tus datos solo para gestionar tu pedido y responderte por WhatsApp.</small>
          <button className="co-next web-order-submit" type="submit" aria-describedby="checkout-data-use"
            disabled={locked || gpsBusy || conflict}>
            {busy ? 'Enviando…' : stage === 2 ? <><Check size={20} /> Enviar solicitud sin pagar</>
              : <>{stage === 0 ? 'Continuar al pago' : 'Revisar pedido'} <ChevronRight size={19} /></>}
          </button>
          <button type="button" className="co-link checkout-form-back" disabled={locked}
            onClick={() => go(stage === 2 ? 1 : stage === 1 ? 0 : null)}>
            <ChevronLeft size={17} /> {['Volver', 'Volver a entrega', 'Volver a pago'][stage]}
          </button>
        </div>
      </div>
    </form>
  );
}
