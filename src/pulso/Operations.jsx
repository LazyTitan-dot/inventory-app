import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Clipboard, Crosshair, Layers, MapPin, Minus, Package, Plus, Truck } from 'lucide-react';
import { dateTime, money, statusLabels } from '../lib/format';
import { canReadOrders } from './data';
import { CENTER, SHOP_ADDRESS, SHOP_BLOCK, destination, sectorLabel, resolveAddresses, projectLocation, coordinates } from './locations';
import { streetPath } from './streetPath';
import './Operations.css';

const MAP_URL = '/assets/pulso/map-sd146.bin';
const ORDER_URL = '/tienda-online?vista=pedidos';
const STORE = 'shop';

// Pin labels use only the area and short reference. All dynamic text is inserted as text.
function pinLabel(el,record) {
  const ns='http://www.w3.org/2000/svg';
  const icon=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  icon.setAttribute('aria-hidden','true');
  icon.setAttribute('viewBox','0 0 24 24');
  path.setAttribute('d',record.shop
    ? 'M3 10l2-6h14l2 6q-2 5-6 1-3 4-6 0-4 4-6-1M5 13v7h14v-7M10 20v-5h4v5'
    :record.web?'M4 8h16l1 12H3L4 8Zm4 0V6a4 4 0 0 1 8 0v2m-8 4q4 6 8 0'
    : 'M3 7l9-5 9 5v10l-9 5-9-5Zm0 0 9 5 9-5M12 12v10M8 4l9 5');
  icon.append(path);
  const label=document.createElement('span');
  label.textContent=record.shop?'S-Mart':record.zone||record.kind;
  el.append(icon,label);
  if(!record.shop){
    const ref=document.createElement('small');
    ref.textContent=record.ref;
    el.append(ref);
  }
}

