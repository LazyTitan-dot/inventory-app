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
 if(b.count>=10)return false;
 b.count++;buckets.set(ip,b);windowCount++;return true;
}
export async function POST(req:Request){
 if(req.headers.get('origin')!==new URL(req.url).origin||req.headers.get('content-type')?.split(';')[0]!=='application/json'||!req.body)return reply({error:'Solicitud inválida'},400);
 const reader=req.body.getReader();let size=0;const chunks:Uint8Array[]=[];
 try{
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>256){await reader.cancel();return reply({error:'Solicitud inválida'},413);}chunks.push(value);}
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  let input:unknown;try{input=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{return reply({error:'Solicitud inválida'},400);}
  if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length!==2||!('lat' in input)||!('lng' in input))return reply({error:'Coordenadas inválidas'},400);
  const {lat,lng}=input;
  if(typeof lat!=='number'||typeof lng!=='number'||!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)return reply({error:'Coordenadas inválidas'},400);
  const key=process.env.GEOAPIFY_API_KEY;
  if(!key)return reply({error:'Dirección automática no disponible'},503);
  const ip=(req.headers.get('x-vercel-forwarded-for')??req.headers.get('x-forwarded-for')??'unknown').split(',')[0].trim().slice(0,80);
  if(!allow(ip))return reply({error:'Demasiadas consultas'},429);
  const url=new URL('https://api.geoapify.com/v1/geocode/reverse');
  url.search=new URLSearchParams({lat:lat.toFixed(6),lon:lng.toFixed(6),format:'json',lang:'es',limit:'1',apiKey:key}).toString();
  const r=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(7000)});
  if(!r.ok)return reply({error:'Dirección automática no disponible'},r.status===429?429:503);
  const data:unknown=await r.json();
  const results=data&&typeof data==='object'&&'results' in data&&Array.isArray(data.results)?data.results:[];
  const item=results[0];
  const address=typeof item?.formatted==='string'?item.formatted.trim().slice(0,900):'';
  if(address.length<5)return reply({address:null},200);
  return reply({address},200);
 }catch{return reply({error:'Dirección automática no disponible'},503);}
 finally{reader.releaseLock();}
}
