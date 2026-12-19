const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'"};
const reply=(body:unknown,status:number,extra:Record<string,string>={})=>Response.json(body,{status,headers:{...headers,...extra}});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
function exact(v:unknown,keys:string[]):v is Record<string,unknown>{return !!v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))}
function valid(v:unknown):boolean{
 const keys=["id","name","phone","email","address","items","expectedTotalMinor"];
 // Only legacy checkouts omit the preference. This endpoint never confirms receipt of money.
 if(!exact(v,keys)){
  if(!exact(v,[...keys,"paymentMethod"]))return false;
  if(v.paymentMethod!=="cash"&&v.paymentMethod!=="transfer")return false;
 }
 if(typeof v.id!=="string"||!uuid.test(v.id)||typeof v.name!=="string"||v.name.trim().length<2||v.name.trim().length>160||typeof v.phone!=="string"||!/^\+?[0-9]{8,15}$/.test(v.phone.replace(/[\s().-]/g,""))||typeof v.email!=="string"||v.email.length>254||typeof v.address!=="string"||v.address.trim().length<5||v.address.trim().length>1000||!Array.isArray(v.items)||v.items.length<1||v.items.length>20||typeof v.expectedTotalMinor!=="number"||!Number.isSafeInteger(v.expectedTotalMinor)||v.expectedTotalMinor<=0)return false;
 const ids=new Set<string>();let total=0;
 for(const i of v.items){
  if(!exact(i,["variantId","quantity","priceMinor"])||typeof i.variantId!=="string"||!uuid.test(i.variantId)||ids.has(i.variantId)||typeof i.quantity!=="number"||!Number.isInteger(i.quantity)||i.quantity<1||i.quantity>9||typeof i.priceMinor!=="number"||!Number.isSafeInteger(i.priceMinor)||i.priceMinor<=0||i.priceMinor>200000000000)return false;
  ids.add(i.variantId);total+=i.quantity*i.priceMinor;
 }
 return Number.isSafeInteger(total)&&total===v.expectedTotalMinor;
}
Deno.serve(async(req:Request)=>{
 const path=new URL(req.url);
 if(!["/storefront-orders-v1","/storefront-orders-v1/","/functions/v1/storefront-orders-v1","/functions/v1/storefront-orders-v1/"].includes(path.pathname)||path.search)return reply({error:"No encontrado"},404);
 if(req.method!=="POST")return reply({error:"Método no permitido"},405,{Allow:"POST"});
 if(req.headers.get("content-type")?.split(";")[0]!=="application/json"||!req.body)return reply({error:"Solicitud inválida"},400);
 const reader=req.body.getReader(),chunks:Uint8Array[]=[];let size=0;
 try{
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>16000){await reader.cancel();return reply({error:"Solicitud demasiado grande"},413)}chunks.push(value)}
  const bytes=new Uint8Array(size);let pos=0;for(const c of chunks){bytes.set(c,pos);pos+=c.length}
  let order:unknown;try{order=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes))}catch{return reply({error:"Solicitud inválida"},400)}
  if(!valid(order))return reply({error:"Datos del pedido inválidos"},400);
  const base=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!base||!key)return reply({error:"Pedidos no disponibles"},503);
  const result=await fetch(base+"/rest/v1/rpc/storefront_request_order_v1",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({order_data:order}),redirect:"error",signal:AbortSignal.timeout(9000)});
  if(!result.ok){let code="";try{code=(await result.json()).code??""}catch{};if(code==="40001")return reply({error:"Precio o existencias cambiaron"},409);if(code==="54000")return reply({error:"Demasiadas solicitudes"},429,{"Retry-After":"900"});if(["P0001","22P02","22023","23514","23502"].includes(code))return reply({error:"Solicitud inválida"},400);return reply({error:"Pedidos no disponibles"},503)}
  const data=await result.json();if(!data||data.id!==(order as Record<string,unknown>).id||data.status!=="received")return reply({error:"Pedidos no disponibles"},503);
  return reply({id:data.id,status:"received"},202);
 }catch{return reply({error:"Pedidos no disponibles"},503)}finally{reader.releaseLock()}
});
