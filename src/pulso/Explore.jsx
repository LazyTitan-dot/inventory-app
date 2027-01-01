import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown, ChevronLeft, ChevronRight, CirclePlay, Download, Footprints, Maximize,
  Minus, Pause, Play, Plus, Scan, ScanLine, View, X,
} from 'lucide-react';
import { businessDate } from '../lib/format';
import './Explore.css';

const actions = [
  ['walk', Footprints, 'Recorrer tienda'],
  ['ar', ScanLine, 'Ver en RA'],
  ['wide', Maximize, 'Pantalla completa'],
  ['tour', CirclePlay, 'Visita guiada'],
];

function Zoom({ controls }) {
  return <div className="pl-lens ice14">
    <button type="button" className="pl-round" aria-label="Alejar" data-cue="step" onClick={()=>controls.current?.zoom(.8)}><Minus/></button>
    <button type="button" className="pl-round" aria-label="Centrar tienda" data-cue="slide" onClick={()=>controls.current?.reset()}><Scan/></button>
    <button type="button" className="pl-round" aria-label="Acercar" data-cue="step" onClick={()=>controls.current?.zoom(1.25)}><Plus/></button>
  </div>;
}

export function Explore({ controls, wide, choose }) {
  const [expanded, setExpanded] = useState(false);
  const [compact, setCompact] = useState(()=>window.matchMedia('(max-width:510px)').matches);
  const box = useRef(null), toggle = useRef(null), menu = useRef(null);
  useEffect(()=>{
    const mq = window.matchMedia('(max-width:510px)');
    const relocate = () => { setExpanded(false); setCompact(mq.matches); };
    mq.addEventListener('change', relocate);
    return ()=>mq.removeEventListener('change', relocate);
  },[]);
  useEffect(()=>{
    if(!expanded)return;
    const outside = e => { if(!box.current?.contains(e.target))setExpanded(false); };
    document.addEventListener('pointerdown',outside,true);
    document.addEventListener('focusin',outside,true);
    return ()=>{
      document.removeEventListener('pointerdown',outside,true);
      document.removeEventListener('focusin',outside,true);
    };
  },[expanded]);
  function dismiss(){
    setExpanded(false);
    toggle.current?.focus({preventScroll:true});
  }
  function keys(e){
    if(e.key==='Escape'&&expanded){e.preventDefault();e.stopPropagation();dismiss();return;}
    if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
    e.preventDefault();
    setExpanded(true);
    const buttons = [...menu.current.querySelectorAll('button:not(:disabled)')];
    const i=buttons.indexOf(e.target), n=buttons.length;
    const next=e.key==='Home'?0:e.key==='End'?n-1:
      e.key==='ArrowUp'?((i<0?0:i)-1+n)%n:(i+1)%n;
    requestAnimationFrame(()=>buttons[next]?.focus());
  }
  return <>
    {!compact&&<Zoom controls={controls}/>}
    <div className="pl-explore-box" ref={box} onKeyDown={keys}>
      <button type="button" className="pl-explore ice14" ref={toggle} aria-expanded={expanded}
        aria-controls="pl-explore-options" onClick={()=>setExpanded(!expanded)}>
        <View/>Explorar<ChevronDown size={14}/>
      </button>
      <div ref={menu} id="pl-explore-options" className="pl-explore-menu" hidden={!expanded}>
        {actions.map(([key,Glyph,name])=><button key={key} type="button" aria-pressed={key==='wide'?wide:undefined} data-cue={key==='tour'?'handled':'slide'}
          onClick={()=>{dismiss();choose(key);}}><Glyph size={18}/>{name}</button>)}
        {compact&&<Zoom controls={controls}/>}
      </div>
    </div>
  </>;
}

