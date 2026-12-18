import { CheckoutSector } from './CheckoutSector';
import { useContext, useEffect, useRef, useState, type FormEvent } from 'react';
import type { Product } from '../data/contracts';
import { CheckoutDraftContext, checkoutFulfillment, dominicanProvinces, emptyCheckoutDraft, matchProvince, type CheckoutDraft } from './CheckoutDraft';
import { orderDeliveryDetails } from './orderFulfillment';
type Line = {p: Product; n: number};
export function WebOrderForm({lines,total,onBack,onReceipt}:{lines:Line[];total:string;onBack:()=>void;onReceipt:(id:string)=>void}) {
  const shared = useContext(CheckoutDraftContext);
  const [localDraft,setLocalDraft] = useState(emptyCheckoutDraft);
  const draft = shared?.draft ?? localDraft;
  const setDraft = shared?.setDraft ?? setLocalDraft;
  const fulfillment = checkoutFulfillment(draft);
  const [gpsBusy,setGpsBusy] = useState(false);
  const [gpsStatus,setGpsStatus] = useState('');
  const lookup = useRef<AbortController|null>(null);
  const request = useRef(0);
  const stopPosition = useRef<(()=>void)|null>(null);
  useEffect(()=>()=>{lookup.current?.abort();stopPosition.current?.();request.current++;},[]);
  const update = (field: 'name'|'phone'|'address'|'unit'|'sector'|'city'|'province'|'postal', value:string) =>
    setDraft(d=>({...d,[field]:value}));
  function togglePickup(){
    lookup.current?.abort(); stopPosition.current?.(); request.current++;
    setGpsBusy(false); setGpsStatus('');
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
        setDraft(d=>{
          // Do not mix an approximate location with a destination already typed by the buyer.
          if(area&&(d.address.trim()||d.city.trim()||d.province))return d;
          return {...d,...Object.fromEntries(Object.entries(suggested).filter(([k,v])=>v&&!d[k as keyof typeof suggested].trim()))};
        });
        setGpsStatus(area?'Ubicación aproximada. Verifica la ciudad y la provincia y escribe la calle.':'Revisa la dirección y añade el número si falta.');
      }catch{if(request.current===id)setGpsStatus(fallback);}
      finally{if(request.current===id)setGpsBusy(false);}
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
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [conflict,setConflict]=useState(false);
  const [reviewing,setReviewing]=useState(false);
  const [reviewed,setReviewed]=useState(false);
  const attempt=useRef<{body:string;id:string}|null>(null);
  const running=useRef(false);
  const valid=lines.length>0&&lines.length<=20&&lines.every(({p,n})=>p.source==='commercial'&&typeof p.variantId==='string'&&Number.isSafeInteger(p.priceMinor)&&Number.isInteger(n)&&n>=1&&n<=(p.maxQuantity??0));
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); if(running.current||!valid||gpsBusy)return;
    const f=new FormData(e.currentTarget);
    const val=(key:string)=>String(f.get(key)??'').trim();
    if(!fulfillment){setError('Selecciona la provincia de entrega.');return;}
    if(fulfillment!=='pickup'&&(val('address').length<5||val('city').length<2)){setError('Completa la dirección y la ciudad.');return;}
    const deliveryAddress=[val('address'),val('unit'),val('sector'),val('city'),val('province'),val('postal')&&'Código postal: '+val('postal')].filter(Boolean).join(', ');
    const items=lines.map(({p,n})=>({variantId:p.variantId,quantity:n,priceMinor:p.priceMinor}));
    const input={name:val('name'),phone:val('phone'),email:'',address:orderDeliveryDetails(fulfillment,deliveryAddress),items,expectedTotalMinor:items.reduce((a,i)=>a+i.quantity*(i.priceMinor??0),0)};
    if(input.address.length>1000){setError('Reduce la longitud de la dirección.');return;}
    const body=JSON.stringify(input);
    if(attempt.current?.body!==body)attempt.current={body,id:crypto.randomUUID()};
    const id=attempt.current.id;
    running.current=true;setBusy(true);setError('');setConflict(false);setReviewed(false);
    try {
      const r=await fetch('/api/orders/v1',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...input,id}),cache:'no-store',signal:AbortSignal.timeout(20000)});
      if(!r.ok){setConflict(r.status===409);setError(r.status===409?'El precio o las existencias cambiaron. Actualiza tu carrito antes de enviar la solicitud.':r.status===429?'Hay demasiadas solicitudes. Inténtalo más tarde.':'No se pudo enviar el pedido. Inténtalo nuevamente sin cambiar los datos.');return;}
      const result:unknown=await r.json();
      if(!result||typeof result!=='object'||!('id' in result)||result.id!==id||!('status' in result)||result.status!=='received')throw Error('Respuesta inválida');
      setDraft(emptyCheckoutDraft());
      onReceipt(id);
    } catch {setError('No se pudo confirmar la recepción. Intenta de nuevo sin cambiar los datos para evitar duplicados.');}
    finally{running.current=false;setBusy(false);}
  }
  if(!valid)return <p role="status">Revisa los artículos y cantidades antes de solicitar un pedido.</p>;
  return <form className="web-order-form" onSubmit={(e)=>void submit(e)}>
    <fieldset disabled={busy} className="checkout-fields">
      <section className="checkout-address" aria-label={draft.pickup?'Datos para retirar':'Agregar una nueva dirección'}>
        <h3>{draft.pickup?'Datos para retirar':'Agregar una nueva dirección'}</h3>
        <button className="checkout-pickup-link" type="button" onClick={togglePickup}>
          {draft.pickup?'Prefiero entrega a domicilio':'Pasar a retirar'}
        </button>
        {draft.pickup ? <p className="checkout-address-feedback">Coordinamos el retiro por WhatsApp.</p> : <>
          <div className="checkout-address-locator">
            <span>Ahorra tiempo. Autocompletar tu ubicación actual</span>
            <button className="checkout-gps" type="button" aria-label="Autocompletar con GPS" title="Geoapify usa tu ubicación solo para sugerir la dirección." aria-description="Geoapify usa tu ubicación solo para sugerir la dirección." onClick={autocomplete} disabled={gpsBusy}>{gpsBusy?'Buscando…':'Autocompletar'}</button>
          </div>
          {gpsStatus&&<span role="status" className="checkout-address-feedback">{gpsStatus}</span>}
          <label>País o región<select name="country" autoComplete="country"><option value="DO">República Dominicana</option></select></label>
        </>}
        <label>Nombre completo<input name="name" autoComplete="name" value={draft.name} onChange={e=>update('name',e.target.value)} required minLength={2} maxLength={160}/></label>
        <label>Número de teléfono<input name="phone" type="tel" autoComplete="tel" value={draft.phone} onChange={e=>update('phone',e.target.value)} required minLength={8} maxLength={30}/></label>
        {!draft.pickup&&<>
          <label>Dirección<input name="address" autoComplete="address-line1" value={draft.address} onChange={e=>update('address',e.target.value)} placeholder="Calle y número" required minLength={5} maxLength={240}/></label>
          <input aria-label="Edificio o apartamento (opcional)" name="unit" autoComplete="address-line2" value={draft.unit} onChange={e=>update('unit',e.target.value)} placeholder="Edificio o apartamento (opcional)" maxLength={160}/>
          <label>Ciudad<input name="city" autoComplete="address-level2" value={draft.city} onChange={e=>update('city',e.target.value)} required minLength={2} maxLength={100}/></label>
          <label>Estado / Provincia / Región<select name="province" autoComplete="address-level1" value={draft.province} onChange={e=>update('province',e.target.value)} required>
            <option value="" disabled>Selecciona una provincia</option>
            {dominicanProvinces.map(p=><option key={p} value={p}>{p}</option>)}
          </select></label>
          <CheckoutSector value={draft.sector} province={draft.province} city={draft.city}
            onChange={v=>update('sector',v)} onChoose={({name})=>update('sector',name)}/>
          <label>Código postal (opcional)<input name="postal" autoComplete="postal-code" inputMode="numeric" value={draft.postal} onChange={e=>update('postal',e.target.value)} maxLength={12}/></label>
        </>}
      </section>
    </fieldset>
    {error&&<p role="alert" className="web-order-error">{error}</p>}
    {conflict&&shared&&<button type="button" className="commerce-secondary" disabled={reviewing} onClick={async()=>{
      setReviewing(true);
      try { await shared.reviewCart(); setConflict(false); setError(''); setReviewed(true); }
      finally { setReviewing(false); }
    }}>{reviewing?'Actualizando…':'Actualizar carrito'}</button>}
    {reviewed&&<p role="status">Revisa los artículos y el total antes de enviar la solicitud.</p>}
    <div className="checkout-submit">
      <div><span>{fulfillment==='outside'||!fulfillment?'Total de productos':'Total del pedido'}</span><strong>{total}</strong></div>
      <small id="checkout-data-use">Usaremos tus datos solo para gestionar tu pedido y responderte por WhatsApp.</small>
      <button className="commerce-primary web-order-submit" type="submit" aria-describedby="checkout-data-use" disabled={busy||gpsBusy||conflict||reviewing}>{busy?'Enviando…':'Enviar solicitud sin pagar'}</button>
    </div>
    <button type="button" className="checkout-back checkout-form-back" disabled={busy} onClick={onBack}>Volver</button>
  </form>;
}
