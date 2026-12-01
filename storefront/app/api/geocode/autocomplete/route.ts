export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const reply=(body:unknown,status:number)=>Response.json(body,{status,headers});
const buckets=new Map<string,{until:number;count:number}>();
let windowStart=0,windowCount=0;
function allow(ip:string){
 const now=Date.now();
 if(now-windowStart>=1000){windowStart=now;windowCount=0;}
 if(windowCount>=4)return false;
 if(buckets.size>=2048){for(const [k,v] of buckets)if(v.until<=now)buckets.delete(k);}
 const prev=buckets.get(ip);
 if(!prev&&buckets.size>=2048)return false;
 const b=prev&&prev.until>now?prev:{until:now+60000,count:0};
 if(b.count>=20)return false;
 b.count++;buckets.set(ip,b);windowCount++;return true;
}
export async function POST(req:Request){
 if(req.headers.get('origin')!==new URL(req.url).origin||req.headers.get('content-type')?.split(';')[0]!=='application/json'||!req.body)return reply({error:'Solicitud inválida'},400);
 const reader=req.body.getReader(),chunks:Uint8Array[]=[];let size=0;
 try{
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1024){await reader.cancel();return reply({error:'Solicitud inválida'},413);}chunks.push(value);}
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  let input:unknown;try{input=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{return reply({error:'Solicitud inválida'},400);}
  if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length!==1||!('text' in input)||typeof input.text!=='string')return reply({error:'Dirección inválida'},400);
  const text=input.text.trim().replace(/\s+/g,' ');
  if(text.length<4||text.length>160)return reply({error:'Dirección inválida'},400);
  const key=process.env.GEOAPIFY_API_KEY;if(!key)return reply({error:'Búsqueda no disponible'},503);
  const ip=(req.headers.get('x-vercel-forwarded-for')??req.headers.get('x-forwarded-for')??'unknown').split(',')[0].trim().slice(0,80);
  if(!allow(ip))return reply({error:'Demasiadas consultas'},429);
  const url=new URL('https://api.geoapify.com/v1/geocode/autocomplete');
  url.search=new URLSearchParams({text,filter:'countrycode:do',lang:'es',format:'json',limit:'5',apiKey:key}).toString();
  const r=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(7000)});
  if(!r.ok)return reply({error:'Búsqueda no disponible'},r.status===429?429:503);
  const data:unknown=await r.json();
  const results=data&&typeof data==='object'&&'results' in data&&Array.isArray(data.results)?data.results:[];
  const seen=new Set<string>();
  const suggestions:{address:string;lat:number;lng:number;precision:string}[]=[];
  for(const item of results){
   if(item?.country_code?.toLowerCase()!=='do'||typeof item.lat!=='number'||typeof item.lon!=='number'||!Number.isFinite(item.lat)||!Number.isFinite(item.lon)||Math.abs(item.lat)>90||Math.abs(item.lon)>180||typeof item.formatted!=='string')continue;
   const address=item.formatted.trim().slice(0,500),precision=typeof item.result_type==='string'?item.result_type.slice(0,32):'unknown';
   if(address.length<5||['country','state','county'].includes(precision))continue;
   const id=address.toLowerCase()+'|'+item.lat.toFixed(6)+'|'+item.lon.toFixed(6);
   if(seen.has(id))continue;seen.add(id);
   suggestions.push({address,lat:Number(item.lat.toFixed(6)),lng:Number(item.lon.toFixed(6)),precision});
   if(suggestions.length>=5)break;
  }
  return reply({suggestions},200);
 }catch{return reply({error:'Búsqueda no disponible'},503);}
 finally{reader.releaseLock();}
}
