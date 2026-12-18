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
export function AddressSearch({value,onChange,onSelect,disabled=false,outside=false}:{outside?:boolean;value:string;onChange:(value:string)=>void;onSelect:(choice:AddressChoice)=>void;disabled?:boolean}){
 const [active,setActive]=useState(false),[results,setResults]=useState<AddressChoice[]>([]),[status,setStatus]=useState('');
 const cache=useRef(new Map<string,AddressChoice[]>()),pending=useRef<AbortController|null>(null);
 const [typed,setTyped]=useState('');
 const text=typed.trim().replace(/\s+/g,' ');
 function stop(){pending.current?.abort();pending.current=null;setActive(false);setResults([]);setStatus('');}
 useEffect(()=>{
  if(!active||typed!==value||disabled||text.length<4||text.length>160)return;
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
    }catch{if(!controller.signal.aborted)setStatus('No se pudieron cargar sugerencias. Puedes escribir la dirección completa.');}
   })();
  },700);
  return()=>{window.clearTimeout(timer);controller.abort();if(pending.current===controller)pending.current=null;};
 },[active,disabled,text,typed,value]);
 return <section className="address-search" aria-label="Dirección en República Dominicana"><style>{css}</style>
  <label>{outside?'Dirección, municipio y provincia':'Calle, número y sector'}<input name="address" type="text" value={value} required minLength={5} maxLength={450} autoComplete="address-line1" placeholder={outside?'Calle, número, sector, municipio y provincia':'Ej.: Av. Sarasota 32, Bella Vista'} disabled={disabled}
   onChange={e=>{pending.current?.abort();pending.current=null;onChange(e.target.value);setTyped(e.target.value);setResults([]);setStatus('');setActive(true);}}
   onKeyDown={e=>{if(e.key==='Escape'&&active){e.preventDefault();stop();}if(e.key==='Enter'){e.preventDefault();stop();}}}/></label>
  {active&&typed===value&&text.length>=4&&results.length>0&&<ul className="address-search-results" aria-label="Direcciones sugeridas">{results.map((item,i)=><li key={item.address+i}><button type="button" disabled={disabled} onClick={()=>{stop();onSelect(item);}}><strong>{item.address}</strong><small>{precisionLabel(item.precision)}</small></button></li>)}</ul>}
  {active&&typed===value&&status&&<small role="status">{status}</small>}
 </section>;
}
