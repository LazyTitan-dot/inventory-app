import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity, Bell, Boxes, ChartNoAxesCombined, Check, ChevronDown, ChevronRight,
  CircleCheck, ChevronUp, LayoutGrid, LogOut, Map, MapPin,
  Moon, PanelLeft, Plus, RefreshCw, RotateCw, Rotate3D, Search, ShoppingBag,
  SlidersHorizontal, Store, Sun, Volume2, VolumeX, X,
} from 'lucide-react';
import { useRetail } from '../state/useRetail';
import { ProductImage } from '../components/ProductImage';
import { CLASSIC_HOME } from '../lib/dashboardRoutes';
import { dashboardTasks } from '../lib/dashboard';
import { businessDate, categoryName, dateTime, matches, documentNumber, integer, money, roleLabels, shortDate } from '../lib/format';
import { canReadOrders, listOrders, storeItems } from './data';
import { isDetailedPhone } from './storeDisplay';
import { createPulsoSounds } from './uiSound';
import './Pulso.css';
import './Foundation.css';
import Parcel from './Parcel';
import PulsoDialog from './Dialog';
import { CategoryArt } from './CategoryArt';
import { ARPanel, Explore, Guide, guideSteps } from './Explore';
import Intelligence, { Ring, SalesCard } from './Charts';

