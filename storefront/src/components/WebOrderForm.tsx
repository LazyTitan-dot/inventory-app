import { AddressSearch, type AddressChoice } from './AddressSearch';
import { DeliveryLocation, locationSuffix, type DeliveryPoint } from './DeliveryLocation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Product } from '../data/contracts';
const styles="/* Scoped to the new checkout form; no changes to accepted catalog geometry. */\n.web-order-form{display:grid;gap:12px;margin-top:16px;min-width:0;color:inherit}\n.web-order-form fieldset{border:0;padding:0;margin:0;display:grid;gap:12px;min-width:0}\n.web-order-form label{display:grid;gap:6px;font-size:14px;text-align:left;min-width:0}\n.web-order-form input:not([type=checkbox]),.web-order-form textarea{font:inherit;box-sizing:border-box;width:100%;min-width:0;border:1px solid #abbfd0;background:#fff;color:#13283e;border-radius:10px;padding:11px;min-height:44px}\n.web-order-form textarea{resize:vertical}\n.web-order-form input:focus-visible,.web-order-form textarea:focus-visible,.web-order-submit:focus-visible{outline:3px solid #21bee7;outline-offset:2px}\n.web-order-form .web-order-consent{display:flex;gap:8px;align-items:flex-start}\n.web-order-consent input{flex:none;margin-top:3px;width:18px;height:18px}\n.web-order-submit{width:100%;min-height:44px;background:#0a64bb;color:#fff;border:0;border-radius:12px;padding:12px;font:inherit;font-weight:600;cursor:pointer}\n.web-order-submit:disabled{opacity:.6;cursor:wait}\n.web-order-error{color:#b52d42;overflow-wrap:anywhere}\n";