// Local Santo Domingo WebGL scene from the approved 14.6 Lab.
function createMap(root, map, onSelect, onPlan, onStore) {
 let dead=false, animation=0, pins=[], currentId=null, adjusting=false;
 let route=[], routeKey='', shop=SHOP_BLOCK;
 const selectPin=p=>p.shop?onStore():onSelect(p.id);
 let base=document.createElement('canvas');
 const spark=document.createElement('canvas');
 const hud=document.createElement('div');
 base.className='po-canvas';
 spark.className='po-overlay';
 spark.setAttribute('aria-hidden','true');
 hud.className='po-hud';
 root.replaceChildren(base,spark,hud);
 const limits=(x,l=0,h=1)=>Math.min(h,Math.max(l,x))
// Geographic coordinates are local east/south metres. Elevations are exaggerated for this miniature.
 const unit=1/800, homePose=[.085,.825,1,0,0,1]
 let plan=false
 const dimensions=()=>[Math.min(width/(width<575?11.5:14.7),height/9.8),height*(width<500?.529:.537)]
 const inside=(x,y,margin)=>x>=-margin&&x<=width+margin&&y>=-margin&&y<=height+margin
 // Draw compact vector cartography into a single ground texture. The high-blue range is the water mask.
 function ground(g,texture){
   const W=texture?g.canvas.width:width,H=texture?g.canvas.height:height
   const scale=texture?W/20000:ppu*unit
   function pt(x,y){return texture?[W/2+x*scale,H/2+y*scale]:project(x*unit,0,y*unit)}
   function trace(ar){
     g.beginPath()
     for(const list of ar){
       const [x,y]=pt(list[0],list[1]);g.moveTo(x,y)
       for(let i=2;i<list.length;i+=2){
         const [a,b]=pt(list[i],list[i+1])
         g.lineTo(a,b)
       }
     }
   }
   const stroke=(w,c)=>{g.lineWidth=Math.max(.35,w*scale);g.strokeStyle=c;g.stroke()}
   g.fillStyle='#13273a';g.fillRect(0,0,W,H)
   g.lineCap='round';g.lineJoin='round'
   trace(map.parks);g.fillStyle='#0e4e43';g.fill();stroke(19,'#15524a')
   trace(map.water);g.fillStyle=texture?'#112ef3':'#0e5477';g.fill()
   trace(map.coast)
   if(texture){stroke(134,'#276cf3');stroke(62,'#49a6f9')}
   else{stroke(78,'#197290');stroke(46,'#2a8296')}
   stroke(11,'#e1be87')
   if(texture){
     for(let i=0;i<map.simulatedBlocks.length;i++){
       const [x,y,w,h,deg]=map.simulatedBlocks[i]
       g.save();g.translate(W/2+x*scale,H/2+y*scale);g.rotate(deg*.017453293)
       g.fillStyle='#050d1880';g.fillRect(-w*.65*scale,-h*.72*scale,(w*1.35)*scale,(h*1.35)*scale)
       g.fillStyle=['#2d4961','#2b4458','#233b4f','#304759'][i%4];g.fillRect(-w*.5*scale,-h*.5*scale,w*scale,h*scale)
       g.restore()
     }
   }
   // Local streets, connectors and layers of warm light around major roads and flyovers.
   for(let i=0;i<5;i++){
     let layers=[
       [[14,'#314858'],[6,'#1a2c3c']],
       [[26,'#43535b'],[13,'#243345']],
       [[50,'#e9a96026'],[28,'#a78d6d'],[17,'#283343'],[4,'#786b57']],
       [[87,'#ff97241e'],[47,'#fdb54333'],[34,'#f0bb75'],[21,'#343342'],[6,'#bf915f']],
       [[96,'#ff901e23'],[58,'#ffb85440'],[35,'#ffd092'],[22,'#433e44'],[6,'#ffc070']]
     ][i]
     let set=map.roads[i]
     for(let start=0;start<set.length;start+=2000){
       trace(set.slice(start,start+2000))
       for(const [w,c] of layers)stroke(w,c)
     }
   }
 }
 let seed=8154
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const blocks=[],lamps=[],beacons=[],trees=[]
 let vertices=new Float32Array(3280000),cursor=0
 // Each vertex contains world coordinates, face coordinates, material and surface tint.
 function quad(a,b,c,d,u,v,m,col,r=0){
   if(cursor+60>vertices.length){
     const larger=new Float32Array(vertices.length*2)
     larger.set(vertices);vertices=larger
   }
   for(let k=0;k<6;k++){
     const point=k===0||k===5?a:k===1?b:k===4?d:c
     vertices[cursor++]=point[0];vertices[cursor++]=point[1];vertices[cursor++]=point[2]
     vertices[cursor++]=k===0||k>=4?0:u;vertices[cursor++]=k<2||k===5?0:v
     vertices[cursor++]=m;vertices[cursor++]=r
     vertices[cursor++]=col[0];vertices[cursor++]=col[1];vertices[cursor++]=col[2]
   }
 }
 function flat(x,z,x1,z1,y,m,col,r=0){
   quad([x,y,z],[x1,y,z],[x1,y,z1],[x,y,z1],x1-x,z1-z,m,col,r)
 }
 const black=[0,0,0]
 flat(-35,-34,35,34,-.002,0,black)
 // Extrude rotated street-aligned footprints. Use warmer limestone in the old town.
 const place=(x,z,w,d,rot,base,h,n,m,c,r,cap=true)=>{
   const a=Math.cos(rot),b=Math.sin(rot),I=w/2,J=d/2
   const vertex=(u,v,y)=>[x+(a*u-b*v),y,z+(a*v+b*u)]
   const lo=[vertex(-I,-J,base),vertex(I,-J,base),vertex(I,J,base),vertex(-I,J,base)]
   const hi=lo.map(v=>[v[0],base+h,v[2]])
   for(let j=0;j<4;j++){
     const side=.80+.29*Math.cos(j*Math.PI/2+rot-1)
     quad(lo[j],lo[(j+1)%4],hi[(j+1)%4],hi[j],Math.max(2,Math.round((j%2===0?w:d)*77)),n,m,c.map(l=>l*side),r+j*1.31)
   }
   if(cap)quad(...hi,1,1,4,c.map(u=>u*1.37),r)
   blocks.push({x:x-I,z:z-J,w,d,b:base,h,n,m,c,r,lo,hi})
 }
 for(const set of [map.simulatedBlocks,map.buildings]){
  for(const [X,Z,W,D,deg,H] of set){
   let a=deg*Math.PI/180,x=X*unit,z=Z*unit,w=W*unit,d=D*unit,r=rand()*61
   const old=X>3670&&X<5080&&Z>-1530&&Z<320
   const tall=H>31,glass=tall&&rand()>.38,n=Math.max(2,Math.round(H/(tall?5.4:4.1)))
   const style=glass?3:rand()>.43?2:1
   let u=rand(),tone=glass?[.12,.27,.375]:old?[.38+.12*u,.26+.05*u,.235+.08*u]:[.123+.136*u,.202+.106*u,.294+.11*u]
   let h=H*unit*(tall?5.15:3.15)
   if(tall){
     const step=.038
     place(x,z,w*1.06,d*1.06,a,0,step,2,1,tone,r)
     place(x,z,w*.88,d*.88,a,step,h,n,style,tone,r+1)
     h+=step
     if(H>71)beacons.push([x,h+.01,z])
   }else place(x,z,w,d,a,0,h,n,style,tone,r)
   if((tall||rand()<.155)&&w>.041&&d>.041)place(x,z,w*.37,d*.4,a,h,.009+rand()*.015,1,6,tone,r*.35)
  }
 }
 function ring(x,z,rw,rd,z0,z1,fill,n=28,inner=.78,rot=0){
    const v=(t,r,h)=>[x+rw*r*Math.cos(t)*Math.cos(rot)-rd*r*Math.sin(t)*Math.sin(rot),h,z+rd*r*Math.sin(t)*Math.cos(rot)+rw*r*Math.cos(t)*Math.sin(rot)]
    for(let j=0;j<n;j++){
      const t=j*2*Math.PI/n,s=(j+1)*2*Math.PI/n
      const a=v(t,1,z1),b=v(s,1,z1)
      quad(v(t,1,z0),v(s,1,z0),b,a,2,2,6,fill.map(c=>c*(.5+.3*Math.sin(t+1))))
      quad(a,b,v(s,inner,z1),v(t,inner,z1),1,1,6,fill)
    }
 }
 // Two sporting venues, the domed Palacio, the malls and the cross-shaped Faro.
 for(const [u,v,rw,rd] of [[905,-1548,95,121],[190,-2435,91,89]]){
   const x=u*unit,z=v*unit,a=rw*unit,b=rd*unit
   ring(x,z,a,b,0,.04,[.55,.69,.72],36,.79,-.21)
   ring(x,z,a*.8,b*.8,0,.024,[.74,.34,.17],36,.8,-.21)
   ring(x,z,a*.67,b*.67,0,.021,[.15,.54,.38],32,0,-.21)
   for(const i of [-.74,.74])for(const j of [-.79,.79]){
    place(x+a*i,z+b*j,.006,.006,0,0,.077,1,6,[.67,.75,.79],2)
    lamps.push([x+a*i,.08,z+b*j,.84])
   }
 }
 {
   const x=3186*unit,z=-890*unit
   place(x,z,.217,.13,0,0,.058,3,1,[.52,.42,.34],11)
   place(x,z+.054,.114,.056,0,0,.07,3,1,[.63,.55,.44],6)
   for(let j=0;j<8;j++)ring(x,z,.046*Math.cos(j*.179),.046*Math.cos(j*.179),.059+.066*Math.sin(j*.179),.06+.066*Math.sin((j+1)*.179),[.94,.62,.25],20,.36)
   for(const [u,v] of [[-1193,-1883],[-1377,-689]]){
    const X=u*unit,Z=v*unit
    place(X,Z,.177,.151,-.28,0,.096,5,3,[.23,.34,.4],21)
    if(u===-1377)place(X,Z,.098,.079,-.28,.096,.26,16,3,[.14,.37,.47],21)
    else ring(X,Z,.045,.044,.096,.11,[.48,.78,.96],20,0)
   }
   for(const [w,d] of [[.32,.045],[.056,.179]])place(6328*unit,-1333*unit,w,d,-.06,0,.064,2,1,[.37,.42,.47],9.9)
 }
 // Simplified crowns on the mapped green spaces.
 for(let j=0;j<map.trees.length;j+=2){
    const x=map.trees[j]*unit,z=map.trees[j+1]*unit,r=.024+rand()*.032,v=.46+rand()*.53
    const peak=[x,r*1.39,z],ring=[[x-r,0,z],[x,0,z-r],[x+r,0,z],[x,0,z+r]]
    for(let k=0;k<4;k++)quad(ring[k],ring[(k+1)%4],peak,peak,1,1,6,[.038,.19+v*.18+k*.015,.135+v*.13])
    trees.push([x,z,r,v])
 }

 for(let i=2;i<5;i++)for(const coords of map.roads[i]){
   let rem=rand()*240
   for(let k=2;k<coords.length;k+=2){
    let a=coords[k-2],b=coords[k-1],u=coords[k]-a,v=coords[k+1]-b,d=Math.hypot(u,v)
    if(d<1)continue
    if(i>2||rand()<.25){
      for(;rem<d;rem+=153+rand()*108)lamps.push([(a+u*rem/d)*unit,.016,(b+v*rem/d)*unit,.42+rand()*.49])
      rem-=d
    }
   }
 }
 // Street lights along the coast.
 for(const points of map.coast){
    for(let k=2;k<points.length;k+=2){
     let a=points[k-2],b=points[k-1],u=points[k]-a,v=points[k+1]-b,d=Math.hypot(u,v)
     if(b>50&&d>65)for(let s=20;s<d;s+=100)lamps.push([(a+s*u/d)*unit,.016,(b+s*v/d)*unit,.73])
    }
 }
 const packed=vertices.subarray(0,cursor)
 let width=1,height=1,ppu=1,dpr=1,dx=0,dy=0
 let [yaw,tilt,zoom,east,south,relief]=homePose
 const project=(x,y,z)=>{
   x-=east;z-=south;y*=relief
   const a=Math.cos(yaw),b=Math.sin(yaw),s=Math.sin(tilt),c=Math.cos(tilt)
   const z1=z*a+x*b,k=ppu*16/Math.max(1,16-z1*c-y*s)
   return [dx+(x*a-z*b)*k,dy+(z1*s-y*c)*k,z1*c+y*s]
 }
 function gpu(){
   const gl=base.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'})
   if(!gl)return
   function shader(t,src){
     const sh=gl.createShader(t)
     gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+src)
     gl.compileShader(sh)
     if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
     return sh
   }
   const program=gl.createProgram()
   gl.attachShader(program,shader(gl.VERTEX_SHADER,`
   layout(location=0) in vec3 xyz;layout(location=1) in vec4 state;layout(location=2) in vec3 color;
   out vec4 mat;out vec3 p;out vec3 tint;
   uniform vec3 eye;uniform vec4 angle;uniform vec3 size;
   void main(){
     vec3 local=vec3(xyz.x-eye.x,xyz.y*eye.z,xyz.z-eye.y);
     float x=local.x*angle.x-local.z*angle.y;
     float z=local.x*angle.y+local.z*angle.x;
     float y=z*angle.z-local.y*angle.w;
     float depth=16.-z*angle.w-local.y*angle.z;
     gl_Position=vec4(x*size.x,-y*size.y+depth*size.z,depth*1.02-2.02,depth);
     mat=state;p=xyz;tint=color;
   }`))
   gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
   in vec4 mat;in vec3 p;in vec3 tint;
   uniform sampler2D streets;
   uniform vec3 eye;out vec4 outputColor;
   float hash(vec2 p){
     vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
     p3+=dot(p3,p3.yzx+33.33);
     return fract((p3.x+p3.y)*p3.z);
   }
   float wave(vec2 p){
     vec2 q=floor(p),a=smoothstep(0.,1.,fract(p));
     return mix(mix(hash(q),hash(q+vec2(1.,0.)),a.x),mix(hash(q+vec2(0.,1.)),hash(q+vec2(1.)),a.x),a.y);
   }
   void main(){
     vec2 st=mat.xy;int m=int(mat.z+.5);float seed=mat.w;
     vec2 g=p.xz;
     vec2 d=abs(fract(g+.5)-.5);
     vec3 color=tint;
     vec3 lamp=vec3(1.,.65,.32);
     if(m==0){
       vec2 uv=(g*800.+vec2(10000.,8000.))/vec2(20000.,16000.);
       vec3 cart=texture(streets,clamp(uv,.0001,.9999)).rgb;
       float offshore=smoothstep(.25,.42,cart.b-cart.r);
       if(uv.y>1.)offshore=1.;
       if(uv.y<0.)offshore=0.;
       float land=wave(g*11.)*.79+wave(g*30.)*.21;
       vec3 city=cart*(.88+.245*land);
       if(cart.g>cart.r*1.7&&cart.g>cart.b)city+=vec3(.008,.084,.041)*(land-.25);
       if(offshore>.0){
         float shallow=clamp((cart.g-.18)*2.,0.,1.);
         float surf=wave(g*vec2(8.,72.))*.58+wave(g*vec2(4.,31.)+sin(g*3.))*.42;
         float spark=smoothstep(.68,.97,surf);
         float reflected=pow(max(0.,cos(g.x*6.+surf*2.)),7.);
         vec3 sea=vec3(.008,.109,.186)+vec3(.009,.135,.166)*surf+vec3(.07,.31,.25)*shallow;
         sea+=vec3(.18,.51,.56)*spark*(.15+shallow)+lamp*reflected*spark*.27;
         sea+=vec3(.017,.102,.12)*wave(g*vec2(.7,3.));
         city=mix(city,sea,offshore);
       }
       color=city;
     }else if(m<=3){
       vec2 f=fract(st);
       vec2 fw=min(f,1.-f);
       float scatter=hash(floor(st)+seed*13.);
       float pane=smoothstep(.033,.135,fw.x)*smoothstep(.048,.178,fw.y);
       float high=smoothstep(-.06,1.68,p.y*3.);
       float sky=.76+.36*high+.09*hash(vec2(floor(st.x),seed));
       float occupancy=m==3?.24:.22;
       vec3 led=mix(vec3(1.,.68,.31),vec3(.73,.88,1.),step(.74,hash(floor(st)+seed*64.)));
       float power=step(scatter,occupancy)*(.47+.73*hash(floor(st)+seed*44.));
       color*=sky*(.83+.26*smoothstep(.04,.45,p.y));
       if(m==2)color+=tint*.63*(1.-smoothstep(.03,.16,f.y));
       if(m==3)color*=.58+.55*hash(vec2(floor(st.x*.57),seed));
       color*=1.-(.5-.15*high)*pane;
       color+=led*(pane*.91+.09)*power;
       color*=.7+.34*smoothstep(-.02,.12,p.y);
       color+=lamp*exp(-28.*p.y)*.25;
       if(seed>42.&&seed<47.&&m==3&&fw.x<.07)color+=vec3(.02,.18,.25);
     }else if(m==4){
       vec2 e=min(st,1.-st);
       float q=min(e.x,e.y);
       color*=.63+.18*hash(vec2(seed,1.))+.10*hash(floor(st*6.)+seed);
       color+=vec3(.146,.168,.20)*(1.-smoothstep(.003,.026,q));
       if(seed>19.&&seed<24.&&p.y>.14)color+=vec3(.04,.55,.84)*(1.-smoothstep(.003,.041,q));
       if(seed>9.&&seed<13.&&p.y>.115)color+=lamp*(1.-smoothstep(.01,.036,q));
       color*=1.-.22*smoothstep(.04,.06,q);
       color+=vec3(.027,.058,.10)*smoothstep(.6,1.7,p.y);
       if(seed>48.&&st.x>.67&&st.x<.86&&st.y>.15&&st.y<.7)color=vec3(.085,.58,.70);
     }else if(m==5){
       float noise=hash(floor(g*24.));
       color*=.8+.28*noise;
       if(tint.g>tint.r*3.)color+=vec3(.016,.059,.035)*wave(g*21.);
     }
     float farFog=smoothstep(15.,25.,gl_FragCoord.w>0.?1./gl_FragCoord.w:16.);
     color=mix(color,vec3(.086,.19,.28),farFog*.81);
     vec2 bounds=abs((g+vec2(0.,.22))/vec2(12.45,9.63));
     float edge=smoothstep(.752,1.026,max(bounds.x,bounds.y));
     color=mix(color,vec3(.035,.093,.161),edge);
     outputColor=vec4(color,1.);
   }`))
   gl.linkProgram(program)
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
   gl.useProgram(program)
   const buffer=gl.createBuffer()
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,packed,gl.STATIC_DRAW)
   for(let j=0;j<3;j++){
     gl.enableVertexAttribArray(j)
     gl.vertexAttribPointer(j,[3,4,3][j],gl.FLOAT,false,40,[0,12,28][j])
   }
   const eye=gl.getUniformLocation(program,'eye')
   const tex=gl.createTexture(),atlas=document.createElement('canvas')
   atlas.width=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),window.innerWidth<700?2048:3072)
   atlas.height=Math.round(atlas.width*.8)
   ground(atlas.getContext('2d',{alpha:false}),true)
   gl.bindTexture(gl.TEXTURE_2D,tex)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas)
   gl.generateMipmap(gl.TEXTURE_2D)
   atlas.width=atlas.height=0
   const a=gl.getUniformLocation(program,'angle'),s=gl.getUniformLocation(program,'size')
   gl.enable(gl.DEPTH_TEST)
   return {render(){
     gl.viewport(0,0,base.width,base.height)
     gl.clearColor(.035,.09,.17,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
     gl.uniform3f(eye,east,south,relief)
     gl.uniform4f(a,Math.cos(yaw),Math.sin(yaw),Math.sin(tilt),Math.cos(tilt))
     gl.uniform3f(s,32*ppu/width,32*ppu/height,1-2*dy/height)
     gl.drawArrays(gl.TRIANGLES,0,relief<.01?6:packed.length/10)
   },dispose(){
     gl.deleteTexture(tex);gl.deleteBuffer(buffer);gl.deleteProgram(program)
     gl.getExtension('WEBGL_lose_context')?.loseContext()
   }}
 }
 function painter(){
   const g=base.getContext('2d',{alpha:false})
   const poly=(p,c)=>{g.fillStyle=c;g.beginPath();for(const q of p)g.lineTo(q[0],q[1]);g.closePath();g.fill()}
   const wall=(a,b,A,B,house,shade)=>{
     const {m,n,c,r}=house
     poly([a,b,B,A],tone(c,shade))
     const w=Math.hypot(a[0]-b[0],a[1]-b[1])
     if(m>3||w<2||A[1]>height+36)return
     const columns=Math.max(1,Math.min(10,Math.round(w/3.9)))
     for(let j=0;j<n;j++)for(let i=0;i<columns;i++){
       const hash=Math.sin(j*24+i*57+r*91)*4327.87,spot=hash-Math.floor(hash)
       if(spot>.26)continue
       const t=(i+.5)/columns,f=(j+.5)/n
       g.fillStyle=spot<.06?'#c6e7f5b8':spot<.14?'#f9c090e0':'#eca564a1'
       g.fillRect((1-t)*(a[0]+f*(A[0]-a[0]))+t*(b[0]+f*(B[0]-b[0])),(1-t)*(a[1]+f*(A[1]-a[1]))+t*(b[1]+f*(B[1]-b[1])),w/columns*.57,Math.max(.8,(a[1]-A[1])/n*.42))
     }
   }
   const tone=(c,k)=>'rgb('+c.map(x=>Math.floor(x*255*k)).join(',')+')'
   return {render(){
     g.setTransform(dpr,0,0,dpr,0,0)
     ground(g,false)
     if(relief<.01)return
     for(const [x,z,r,v] of trees){
       const [a,b]=project(x,r,z)
       g.beginPath();g.arc(a,b,r*ppu,0,Math.PI*2)
       g.fillStyle=tone([.044,.234,.205],v);g.fill()
     }
     const visible=[]
     for(const obj of blocks){
       const p=project(obj.x+obj.w*.5,obj.b+obj.h*.5,obj.z+obj.d*.5)
       if(p[0]>-ppu&&p[0]<width+ppu&&p[1]>-ppu*2&&p[1]<height+ppu*2)visible.push([p[2],obj])
     }
     visible.sort((a,b)=>a[0]-b[0])
     for(const [,obj] of visible){
       const {b,h,c}=obj,top=b+h
       const [a,e,i,j]=obj.lo.map(p=>project(...p)),[A,E,I,J]=obj.hi.map(p=>project(...p))
       for(const [u,v,p,q] of [[a,e,A,E],[e,i,E,I],[i,j,I,J],[j,a,J,A]]){
        if((v[0]-u[0])*(p[1]-u[1])-(v[1]-u[1])*(p[0]-u[0])>0)wall(u,v,p,q,obj,Math.abs(v[0]-u[0])>Math.abs(v[1]-u[1])?.77:1)
       }
       poly([A,E,I,J],tone(c,1.25))
       g.strokeStyle='#c6e9ff2e';g.stroke()
     }
   },dispose(){}}
 }
 let renderer
 try{renderer=gpu()}catch{
   const replacement=base.cloneNode()
   base.replaceWith(replacement);base=replacement
 }
 renderer??=painter()

 const lum=spark.getContext('2d')
 function glow(rgb){
   const tile=document.createElement('canvas')
   tile.width=tile.height=64
   const g=tile.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32)
   for(const [r,v] of [[0,1],[.08,.87],[.17,.33],[.37,.155],[.68,.054],[1,0]])gr.addColorStop(r,'rgba('+rgb+','+v+')')
   g.fillStyle=gr;g.fillRect(0,0,64,64)
   return tile
 }
 const amber=glow('255,169,72'),ruby=glow('255,63,53')
 const shine=(context,tile,x,y,r)=>context.drawImage(tile,x-r,y-r,r*2,r*2)
 function dots(){
   lum.setTransform(dpr,0,0,dpr,0,0)
   lum.clearRect(0,0,width,height)
   lum.globalCompositeOperation='lighter'
   for(const [X,Y,Z,q] of lamps){
     const [x,y,z]=project(X,Y,Z)
     if(Math.abs(X)>11.4||Z< -8.6||x<0||y<0||x>width||y>height)continue
     lum.globalAlpha=.19+q*.65
     shine(lum,amber,x,y,limits(ppu*.116*(1+z*.07),3,15))
   }
   lum.globalAlpha=.87
   if(relief>.24)for(const [X,Y,Z] of beacons){
     const [x,y]=project(X,Y,Z)
     shine(lum,ruby,x,y,4)
   }
   lum.globalAlpha=1
   lum.globalCompositeOperation='source-over'
 }
 function annotate(used,intersect){
   const small=width<575||height<470
   const roadNames=new Set();
   const box=used.slice()
   box.push([0,0,width,small?81:105],[0,height-93,width,height])
   lum.save()
   lum.lineJoin='round';lum.textAlign='center';lum.textBaseline='middle'
   const label=(name,X,Z,deg,kind,minScale=0)=>{
     const priority=kind==='a'&&plan
     if(ppu<minScale||kind==='a'&&roadNames.has(name))return
     const [x,y]=project(X*unit,.009,Z*unit)
     if(!inside(x,y,-13))return
     let angle=0
     if(deg!==null){
       const r=deg*Math.PI/180
       const [x1,y1]=project(X*unit+.25*Math.cos(r),.009,Z*unit+.25*Math.sin(r))
       angle=Math.atan2(y1-y,x1-x)
       if(angle>Math.PI/2)angle-=Math.PI
       if(angle< -Math.PI/2)angle+=Math.PI
     }
     const size=kind==='sea'?(small?10.5:13):kind==='a'?(small?9.4:priority?11.6:10.6):small?10:12
     lum.font=(kind==='a'?'600 ':'700 ')+size+'px -apple-system, "Pulso Inter", system-ui, sans-serif'
     const w=lum.measureText(name).width/2+5,h=size*.5+4
     const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle)),a=w*c+h*s,b=w*s+h*c
     const rect=[x-a,y-b,x+a,y+b]
     if(x-a<13||x+a>width-13||box.some(r=>intersect(r,rect)>0))return
     box.push([x-a-6,y-b-4,x+a+6,y+b+4])
     lum.save();lum.translate(x,y);lum.rotate(angle)
     lum.strokeStyle='#051629e6';lum.lineWidth=3.6
     lum.shadowColor='#061121';lum.shadowBlur=5
     lum.strokeText(name,0,0)
     lum.shadowBlur=0
     lum.fillStyle={park:'#9ce4be',sea:'#82ddec',a:plan?'#fff1cc':'#f7dfb6',site:'#d5e7f8'}[kind]
     lum.fillText(name,0,0);lum.restore()
     if(kind==='a')roadNames.add(name)
   }
   if(ppu<40){
     label('MAR CARIBE',780,2890,null,'sea')
     label('Jardín Botánico',-2700,-3440,null,'park')
     label('Malecón',2100,970,-21,'site')
   }else{
     label('M A R   C A R I B E',2150,2560,null,'sea')
     label('Zona Colonial',4330,-530,null,'site')
     label('Parque Mirador Sur',-2970,2525,-23,'park')
     label('Jardín Botánico',-2680,-3130,null,'park')
     label('Malecón',1740,1070,-19,'site')
     label('Río Ozama',5120,-1150,78,'sea')
     label('Centro Olímpico',950,-1380,null,'park',58)
     label('Estadio Quisqueya',190,-2550,null,'site',57)
     label('Faro a Colón',6328,-1150,null,'site',60)
     label('Ágora Mall',-1193,-1897,null,'site',82)
     label('Palacio Nacional',3186,-800,null,'site',85)
     label('BlueMall',-1377,-680,null,'site',92)
     label('Plaza de la Cultura',1936,-510,null,'park',119)
     label('Los Tres Ojos',8959,-1520,null,'park',55)
     label('Río Isabela',2540,-5160,-10,'sea',50)
     label('Parque Independencia',3790,-535,null,'park',128)
   }
   const max=small?(plan?4:2):Math.min(16,Math.round(width/(plan?84:155)))
   for(const [name,x,y,dx,dz] of map.streetLabels){
     if(roadNames.size>=max)break
     if(!plan&&ppu<47)break
     label(name,x,y,Math.atan2(dz,dx)*180/Math.PI,'a')
   }
   lum.restore()
 }

 function render(){
   if(dead||width<1||height<1)return
   const [unitScale,centerY]=dimensions()
   ppu=unitScale*zoom
   dx=width*.5;dy=centerY
   renderer.render();measure()
 }
 function resize(){
   if(dead||!root.clientWidth||!root.clientHeight)return
   const w=root.clientWidth,h=root.clientHeight
   const scale=Math.max(1,Math.min(w<650?2:1.55,Math.sqrt(1820000/(w*h)),window.devicePixelRatio||1.26))
   if(width===w&&height===h&&dpr===scale)return
   width=w;height=h;dpr=scale
   for(const cv of [base,spark]){
     cv.width=Math.round(width*dpr);cv.height=Math.round(height*dpr)
   }
   render()
 }
 const touch=new Map()
 function spread(){
   const [a,b]=touch.values()
   return b?Math.hypot(a[0]-b[0],a[1]-b[1]):0
 }
 let tween=null,press=null
 let saved=homePose.slice()
 const cap=(x,z)=>{
   if(adjusting)return [limits(x,-12.25,12.25),limits(z,-9.62,9.62)];
   const mx=limits(11.1-width/(2*ppu),2.2,8.7),mz=limits(8.5-height*.43/ppu,1.7,6.25)
   return [limits(x,-mx,mx),limits(z,-mz,Math.min(4.18,mz))]
 }
 function moveTo(end){
   const start=end[0]+Math.atan2(Math.sin(yaw-end[0]),Math.cos(yaw-end[0]))
   tween={values:[start,tilt,zoom,east,south,relief],time:performance.now(),end};invalidate()
 }
 function stop(){
   if(!tween)return
   ;[yaw,tilt,zoom,east,south,relief]=tween.end
   ppu=dimensions()[0]*zoom;tween=null;invalidate()
 }
 function home(){if(adjusting)return;saved=homePose.slice();plan=false;caption();moveTo(homePose.slice())}
 function groundPos(x,y){
   const py=(y-dy)/ppu,px=(x-dx)/ppu
   const Z=py/Math.max(.21,Math.sin(tilt)+py*Math.cos(tilt)/16),X=px*(1-Z*Math.cos(tilt)/16)
   const c=Math.cos(yaw),s=Math.sin(yaw)
   return [X*c+Z*s+east,Z*c-X*s+south]
 }
 function change(z,fromX=dx,fromY=dy,toX=fromX,toY=fromY){
   stop()
   const [X,Z]=groundPos(fromX,fromY)
   zoom=limits(z,.79,adjusting?22:6);ppu=dimensions()[0]*zoom
   const [u,v]=groundPos(toX,toY)
   ;[east,south]=cap(east+X-u,south+Z-v)
   invalidate()
 }
 const point=e=>{
   const r=base.getBoundingClientRect()
   return [(e.clientX-r.left)*width/r.width,(e.clientY-r.top)*height/r.height]
 }
 let sliding=false
 base.oncontextmenu=e=>e.preventDefault()
 base.onpointerdown=e=>{
   stop()
   const xy=point(e)
   sliding=plan||e.shiftKey||e.button>0
   press=!touch.size&&!e.button?xy:null
   touch.set(e.pointerId,xy)
   base.setPointerCapture(e.pointerId)
 }
 base.onpointermove=e=>{
   const p=touch.get(e.pointerId)
   if(!p)return
   const [X,Y]=point(e)
   if(press&&Math.hypot(X-press[0],Y-press[1])>6)press=null
   const prev=spread(),other=touch.size>1?[...touch].find(([id])=>id!==e.pointerId)[1]:null
   touch.set(e.pointerId,[X,Y])
   if(prev>0&&other){
     change(zoom*spread()/prev,(p[0]+other[0])/2,(p[1]+other[1])/2,(X+other[0])/2,(Y+other[1])/2)
     sliding=true
   }else if(sliding)change(zoom,p[0],p[1],X,Y)
   else{
     yaw-=(X-p[0])*.006
     tilt=limits(tilt+(Y-p[1])*.004,.56,1.45);invalidate()
     saved=[yaw,tilt]
   }
 }
 base.onpointercancel=base.onlostpointercapture=e=>{touch.delete(e.pointerId);press=null}
 base.onpointerup=e=>{
   touch.delete(e.pointerId)
   const [X,Y]=point(e)
   if(!press||Math.hypot(X-press[0],Y-press[1])>6)return
   press=null
   if(adjusting){
     const pos=groundPos(X,Y);
     if(valid(pos))moveTo([0,Math.PI/2,zoom,...pos,0]);
     return;
   }
   let nearest,dist=e.pointerType==='touch'?22:14
   for(const p of pins){
     const d=Math.hypot(X-p.x,Y-p.y)
     if(d<dist){nearest=p;dist=d}
   }
   if(nearest)selectPin(nearest)
 }
 base.tabIndex=0
 base.onkeydown=e=>{
   stop()
   if(e.key==='Home')home()
   else if((plan||e.shiftKey)&&e.key.startsWith('Arrow'))change(zoom,dx,dy,dx+(e.key==='ArrowLeft'?60:e.key==='ArrowRight'?-60:0),dy+(e.key==='ArrowDown'?-60:e.key==='ArrowUp'?60:0))
   else if(e.key==='ArrowLeft')yaw+=.15
   else if(e.key==='ArrowRight')yaw-=.15
   else if(e.key==='ArrowUp'||e.key==='ArrowDown')tilt=limits(tilt+(e.key==='ArrowUp'?1:-1)*.1,.56,1.45)
   else if(e.key==='+'||e.key==='=')change(zoom*1.24)
   else if(e.key==='-')change(zoom/1.24)
   else return
   if(!plan&&!tween)saved=[yaw,tilt]
   e.preventDefault();invalidate()
 }
 base.onwheel=e=>{e.preventDefault();change(zoom*Math.exp(-e.deltaY*.0015),...(Number.isFinite(e.clientX)?point(e):[dx,dy]))}
 base.ondblclick=()=>home()
 function caption(){
   onPlan(plan);
   base.setAttribute('aria-label',plan?'Plano de Santo Domingo. Arrastra para desplazar.':'Mapa de Santo Domingo. Arrastra para girar o mantén Mayús para desplazar.');
 }
 function invalidate(){
   if(dead||animation)return;
   animation=requestAnimationFrame(ms=>{
     animation=0;
     if(dead)return;
     if(tween){
       const t=window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : limits((ms-tween.time)/380);
       [yaw,tilt,zoom,east,south,relief]=tween.end.map((v,i)=>v+(tween.values[i]-v)*Math.pow(1-t,3));
       if(t===1)tween=null;
       else invalidate();
     }
     render();
   });
 }
 function measure(){
   dots();
   // Reference trace along the local street geometry. Never draw a guessed straight road.
   if(route.length && !adjusting){
     lum.save();
     lum.beginPath();
     route.forEach(([e,s],i)=>{
       const [x,y]=project(e,.003,s);
       if(i)lum.lineTo(x,y);else lum.moveTo(x,y);
     });
     lum.lineJoin=lum.lineCap='round';
     lum.shadowColor='#03d6ff';lum.shadowBlur=9;
     for(const [w,color] of [[7,'#002344c9'],[4.4,'#00dcfe'],[1.9,'#ccfbff']]){
       lum.strokeStyle=color;lum.lineWidth=w;lum.stroke();
     }
     lum.restore();
   }
   const used=[];
   const overlap=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
   let shown=0;
   const bottom=width<=960?113:75;
   // Keep the labels clear of both pin heads, even on the same block.
   for(const p of pins.slice(0,2)){
     const [x,y]=project(p.pos[0],.003,p.pos[1]);
     used.push([x-10,y-11,x+10,y+11]);
   }
   for(const p of pins){
     const [x,y]=project(p.pos[0],.003,p.pos[1]);
     p.x=x;p.y=y;
     if(adjusting||!inside(x,y,-3)){p.el.hidden=true;continue}
     if(p.shop||p.active){
       lum.beginPath();lum.arc(x,y,p.active?11:9,0,Math.PI*2);
       lum.strokeStyle='#6bedffaf';lum.lineWidth=1.2;lum.stroke();
     }
     lum.beginPath();lum.arc(x,y,p.active?6:4,0,Math.PI*2);
     lum.fillStyle=p.active||p.shop?'#77edff':'#ffba70';lum.fill();
     lum.strokeStyle='#fff';lum.lineWidth=1.5;lum.stroke();
     if(shown>=(width<560?4:12)||y<77||y>height-68){p.el.hidden=true;continue}
     p.el.hidden=false;
     const w=p.el.offsetWidth,h=p.el.offsetHeight;
     const left=limits(x-w/2,8,width-w-8);
     // Place the two endpoint badges on opposite sides of the trace.
     const other=p.active?pins[1]:p.shop&&pins[0]?.active?pins[0]:null;
     const below=other&&y>=project(other.pos[0],.003,other.pos[1])[1];
     const candidates=[...(below?[y+19,y-h-24]:[y-h-24,y+19]),y-h-67,y+59,Math.max(83,height-bottom-h-4),83];
     const top=candidates.find(t=>t>79&&t+h<height-bottom&&!used.some(r=>overlap([left,t,left+w,t+h],r)));
     if(top===undefined){p.el.hidden=true;continue}
     used.push([left-5,top-4,left+w+5,top+h+4]);
     p.el.style.transform='translate3d('+Math.round(left)+'px,'+Math.round(top)+'px,0)';
     lum.beginPath();lum.moveTo(x,y);lum.lineTo(limits(x,left+14,left+w-14),top+h/2);
     lum.strokeStyle=p.active||p.shop?'#83f2ff':'#d3eaff90';lum.lineWidth=1;lum.stroke();
     shown++;
   }
   annotate(used,overlap);
   if(adjusting){
     // The texture blurs at street scale. Redraw the local centerlines as vectors.
     lum.save();
     if(zoom>6 && tilt>1.5){
       lum.beginPath();
       const radius=800*Math.hypot(width,height)/ppu;
       for(const layer of map.roads)for(const line of layer){
         if(Math.abs(line[0]-east*800)>radius+650||Math.abs(line[1]-south*800)>radius+650)continue;
         for(let i=0;i<line.length;i+=2){
           const [x,y]=project(line[i]*unit,0,line[i+1]*unit);
           if(!i)lum.moveTo(x,y);else lum.lineTo(x,y);
         }
       }
       lum.lineWidth=1.25;lum.strokeStyle='#8fbce860';lum.stroke();
     }
     lum.beginPath();lum.arc(dx,dy,10,0,2*Math.PI);
     lum.strokeStyle='#03293f';lum.lineWidth=6;lum.stroke();
     lum.strokeStyle='#77f7ff';lum.lineWidth=3;lum.stroke();
     lum.beginPath();lum.arc(dx,dy,3,0,2*Math.PI);lum.fillStyle='#fff';lum.fill();lum.restore();
   }
 }
 function focus(){
   const selected=pins.find(p=>p.active);
   if(!selected){home();return}
   const [x,z]=selected.pos;
   const span=Math.hypot(shop[0]-x,shop[1]-z);
   const available=Math.max(125,Math.min(width-96,height-214));
   const fit=available/(dimensions()[0]*Math.max(.08,span));
   const both=fit>=.79;
   const target=both?[(shop[0]+x)/2,(shop[1]+z)/2]:[x,z];
   moveTo([yaw,tilt,both?Math.min(width<575?6:4.7,fit):1.16,...target,relief]);
 }
 function valid(pos){return !!projectLocation(...coordinates(pos))}
 function edit(point) {
   stop();adjusting=true;plan=true;caption();
   base.focus({preventScroll:true});
   moveTo([0,Math.PI/2,12,...(point||shop),0]);
 }
 function finish(){
   stop();adjusting=false;plan=false;caption();
   yaw=saved[0];tilt=saved[1];relief=1;
   focus();
   return valid([east,south])?[east,south]:null;
 }
 function update(list,id,storePos,customShop){
   const focused=hud.contains(document.activeElement)?document.activeElement.dataset.order:null;
   const selected=list.find(o=>o.id===id&&o.pos);
   shop=storePos;
   const key=[...shop,...(selected?.pos||[])].join(',');
   const shouldCenter=selected&&(id!==currentId||routeKey!==key);
   if(key!==routeKey){
     routeKey=key;
     route=selected?streetPath(map.roads,shop,selected.pos):[];
     hud.dataset.path=route.length?'streets':'none';
   }
   currentId=id;
   const store={id:STORE,shop:true,pos:shop};
   const ordered=[...(selected?[selected]:[]),store,...list.filter(o=>o.id!==id&&o.pos)];
   pins=ordered.map(o=>{
     const el=document.createElement('button');
     el.type='button';el.dataset.order=o.id;
     pinLabel(el,o);
     if(o.shop){
       el.className='po-store';
       el.title='S-Mart · '+SHOP_ADDRESS+(customShop?'':' · Ubicación aproximada');
       el.setAttribute('aria-label',el.title);
     }else{
       el.setAttribute('aria-label',[o.kind+' '+o.ref,o.zone,o.label,o.estimated?'Ubicación estimada':''].filter(Boolean).join(' · '));
       el.setAttribute('aria-pressed',String(o.id===id));
     }
     el.onclick=()=>selectPin(o);
     return {id:o.id,shop:o.shop,el,pos:o.pos,active:o.id===id};
   });
   hud.replaceChildren(...pins.map(p=>p.el));
   if(shouldCenter&&!adjusting)focus();else measure();
   if(focused)pins.find(p=>p.id===focused)?.el.focus({preventScroll:true});
 }
 function toggle(){
   stop();plan=!plan;
   moveTo(plan?[0,Math.PI/2,zoom,east,south,0]:[saved[0],saved[1],zoom,east,south,1]);
   caption();
 }
 base.addEventListener('webglcontextlost',e=>{if(!dead)e.preventDefault()});
 base.addEventListener('webglcontextrestored',()=>{if(!dead){renderer=gpu();render()}});
 const ro=new ResizeObserver(resize);
 ro.observe(root);resize();caption();
 return {update,focus,toggle,edit,finish,zoom:scale=>change(zoom*scale),dispose(){
   dead=true;cancelAnimationFrame(animation);ro.disconnect();renderer.dispose();
   base.width=spark.width=0;
   root.replaceChildren();
 }};
}

async function loadLocalMap(signal) {
  const response = await fetch(MAP_URL, {signal, credentials:'same-origin'});
  if (!response.ok) throw Error('Mapa no disponible');
  const bytes = await response.arrayBuffer();
  const packed = new Uint8Array(bytes);
  const stream = new Blob([bytes]).stream();
  const json = await new Response(packed[0] === 31 && packed[1] === 139
    ? stream.pipeThrough(new DecompressionStream('gzip')) : stream).json();
  if (json?.center?.[0] !== CENTER[0] || json.center[1] !== CENTER[1]) throw Error('Cartografía incompatible');
  return json;
}

function savedShop(key) {
  try {
    const pair=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(pair)&&pair.length===2)return projectLocation(...pair);
  }catch{ /* The reference pin works when storage is unavailable. */ }
  return null;
}
function City({list,selectedId,onSelect,profileId,editing,setEditing,place}) {
  const shopKey='pulso-146-store-pin-'+profileId;
  const [shop,setShop]=useState(()=>savedShop(shopKey));
  const [storeOpen,setStoreOpen]=useState(false);
  const [localOnly,setLocalOnly]=useState(false);
  const [invalid,setInvalid]=useState(false);
  const chooseStore=useCallback(()=>{setInfo(false);setStoreOpen(v=>!v)},[]);
  const host = useRef(null);
  const api = useRef(null);
  const [state,setState] = useState('loading');
  const [plan,setPlan] = useState(false);
  const [info,setInfo] = useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    const {signal}=controller;
    loadLocalMap(signal).then(map=>{
      if (signal.aborted) return;
      api.current=createMap(host.current,map,onSelect,setPlan,chooseStore);
      setState('ready');
    }).catch(()=>{if(!signal.aborted)setState('failed')});
    return ()=>{controller.abort();api.current?.dispose();api.current=null};
  },[onSelect,chooseStore]);
  useEffect(()=>{
    if(state==='ready')api.current?.update(list,selectedId,shop||SHOP_BLOCK,!!shop);
  },[state,list,selectedId,shop]);
  useEffect(()=>{
    if(state!=='ready'||!editing)return;
    setStoreOpen(false);
    setInfo(false);
    api.current?.edit(editing.pos);
    host.current?.scrollIntoView({block:'nearest'});
    function cancel(e){
      if(e.key==='Escape'){api.current?.finish();setEditing(null);setInvalid(false);}
    }
    window.addEventListener('keydown',cancel);
    return ()=>window.removeEventListener('keydown',cancel);
  },[state,editing,setEditing]);
  function changeStore(point){
    setShop(point);
    try{
      if(point)localStorage.setItem(shopKey,JSON.stringify(coordinates(point)));
      else localStorage.removeItem(shopKey);
      setLocalOnly(false);
    }catch{setLocalOnly(true);}
  }
  function finish(save){
    const point=api.current?.finish();
    if(save&&!point){setInvalid(true);api.current?.edit(editing.pos);return;}
    if(save){
      if(editing.shop)changeStore(point);
      else place(editing,point);
    }
    setInvalid(false);
    setEditing(null);
    if(save&&editing.shop)setStoreOpen(true);
  }
  const located=list.filter(record=>record.pos).length;
  return <div className="po-city">
    <div ref={host} className="po-host" />
    <div className="po-shade"/>
    <div className="po-title">
      <h1>Santo Domingo</h1>
      <button type="button" className="po-credit" aria-expanded={info} disabled={!!editing} onClick={()=>{setStoreOpen(false);setInfo(!info)}}>
        <MapPin size={14}/> © OpenStreetMap
      </button>
    </div>
    {storeOpen&&!editing&&<div className="po-about po-store-card" role="region" aria-label="Ubicación de S-Mart"
      onKeyDown={e=>{if(e.key==='Escape')setStoreOpen(false)}}>
      <strong>S-Mart</strong>
      <p><a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(SHOP_ADDRESS+', República Dominicana')} target="_blank" rel="noreferrer">{SHOP_ADDRESS}</a></p>
      <small>{shop?(localOnly?'Pin guardado solo en esta vista':'Pin ajustado en este dispositivo'):'Ubicación aproximada de la cuadra'}</small>
      <div>
        <button type="button" onClick={()=>{setStoreOpen(false);setEditing({shop:true,pos:shop||SHOP_BLOCK})}}>Ajustar ubicación</button>
        {shop&&<button type="button" onClick={()=>changeStore(null)}>Restablecer</button>}
        <button type="button" onClick={()=>setStoreOpen(false)}>Cerrar</button>
      </div>
    </div>}
    {info&&!editing&&<div className="po-about" onKeyDown={e=>{if(e.key==='Escape')setInfo(false)}}>
      <strong>Mapa local</strong>
      <p>Los pines estimados usan ubicaciones anteriores de la misma dirección. El trazo sigue las calles como referencia, sin comprobar sentidos de circulación. Los edificios son ilustrativos. Arrastra para girar o cambia a 2D para desplazar el mapa.</p>
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
      {' · '}<a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a>
      {' · '}<a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">© OpenMapTiles</a>
      {' · '}<a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer">ODbL 1.0</a>
      <div><a href={MAP_URL} download="Santo-Domingo-OSM-ODbL.json.gz">Descargar cartografía</a>
      <button type="button" onClick={()=>setInfo(false)}>Cerrar</button></div>
    </div>}
    {state==='ready'?<>
      <div className="po-tools">
        {!editing&&<button type="button" aria-label="Centrar mapa" data-cue="slide" onClick={()=>api.current?.focus()}><Crosshair size={17}/><span>Centrar</span></button>}
        <div><button type="button" aria-label="Acercar mapa" data-cue="step" onClick={()=>api.current?.zoom(1.25)}><Plus size={18}/></button>
        <button type="button" aria-label="Alejar mapa" data-cue="step" onClick={()=>api.current?.zoom(.8)}><Minus size={18}/></button></div>
      </div>
      {editing?<div className="po-adjust">
        <span>{invalid?'Fuera del mapa. Elige otro punto.':editing.shop?'Ajustar S-Mart en este dispositivo':'Ajustar destino en esta vista'}</span>
        <small>Arrastra el mapa o toca el punto exacto.</small>
        <div><button type="button" onClick={()=>finish(false)}>Cancelar</button>
          <button type="button" className="po-open" onClick={()=>finish(true)}>Fijar aquí</button></div>
      </div>:<>
      <button type="button" className="po-mode" data-cue="slide" aria-label={plan?'Ver mapa en 3D':'Ver mapa en 2D'} onClick={()=>api.current?.toggle()}>
        <Layers size={17}/>{plan?'3D':'2D'}
      </button>
      {!!list.length&&<span className="po-located"><MapPin size={15}/>{located?located+' de '+list.length+' en mapa':'Sin ubicaciones en el mapa'}</span>}
      </>}
    </>:<div className="po-loading" role="status">{state==='failed'?'El mapa no está disponible. Puedes seguir usando la lista.':'Cargando mapa…'}</div>}
  </div>;
}

const webStates={pending:'Pendiente',confirmed:'Reservado',converted:'Vendido',cancelled:'Cancelado'};
const terminal=new Set(['delivered','converted','cancelled']);
const filters=[
  ['active','Activos'],['pending','Pendientes'],['confirmed','Reservados'],['in_transit','En ruta'],['history','Historial'],
];
function matchesFilter(record,filter) {
  if (filter==='history') return terminal.has(record.status);
  if (filter==='pending') return ['scheduled','pending','failed'].includes(record.status);
  if (filter==='active') return !terminal.has(record.status);
  return record.status===filter;
}
function recordsFor(data,orders,canShop) {
  const rows=[];
  const linked=new Map();
  if(canShop) for(const order of orders||[]){
    if(!order?.id||!Object.hasOwn(webStates,order.status))continue;
    const location=destination(order.address);
    if(order.sale_id && order.status==='converted')linked.set(order.sale_id,location);
    rows.push({
      id:order.id,web:true,kind:'Pedido',ref:'#'+order.id.slice(0,8).toUpperCase(),status:order.status,
      label:webStates[order.status],...location,zone:sectorLabel(location.address),customer:order.customer_name,date:order.created_at,
      items:order.items||[],amount:Number.isFinite(order.total_minor)?order.total_minor/100:null,
    });
  }
  const sales=new Map(data.documents.filter(d=>d.type==='sale').map(s=>[s.id,s]));
  const lines=new Map();
  for(const item of data.delivery_items||[]){
    if(!lines.has(item.delivery_id))lines.set(item.delivery_id,[]);
    lines.get(item.delivery_id).push(item);
  }
  for(const d of data.deliveries){
    const sale=sales.get(d.sale_id);
    const location=destination(d.address);
    const source=linked.get(d.sale_id);
    // Reuse checkout coordinates only if the linked address is still identical.
    if(!location.pos&&!location.pickup&&!location.outside&&!location.explicit&&source?.pos&&source.address&&source.address===location.address)location.pos=source.pos;
    const items=(lines.get(d.id)||[]).map(item=>({
      variant_id:item.variant_id,
      label:[item.brand,item.model,item.name].filter(Boolean).join(' ')||item.sku,
      quantity:terminal.has(d.status)?item.quantity:item.current_quantity,
    }));
    rows.push({
      id:d.id,kind:'Entrega',ref:sale?.number||'#'+d.id.slice(0,8).toUpperCase(),status:d.status,
      label:statusLabels[d.status],...location,customer:d.contact_name,zone:d.address_snapshot?.sector||sectorLabel(location.address),
      date:d.status==='delivered'&&d.delivered_at?d.delivered_at:d.scheduled_at,
      items,amount:sale?.total,
    });
  }
  return resolveAddresses(rows).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
}

function Status({row}) {
  return <span className={'po-state po-'+row.status}>{row.label}</span>;
}
function Detail({row,data,open,hidden,adjust}) {
  const [feedback,setFeedback]=useState('');
  const item=row.items[0];
  const stock=item?.variant_id?data.stocks.find(s=>s.variant_id===item.variant_id):null;
  const qty=row.items.reduce((n,line)=>n+line.quantity,0);
  const steps=row.web?['pending','confirmed','converted']:['scheduled','in_transit','delivered'];
  const stage=steps.indexOf(row.status);
  async function copy() {
    try{await navigator.clipboard.writeText(row.id);setFeedback('Referencia copiada')}
    catch{setFeedback(row.id)}
  }
  return <div className="po-info">
    <div className="po-between"><span>{row.kind} {row.ref}</span><Status row={row}/></div>
    <div><h2>{row.zone||row.customer||row.ref}</h2>
      <span className="po-date">{row.zone&&row.customer?row.customer+' · ':''}{dateTime(row.date)}</span>
    </div>
    {stage!==-1&&<div className="po-progress" aria-hidden="true">{steps.map((step,i)=><i key={step} className={i<=stage?'passed':''}/>)}</div>}
    <div className="po-address"><MapPin size={17}/><span>{row.address||'Dirección no registrada'}
      {row.estimated&&<small>Ubicación estimada · pin anterior del edificio</small>}
      {row.manual&&<small>Pin ajustado en esta vista</small>}
      {!row.pickup&&!row.pos&&<small>{row.outside?'Fuera de la zona del mapa':'Sin coordenadas registradas'}</small>}
      {!row.pickup&&!row.outside&&(!row.pos||row.estimated||row.manual)&&adjust&&
        <button type="button" className="po-adjust-link" onClick={()=>adjust(row)}>{row.pos?'Ajustar punto':'Ubicar en mapa'}</button>}
    </span></div>
    {item&&<div className="po-item"><Package size={21}/><span>{item.label}{row.items.length>1?' +'+(row.items.length-1):''}</span></div>}
    <div className="po-between">
      <span>{item?(qty+' '+(qty===1?'unidad':'unidades')):row.web?'Pedido web':'Venta'}</span>
      {Number.isFinite(row.amount)&&<strong>{hidden?'•••••':money(row.amount)}</strong>}
    </div>
    {item&&row.items.length===1&&stock&&stock.reserved_web!=null&&!terminal.has(row.status)&&
    <div className="po-stock">
      <span><b>{stock.available}</b>Físicas</span>
      <span><b>{stock.reserved_web}</b>Reservadas</span>
      <span><b>{Math.max(0,stock.available-stock.reserved_web)}</b>Disponibles</span>
    </div>}
    <div className="po-actions">
      <button type="button" className="po-open" onClick={()=>open(row.web?ORDER_URL:'/entregas?documento='+encodeURIComponent(row.id))}>
        {row.web?'Abrir pedidos web':'Ver entrega'}<ChevronRight size={18}/>
      </button>
      {row.web&&<button type="button" aria-label="Copiar referencia" title="Copiar referencia" onClick={copy}><Clipboard size={18}/></button>}
    </div>
    {feedback&&<small role="status">{feedback}</small>}
  </div>;
}

export default function Operations({cue,data,orders,ordersError,ordersLoading,open,hidden,selectedId,setSelectedId}) {
  const canShop=canReadOrders(data);
  const records=useMemo(()=>recordsFor(data,orders,canShop),[data,orders,canShop]);
  const [filter,setFilter]=useState(()=>records.some(o=>o.id===selectedId&&terminal.has(o.status))?'history':'active');
  const [editing,setEditing]=useState(null);
  const [adjusted,setAdjusted]=useState(()=>new Map());
  const list=useMemo(()=>records.filter(r=>matchesFilter(r,filter)).map(r=>{
    const fix=adjusted.get(r.id);
    return fix&&fix.address===r.address&&!r.explicit ? {...r,pos:fix.pos,estimated:false,manual:true}:r;
  }),[records,filter,adjusted]);
  function place(row,pos){setAdjusted(old=>new Map(old).set(row.id,{address:row.address,pos}));}
  const selected=list.find(r=>r.id===selectedId)||list[0];
  const detail=useRef(null);
  const select=useCallback(id=>{
    setSelectedId(id);
    cue?.('pin');
    if(window.matchMedia('(max-width:850px)').matches)detail.current?.scrollIntoView({block:'nearest'});
  },[cue,setSelectedId]);
  const showFilter=key=>{setFilter(key);setSelectedId(null)};
  const history=records.filter(o=>terminal.has(o.status));
  const current=records.length-history.length;
  const emptyTitle=filter==='active'?'Sin operaciones activas':filter==='history'?'Sin historial':'Sin coincidencias';
  return <section className="po-main" aria-label="Operaciones">
    <div className="po-map">
      <City list={list} selectedId={selected?.id} onSelect={select} profileId={data.profile.id}
        editing={editing} setEditing={setEditing} place={place}/>
      {!editing&&<div className="po-filter" role="group" aria-label="Filtrar operaciones">
        {filters.filter(([k])=>canShop||k!=='confirmed').map(([k,label])=>
          <button type="button" key={k} aria-pressed={filter===k} onClick={()=>showFilter(k)}>{label}</button>)}
      </div>}
    </div>
    <div className="po-side">
      <section ref={detail} className="ice14 po-detail" aria-label="Detalle de la operación">
        {selected?<Detail key={selected.id} row={selected} adjust={editing?null:setEditing} data={data} open={open} hidden={hidden}/>:
          <div className="po-blank">
            <span className="po-empty-icon"><Package size={30}/></span>
            <h2>{ordersLoading?'Cargando pedidos…':ordersError?'Pedidos web no disponibles':emptyTitle}</h2>
            {history.length>0&&filter!=='history'?<>
              <p>Última actividad · {dateTime(history[0].date)}</p>
              <button type="button" className="po-open" onClick={()=>showFilter('history')}>Ver historial ({history.length})<ChevronRight size={18}/></button>
            </>:filter!=='active'&&current?
              <button type="button" className="po-open" onClick={()=>showFilter('active')}>Ver activos ({current})<ChevronRight size={18}/></button>:
              <p>Los destinos con coordenadas en Santo Domingo aparecerán en el mapa.</p>}
          </div>}
      </section>
      <section className="ice14 po-list">
        <div className="po-between">
          <h2>{filter==='history'?'Historial':'Operaciones'} <small>{list.length}</small></h2>
          <button type="button" onClick={()=>open('/entregas')}><Truck size={16}/> Entregas</button>
        </div>
        {canShop&&ordersError&&<p role="status">No se pudieron actualizar los pedidos web.</p>}
        {canShop&&orders?.length>=150&&<small>La lista incluye los últimos 150 pedidos web.</small>}
        {list.length?<div className="po-rows" inert={!!editing}>
          {list.map(row=><button key={row.id} type="button" aria-pressed={selected?.id===row.id} data-cue="handled" onClick={()=>select(row.id)}>
            {row.web?<Package size={17}/>:<Truck size={17}/>}
            <span><b>{row.zone||row.customer||row.ref}</b><small>{row.ref} · {row.items[0]?.label||row.kind}</small></span>
            <Status row={row}/>
          </button>)}
        </div>:<div className="po-no-results">
          {canShop&&<button type="button" onClick={()=>open(ORDER_URL)}><Package size={17}/>Pedidos web<ChevronRight size={18}/></button>}
          <button type="button" onClick={()=>open('/entregas')}><Truck size={17}/>Todas las entregas<ChevronRight size={18}/></button>
        </div>}
      </section>
    </div>
  </section>;
}