const Operations = lazy(() => import('./Operations'));
const PhoneInspector = lazy(() => import('./PhoneInspector'));
const Scene = lazy(() => import('./StoreScene'));
const tabs = [['Tienda', Store], ['Operaciones', Map], ['Inteligencia', ChartNoAxesCombined]];
const labels = {sales:'Indicadores', stock:'Inventario', orders:'Pedidos web', revenue:'Indicadores', goal:'Comparativa', holdings:'Inventario', ranking:'Más vendidos', finance:'Finanzas'};
const initialLayout = { shop:['sales','stock','orders'], intel:['revenue','goal','holdings','ranking','finance'], left:false, width:0, size:0 };
const WEB='/tienda-online?vista=pedidos';
const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
};
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Private window */ }
}
function currentLayout(key) {
  const cfg=read(key,initialLayout);
  const valid=['shop','intel'].every(k=>Array.isArray(cfg[k]) && [...cfg[k]].sort().join() === [...initialLayout[k]].sort().join());
  return valid && Number.isInteger(cfg.width) && Math.abs(cfg.width)<=6 && Number.isInteger(cfg.size) && Math.abs(cfg.size)<=4 ? cfg : initialLayout;
}
class Recovery extends Component {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){
    return this.state.failed ? <div className="pl-recover" role="alert">No se pudo mostrar esta vista. <a href={CLASSIC_HOME}>Volver al resumen clásico</a></div> : this.props.children;
  }
}
function Panel({title, onClose, children}) {
  const dialog=useRef(null);
  useEffect(()=>{
    const d=dialog.current;
    d.showModal();
    return ()=>d.close();
  },[]);
  return <dialog className="pl-sheet" ref={dialog} onCancel={onClose} onClick={e=>{if(e.target===e.currentTarget)onClose();}} aria-labelledby="pl-title">
    <div><header><h2 id="pl-title">{title}</h2><Icon label="Cerrar" data-cue="close" onClick={onClose}><X/></Icon></header>{children}</div>
  </dialog>;
}
function Icon({label,children,...props}) {
  return <button type="button" className="pl-round" title={label} aria-label={label} {...props}>{children}</button>;
}
function Row({title, detail, icon, value, onClick, cue}) {
  return <button type="button" className="pl-row" data-cue={cue} onClick={onClick}>{icon}<span><b>{title}</b>{detail&&<small>{detail}</small>}</span>{value&&<em>{value}</em>}<ChevronRight size={16}/></button>;
}
function useOrders(data,lastUpdated) {
  const [result,setResult]=useState(null);
  const allowed=canReadOrders(data);
  useEffect(()=>{
    if(!allowed) return;
    const request=new AbortController();
    listOrders(data,request.signal).then(orders=>{
      if(!request.signal.aborted) setResult({orders,error:false});
    }).catch(()=>{if(!request.signal.aborted)setResult({orders:[],error:true});});
    return ()=>request.abort();
  },[allowed,data,lastUpdated]);
  return {orders:allowed ? result?.orders ?? [] : [], ordersError:allowed && !!result?.error, ordersLoading:allowed && !result};
}
function Stock({items,open}) {
  const statuses=['available','low','out'];
  const segments=['En stock','Stock bajo','Sin stock'].map((label,i)=>({
    label, value:items.filter(item=>item.state===statuses[i]).length, color:['#46defa','#b69bff','#ffbb7b'][i],
  }));
  const select=i=>open('/inventario?estado='+['available','low_stock','out'][i]);
  return <section className="ice14 board14 pl-stocks" data-pane="stock">
    <header className="pl-head"><h2>Inventario</h2><Icon label="Ver inventario" data-cue="panel" onClick={()=>open('/inventario')}><ChevronRight/></Icon></header>
    <Ring stock segments={segments} total={items.length} onSelect={select}/>
    <button data-cue="panel" className="pl-inv-foot" onClick={()=>open('/inventario')}>
      <span>{integer(items.reduce((n,p)=>n+p.stock,0))} disponibles</span><span>{integer(items.reduce((n,p)=>n+p.reserved,0))} reservadas</span>
    </button>
  </section>;
}
function Orders({pending,ordersError,ordersLoading,items,allowed,open,select,refresh}){
  return <section className="ice14 board14 pl-orders" data-pane="orders"><header className="pl-head"><h2>Pedidos web</h2>
    {!ordersError&&!ordersLoading&&allowed&&<small>{pending.length}</small>}
    {allowed&&<Icon label="Ver pedidos web" data-cue="panel" onClick={()=>open(WEB)}><ChevronRight/></Icon>}</header>
    <div className="pl-order-list">{!allowed ? <p>Sin acceso a pedidos web</p> : ordersError ?
      <button onClick={refresh}><RefreshCw size={16}/> No se pudo actualizar. Reintentar</button> : ordersLoading ? <p>Cargando pedidos…</p> :
      pending.length===0 ? <p><CircleCheck size={26}/>Sin pedidos pendientes</p> :
      pending.slice(0,3).map(order=>{
        const first=order.items[0], item=items.find(p=>p.id===first?.variant_id);
        return <button data-cue="map" className="pl-order" key={order.id} onClick={()=>select(order.id)}>
          {item?.image?<ProductImage productId={item.productId} source={item.image} alt=""/>:<ShoppingBag size={20}/>}
          <span><b>{order.customer_name || 'Pedido web'}</b><small>{first?.label ?? 'Pedido'} · #{order.id.slice(0,6)}</small></span>
          <em data-state={order.status}>{order.status==='pending'?'Pendiente':'Reservado'}</em></button>;
      })}</div><button data-cue="map" className="pl-map" onClick={()=>select(null)}><Map size={17}/>Ver mapa de pedidos<ChevronRight size={16}/></button>
  </section>;
}

