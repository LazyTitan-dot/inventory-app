import { useEffect, useRef, useState } from 'react';
import { ChevronRight, ExternalLink, MapPin, Search, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useRetail } from '../state/useRetail';
import { money } from '../lib/format';
import { fullOrderReference, matchesOrderReference, webPaymentLabel } from '../lib/webOrders';
import './web-orders.css';
import { buildWebOrderWhatsAppUrl } from '../lib/whatsapp';
import { EmptyState, ErrorNotice, Field, Modal, PageHeader, ConfirmButton } from '../components/ui';
import { NavigationChevron } from '../components/NavigationChevron';
import { SaleSerialPicker } from '../components/SerialSalePicker';
import './web-orders-maps.css';

type Item={variant_id:string;label:string;quantity:number;price_minor:number};
type Order={id:string;status:'pending'|'confirmed'|'cancelled'|'converted';customer_name:string;phone:string;email:string;address:string;payment_method?:'cash'|'transfer'|null;total_minor:number;created_at:string;sale_id:string|null;items:Item[]};
const pickupAddress = /^(?:retiro\b|pasar a retirar\b|recoger\b)/i;
function deliveryNavigation(value: string) {
 const raw = value.trim();
 const footer = raw.match(/(?:^|\r?\n)Ubicación de entrega:[ \t]*([^\r\n]*)$/i);
 const address = footer ? raw.slice(0, footer.index).trim() : raw;
 // Pickup orders contain instructions, not a customer destination.
 if (pickupAddress.test(address)) return {address, url: null};

 const point = footer?.[1]?.match(/^(-?\d{1,2}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
 if (point) {
  const lat = Number(point[1]), lng = Number(point[2]);
  if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
   return {address, url: 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(lat + ',' + lng) + '&travelmode=driving'};
  }
 }

 // Current checkout saves a written address, even when GPS helps fill the form.
 const parts = address
  .replace(/^(?:Entrega en Santo Domingo|Fuera de Santo Domingo \(envío por cotizar\)|Dirección de entrega|Entrega)\s*:\s*/i, '')
  .split(/[,\r\n]+/)
  .map(part => part.trim())
  .filter(part => part && !/^(?:apt(?:o|\.)?|apartamento|unidad|piso|suite|referencia|instrucciones|notas?|tel(?:éfono|\.)?|correo|c[oó]digo\s+postal)\b/i.test(part))
  .filter(part => !/^(?:rep[uú]blica dominicana|dominican republic)[.!]?$/i.test(part));
 if (!parts.length) return {address, url: null};
 return {address, url: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(parts.join(', '))};
}
const labels={pending:'Pendiente',confirmed:'Reservado',cancelled:'Cancelado',converted:'Convertido a venta'} as const;
const readOrders=async(reference?:string):Promise<Order[]>=>{
 if(!supabase)throw Error('Conexión no disponible.');
 const r=reference
  ? await supabase.rpc('storefront_find_order_v1', { reference })
  : await supabase.rpc('storefront_list_orders_v1');
 if(r.error)throw Error(r.error.message);
 if(!Array.isArray(r.data))throw Error('No se pudieron leer los pedidos.');
 return r.data as Order[];
};
function OrderDetail({order,onClose,onChange}:{order:Order;onClose:()=>void;onChange:()=>Promise<void>}){
 const {data,notify,refresh}=useRetail();
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const [contactId,setContactId]=useState(''),[payment,setPayment]=useState('transfer'),[paid,setPaid]=useState(false);
 const [serials,setSerials]=useState<Record<string,string[]>>({});
 const [currentStatus,setCurrentStatus]=useState(order.status);
 const [saleId,setSaleId]=useState(order.sale_id);
 const location=deliveryNavigation(order.address);
 const whatsapp = buildWebOrderWhatsAppUrl({phone:order.phone, customerName:order.customer_name, items:order.items, deliveryAddress:location.address, pickup:pickupAddress.test(location.address)});
 async function command(action:'confirm'|'cancel'|'convert'){
  if(busy)return;
  setBusy(true);setError('');
  try{
   if(!supabase)throw Error('Conexión no disponible.');
   const cmd=action==='convert'?{id:order.id,action,contactId,paymentMethod:payment,paymentConfirmed:paid,serialAssignments:order.items.map(i=>({variant_id:i.variant_id,serial_ids:serials[i.variant_id]??[]})).filter(i=>i.serial_ids.length)}:{id:order.id,action};
   const r=await supabase.rpc('storefront_order_command_v1',{command:cmd});
   if(r.error)throw Error(r.error.message);
   const status=r.data?.status as Order['status'];
   if(!status||!(status in labels))throw Error('Respuesta inválida. Actualiza los pedidos.');
   setCurrentStatus(status);setSaleId(r.data?.sale_id??null);notify(labels[status]);
   const results=await Promise.allSettled([onChange(),refresh()]);
   if(results.some(r=>r.status==='rejected'))setError('La operación fue guardada. Actualiza los datos para ver el resultado.');
  }catch(e){setError(e instanceof Error?e.message:'No se completó la operación.');throw e;}
  finally{setBusy(false);}
 }
 return <Modal title="Pedido web" className="web-order-glass-dialog" onClose={()=>{if(!busy)onClose();}} wide>
  <div style={{display:'grid',gap:16,minWidth:0}}>
   <div style={{overflowWrap:'anywhere'}}>
    <strong>{labels[currentStatus]}</strong><p>Referencia: {order.id}</p>
    <p>Pago elegido: {webPaymentLabel(order.payment_method, order.address)}</p><p>{order.customer_name} · {order.phone}</p>{order.email&&<p>{order.email}</p>}
    {whatsapp&&<div><a className="button web-order-whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer">
     <span className="web-order-whatsapp-icon" aria-hidden="true" />
     <span>Contactar por WhatsApp</span><ExternalLink size={15} aria-hidden="true" />
    </a></div>}
    <p>Entrega: {location.address}</p>{location.url&&<a className="button web-order-maps" href={location.url} target="_blank" rel="noopener noreferrer"><MapPin size={18} aria-hidden="true" /> <span>Ver en Google Maps</span><ExternalLink size={15} aria-hidden="true" /></a>}
   </div>
   {order.items.map(i=><div key={i.variant_id} style={{display:'grid',gap:6,borderTop:'1px solid var(--line)',paddingTop:12}}>
     <strong>{i.label}</strong><span>{i.quantity} × {money(i.price_minor/100)} = {money(i.quantity*i.price_minor/100)}</span>
     {currentStatus==='confirmed'&&<SaleSerialPicker variantId={i.variant_id} quantity={i.quantity} selected={serials[i.variant_id]??[]} onChange={ids=>setSerials(old=>({...old,[i.variant_id]:ids}))} disabled={busy}/>}
   </div>)}
   <h3>Total: {money(order.total_minor/100)} (ITBIS incluido)</h3>
   {currentStatus==='pending'&&<p>Confirma con el cliente disponibilidad y condiciones de entrega antes de reservar.</p>}
   {currentStatus==='confirmed'&&<div style={{display:'grid',gap:12}}>
    <Field label="Cliente en Inventory Manager" hint="Si no existe, créalo en Clientes antes de convertir."><select value={contactId} disabled={busy} onChange={e=>setContactId(e.target.value)}><option value="">Seleccionar cliente</option>{data.contacts.filter(c=>c.kind==='customer'&&c.active).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
    <Field label="Medio de pago recibido"><select value={payment} disabled={busy} onChange={e=>{setPayment(e.target.value);setPaid(false);}}><option value="transfer">Transferencia</option><option value="cash">Efectivo (importe exacto)</option><option value="card">Tarjeta</option><option value="other">Otro</option></select></Field>
    <label style={{display:'flex',gap:8,alignItems:'center'}}><input type="checkbox" checked={paid} disabled={busy} onChange={e=>setPaid(e.target.checked)}/> Confirmo que se recibió el importe completo.</label>
   </div>}
   {(currentStatus==='pending'||currentStatus==='confirmed')&&<div className="web-order-actions">
    {currentStatus==='pending'
     ? <ConfirmButton key="reserve" label="Confirmar y reservar" appearance="primary" actionClassName="web-order-action" dialogClassName="web-order-glass-dialog" trailingIcon={<NavigationChevron size={18} />} message="Se reservarán todas las unidades de forma atómica." onConfirm={()=>command('confirm')} disabled={busy}/>
     : <ConfirmButton key="convert" label="Convertir a venta" appearance="primary" actionClassName="web-order-action" dialogClassName="web-order-glass-dialog" message="Registrará una venta real con el motor de caja. Verifica el cliente, el pago y las series." disabled={busy||!contactId||!paid} onConfirm={()=>command('convert')}/>}
    <ConfirmButton label="Cancelar pedido" appearance="danger" actionClassName="web-order-action" dialogClassName="web-order-glass-dialog" message="Si existe una reserva, liberará las unidades." onConfirm={()=>command('cancel')} disabled={busy}/>
   </div>}
   {saleId&&<p style={{overflowWrap:'anywhere'}}>Venta vinculada: {saleId}. Disponible en Ventas.</p>}
   <ErrorNotice message={error}/>
  </div>
 </Modal>;
}
export function WebOrdersPanel() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Order | null>(null);
  const [filter, setFilter] = useState<'all' | Order['status']>('pending');
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const [lookup, setLookup] = useState<{reference: string; rows: Order[]; error?: string} | null>(null);

  useEffect(() => {
    let active = true;
    void readOrders().then(
      rows => { if (active) setOrders(rows); },
      e => { if (active) setError(e instanceof Error ? e.message : 'Error de lectura'); },
    ).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function reload() {
    setLoading(true);
    setError('');
    setLookup(null);
    try {
      setOrders(await readOrders());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error de lectura');
      throw e;
    } finally {
      setLoading(false);
    }
  }

  // The recent list is capped at 150. A full reference can also match any older order.
  const recent = orders.filter(o => matchesOrderReference(o.id, query));
  const reference = !loading && !error && !recent.length ? fullOrderReference(query) : null;
  useEffect(() => {
    if (!reference) return;
    let active = true;
    void readOrders(reference).then(
      rows => { if (active) setLookup({ reference, rows: rows.filter(o => o.id === reference) }); },
      e => { if (active) setLookup({ reference, rows: [], error: e instanceof Error ? e.message : 'No se pudo buscar el pedido.' }); },
    );
    return () => { active = false; };
  }, [reference, orders]);

  function search(value: string) {
    const next = fullOrderReference(value) ?? value;
    if (next === query) return;
    setQuery(next);
    setLookup(null);
  }
  function clear() {
    search('');
    input.current?.focus();
  }

  const result = reference && lookup?.reference === reference ? lookup : null;
  const searching = !!reference && !result;
  const matches = result?.rows ?? recent;
  const visible = matches
    .filter(o => filter === 'all' || o.status === filter)
    .sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending')
      || Date.parse(b.created_at) - Date.parse(a.created_at)
      || a.id.localeCompare(b.id));
  const filtered = !!query.trim() || filter !== 'all';
  return <section className="web-order-results web-orders">
    <PageHeader eyebrow="Tienda online" title="Pedidos web" description="Solicitudes de clientes, reservas y ventas."
      actions={<button type="button" className="button secondary" disabled={loading}
        onClick={() => void reload().catch(() => {})}>Actualizar</button>} />
    <div className="web-order-filters">
      <div className="web-order-search">
        <Field label="Buscar por referencia">
          <input ref={input} type="search" value={query} placeholder="Pega la referencia"
            autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="search"
            onChange={e => search(e.target.value)}
            onPaste={e => {
              const id = fullOrderReference(e.clipboardData.getData('text'));
              if (id) { e.preventDefault(); search(id); }
            }}
            onKeyDown={e => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === 'Escape') { e.preventDefault(); clear(); }
              if (e.key === 'Enter' && !loading && !error && visible.length === 1 && visible[0]) {
                e.preventDefault();
                setSelected(visible[0]);
              }
            }} />
        </Field>
        <Search size={18} aria-hidden="true" />
        {query && <button type="button" className="icon-button" aria-label="Limpiar búsqueda" onClick={clear}>
          <X size={18} aria-hidden="true" />
        </button>}
      </div>
      <Field label="Estado">
        <select value={filter} onChange={e => setFilter(e.target.value as typeof filter)}>
          <option value="pending">Pendientes</option>
          <option value="all">Todos</option>
          {Object.entries(labels).filter(([value]) => value !== 'pending').map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </Field>
    </div>
    {orders.length >= 150 && !fullOrderReference(query) &&
      <small>Se muestran los últimos 150 pedidos. Pega la referencia completa para buscar en todos.</small>}
    <ErrorNotice message={error || result?.error || ''} />
    {loading || searching ? <p role="status">{loading ? 'Cargando pedidos…' : 'Buscando pedido…'}</p>
      : error || result?.error ? null
      : <><span role="status" className="sr-only">{visible.length === 1 ? '1 pedido' : visible.length + ' pedidos'}</span>
        {!visible.length && (!query.trim() && filter === 'pending'
          ? <EmptyState title="No hay pedidos pendientes" description="Selecciona «Todos» para consultar el historial." />
          : filtered
          ? <EmptyState title="No hay coincidencias" description="Revisa la referencia o el estado seleccionado." />
          : <EmptyState title="No hay pedidos" description="Los pedidos recibidos desde el Storefront aparecerán aquí." />)}
        {visible.map(o => {
          const units = o.items.reduce((a, i) => a + i.quantity, 0);
          return <button key={o.id} type="button" className="button secondary web-order-row" onClick={() => setSelected(o)}>
            <span>
              <strong>{o.customer_name}</strong>
              <span>{labels[o.status]} · {units} {units === 1 ? 'unidad' : 'unidades'} · {money(o.total_minor / 100)}</span>
              <span>Pago elegido: {webPaymentLabel(o.payment_method, o.address)}</span>
              <small>Referencia: {o.id}</small>
              <small>{new Date(o.created_at).toLocaleString('es-DO', { timeZone: 'America/Santo_Domingo' })}</small>
            </span>
            <ChevronRight size={20} aria-hidden="true" />
          </button>;
        })}
      </>}
    {selected && <OrderDetail key={selected.id} order={selected} onClose={() => setSelected(null)} onChange={reload} />}
  </section>;
}
