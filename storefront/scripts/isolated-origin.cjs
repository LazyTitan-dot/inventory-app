// Preload only on the local test server. Deny any unhandled remote call.
const fs = require('node:fs');
if (process.env.OWNER_STOREFRONT_TEST !== 'isolated') throw Error('Test server only');
const native = global.fetch;
const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12,'0');
const images = [id(7),id(8)].map(x=>'/api/catalog/v1/media/'+x);
const product = { source:'commercial-fixture',id:id(2),variantId:id(2),productId:id(1),slug:'producto-aislado',
 variantName:'512 GB · Deep Blue · Usado A+ · Sin restricción SIM',brand:'Apple',cat:'Celulares',
 name:'iPhone 17 Pro Max · 512 GB',model:'iPhone 17 Pro Max',spec:'Descripción básica de respaldo.',
 warrantyMonths:3,currency:'DOP',priceMinor:7090000,price:70900,available:true,maxQuantity:2,offer:false,
 featured:false,tag:'',img:images[0],images};
global.fetch = async (input,options={})=>{
 const url=new URL(typeof input==='string'?input:input.url||input.href);
 if(url.hostname==='127.0.0.1'||url.hostname==='localhost')return native(input,options);
 if(url.pathname.endsWith('/products'))return Response.json({mode:'commercial-fixture',products:[product]});
 if(url.pathname.endsWith('/content'))return Response.json({banners:[],promos:[]});
 if(url.pathname.endsWith('/storefront_description_v12')){
  if(JSON.parse(options.body).product!==id(1))return Response.json(null);
  return Response.json({hero:0,hero_zoom:2.2,headline:'Potencia Pro. Elegancia absoluta.',
   features:[{title:'Diseño en azul profundo',text:'Un acabado azul intenso que se aprecia desde cada ángulo.',image:1,zoom:2.15},
   {title:'Espacio para tus recuerdos',text:'512 GB de capacidad para tus fotos, videos y aplicaciones.',image:0,zoom:1.95}],
   specs:[{label:'Modelo',value:'iPhone 17 Pro Max'},{label:'Capacidad',value:'512 GB'},{label:'Color',value:'Deep Blue'}]});
 }
 const asset=images.findIndex(x=>url.pathname.endsWith(x.slice('/api/catalog/v1'.length)));
 if(asset>=0)return new Response(fs.readFileSync(process.env.FIXTURE_DIR+'/apple-original'+(asset?'2':'')+'.jpg'),{headers:{'Content-Type':'image/jpeg'}});
 throw Error('Non-fixture network disabled');
};