function ProductDetails({ product, hidden, permissions, open, inspect, close }) {
  return <PulsoDialog kind="product" title="Detalle del producto" onClose={close}>
    {!product ? <p>Esta variante ya no está activa.</p> : <>
      <div className="pl-item-summary">
        <div className="pl-item-art">
          {product.image
            ? <ProductImage productId={product.productId} source={product.image} alt={product.name}/>
            : <CategoryArt category={product.category}/>}
        </div>
        <div className="pl-item-info">
          <small>{categoryName(product.category)}</small>
          <h3>{product.name}</h3>
          {product.price!==null && <strong>{hidden?'••••':money(product.price)}</strong>}
        </div>
      </div>
      <div className="pl-item-counts" data-stock={product.stock>0}>
        <span>{integer(product.stock)} {product.stock===1?'disponible':'disponibles'}</span>
        <span>{' · '}{integer(product.reserved)} {product.reserved===1?'reservada':'reservadas'}</span>
      </div>
      <div className="pl-item-sku"><b>SKU</b><span>{product.sku}</span></div>
      <div className="pl-item-actions">
        {isDetailedPhone(product)&&<Row icon={<Rotate3D/>} title="Examinar iPhone" onClick={()=>inspect(product)}/>}
        <Row icon={<img src="/assets/pulso/box.webp" alt=""/>} title="Abrir en inventario" onClick={()=>open('/inventario?variante='+product.id)}/>
        {permissions.purchase&&<Row icon={<img src="/assets/pulso/cart.webp" alt=""/>} title="Registrar compra" onClick={()=>open('/compras?nuevo=1&variante='+product.id)}/>}
      </div>
      {permissions.sell&&product.stock>0&&<button type="button" className="pl-save" data-cue="panel"
        onClick={()=>open('/ventas?nuevo=1&variante='+product.id)}><Plus size={21}/>Nueva venta</button>}
    </>}
  </PulsoDialog>;
}

