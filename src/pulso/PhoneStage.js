// Pulso Lab 14.6 handset framing and material lighting. Only load these
// studio resources when someone actually opens the inspector.
import * as T from 'three'
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js'
import { release } from './PhoneModel'

const pi=Math.PI,rad=pi/180
const clamp=(v,min,max)=>Math.max(min,Math.min(v,max))

// Narrow and wide studio panels reflected in the titanium and lens glass.
function softbox(){
  const data=new Uint16Array(1024*512*4)
  const half=T.DataUtils.toHalfFloat
  const panel=(x,y,w,h,fx=.03,fy=.03)=>clamp((w-Math.abs(x))/fx,0,1)*clamp((h-Math.abs(y))/fy,0,1)
  let dst=0
  for(let y=0;y<512;y++){
    const v=((y+.5)/512-.5)*pi,s=Math.sin(v)
    for(let x=0;x<1024;x++){
      const a=((x+.5)/1024-.5)*2*pi,u=Math.atan2(Math.cos(a),Math.sin(a))
      const light=panel(u+1.25,v-.62,.31,.62,.16,.42)*3.8+panel(u+1.48,v+.19,.045,.66,.012,.11)*5.6
      let level=.035+(s>0?.11*s:.42*s*s)
      if(s<-.4)level+=Math.max(0,1-Math.abs(.75+s)*4)*.33
      level+=panel(u-1.72,v-.1,.13,1.29,.045,.22)*5.85+panel(u-.12,v-1.05,.73,.25,.23,.12)*6.5
      level+=panel(Math.abs(u)-2.85,v-.17,.09,.83,.02,.32)*8+panel(u+2.4,v-.37,.23,.4,.11,.13)*4.4
      level+=panel(u+.42+v*.38,v-.54,.37,.32,.29,.22)*1.45+panel(u-1.18,v+.56,.23,.11,.12,.065)*2.9
      level+=panel(u-2.1,v-.655,.18,.035,.03,.02)*8.5+panel(u+.77,v+.84,.42,.035,.08,.014)*3
      level+=panel(u-.62,v-1.014,.55,.033,.08,.014)*6
      const fill=panel(u-2.33,v+.07,.17,.97,.13,.39)*1.16
      data[dst++]=half(level+light*.92+fill*1.1)
      data[dst++]=half(level+light*.96+fill)
      data[dst++]=half(level*1.035+light*1.08+fill*.9)
      data[dst++]=half(1)
    }
  }
  const tex=new T.DataTexture(data,1024,512,T.RGBAFormat,T.HalfFloatType)
  tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true
  return tex
}

function phoneLights(scene){
  if(!T.UniformsLib.LTC_FLOAT_1)RectAreaLightUniformsLib.init()
  scene.environment=softbox()
  scene.environmentIntensity=.9
  const axis=new T.Vector3(0,1,0)
  const lights=[
    [0xfffbf7,12.2,-38,93,116,66,55],
    [0xe2ebff,1.05,114,-2,105,45,120],
    [0xebefff,5.3,85,127,-95,32,123],
    [0xfffbfa,2,-82,-110,-72,63,50],
  ].map(([color,power,x,y,z,w,h])=>{
    const light=new T.RectAreaLight(color,power,w,h)
    light.position.set(x,y,z);scene.add(light)
    return [light,light.position.clone()]
  })
  scene.add(new T.HemisphereLight(0xfffcf9,0xd5ddf2,.24))
  return (angle,shift)=>{
    scene.environmentRotation.y=angle
    lights.forEach(([light,origin],i)=>{
      light.position.copy(origin)
      if(!i){light.position.x+=shift;light.position.y-=shift*.047}
      light.position.applyAxisAngle(axis,angle)
      light.lookAt(0,0,0)
    })
  }
}

function detachHandset(bin){
 const hand=new T.Group(),normal=new T.Group()
 bin.traverse(mesh=>{
  if(!mesh.isMesh||!mesh.material.name.startsWith('Lab04_'))return
  const clone=mesh.clone(false)
  clone.castShadow=clone.receiveShadow=false
  clone.material.envMap=null;clone.material.envMapIntensity=1
  if(clone.material.envMapRotation)clone.material.envMapRotation.y=0
  normal.add(clone)
 })
 if(!normal.children.length)throw Error('No se encontró el teléfono')
 normal.position.set(8.889,-2.854,-1.979)
 const align=new T.Group();align.add(normal);align.rotation.set(11*rad,-pi,0,'YXZ')
 align.scale.setScalar(163/1.052)
 hand.add(align)
 return hand
}

