import { useEffect, useRef, useState, type PointerEvent, type KeyboardEvent } from 'react';

export type DeliveryPoint = { lat: number; lng: number };
const initial: DeliveryPoint = {lat:18.4861,lng:-69.9312};
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const wrap=(n:number,m:number)=>((n%m)+m)%m;
const world=(z:number)=>256*2**z;
function project(p:DeliveryPoint,z:number){
 const w=world(z),r=clamp(p.lat,-85.05112878,85.05112878)*Math.PI/180;
 return {x:(p.lng+180)/360*w,y:(1-Math.asinh(Math.tan(r))/Math.PI)/2*w};
}
function unproject(x:number,y:number,z:number):DeliveryPoint {
 const w=world(z);return {lat:Math.atan(Math.sinh(Math.PI*(1-2*clamp(y,0,w)/w)))*180/Math.PI,lng:wrap(x,w)/w*360-180};
}
const coords=(p:DeliveryPoint)=>p.lat.toFixed(6)+', '+p.lng.toFixed(6);
export const navigationUrl=(p:DeliveryPoint)=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(coords(p))+'&travelmode=driving';
export const locationSuffix=(p:DeliveryPoint)=>'\nUbicación de entrega: '+coords(p);
const css=`
.delivery-location{display:grid;gap:8px;min-width:0;margin:6px 0}
.delivery-location button{font:inherit;min-height:44px;border:1px solid #c9dff1;border-radius:10px;padding:9px;background:#f5faff;color:#075a9f;cursor:pointer;font-weight:600}
.delivery-location button:disabled{opacity:.6;cursor:wait}
.delivery-location .loc-confirm{background:#0a64bb;color:white;border-color:#0a64bb}
.delivery-location .loc-row{display:flex;gap:8px;flex-wrap:wrap}
.delivery-location .loc-row button{flex:1}
.delivery-location small{font-size:12px;line-height:1.45;color:#506782}
.delivery-location a{color:#075a9f;font-weight:650;overflow-wrap:anywhere}
.loc-map{height:clamp(240px,40vh,320px);position:relative;overflow:hidden;background:#e5edf2;border:1px solid #c9dff1;border-radius:14px;touch-action:none;cursor:grab;isolation:isolate}
.loc-map:active{cursor:grabbing}
.loc-map img{position:absolute;width:256px;height:256px;max-width:none;pointer-events:none;user-select:none}
.loc-map:focus-visible{outline:2px solid #0a64bb;outline-offset:2px}
.loc-pin{position:absolute;left:50%;top:50%;width:28px;height:36px;transform:translate(-50%,-100%);pointer-events:none;filter:drop-shadow(0 2px 3px #00163755)}
.loc-attrib{position:absolute;bottom:0;right:0;padding:3px 5px;background:#fffffff0;font-size:10px;z-index:1;touch-action:auto}
.loc-zoom{position:absolute;top:8px;right:8px;display:grid;gap:5px;z-index:1}
.delivery-location .loc-zoom button{width:44px;height:44px;padding:0;background:#fff;font-size:22px}
.loc-error{color:#9b2638;font-size:13px}
`;
export function DeliveryLocation({value,onChange,selection,disabled=false}:{value:DeliveryPoint|null;onChange:(p:DeliveryPoint|null)=>void;selection?:{point:DeliveryPoint;zoom:number}|null;disabled?:boolean}){
 const [center,setCenter]=useState<DeliveryPoint>(value??initial),[zoom,setZoom]=useState(value?17:13);
 const [candidate,setCandidate]=useState(Boolean(value));
 const [size,setSize]=useState({w:0,h:0}),[offset,setOffset]=useState({x:0,y:0});
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[tileError,setTileError]=useState(false);
 const map=useRef<HTMLDivElement>(null),drag=useRef<{id:number;x:number;y:number}|null>(null),request=useRef(0);
 useEffect(()=>{return()=>{request.current++;}},[]);
 useEffect(()=>{
  if(!selection)return;
  request.current++;drag.current=null;setBusy(false);setOffset({x:0,y:0});
  setCenter(selection.point);setZoom(selection.zoom);setCandidate(true);setTileError(false);
  setMessage('Dirección localizada. Ajusta el marcador y confirma el punto exacto.');
 },[selection]);
 useEffect(()=>{const el=map.current;if(!el)return;const update=()=>setSize({w:el.clientWidth,h:el.clientHeight});update();const ro=new ResizeObserver(update);ro.observe(el);return()=>ro.disconnect();},[]);
 const moveBy=(dx:number,dy:number)=>{if(disabled)return;request.current++;setBusy(false);setCandidate(true);onChange(null);setMessage('');setCenter(p=>{const a=project(p,zoom);return unproject(a.x+dx,a.y+dy,zoom);});setTileError(false);};
 const changeZoom=(delta:number)=>{setZoom(z=>clamp(z+delta,3,19));setTileError(false);};
 function gps(){
  if(disabled)return;
  if(!navigator.geolocation){setMessage('Tu navegador no admite GPS. Selecciona el punto en el mapa.');return;}
  const id=++request.current;setBusy(true);setMessage('');
  navigator.geolocation.getCurrentPosition(p=>{
   if(request.current!==id)return;
   setCenter({lat:clamp(p.coords.latitude,-85.05112878,85.05112878),lng:p.coords.longitude});setZoom(17);setBusy(false);setTileError(false);setCandidate(true);onChange(null);
   setMessage('Ubicación encontrada. Verifica el marcador y confirma.');
  },()=>{if(request.current!==id)return;setBusy(false);setMessage('No se pudo obtener tu ubicación. Puedes mover el mapa manualmente.');},{enableHighAccuracy:true,timeout:15000,maximumAge:0});
 }
 function clear(){request.current++;setBusy(false);setCandidate(false);onChange(null);setMessage('Ubicación eliminada. Puedes usar GPS o escribir la dirección.');}
 function start(e:PointerEvent<HTMLDivElement>){
  if(disabled||!e.isPrimary||e.button!==0||(e.target instanceof Element&&e.target.closest('button,a')))return;
  drag.current={id:e.pointerId,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId);
 }
 function end(e:PointerEvent<HTMLDivElement>){
  const d=drag.current;if(!d||d.id!==e.pointerId)return;
  const dx=e.clientX-d.x,dy=e.clientY-d.y;drag.current=null;setOffset({x:0,y:0});
  if(Math.hypot(dx,dy)>5)moveBy(-dx,-dy);
  else {const box=e.currentTarget.getBoundingClientRect();moveBy(e.clientX-box.left-size.w/2,e.clientY-box.top-size.h/2);}
 }
 function keys(e:KeyboardEvent<HTMLDivElement>){
  if(disabled||e.target!==e.currentTarget)return;
  const shifts:Record<string,[number,number]>={ArrowLeft:[-64,0],ArrowRight:[64,0],ArrowUp:[0,-64],ArrowDown:[0,64]};
  if(shifts[e.key]){e.preventDefault();moveBy(...shifts[e.key]);}
  if(e.key==='+'||e.key==='='){e.preventDefault();changeZoom(1);}
  if(e.key==='-'){e.preventDefault();changeZoom(-1);}
 }
 const p=project(center,zoom),left=p.x-size.w/2,top=p.y-size.h/2,tiles:{key:string;url:string;x:number;y:number}[]=[];
 if(size.w&&size.h){
  const n=2**zoom;
  for(let y=Math.floor(top/256);y<=Math.floor((top+size.h)/256);y++){
   if(y<0||y>=n)continue;
   for(let x=Math.floor(left/256);x<=Math.floor((left+size.w)/256);x++)tiles.push({key:zoom+'/'+x+'/'+y,url:'https://tile.openstreetmap.org/'+zoom+'/'+wrap(x,n)+'/'+y+'.png',x:x*256-left,y:y*256-top});
  }
 }
 return <section className="delivery-location" aria-label="Ubicación de entrega opcional"><style>{css}</style>
  <strong>Ubicación en el mapa (opcional)</strong>
  <small>Usa el GPS y ajusta el marcador si es necesario. Al confirmar, se envían las coordenadas a Geoapify para sugerir la dirección. OpenStreetMap recibe las solicitudes de imágenes y puede conocer la zona aproximada del mapa.</small>
   <button type="button" className="loc-confirm" disabled={busy||disabled} onClick={gps}>{busy?'Buscando ubicación…':'Usar mi ubicación GPS'}</button>
   <div ref={map} className="loc-map" tabIndex={0} role="group" aria-label="Mapa de entrega. Usa flechas para mover y más o menos para acercar." onKeyDown={keys} onPointerDown={start}
    onPointerMove={e=>{const d=drag.current;if(d?.id===e.pointerId)setOffset({x:e.clientX-d.x,y:e.clientY-d.y});}}
    onPointerUp={end} onPointerCancel={()=>{drag.current=null;setOffset({x:0,y:0});}} onLostPointerCapture={()=>{drag.current=null;setOffset({x:0,y:0});}}>
    {tiles.map(t=><img key={t.key} src={t.url} alt="" draggable={false} referrerPolicy="origin" onError={()=>setTileError(true)} style={{left:t.x+offset.x,top:t.y+offset.y}}/>)}
    <svg className="loc-pin" viewBox="0 0 28 36" aria-hidden="true"><path d="M14 35C12 31 1 20 1 14a13 13 0 1 1 26 0c0 6-11 17-13 21Z" fill="#086ac0" stroke="white" strokeWidth="1.5"/><circle cx="14" cy="14" r="5" fill="white"/></svg>
    <div className="loc-zoom"><button type="button" aria-label="Acercar" disabled={zoom>=19} onClick={()=>changeZoom(1)}>+</button><button type="button" aria-label="Alejar" disabled={zoom<=3} onClick={()=>changeZoom(-1)}>−</button></div>
    <div className="loc-attrib">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors</div>
   </div>
   <small>{value?'Ubicación confirmada: '+coords(value):candidate?'Marcador: '+coords(center):'Busca una dirección, usa GPS o toca el mapa.'}</small>
   {message&&<small role="status">{message}</small>}
   {tileError&&<p className="loc-error" role="status">El mapa no está disponible por completo. Puedes usar GPS o continuar con la dirección escrita.</p>}
   <div className="loc-row">
    <button type="button" disabled={disabled||busy||!candidate||Boolean(value)} onClick={()=>{onChange({lat:Number(center.lat.toFixed(6)),lng:Number(center.lng.toFixed(6))});setMessage('Punto de entrega confirmado.');}}>{value?'Ubicación confirmada ✓':'Confirmar ubicación'}</button>
    {(candidate||value)&&<button type="button" disabled={disabled||busy} onClick={clear}>Quitar ubicación</button>}
   </div>
   {value&&<a href={navigationUrl(value)} target="_blank" rel="noopener noreferrer">Abrir en Google Maps</a>}
 </section>;
}