function Day({data,items,metric,day,open,hidden}) {
  const today=t=>t && businessDate(new Date(t))===day;
  const rows=[];
  if(metric===0) {
    for(const doc of data.documents) {
      if(!today(doc.created_at))continue;
      const sale=doc.type==='sale'&&['completed','partially_returned','returned'].includes(doc.status);
      if(!sale&&doc.type!=='return')continue;
      rows.push([documentNumber(doc),doc.contact_snapshot?.name || (sale?'Venta':'Devolución'),
        hidden?'••••':money(doc.total*(sale?1:-1)),sale?'/ventas?documento='+doc.id:'/posventa']);
    }
  } else if(metric===1) {
    const byId=new Map(items.map(p=>[p.id,p]));
    for(const m of data.movements) {
      if(!today(m.created_at)||m.bucket!=='available'||!byId.has(m.variant_id))continue;
      rows.push([byId.get(m.variant_id).name,dateTime(m.created_at),integer(m.after_quantity-m.before_quantity),'/inventario?variante='+m.variant_id]);
    }
  } else {
    for(const d of data.deliveries)if(d.status==='delivered'&&today(d.delivered_at))
      rows.push([d.contact_name,d.address,'Entregada','/entregas?documento='+d.id]);
  }
  return <>
    <p>{shortDate(day+'T12:00:00Z')}</p>
    {rows.length===0&&<p>Sin movimientos registrados este día.</p>}
    {rows.map(([title,detail,value,path],i)=><Row key={i} title={title} detail={detail} value={value} onClick={()=>open(path)}/>)}
    <Row title={'Ver '+['ventas','inventario','entregas'][metric]} onClick={()=>open(['/ventas','/inventario','/entregas'][metric])}/>
  </>;
}
function Editor({tab,layout,apply}) {
  const [cfg,set]=useState(layout);
  const group=tab===2?'intel':'shop';
  function move(i,by) {
    const order=cfg[group].slice();
    order.splice(i+by,0,order.splice(i,1)[0]);
    set({...cfg,[group]:order});
  }
  return <>
    {cfg[group].map((key,i)=><div key={key} className="pl-reorder">
      <span>{labels[key]}</span>
      <Icon label={'Subir '+labels[key]} disabled={!i} onClick={()=>move(i,-1)}><ChevronUp/></Icon>
      <Icon label={'Bajar '+labels[key]} disabled={i===cfg[group].length-1} onClick={()=>move(i,1)}><ChevronDown/></Icon>
    </div>)}
    {!tab&&<><Row icon={<PanelLeft/>} title={'Paneles a la '+(cfg.left?'izquierda':'derecha')} detail="Cambiar de lado en escritorio" onClick={()=>set({...cfg,left:!cfg.left})}/>
      <label className="pl-reorder">Ancho en escritorio<input type="range" min="-6" max="6" value={cfg.width} onChange={e=>set({...cfg,width:+e.target.value})}/></label>
      <label className="pl-reorder">Altura de las tarjetas<input type="range" min="-4" max="4" value={cfg.size} onChange={e=>set({...cfg,size:+e.target.value})}/></label></>}
    <Row icon={<RotateCw/>} title="Restablecer" onClick={()=>set(initialLayout)}/>
    <button className="pl-save" onClick={()=>apply(cfg)}><Check size={18}/>Guardar cambios</button>
  </>;
}
function CatalogList({items,pick}) {
  const [query,setQuery]=useState('');
  const list=items.filter(p=>matches(query,p.name,p.sku,categoryName(p.category)));
  return <>
    <input className="pl-filter" type="search" placeholder="Modelo, categoría o SKU" aria-label="Buscar productos" value={query} onChange={e=>setQuery(e.target.value)}/>
    <p>{list.length} variantes</p>
    {list.map(p=><Row cue="handled" key={p.id} title={p.name} detail={p.sku} value={integer(p.stock)+' disp.'} onClick={()=>pick(p)}/>)}
  </>;
}
function Workspace({onLogout,loggingOut,foundation,palette,children}) {
  const {pathname,search}=useLocation();
  const inModule=!!foundation && pathname!=='/';
  const currentPath=pathname.toLowerCase().replace(/\/+$/,'');
  const inventory=inModule&&currentPath==='/inventario';
  const selling=inModule&&currentPath==='/ventas';
  const [keepScene,setKeepScene]=useState(!inModule);
  const currentDock=currentPath==='/tienda-online'&&new URLSearchParams(search).get('vista')==='pedidos'?WEB:currentPath;
  const {data,lastUpdated,refresh,refreshing,notify}=useRetail();
  const profile=data.profile, p=data.permissions;
  const navigate=useNavigate();
  const layoutKey='pulso-layout-146-'+profile.id;
  const [cfg,setCfg]=useState(()=>currentLayout(layoutKey));
  const [tab,setTab]=useState(0);
  const [panel,setPanel]=useState(null);
  const [selectedId,setSelectedId]=useState(null);
  const [mode,setMode]=useState('idle');
  const [wide,setWide]=useState(false);
  const [walking,setWalking]=useState(false);
  const [guide,setGuide]=useState(null);
  const stopGuide=useCallback(()=>setGuide(null),[]);
  const [localLight,setLocalLight]=useState(()=>read('pulso-light',false)===true);
  const light=foundation?.light??localLight, setLight=foundation?.setLight??setLocalLight;
  const soundKey='pulso-sound-146-'+profile.id;
  const [sound,setSound]=useState(()=>read(soundKey,true)!==false);
  // Keep the pin-selection callback stable so muting never recreates the map.
  const soundEnabled=useRef(sound);
  useEffect(()=>{soundEnabled.current=sound;},[sound]);
  const audio=useRef(null), controls=useRef(null);
  const [metric,setMetric]=useState(0), [days,setDays]=useState(7), [hidden,setHidden]=useState(false);
  const items=useMemo(()=>storeItems(data),[data]);
  const tasks=useMemo(()=>dashboardTasks(data,lastUpdated),[data,lastUpdated]);
  const orderState=useOrders(data,lastUpdated);
  const pending=orderState.orders.filter(o=>['pending','confirmed'].includes(o.status))
    .sort((a,b)=>Number(b.status==='pending')-Number(a.status==='pending')||Date.parse(b.created_at)-Date.parse(a.created_at));
  const name=profile.display_name||profile.email;
  const initials=name.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'SL';
  const allowed=canReadOrders(data);
  const links=[
    ['Inventario','/inventario','box'],['Ventas','/ventas','bag'],allowed&&['Pedidos',WEB,'store'],
    p.purchase&&['Compras','/compras','cart'],['Clientes','/clientes','people'],['Entregas','/entregas','truck'],
  ].filter(Boolean);
  const modules=[...links,['Cotizaciones','/cotizaciones'],['Posventa','/posventa'],['Promociones','/promociones'],
    p.purchase&&['Proveedores','/proveedores'],allowed&&['Tienda online','/tienda-online'],['Reportes','/reportes'],
    p.view_audit&&['Auditoría','/auditoria'],['Configuración','/configuracion'],['Resumen clásico',CLASSIC_HOME]].filter(Boolean);
  function close(){setPanel(null);}
  function show(key,title,props={}){setPanel({key,title,...props});}
  function pick(item,pan=0){cue('focus',pan);show('product','Detalle del producto',{id:item.id});}
  function inspect(item,pan=0){
    if(!isDetailedPhone(item))return pick(item,pan);
    cue('focus',pan);
    show('inspect','Examinar iPhone',{id:item.id});
  }
  function sales(){cue('panel');open('/ventas');}
  function open(path){
    if(foundation){
      if(path===CLASSIC_HOME){window.location.assign(CLASSIC_HOME);return;}
      close();
    }
    if(/^\/(?![\/\\])/.test(path))navigate(path);
  }
  function page(index){
    if(inModule)navigate('/');
    close();setWide(false);setWalking(false);setTab(index);setMode('idle');window.scrollTo(0,0);
  }
  function select(id){setSelectedId(id);page(1);}
  function update(){refresh().catch(()=>notify('No se pudieron actualizar los datos.'));}
  const startSound=useCallback((tag,pan)=>{
    const failed=()=>{
      audio.current?.dispose();
      audio.current=null;
      setSound(false);
      notify('El navegador no pudo activar el sonido.');
    };
    try{
      audio.current??=createPulsoSounds(failed);
      audio.current.enable(tag,pan);
    }catch{failed();}
  },[notify]);
  const cue=useCallback((tag,pan)=>{
    if(!soundEnabled.current)return;
    if(audio.current)audio.current.play(tag,pan);
    else startSound(tag,pan);
  },[startSound]);
  function endWide(){
    setWalking(false);
    setWide(false);
    controls.current?.reset();
    requestAnimationFrame(()=>document.querySelector('.pl146 .pl-explore')?.focus({preventScroll:true}));
  }
  function visit(steps,index){
    const step=steps[index];
    cue(step?.sound||'end');
    if(!step){stopGuide();page(0);controls.current?.reset();return;}
    if(step.tab===1)setSelectedId(step.orderId??null);
    if(step.tab===2)setMetric(0);
    if(index===0)controls.current?.reset();
    page(step.tab);
    setGuide({index,steps});
  }
  function choose(key){
    if(key==='walk'){setWide(true);setWalking(true);window.scrollTo(0,0);}
    if(key==='ar')show('ar','Ver en RA');
    if(key==='wide'){
      if(wide)endWide();
      else{setWide(true);window.scrollTo(0,0);}
    }
    if(key==='tour')visit(guideSteps(data,items,pending,lastUpdated),0);
  }
  function toggleSound(){
    save(soundKey,!sound);
    setSound(!sound);
    if(sound)audio.current?.mute();
    else startSound('arrival');
  }
  function buttonCue(e){
    if(!sound)return;
    const button=e.target.closest(foundation?'button, [role="button"], a.button, a.pl-logo, summary, .pv-pay input[type=radio][data-cue]':'button, [role="button"]');
    if(!button || button.disabled)return;
    const tag=button.dataset.cue || (foundation&&button.matches('.modal-heading button')?'close':'touch');
    // The toggle, map pins and product selection handle their own sounds.
    if(tag==='handled'||button.closest('.po-hud, .p146-access'))return;
    if(tag==='shop')return cue('slide',-.36);
    if(tag==='map')return cue('map');
    if(tag==='rise')return cue('rise',.36);
    if(tag==='day')return cue('soft',.28);
    cue(tag,e.clientX?2*e.clientX/window.innerWidth-1:0);
  }
  useEffect(()=>{
    const quiet=()=>{if(document.hidden)audio.current?.hush();};
    document.addEventListener('visibilitychange',quiet);
    return ()=>{
      document.removeEventListener('visibilitychange',quiet);
      audio.current?.dispose();
      audio.current=null;
    };
  },[]);
  useEffect(()=>{
    if(!wide)return;
    const dismiss=e=>{if(e.key==='Escape'&&!e.defaultPrevented&&!document.querySelector('dialog[open]'))endWide();};
    window.addEventListener('keydown',dismiss);
    return ()=>window.removeEventListener('keydown',dismiss);
  },[wide]);
  // Prime the two product workspaces off the critical path. The first tap should animate immediately.
  useEffect(()=>{
    if(!foundation||inModule||navigator.connection?.saveData)return;
    const id=setTimeout(()=>{
      void import('../pages/Catalog').then(m=>m.CatalogPage.preloadPulso()).catch(()=>{});
      void import('../pages/Commerce').then(m=>m.CommercePage.preloadPulso()).catch(()=>{});
    },650);
    return ()=>clearTimeout(id);
  },[!!foundation,inModule]);
  // Let the live shop recede in the same grid, then release its WebGL resources.
  useEffect(()=>{
    if(!inModule){setKeepScene(true);return;}
    if(matchMedia('(prefers-reduced-motion:reduce)').matches){setKeepScene(false);return;}
    const id=setTimeout(()=>setKeepScene(false),420);
    return ()=>clearTimeout(id);
  },[inModule]);
  // Keep one sound engine and the dashboard preferences alive across module changes.
  useEffect(()=>{
    if(!inModule)return;
    setPanel(null);
    setWide(false);
    setWalking(false);
    setGuide(null);
    setMode('idle');
    if(window.scrollY)window.scrollTo(0,0);
  },[inModule,pathname]);
  const metricProps={data,lastUpdated,open,cue,metric,setMetric,days,setDays,hidden,setHidden,
    onExpand:()=>page(2),onInspect:(day,index)=>show('day',['Ventas netas','Movimientos de inventario','Entregas completadas'][index],{day,index})};
  const cards={
    sales:<SalesCard key="sales" {...metricProps}/>,
    stock:<Stock key="stock" items={items} open={open}/>,
    orders:<Orders key="orders" {...orderState} pending={pending} allowed={allowed} items={items} select={select} open={open} refresh={update}/>,
  };
  const product=(panel?.key==='product'||panel?.key==='inspect')&&items.find(i=>i.id===panel.id);
  const stamp=lastUpdated.toLocaleTimeString('es-DO',{hour:'2-digit',minute:'2-digit',timeZone:'America/Santo_Domingo'});
  const loading=<div className="pl-wait" role="status">Cargando vista…</div>;
  const dock=<nav key="dock" className="pl-dock ice14" aria-label="Accesos rápidos">
    {links.map(([title,path,img])=>{
      const active=inModule&&currentDock===path;
      return <button key={title} data-cue="panel" className="pl-tool" data-bag={foundation&&img==='bag'?active:undefined} aria-current={active?'page':undefined}
        onClick={()=>{
          if(active&&selling){
            const params=new URLSearchParams(search);
            for(const key of ['vista','documento'])params.delete(key);
            open(path+(params.size?'?'+params:''));
          }else if(active&&!inventory)document.querySelector('.pf-shell .pf-page')?.scrollTo(0,0);
          else open(path);
        }}>
        {foundation&&img==='box'?<Parcel open={active}/>:<img alt="" src={'/assets/pulso/'+img+'.webp'}/>}{title}
      </button>;
    })}
    <button data-cue="panel" className="pl-more" aria-current={inModule&&!links.some(([,path])=>path===currentDock)?'page':undefined} onClick={()=>show('more','Más opciones')}><LayoutGrid/>Más</button>
    {p.sell&&<><i/><button data-cue="panel" className="pl-sale" aria-label="Nueva venta" onClick={()=>{
        const cashier=selling&&document.getElementById('pv-register');
        if(cashier)cashier.reset();
        else open('/ventas?nuevo=1');
      }}><Plus/><span>Nueva venta</span></button></>}
  </nav>;
  return <div className={'pl146'+(foundation?' pf-shell':'')+(foundation&&(inModule||tab===0)&&!wide?' pf-desk':'')+(selling?' pf-stock pf-sales':inventory?' pf-stock':inModule?' pf-module':'')+(light?' pl-light':'')+(wide?' pl-wide':'')}
    style={{'--pl-extra':cfg.width*8+'px','--pl-tall':cfg.size*12+'px'}}
    onClickCapture={buttonCue}>
    {palette}
    <div className="pl-haze" aria-hidden="true"><div/><i/><b/></div>
    <header className="pl-top">
      <Link className="pl-logo" to={foundation?'/':CLASSIC_HOME} aria-label={foundation?"Inicio de Pulso":"Volver al resumen clásico"} onClick={foundation?()=>{stopGuide();setTab(0);window.scrollTo(0,0);}:undefined}><img src="/brand/official-v1-sidebar-transparent.png" alt="S-Mart Living"/><span><Activity/>PULSO</span></Link>
      <nav className="pl-tabs ice14" aria-label="Vistas de Pulso">
        {tabs.map(([title,Glyph],i)=><button key={title} data-cue={['shop','map','rise'][i]} aria-pressed={!inModule&&i===tab} onClick={()=>page(i)}><Glyph/>{title}</button>)}
      </nav>
      <div className="pl-tools">
        {inModule?<Icon label="Actualizar información" disabled={refreshing} onClick={update}><RefreshCw className={refreshing?'spin':''}/></Icon>:tab!==1&&<Icon label="Editar paneles" onClick={()=>show('edit','Editar paneles')}><SlidersHorizontal/></Icon>}
        <Icon label="Buscar" data-cue="panel" onClick={()=>window.dispatchEvent(new Event('smartliving:search'))}><Search/></Icon>
        <Icon data-pulso-sound="" label={sound?'Silenciar':'Activar sonido'} data-cue="handled" aria-pressed={sound} onClick={toggleSound}>{sound?<Volume2/>:<VolumeX/>}</Icon>
        <Icon label="Notificaciones" data-cue="panel" onClick={()=>show('tasks','Notificaciones')}><Bell/>{!!(tasks.length+pending.length)&&<i/>}</Icon>
        <button data-cue="panel" className="pl-account" aria-label="Mi cuenta" onClick={()=>show('profile','Mi cuenta')}><b>{initials}</b><ChevronDown size={16}/></button>
      </div>
    </header>
    {inModule||tab===0?<div className={'pl-shop'+(cfg.left?' pl-left':'')}>
      {(!inModule||keepScene)&&<section className="pl-floor" aria-label="Tienda principal" inert={inModule}>
        <div className="pl-title">
          <div className="pl-wide-title"><h1>{walking?'Recorrer tienda':'Tienda principal'}</h1><button className="pl-status" title={dateTime(lastUpdated.toISOString())} disabled={refreshing} onClick={update}><MapPin/>Santo Domingo<i/>{refreshing?'Actualizando…':stamp}</button></div>
          {!walking&&<Explore controls={controls} wide={wide} choose={choose}/>}
          {wide&&<Icon label={walking?'Finalizar recorrido':'Salir de pantalla completa'} data-cue="close" onClick={endWide}><X/></Icon>}
        </div>
        <div className="pl-stage">
          <Suspense fallback={loading}><Scene items={items} onSelect={inspect} onSales={sales} controlsRef={controls} onModeChange={setMode}
            walking={walking} spotlight={guide?.steps[guide.index].ids}/></Suspense>
          {!walking&&mode!=='idle'&&<button data-cue="close" className="ice14 pl-stop" onClick={()=>controls.current?.reset()}><X size={16}/>Finalizar recorrido</button>}
        </div>
      </section>}
      {dock}
      {(!inModule||keepScene)&&<div className="pl-boards" inert={inModule}>{cfg.shop.map(k=>cards[k])}</div>}
      {inModule&&children}
    </div>:tab===2?<Intelligence {...metricProps} order={cfg.intel}/>:<Suspense fallback={loading}>
      <Operations cue={cue} data={data} open={open} hidden={hidden} selectedId={selectedId} setSelectedId={setSelectedId} {...orderState}/>
    </Suspense>}
    {guide&&<Guide {...guide} advance={i=>visit(guide.steps,i)} stop={stopGuide}/>}
    {panel?.key==='inspect'&&product&&isDetailedPhone(product)?<Suspense fallback={loading}>
      <PhoneInspector product={product} onClose={close} onDetails={()=>pick(product)}/>
    </Suspense>:panel?.key==='product'||panel?.key==='inspect'?
      <ProductDetails product={product} hidden={hidden} permissions={p} open={open} inspect={inspect} close={close}/>
      :panel&&<Panel key={panel.key} title={panel.title} onClose={close}>
      {panel.key==='edit'&&<Editor tab={tab} layout={cfg} apply={v=>{save(layoutKey,v);setCfg(v);close();}}/>}
      {panel.key==='profile'&&<>
        <p><b>{name}</b> · {roleLabels[profile.role]}</p>
        <Row title="Actualizar datos" detail={dateTime(lastUpdated.toISOString())} icon={<RefreshCw/>} onClick={()=>{close();update();}}/>
        <Row title={light?'Usar tema oscuro':'Usar tema claro'} icon={light?<Moon/>:<Sun/>} onClick={()=>{save('pulso-light',!light);setLight(!light);close();}}/>
        <Row title="Volver al resumen clásico" icon={<PanelLeft/>} onClick={()=>open(CLASSIC_HOME)}/>
        <Row title={loggingOut?'Cerrando sesión…':'Cerrar sesión'} icon={<LogOut/>} onClick={()=>{close();void onLogout();}}/>
      </>}
      {panel.key==='tasks'&&<>
        {!tasks.length&&!pending.length&&<p>Sin tareas pendientes.</p>}
        {pending.map(o=><Row cue="map" key={o.id} title={o.customer_name} detail={o.status==='pending'?'Pedido pendiente':'Pedido reservado'} onClick={()=>select(o.id)}/>)}
        {tasks.map(t=><Row key={t.id} title={t.title} detail={t.detail+' · '+t.context} onClick={()=>open(t.to)}/>)}
      </>}
      {panel.key==='more'&&<>
        <Row title="Todos los productos" icon={<Boxes/>} detail={items.length+' variantes activas'} onClick={()=>show('products','Productos')}/>
        {!inModule&&<Row cue="slide" title="Girar tienda" icon={<Rotate3D/>} onClick={()=>{close();controls.current?.orbit();}}/>}
        {modules.map(([title,path])=><Row title={title} key={path} onClick={()=>open(path)}/>)}
      </>}
      {panel.key==='ar'&&<ARPanel items={items}>
        <Suspense fallback={null}><Scene items={items} onSelect={inspect} onSales={sales}/></Suspense>
      </ARPanel>}
      {panel.key==='products'&&<CatalogList items={items} pick={pick}/>}
      {panel.key==='day'&&<Day data={data} items={items} metric={panel.index} day={panel.day} open={open} hidden={hidden}/>}
    </Panel>}
  </div>;
}
export default function Pulso(props){return <Recovery><Workspace {...props}/></Recovery>;}