export function phoneStage(renderer,bin,redraw,calm){
 const shell=detachHandset(bin),pivot=new T.Group(),display=new T.Scene()
 const lens=new T.PerspectiveCamera(22,1,1,2200),modes={
  rear:[-.077,pi-.37,-.105,0,0,0,1,15],
  front:[0,0,0,0,0,0,1,-42],
  camera:[.32,pi-.58,-.23,14.45,57.7,-6.25,1,0],
  edge:[.02,pi/2+.23,-.19,38,22,0,1,12],
  port:[-1.385,.035,-.18,0,-81.5,0,1,0]
 }
 pivot.add(shell);display.add(pivot)
 const hasFloat=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
 let lamp
 if(hasFloat)lamp=phoneLights(display)
 else{
  const a=new T.DirectionalLight(0xfff7ef,3.2),b=new T.DirectionalLight(0xe8f5ff,3.3)
  b.position.set(-10,8,-4);display.add(a,b,new T.HemisphereLight(0xfffbff,0xa5b5c9,1.3))
  lamp=(theta)=>a.position.set(Math.sin(theta+.72)*8,9,Math.cos(theta+.72)*8)
 }
 let curr=modes.rear.slice(),aim=curr.slice(),key='rear',prior=0,spin=false,az=0,azTo=0,zoom=1,zTo=1,offX=0,offY=0
 const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
 function jump(id,now=false){
  if(!modes[id])return
  key=id;aim=modes[id].slice()
  aim[6]=({camera:3.34,port:2.44,edge:2.1}[key]||1)
  for(let i=0;i<3;i++)aim[i]=curr[i]+wrap(aim[i]-curr[i])
  zTo=1;offX=offY=0;spin=false
  if(now||calm){curr=aim.slice();zoom=1}
  if(now){az=azTo=0;prior=0}
  redraw()
 }
 function rotation(x,y){spin=false;curr[1]=aim[1]+=x;curr[0]=aim[0]+=y;redraw()}
 function pan(x,y){offX=clamp(offX+x,-1.4,1.4);offY=clamp(offY+y,-1.4,1.4);redraw()}
 function scaleBy(z){zTo=clamp(zTo*z,.58,4.5);if(zTo<=1)offX=offY=0;redraw()}
 function draw(t,w,h){
  const dt=prior?clamp((t-prior)/1000,0,.088):.015;prior=t
  const mix=calm?1:1-Math.exp(-dt*12.8)
  let run=spin
  function step(x,y){
   if(Math.abs(x-y)<.00028)return y
   run=true;return x+(y-x)*mix
  }
  if(spin)aim[1]+=dt*.54
  curr=curr.map((n,i)=>step(n,aim[i]))
  az=step(az,azTo);zoom=step(zoom,zTo)
  const [pitch,yaw,roll,x,y,z,close,shift]=curr
  pivot.rotation.set(pitch,yaw,roll,'ZXY')
  shell.position.set(-x,-y,-z)
  const target=key==='camera'?Math.min(h*.69/55,w*.8/56):key==='port'?Math.min(h*.74/48,w*.9/82):key==='edge'?Math.min(h*.78/72,w*.64/52):Math.min(w*.85/96,h*.885/165)
  const base=Math.min(w*.85/96,h*.885/165)
  const k=target/base
  const factor=aim[6]===1?close:1+(close-1)*(k-1)/(aim[6]-1)
  const px=base*Math.max(.42,factor)*zoom
  const dist=clamp(2.89*h/px,340,710)
  lens.position.set(0,0,dist);lens.near=dist-230;lens.far=dist+335
  lens.aspect=w/h;lens.fov=2*Math.atan(h/(2*dist*px))/rad
  lens.setViewOffset(w,h,-offX*w,-offY*h,w,h);lens.updateProjectionMatrix()
  lamp(az,shift)
  renderer.render(display,lens)
  if(run)redraw()
 }
 return{draw,jump,rotation,pan,scaleBy,spin:v=>{spin=v;redraw()},light:v=>{azTo=v;redraw()},destroy(){release(bin);display.environment?.dispose();display.clear()}}
}
