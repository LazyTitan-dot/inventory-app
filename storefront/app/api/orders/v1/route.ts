const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
export const runtime='nodejs';
export const dynamic='force-dynamic';
const reply=(body:unknown,status:number)=>Response.json(body,{status,headers});
const endpoint='https://twkpgzxkzdtgkkuahntr.supabase.co/functions/v1/storefront-orders-v1';

const orderKeys = ['id', 'name', 'phone', 'email', 'address', 'items', 'expectedTotalMinor'];
const itemKeys = ['variantId', 'quantity', 'priceMinor'];
function exactKeys(value: unknown, keys: string[]): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

// Older checkouts omit paymentMethod. Never treat a supplied invalid value as
// missing or allow a buyer to submit staff-only payment confirmation fields.
function validOrderEnvelope(value: unknown): value is Record<string, unknown> {
  if (!exactKeys(value, orderKeys)) {
    if (!exactKeys(value, [...orderKeys, 'paymentMethod'])) return false;
    if (value.paymentMethod !== 'transfer' && value.paymentMethod !== 'cash') return false;
  }
  return typeof value.id === 'string' && Array.isArray(value.items)
    && value.items.length > 0 && value.items.length <= 20
    && value.items.every(item => exactKeys(item, itemKeys));
}

export async function POST(req:Request){
  const origin=req.headers.get('origin');
  if(!origin||origin!==new URL(req.url).origin||req.headers.get('content-type')?.split(';')[0]!=='application/json')return reply({error:'Solicitud inválida'},400);
  if(!req.body)return reply({error:'Solicitud inválida'},400);
  const reader=req.body.getReader(),chunks:Uint8Array[]=[];let size=0;
  try{
    while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>16000){await reader.cancel();return reply({error:'Solicitud demasiado grande'},413);}chunks.push(value);}
    const bytes=new Uint8Array(size);let i=0;for(const c of chunks){bytes.set(c,i);i+=c.length;}
    let data:unknown;try{data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{return reply({error:'Solicitud inválida'},400);}
    if(!validOrderEnvelope(data))return reply({error:'Solicitud inválida'},400);
    const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
    if([400,409,429].includes(r.status))return reply({error:'No se pudo registrar la solicitud'},r.status);
    if(r.status!==202)return reply({error:'Pedidos no disponibles'},503);
    const result=await r.json();
    if(result?.id!==data.id||result.status!=='received')return reply({error:'Pedidos no disponibles'},503);
    return reply({id:result.id,status:'received'},202);
  }catch{return reply({error:'Pedidos no disponibles'},503);}
  finally{reader.releaseLock();}
}