// Build the USDZ locally from the same model, stock labels and visible variants as the shop.
// No live camera frame, customer data or stock information leaves the device.
export function ARPanel({ items, children }) {
  const [asset,setAsset] = useState(null);
  const [retry,setRetry] = useState(0);
  useEffect(()=>{
    const abort=new AbortController();
    let url;
    import('./StoreScene').then(m=>m.createTableSnapshot(items,abort.signal)).then(file=>{
      if(abort.signal.aborted)return;
      url=URL.createObjectURL(file);
      const look=document.createElement('a').relList.supports?.('ar')===true;
      setAsset({url,look,items});
    }).catch(()=>{if(!abort.signal.aborted)setAsset({failed:true,items});});
    return ()=>{abort.abort();if(url)URL.revokeObjectURL(url);};
  },[items,retry]);
  const current = asset?.items===items?asset:null;
  return <div className="pl-ar">
    <div className="pl-ar-preview">{children}</div>
    {!current?<p role="status">Preparando maqueta con las existencias actuales…</p>:
      current.failed?<><p role="alert">No se pudo preparar la maqueta.</p><button type="button" className="pl-save"
      onClick={()=>{setAsset(null);setRetry(retry+1);}}>Reintentar</button></>:<>
        {current.look&&<a rel="ar" href={current.url} className="pl-ar-launch" aria-label="Ver en mi mesa">
          <img alt="" src="/assets/pulso/store.webp"/>
        </a>}
        <a className="pl-ar-download" href={current.url} download="S-Mart-Living-Pulso-14.6.usdz"><Download size={18}/>Descargar USDZ</a>
        <p>{current.look?'Coloca la tienda sobre una superficie plana.':'Para verla en realidad aumentada, abre esta vista en Safari en tu iPhone o abre el archivo USDZ en Archivos.'} La maqueta conserva el stock del momento de la descarga.</p>
      </>}
  </div>;
}

export function guideSteps(data,items,orders,lastUpdated) {
  const order=orders.find(o=>o.items.some(line=>items.some(p=>p.id===line.variant_id)))||orders[0];
  const chosen=order?.items.map(line=>items.find(p=>p.id===line.variant_id)).find(Boolean);
  const product=chosen||items.find(p=>p.stock>0)||items[0];
  const today=businessDate(lastUpdated);
  const sales=new Set(data.documents.filter(d=>d.type==='sale'&&['completed','partially_returned'].includes(d.status)
    &&businessDate(new Date(d.created_at))===today).map(d=>d.id));
  const soldIds=[...new Set(data.document_items.filter(i=>sales.has(i.document_id)&&i.variant_id&&i.quantity>i.returned_quantity).map(i=>i.variant_id))];
  return [
    {tab:0,sound:'arrival',title:'Tienda',body:'Toca un producto para ver sus existencias.'},
    {tab:1,sound:'map',title:'Operaciones',body:'Cada punto señala un pedido o una entrega.',orderId:order?.id},
    {tab:0,sound:'focus',title:chosen?'Pedido #'+order.id.slice(0,6):'Productos',body:product?.name||'No hay productos activos.',ids:product?[product.id]:[]},
    {tab:0,sound:'soft',title:'Inventario',body:'Consulta las unidades disponibles y reservadas.',ids:product?[product.id]:[]},
    {tab:2,sound:'rise',title:'Inteligencia',body:'Elige un día para ver qué se vendió.'},
    {tab:0,sound:'slide',title:'Ventas de hoy',body:soldIds.length?'Productos vendidos hoy en los exhibidores.':'Aún no hay ventas de productos hoy.',ids:soldIds},
  ];
}

export function Guide({index,steps,advance,stop}){
  const [paused,setPaused]=useState(false);
  const next=useRef(advance);
  const ref=useRef(null);
  useEffect(()=>{next.current=advance;},[advance]);
  useEffect(()=>{
    ref.current.querySelector('[data-pause]').focus({preventScroll:true});
    const outside=e=>{if(!e.target.closest('.pl-guide,[data-pulso-sound]'))stop();};
    const key=e=>{if(e.key==='Escape')stop();};
    document.addEventListener('pointerdown',outside,true);
    document.addEventListener('click',outside,true);
    document.addEventListener('keydown',key);
    return ()=>{
      document.removeEventListener('pointerdown',outside,true);
      document.removeEventListener('click',outside,true);
      document.removeEventListener('keydown',key);
    };
  },[stop]);
  useEffect(()=>{
    if(paused)return;
    const timer=setTimeout(()=>next.current(index+1),3900);
    return ()=>clearTimeout(timer);
  },[index,paused]);
  const step=steps[index];
  return <section className="pl-guide" ref={ref} aria-label="Visita guiada">
    <i style={{width:(index+1)/steps.length*100+'%'}}/>
    <div className="ice14">
      <button type="button" data-cue="handled" aria-label="Anterior" disabled={!index} onClick={()=>advance(index-1)}><ChevronLeft/></button>
      <div aria-live="polite"><b>{String(index+1).padStart(2,'0')} · {step.title}</b><small>{step.body}</small></div>
      <button type="button" data-pause="" aria-label={paused?'Continuar':'Pausar'} onClick={()=>setPaused(!paused)}>{paused?<Play/>:<Pause/>}</button>
      <button type="button" data-cue="handled" aria-label="Siguiente" onClick={()=>advance(index+1)}><ChevronRight/></button>
      <button type="button" data-cue="close" aria-label="Cerrar visita" onClick={stop}><X/></button>
    </div>
  </section>;
}