type Line = {p: Product; n: number};
export function WebOrderForm({lines,onReceipt}:{lines:Line[];onReceipt:(id:string)=>void}) {
  const [open,setOpen]=useState(false);
  const [location,setLocation]=useState<DeliveryPoint|null>(null);
  const [mapSelection,setMapSelection]=useState<{point:DeliveryPoint;zoom:number}|null>(null);
  const chosenAddress=useRef<AddressChoice|null>(null);
  const [address,setAddress]=useState('');
  const [suggestion,setSuggestion]=useState('');
  const [geoStatus,setGeoStatus]=useState('');
  const [geoBusy,setGeoBusy]=useState(false);
  const lookup=useRef<AbortController|null>(null);
  const lastAuto=useRef('');
  const addressRef=useRef('');
  useEffect(()=>()=>lookup.current?.abort(),[]);
  function updateAddress(value:string){addressRef.current=value;setAddress(value);}
  function chooseAddress(choice:AddressChoice){
    lookup.current?.abort();lookup.current=null;
    setLocation(null);setSuggestion('');setGeoBusy(false);
    chosenAddress.current=choice;
    const point={lat:choice.lat,lng:choice.lng};
    setMapSelection({point,zoom:['building','amenity'].includes(choice.precision)?18:choice.precision==='street'?16:14});
    lastAuto.current=choice.address;updateAddress(choice.address);
    setGeoStatus('Dirección seleccionada. Confirma el punto de entrega en el mapa.');
  }
  function selectLocation(p:DeliveryPoint|null){
    lookup.current?.abort();lookup.current=null;
    setLocation(p);setSuggestion('');setGeoStatus('');setGeoBusy(false);
    const chosen=chosenAddress.current;
    chosenAddress.current=null;setMapSelection(null);
    if(p&&chosen&&Math.abs(p.lat-chosen.lat)<0.000001&&Math.abs(p.lng-chosen.lng)<0.000001){
      setGeoStatus('Punto confirmado. Verifica la dirección y añade referencias.');return;
    }
    if(lastAuto.current&&addressRef.current===lastAuto.current)updateAddress('');
    lastAuto.current='';
    if(!p)return;
    const controller=new AbortController();lookup.current=controller;setGeoBusy(true);setGeoStatus('Buscando dirección aproximada…');
    void (async()=>{
      try{
        const response=await fetch('/api/geocode/reverse',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p),cache:'no-store',signal:controller.signal});
        if(!response.ok)throw Error('Lookup unavailable');
        const data:unknown=await response.json();
        if(controller.signal.aborted||lookup.current!==controller)return;
        const found=data&&typeof data==='object'&&'address' in data&&typeof data.address==='string'?data.address:'';
        if(!found){setGeoStatus('No pudimos identificar una calle cercana con suficiente precisión. El punto está guardado; escribe la dirección manualmente.');return;}
        if(!addressRef.current.trim()||addressRef.current===lastAuto.current){
          lastAuto.current=found;updateAddress(found);setGeoStatus('Calle sugerida según el mapa. Verifica el nombre y añade el número y las referencias.');
        }else{
          setSuggestion(found);setGeoStatus('Calle sugerida. Compara con el mapa antes de usarla; puedes conservar lo que escribiste.');
        }
      }catch{if(!controller.signal.aborted)setGeoStatus('No se pudo obtener la dirección. Puedes escribirla manualmente.');}
      finally{if(lookup.current===controller&&!controller.signal.aborted)setGeoBusy(false);}
    })();
  }
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const attempt=useRef<{body:string;id:string}|null>(null);
  const running=useRef(false);
  const valid=lines.length>0&&lines.length<=20&&lines.every(({p,n})=>p.source==='commercial'&&typeof p.variantId==='string'&&Number.isSafeInteger(p.priceMinor)&&Number.isInteger(n)&&n>=1&&n<=(p.maxQuantity??0));
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); if(running.current||!valid||geoBusy)return;
    const f=new FormData(e.currentTarget);
    const items=lines.map(({p,n})=>({variantId:p.variantId,quantity:n,priceMinor:p.priceMinor}));
    const input={name:String(f.get('name')??'').trim(),phone:String(f.get('phone')??'').trim(),email:String(f.get('email')??'').trim(),address:String(f.get('address')??'').trim()+(location?locationSuffix(location):''),items,expectedTotalMinor:items.reduce((a,i)=>a+i.quantity*(i.priceMinor??0),0)};
    if(input.address.length>1000){setError('Reduce la longitud de la dirección para incluir la ubicación.');return;}
    if(!f.get('consent')) {setError('Autoriza el uso de tus datos para gestionar el pedido.');return;}
    const body=JSON.stringify(input);
    if(attempt.current?.body!==body)attempt.current={body,id:crypto.randomUUID()};
    const id=attempt.current.id;
    running.current=true;setBusy(true);setError('');
    try {
      const r=await fetch('/api/orders/v1',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...input,id}),cache:'no-store',signal:AbortSignal.timeout(20000)});
      if(!r.ok){setError(r.status===409?'El precio o las existencias cambiaron. Actualiza el catálogo y revisa tu carrito.':r.status===429?'Hay demasiadas solicitudes. Inténtalo más tarde.':'No se pudo enviar el pedido. Inténtalo nuevamente sin cambiar los datos.');return;}
      const result:unknown=await r.json();
      if(!result||typeof result!=='object'||!('id' in result)||result.id!==id||!('status' in result)||result.status!=='received')throw Error('Respuesta inválida');
      onReceipt(id);
    } catch {setError('No se pudo confirmar la recepción. Intenta de nuevo sin cambiar los datos para evitar duplicados.');}
    finally{running.current=false;setBusy(false);}
  }
  if(!valid)return <p role="status">Revisa los artículos y cantidades antes de solicitar un pedido.</p>;
  if(!open)return <><style>{styles}</style><button type="button" className="commerce-primary web-order-submit" onClick={()=>setOpen(true)}>Solicitar pedido</button></>;
  return <><style>{styles}</style><form className="web-order-form" onSubmit={(e)=>void submit(e)}>
    <h3>Contacto y entrega</h3>
    <fieldset disabled={busy}>
      <label>Nombre completo<input name="name" autoComplete="name" required minLength={2} maxLength={160}/></label>
      <label>Teléfono / WhatsApp<input name="phone" type="tel" autoComplete="tel" required minLength={8} maxLength={30}/></label>
      <label>Correo electrónico (opcional)<input name="email" type="email" autoComplete="email" maxLength={254}/></label>
      <AddressSearch onSelect={chooseAddress} disabled={busy}/>
      <DeliveryLocation value={location} onChange={selectLocation} selection={mapSelection} disabled={busy}/>
      <label>Dirección de entrega<textarea name="address" autoComplete="street-address" placeholder="Calle, número, sector y referencia de entrega" required minLength={5} maxLength={location?900:1000} rows={3} value={address} onChange={e=>updateAddress(e.target.value)}/></label>
      {geoStatus&&<small role="status">{geoStatus}</small>}
      {suggestion&&<div><small>{suggestion}</small><button type="button" className="commerce-secondary" onClick={()=>{lastAuto.current=suggestion;updateAddress(suggestion);setSuggestion('');setGeoStatus('Verifica la calle y añade el número y las referencias.');}}>Usar dirección sugerida</button></div>}
      <small>Dirección aproximada por <a href="https://www.geoapify.com/" target="_blank" rel="noopener">Geoapify</a> · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors</small>
      <label className="web-order-consent"><input name="consent" type="checkbox" required/> Autorizo a S-mart Living a utilizar estos datos exclusivamente para gestionar mi pedido y contactarme.</label>
      <p>No ingreses datos de tarjetas. El pedido queda pendiente de confirmación.</p>
      <button className="commerce-primary web-order-submit" type="submit" disabled={busy||geoBusy}>{busy?'Enviando…':geoBusy?'Buscando dirección…':'Enviar pedido'}</button>
      <button type="button" className="commerce-secondary" onClick={()=>{lookup.current?.abort();lookup.current=null;setGeoBusy(false);setGeoStatus('');setOpen(false);}}>Volver</button>
    </fieldset>
    {error&&<p role="alert" className="web-order-error">{error}</p>}
  </form></>;
}
