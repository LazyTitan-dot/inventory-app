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
  if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!['lat','lng','mode'].includes(k))||!('lat' in input)||!('lng' in input)||('mode' in input&&input.mode!=='area'))return reply({error:'Coordenadas inválidas'},400);
  const {lat,lng}=input;
  const area='mode' in input&&input.mode==='area';
  if(typeof lat!=='number'||typeof lng!=='number'||!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)return reply({error:'Coordenadas inválidas'},400);
  const key=process.env.GEOAPIFY_API_KEY;
  if(!key)return reply({error:'Dirección automática no disponible'},503);
  const ip=(req.headers.get('x-vercel-forwarded-for')??req.headers.get('x-forwarded-for')??'unknown').split(',')[0].trim().slice(0,80);
  if(!allow(ip))return reply({error:'Demasiadas consultas'},429);
  const url=new URL('https://api.geoapify.com/v1/geocode/reverse');
  url.search=new URLSearchParams({lat:lat.toFixed(6),lon:lng.toFixed(6),format:'json',lang:'es',type:area?'city':'street',limit:area?'3':'5',apiKey:key}).toString();
  const r=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(7000)});
  if(!r.ok)return reply({error:'Dirección automática no disponible'},r.status===429?429:503);
  const data:unknown=await r.json();
  const results=data&&typeof data==='object'&&'results' in data&&Array.isArray(data.results)?data.results:[];
  const label=(v:unknown)=>typeof v==='string'?v.trim():'';
  if(area){
   // Never infer a street, postal code or sector from a coarse browser location.
   const item=results.find(i=>i?.result_type==='city'&&label(i.country_code).toLowerCase()==='do'
      &&(label(i.city)||label(i.name))&&label(i.state)
      &&(typeof i.rank?.confidence_city_level!=='number'||i.rank.confidence_city_level>=0.5));
   if(!item)return reply({address:null,reason:'no_nearby_area'},200);
   return reply({address:null,precision:'area',components:{city:label(item.city)||label(item.name),province:label(item.state),provinceCode:label(item.state_code)}},200);
  }
  // A nearby numbered building may be on another street. Prefer the nearest
  // named street, never infer a house number, and reject weak/distant matches.
  const candidates=results.filter(item=>item?.result_type==='street'&&typeof item.street==='string'&&item.street.trim().length>2&&typeof item.distance==='number'&&Number.isFinite(item.distance)&&item.distance>=0&&item.distance<=60&&(typeof item.rank?.confidence_street_level!=='number'||item.rank.confidence_street_level>=0.5)).sort((a,b)=>a.distance-b.distance);
  const item=candidates[0];
  if(!item)return reply({address:null,reason:'no_nearby_street'},200);
  const name=(v:unknown)=>typeof v==='string'?v.trim():'';
  const normalized=(v:unknown)=>name(v).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  const rival=candidates.find(other=>normalized(other.street)!==normalized(item.street));
  if(rival&&rival.distance-item.distance<=8)return reply({address:null,reason:'ambiguous_street'},200);
  const parts=[item.street,item.suburb??item.district,item.city??item.county,item.state,item.country].map(name).filter(Boolean);
  const address=parts.filter((part,i)=>parts.findIndex(p=>normalized(p)===normalized(part))===i).join(', ').slice(0,900);
  const components={street:name(item.street),neighborhood:name(item.suburb??item.district),city:name(item.city??item.town??item.village??item.county),province:name(item.state),provinceCode:name(item.state_code),postalCode:name(item.postcode)};
  return reply({address,components,distanceMeters:Math.round(item.distance),precision:'street'},200);
 }catch{return reply({error:'Dirección automática no disponible'},503);}
 finally{reader.releaseLock();}
}
