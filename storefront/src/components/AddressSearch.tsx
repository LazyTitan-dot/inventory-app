import { useEffect, useRef, useState } from 'react';
import type { DeliveryPoint } from './DeliveryLocation';
export type AddressChoice=DeliveryPoint&{address:string;precision:string};
const css=`
.address-search{display:grid;gap:8px;min-width:0}
.address-search small{font-size:12px;line-height:1.45;color:#506782}
.address-search-results{display:grid;gap:4px;margin:0;padding:4px;list-style:none;border:1px solid #c9dff1;border-radius:12px;background:#fff}
.address-search-results li{min-width:0}
.address-search-results button{display:grid;gap:4px;width:100%;text-align:left;white-space:normal;overflow-wrap:anywhere;min-height:44px;border:0;border-radius:8px;padding:10px;font:inherit;color:#102843;background:#f5faff;cursor:pointer}
.address-search-results button:hover,.address-search-results button:focus-visible{background:#e3f2ff;outline:2px solid #0a64bb;outline-offset:-2px}
.address-search-results button small{color:#506782}
`;
function precisionLabel(p:string){return ['building','amenity'].includes(p)?'Edificio o lugar · verifica el punto':p==='street'?'Calle · ajusta el marcador':'Zona aproximada · ajusta el marcador';}
export function AddressSearch({onSelect,disabled=false}:{onSelect:(choice:AddressChoice)=>void;disabled?:boolean}){
 const [query,setQuery]=useState(''),[active,setActive]=useState(false),[results,setResults]=useState<AddressChoice[]>([]),[status,setStatus]=useState('');
 const cache=useRef(new Map<string,AddressChoice[]>()),pending=useRef<AbortController|null>(null);
 const text=query.trim().replace(/\s+/g,' ');
 function stop(){pending.current?.abort();pending.current=null;setActive(false);setResults([]);setStatus('');}
 useEffect(()=>{
  if(!active||disabled||text.length<4)return;
  const key=text.toLowerCase();
  const hit=cache.current.get(key);
  if(hit){setResults(hit);setStatus(hit.length?'':'No encontramos coincidencias. Añade el sector o municipio.');return;}
  const controller=new AbortController();pending.current=controller;
  const timer=window.setTimeout(()=>{
   setStatus('Buscando direcciones…');
   void (async()=>{
    try{
     const r=await fetch('/api/geocode/autocomplete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text}),cache:'no-store',signal:controller.signal});
     if(!r.ok)throw Error('Search unavailable');
     const d:unknown=await r.json();
     if(controller.signal.aborted||pending.current!==controller)return;
     const items=d&&typeof d==='object'&&'suggestions' in d&&Array.isArray(d.suggestions)?d.suggestions.filter((x):x is AddressChoice=>!!x&&typeof x.address==='string'&&typeof x.precision==='string'&&typeof x.lat==='number'&&typeof x.lng==='number'&&Number.isFinite(x.lat)&&Number.isFinite(x.lng)&&Math.abs(x.lat)<=90&&Math.abs(x.lng)<=180).slice(0,5):[];
     if(cache.current.size>=20)cache.current.delete(cache.current.keys().next().value!);
     cache.current.set(key,items);setResults(items);setStatus(items.length?'':'No encontramos coincidencias. Añade el sector o municipio.');
    }catch{if(!controller.signal.aborted)setStatus('Búsqueda no disponible. Usa GPS o selecciona el punto en el mapa.');}
   })();
  },700);
  return()=>{window.clearTimeout(timer);controller.abort();if(pending.current===controller)pending.current=null;};
 },[active,disabled,text]);
 return <section className="address-search" aria-label="Buscar dirección en República Dominicana"><style>{css}</style>
  <label>Buscar dirección en el mapa<input type="search" value={query} maxLength={160} autoComplete="off" placeholder="Calle, sector o municipio" disabled={disabled}
   onChange={e=>{pending.current?.abort();pending.current=null;setQuery(e.target.value);setResults([]);setStatus('');setActive(true);}}
   onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();stop();}if(e.key==='Enter'){e.preventDefault();}}}/></label>
  <small>Busca una dirección de República Dominicana y selecciónala. El texto de búsqueda se envía a Geoapify; añade referencias privadas solo en la dirección de entrega.</small>
  {active&&text.length>=4&&results.length>0&&<ul className="address-search-results" aria-label="Direcciones sugeridas">{results.map((item,i)=><li key={item.address+i}><button type="button" disabled={disabled} onClick={()=>{stop();setQuery(item.address.slice(0,160));onSelect(item);}}><strong>{item.address}</strong><small>{precisionLabel(item.precision)}</small></button></li>)}</ul>}
  {active&&status&&<small role="status">{status}</small>}
 </section>;
}
