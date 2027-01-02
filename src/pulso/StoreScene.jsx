import { cursorPath, hitsComputer, hitsFlatComputer, installMonitor, salesArt } from './StoreComputer'
import { StoreWalk } from './StoreWalk'
import { loadPhone, release } from './PhoneModel'
import { isDetailedPhone, storeDisplay } from './storeDisplay'
import { displayModel } from './StoreModels'
import { DisplaySilhouette } from './DisplaySilhouette'
import { useEffect, useMemo, useRef, useState } from 'react'

// Model-space anchors, original 1620 × 857 fallback layers and shelf-card projections.
const anchors = [[0,3.9865,-4.251],[-8.889,3.3359,1.979],[-7.463,4.72,-4.49],[-3.439,3.859,-4.251],[7.076,2.777,-3.673],[-7.338,3.3359,1.979],[-5.787,3.3359,1.979],[3.424,3.784,-4.251],[-4.236,3.3359,1.979],[-2.685,3.3359,1.979],[9.753,2.4798,-3.673],[7.076,4.586,-4.26],[-6.453,3.665,-3.637],[-10.112,4.345,-3.637],[-8.19,2.905,-3.637],[4.459,2.6589,1.749],[7.346,3.492,1.749],[9.753,4.486,-4.26]]
const boxes = [[781,234,195,132],[238,386,46,83],[367,126,161,78],[594,215,168,115],[1226,367,111,90],[328,398,46,83],[418,411,46,83],[1001,275,153,105],[509,423,46,83],[599,436,46,83],[1397,418,79,58],[1260,266,56,94],[454,227,77,155],[219,139,124,220],[340,232,106,138],[998,516,86,62],[1148,499,121,102],[1409,285,76,96]]
const plates = [[0.17337,0.02404,-0.028957,0.18622,827.5297,365.6016],[0.13401,0.018582,-0.022382,0.143943,211.9423,467.5222],[0.148669,0.020615,0.0,0.140291,414.6876,185.7754],[0.17337,0.02404,-0.028956,0.18622,627.4666,337.8604],[0.150862,0.020919,-0.025197,0.162044,1232.2788,434.3054],[0.13401,0.018582,-0.022382,0.143943,302.1713,480.0336],[0.13401,0.018582,-0.022383,0.143942,392.4004,492.545],[0.17337,0.02404,-0.028957,0.186219,1026.7201,393.2218],[0.13401,0.018582,-0.022383,0.143942,482.6295,505.0563],[0.13401,0.018582,-0.022383,0.143943,572.8585,517.5677],[0.150862,0.020919,-0.025197,0.162044,1388.0127,455.8998],[0.150862,0.020919,-0.025197,0.162043,1242.7655,338.0731],[0.1489,0.020647,-0.024869,0.159936,439.3507,368.3921],[0.148899,0.020647,-0.02487,0.159937,226.4893,338.8762],[0.1489,0.020647,-0.024869,0.159937,338.3012,354.3803],[0.14763,0.020471,-0.024657,0.158572,985.4698,572.7632],[0.14763,0.020471,-0.024658,0.158572,1153.4203,596.0516],[0.150862,0.020919,-0.025197,0.162043,1398.4994,359.6675],[0.19634,0.027225,0.0,0.185275,544.3651,703.8435],[0.19634,0.027225,0.0,0.185275,663.158,720.3156],[0.19634,0.027225,1e-06,0.185275,781.9508,736.7877]]
const parts = 2

const assetRoot = '/assets/pulso/'
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const mint='#4af1d1', orange='#ffbf66', rose='#ff8491'
const color = p => p.stock <= 0 ? rose : p.low ? orange : mint
const short = p => String(p.name || p.model || p.category || '').replace(/\s+/g,' ').trim()
const format = n => n.toLocaleString('es-DO',{maximumFractionDigits:3})
const accessLabel = (p,tag) => [...new Set([tag[4],short(p)])].join(' · ')+' · '+format(p.stock)+' disponibles'
const regions = {
  phone:[1,5,6,8,9], monitor:[16], tv:[0,3,7], air_conditioner:[2],
  refrigerator:[13], washing_machine:[14], fan:[12], microwave:[4],
  iron:[10], blender:[11], air_fryer:[17], speaker:[15],
}
const accessories = new Set(['stacking','pedestal','bbq','other','small_appliance'])
const spareBays = [
  [11,['stove','accessory','microwave']], [17,['dishwasher','accessory','stove']],
  [10,['accessory','microwave','dishwasher']], [12,['dryer','freezer','washing_machine']],
  [15,['accessory','phone']], [16,['accessory','phone']],
]

// Keep the existing shelf order, one variant per bay. Summary tags cover the whole catalog.
function layout(items) {
  const slots = Array(18).fill(null)
  const displays = new Map()
  const products = [...items].sort((a,b) => Number(b.stock>0)-Number(a.stock>0) || String(a.id).localeCompare(String(b.id)))
  // Reserve the first stand for the actual available 16 Pro Max, even if its
  // variant sorts outside the five regular phone positions.
  const featured=products.findIndex(p=>p.stock>0 && isDetailedPhone(p))
  if(featured>0)products.unshift(...products.splice(featured,1))
  const extra = []
  const identities = new Map()
  for (const p of products) {
    const info = storeDisplay(p)
    identities.set(p,info)
    let order = regions[info.kind]
    if (info.kind === 'tv') {
      if (['43″','50″'].includes(info.size)) order=[7,3,0]
      if (info.size==='55″') order=[3,0,7]
    }
    const i = order?.find(v=>!slots[v])
    if (i!==undefined) slots[i]=p
    else if(p.stock>0) extra.push(p)
  }
  for(const [i,types] of spareBays){
    if(slots[i])continue
    const at = types.map(c=>extra.findIndex(p=>{
      const {kind}=identities.get(p)
      return c==='accessory'?accessories.has(kind):kind===c
    })).find(k=>k>=0)
    if(at===undefined)continue
    const [p]=extra.splice(at,1)
    slots[i]=p
    displays.set(i,identities.get(p).kind)
  }
  const tags = slots.map(p=>{
    if(!p)return null
    const info=identities.get(p)
    return [info.title,format(p.stock),color(p),info.subtitle,info.pin]
  })
  tags.push(['Disponibles',format(items.reduce((sum,p)=>sum+p.stock,0)),mint],
    ['Stock bajo',format(items.filter(p=>p.stock>0 && p.low).length),orange],
    ['Sin stock',format(items.filter(p=>p.stock<=0).length),rose])
  return {slots,tags,displays,hasPhone:featured>=0}
}
function paint(canvas,tags){
  const g=canvas.getContext('2d')
  g.fillStyle='#0a192d'
  g.fillRect(0,0,1536,896)
  tags.forEach((tag,i)=>{
    if(!tag)return
    const [name,n,c,subtitle]=tag
    g.save()
    g.translate((i%3)*512,Math.floor(i/3)*128)
    g.textBaseline='middle';g.fillStyle='#f4fbff'
    if(subtitle){
      g.font='700 54px system-ui';g.fillText(name,15,36,364)
      g.fillStyle='#a1eaff';g.font='600 46px system-ui';g.fillText(subtitle,15,92,364)
      g.fillStyle=c;g.fillRect(390,12,108,104)
      g.fillStyle='#091b29';g.font='700 77px system-ui';g.textAlign='center'
      g.fillText(n,444,65,96)
    }else{
      g.font='600 55px system-ui';g.fillText(name,21,65,318)
      g.fillStyle=c;g.fillRect(356,12,142,104)
      g.fillStyle='#091b29';g.font='700 83px system-ui';g.textAlign='center'
      g.fillText(n,427,65,124)
    }
    g.restore()
  })
}

async function fetchAsset(file,signal){
  const res=await fetch(assetRoot+file,{signal})
  if(!res.ok) throw new Error('No se pudo cargar la maqueta')
  return res
}
async function geometry(signal,interior=false){
  const files=interior?['interior-146.bin']:Array.from({length:parts},(_,i)=>'store-146-'+i+'.bin')
  const blocks=await Promise.all(files.map(file=>fetchAsset(file,signal).then(r=>r.arrayBuffer())))
  const stream=new Blob(blocks).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).arrayBuffer()
}
function studio(T,scene,renderer,root){
  const V=T.Vector3
  const sun=(tint,energy,...xyz)=>{
    const light=new T.DirectionalLight(tint,energy)
    light.position.set(...xyz);scene.add(light)
    return light
  }
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.02
  scene.add(new T.HemisphereLight(0xf9fcff,0xaa9889,1.01))
  const main=sun(0xfff0de,1.96,-4.5,10,6.3)
  sun(0xbad9ff,.84,7,3,7);sun(0xffecd0,1.19,3,6,-8)
  main.castShadow=true
  main.shadow.mapSize.set(1024,1024)
  Object.assign(main.shadow.camera,{left:-5.16,right:5.16,top:5.16,bottom:-5.16,near:3,far:22})
  main.shadow.camera.updateProjectionMatrix()
  main.shadow.normalBias=.0031;main.shadow.bias=-.00011
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false
  for(const [x,z,tx,tz,power] of [[-8.35,-.9,-8.22,-4.15,5.5],[8.35,-.9,8.22,-4.15,5.3],[-7.55,3.7,-7.63,1.97,3.94],[5.8,3.7,5.8,1.97,3.94]]){
    const lamp=new T.SpotLight(0xffefdd,power,3.8,.74,.9,1.65)
    lamp.position.copy(root.localToWorld(new V(x,7.4,z)))
    lamp.target.position.copy(root.localToWorld(new V(tx,2.3,tz)))
    scene.add(lamp,lamp.target)
  }
  if(!renderer.extensions.has('EXT_color_buffer_float'))return
  const cv=document.createElement('canvas');cv.width=256;cv.height=128
  const c=cv.getContext('2d'),g=c.createLinearGradient(0,0,0,128)
  for(const [pos,tint] of [[0,'#eff5ff'],[.2,'#a5bcdb'],[.55,'#435978'],[.58,'#2c3857'],[.85,'#506079'],[1,'#35405b']])g.addColorStop(pos,tint)
  c.fillStyle=g;c.fillRect(0,0,256,128);c.fillStyle='#fff'
  for(const rect of [[4,12,75,22],[115,4,91,21],[216,24,14,42],[96,14,9,42],[162,37,29,16]])c.fillRect(...rect)
  const t=new T.CanvasTexture(cv)
  t.mapping=T.EquirectangularReflectionMapping;t.colorSpace=T.SRGBColorSpace
  scene.environment=t;scene.environmentIntensity=.72
}

// Available width, height, depth and shelf surface in the authored scene.
const bays={
  10:[1.37,1.08,1.04,1.927],11:[1.30,1.28,.96,3.406],17:[1.30,1.28,.96,3.406],
  12:[1.28,1.83,1.32,1.325],15:[1.44,1.30,1.45,2.172],16:[1.70,1.44,1.45,2.172]
}

function newDisplay(T,i,kind){
  const [x,,z]=anchors[i], [w,h,d,base]=bays[i]
  const item=displayModel(T,kind)
  if(!item)return null // Unidentified articles retain a selectable nameplate.
  const size=new T.Box3().setFromObject(item).getSize(new T.Vector3())
  item.scale.setScalar(Math.min(w/size.x,h/size.y,d/size.z))
  item.position.set(x,base,z)
  item.traverse(child=>{
    child.userData.slot=i
    if(child.isMesh)child.castShadow=child.receiveShadow=true
  })
  return item
}

// Widen each two-line sign within the distance to its nearest neighbour.
// The original label meshes use absolute model coordinates, so pin the lower edge.
function plateWidth(i){
  if([0,3,7].includes(i))return 1.6
  if([12,13,14].includes(i))return 1.16
  return 1.38
}
function fitPlate(T,card,i,expanded){
  const active=!!expanded
  if(!!card.userData.expanded===active)return
  if(!card.userData.pivot){
    card.updateWorldMatrix(true,true)
    const bounds=new T.Box3().setFromObject(card,true)
    const center=bounds.getCenter(new T.Vector3())
    center.y=bounds.min.y
    card.userData.pivot=card.worldToLocal(center)
  }
  const pivot=card.userData.pivot
  card.scale.set(active?plateWidth(i):1,active?1.55:1,1)
  card.position.copy(pivot).multiply(card.scale).negate().add(pivot)
  card.userData.expanded=active
}

// WebGL and Quick Look share the very same models, counts and shelf labels.
function configureShop(T,model,renderer){
  const labels=document.createElement('canvas');labels.width=1536;labels.height=896
  const tex=new T.CanvasTexture(labels)
  tex.colorSpace=T.SRGBColorSpace;tex.flipY=false
  tex.anisotropy=renderer?Math.min(8,renderer.capabilities.getMaxAnisotropy()):1
  const bins=[],cards=[],plain=new Map()
  model.traverse(o=>{
    const tag=/^(Sku|Labels)(\d+)$/.exec(o.name)
    if(tag){
      const i=+tag[2]
      ;(tag[1]==='Sku'?bins:cards)[i]=o
      o.traverse(child=>{child.userData.slot=i})
    }
    if(!o.isMesh)return
    const m=o.material
    const label=m.name==='Stock',brand=m.name==='Brand'
    if(!renderer){
      if(label){m.map=tex;m.emissiveMap=tex}
      return
    }
    if(label||brand||m.name==='TV Panel'||m.name.startsWith('Tech Panel ')){
      if(!plain.has(m)){
        const mat=new T.MeshBasicMaterial({map:label?tex:m.map,toneMapped:false,transparent:brand,depthWrite:!brand,alphaTest:brand ? .022 : 0,side:m.side})
        plain.set(m,mat);m.dispose()
      }
      o.material=plain.get(m)
      if(brand)o.renderOrder=4
    }else{
      o.receiveShadow=true;o.castShadow=!m.transparent
      if(m.name==='Linea')m.emissiveIntensity=4.7
    }
    if(o.material.map)o.material.map.anisotropy=tex.anisotropy
  })
  const models=new Map()
  let handset
  return {bins,cards,models,
    installPhone(phone){
      handset=phone
      handset.traverse(o=>{
        o.userData.slot=1
        if(o.isMesh)o.castShadow=o.receiveShadow=!o.material.transparent
      })
      model.add(handset)
    },
    stock({slots,tags,displays,hasPhone}){
      if(handset){
        handset.visible=hasPhone
        if(hasPhone)models.set(1,handset)
        else models.delete(1)
      }
      paint(labels,tags);tex.needsUpdate=true
      slots.forEach((p,i)=>{
        const kind=displays.get(i)
        bins[i].visible=!!p && p.stock>0 && !kind && !(i===1 && handset?.visible)

        const previous=i===1?null:models.get(i)
        if(previous && previous.userData.kind!==kind){
          model.remove(previous)
          release(previous)
          models.delete(i)
        }
        if(kind && !models.has(i)){
          const item=newDisplay(T,i,kind)
          if(item){
            item.userData.kind=kind
            model.add(item)
            models.set(i,item)
          }
        }
        cards[i].visible=!!p
        fitPlate(T,cards[i],i,tags[i]?.[3])
      })
      if(renderer)renderer.shadowMap.needsUpdate=true
    }
  }
}

export async function createTableSnapshot(items,signal){
  const [T,{GLTFLoader},{USDZExporter},raw]=await Promise.all([
    import('three'),import('three/addons/loaders/GLTFLoader.js'),
    import('three/addons/exporters/USDZExporter.js'),geometry(signal)
  ])
  signal.throwIfAborted()
  const {scene:model}=await new GLTFLoader().parseAsync(raw,assetRoot)
  try{
    signal.throwIfAborted()
    const bounds=new T.Box3().setFromObject(model,true)
    const center=bounds.getCenter(new T.Vector3())
    const scale=.42/bounds.getSize(new T.Vector3()).x
    model.scale.setScalar(scale)
    model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale)
    const shop=configureShop(T,model),plan=layout(items)
    if(plan.hasPhone)shop.installPhone(await loadPhone())
    signal.throwIfAborted()
    shop.stock(plan)
    const scene=new T.Scene()
    scene.add(model)
    scene.updateMatrixWorld(true)
    const bytes=await new USDZExporter().parseAsync(scene,{quickLookCompatible:true,maxTextureSize:1536})
    return new Blob([bytes],{type:'model/vnd.usdz+zip'})
  }finally{release(model)}
}

// Store the drag as a fraction of the viewport at base zoom. Keep the
// viewport centre within the projected shop, even after rotation or resize.
function limitPan(view,x,y,halfWidth,halfHeight){
  view.panX=clamp(view.panX,x-halfWidth,x+halfWidth)
  view.panY=clamp(view.panY,y-halfHeight,y+halfHeight)
}

function stage(T,canvas,model,face,motion,redraw){
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.02,50)
  const V=T.Vector3, box=new T.Box3().setFromObject(model,true),size=box.getSize(new V())
  const group=new T.Group()
  model.position.sub(box.getCenter(new V()))
  group.add(model);scene.add(group);group.scale.setScalar(10/size.length())
  size.multiplyScalar(group.scale.x)
  group.updateMatrixWorld(true)
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  renderer.setClearColor(0,0)
  const {stock,bins,cards,models,installPhone}=configureShop(T,model,renderer)
  const monitor=face && installMonitor(T,model,face,motion,redraw)
  studio(T,scene,renderer,model)
  const ray=new T.Raycaster()
  const visit=new T.PerspectiveCamera(57,1,.013,90)
  let lastW,lastH,activeCamera=camera,room
  return {
    stock,installPhone,
    room(interior){
      room=interior
      room.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
      model.add(room)
    },
    draw(view,w,h,pose){
      const {yaw,pitch,z,index,blend}=view
      if(lastW!==w || lastH!==h){
        lastW=w;lastH=h
        renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1,Math.sqrt(1900000/(w*h))))
        renderer.setSize(w,h,false)
      }
      const aspect=w/h
      if(room)room.visible=!!pose
      if(pose){
        const {x,y,z,yaw,pitch}=pose
        activeCamera=visit
        visit.aspect=aspect
        visit.fov=Math.max(57,Math.atan(Math.tan(39*Math.PI/180)/aspect)*360/Math.PI)
        visit.position.copy(model.localToWorld(new V(x,y,z)))
        visit.lookAt(visit.position.clone().add(new V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))))
        visit.updateProjectionMatrix()
        renderer.render(scene,visit)
        return
      }
      activeCamera=camera
      const f=new V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
      const right=new V(Math.cos(yaw),0,-Math.sin(yaw)), up=new V().crossVectors(f,right)
      const extent=a=>(size.x*Math.abs(a.x)+size.y*Math.abs(a.y)+size.z*Math.abs(a.z))*.5
      const half=Math.max(.98*extent(right)/aspect,.949*extent(up),size.x*.445/aspect,size.z*.36)/.898
      Object.assign(camera,{left:-half*aspect,right:half*aspect,top:half,bottom:-half,zoom:z})
      const point=i=>{
        if(i<0)return new V()
        const [x,y,zz]=anchors[i]
        return model.localToWorld(new V(x,y-.64,zz))
      }
      const target=blend?point(blend.from).lerp(point(blend.to),blend.ease):point(index)
      const width=2*half*aspect,height=2*half
      limitPan(view,target.dot(right)/width,-target.dot(up)/height,extent(right)/width,extent(up)/height)
      target.addScaledVector(right,-view.panX*width).addScaledVector(up,view.panY*height)
      camera.position.copy(f).multiplyScalar(14).add(target)
      camera.lookAt(target);camera.updateProjectionMatrix()
      renderer.render(scene,camera)
    },
    floor(x,y){
      ray.setFromCamera({x:x*2-1,y:1-y*2},activeCamera)
      const normal=new V(0,1,0)
      const hit=ray.ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(normal,model.localToWorld(new V(0,.52,0))),new V())
      if(!hit)return null
      const local=model.worldToLocal(hit)
      return [local.x,local.z]
    },
    pick(x,y){
      ray.setFromCamera({x:x*2-1,y:1-y*2},activeCamera)
      const hits=ray.intersectObjects([...cards,...bins,...models.values()].filter(n=>n.visible),true)
      if(hitsComputer(ray,model,hits[0]))return 'sale'
      return hits[0]?.object.userData.slot
    },
    overMonitor(x,y){
      ray.setFromCamera({x:x*2-1,y:1-y*2},activeCamera)
      return monitor && ray.intersectObject(monitor).length>0 && this.pick(x,y)==='sale'
    },
    dispose(){release(scene);renderer.dispose()}
  }
}


// The camera runs only while moving or when the scene/data change. The layered
// fallback uses the exact same stock labels, selection and camera transitions.
const zones=[['General',[]],['Hogar',[13,14,12,2]],['TV',[3,0,7]],['Cocina',[4,10,11,17]],['Móviles',[1,5,6,8,9]],['Escritorio',[15,16]]]
function controller(host,canvas,poster,initial,events){
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
  const lifetime=new AbortController()
  const {signal}=lifetime
  const home={yaw:15.5*Math.PI/180,pitch:Math.PI/6,z:1.085,index:-1,panX:0,panY:0}
  let plan=initial,view={...home},gl=null,anim=null,frame=0,mode='idle',last=0,stopAt=0,step=-1
  let walker=null,walking=false,zone=0,roomRequested=false
  const touches=new Map()
  async function enter(){
    if(!walking||!gl||walker||signal.aborted)return
    walker=StoreWalk({canvas,redraw:draw,calm:motion.matches})
    walker.jump(zone);events.current.setImmersive(true)
    draw()
    if(roomRequested)return
    roomRequested=true
    try{
      const [{GLTFLoader},raw]=await Promise.all([import('three/addons/loaders/GLTFLoader.js'),geometry(signal,true)])
      if(signal.aborted)return
      const {scene}=await new GLTFLoader().parseAsync(raw,assetRoot)
      if(signal.aborted||!gl){release(scene);return}
      gl.room(scene);draw()
    }catch{roomRequested=false} // The main shelves still work without the rear wall.
  }
  function jump(i){
    zone=i
    if(walker)walker.jump(i)
    else focus(zones[i][1].find(slot=>plan.slots[slot])??zones[i][1][0]??-1)
    canvas.focus({preventScroll:true})
  }
  function setWalk(active){
    if(active===walking)return
    walking=active
    reset()
    if(active){
      zone=0;last=0
      canvas.focus({preventScroll:true})
      void enter()
    }else{
      walker?.dispose();walker=null
      events.current.setImmersive(false)
    }
  }
  let moved=false,tap=false,gap=0,nextStep=0
  function draw(){
    if(!frame && !signal.aborted)frame=requestAnimationFrame(tick)
  }
  function changeMode(next){
    if(mode===next)return
    clearTimeout(nextStep);mode=next;events.current.onModeChange?.(next)
  }
  function move(target,ms=480){
    const to={...view,...target}
    to.yaw=view.yaw+Math.atan2(Math.sin(to.yaw-view.yaw),Math.cos(to.yaw-view.yaw))
    anim={start:performance.now(),ms:motion.matches?0:ms,from:{...view},to}
    draw()
  }
  function focus(i){
    if(i<0)return move(home)
    move({index:i,z:2.48,pitch:.31,yaw:anchors[i][0]<0 ? .18 : -.16,panX:0,panY:0},650)
  }
  function reset(){changeMode('idle');move(home)}
  function zoom(factor){
    changeMode('idle')
    const to=anim?.to||view
    const z=clamp(to.z*factor,.84,4.8)
    move({...to,z,index:z<=1.14?-1:to.index},260)
  }
  function run(next){
    if(mode===next)return reset()
    if(motion.matches){
      if(next==='orbit' && gl)return move({yaw:view.yaw+.3})
      for(let n=1;n<=18;n++){
        const i=(view.index+n)%18
        if(plan.slots[i])return focus(i)
      }
      return
    }
    if(!plan.slots.some(Boolean) && !gl)return
    changeMode(next);step=-1;stopAt=0;last=0
    if(next==='orbit')move({...home,z:.99})
    draw()
  }
  function fallback(w,h){
    const k=Math.min(w/1620,h/857),z=view.z/home.z
    const local=i=>{
      const [x,y,bw,bh]=boxes[i]
      return [(x+bw/2-810)*k,(y+bh/2-428.5)*k]
    }
    let [ox,oy]=view.index>=0?local(view.index):[0,0]
    if(view.blend){
      const {from,ease}=view.blend,[x0,y0]=from<0?[0,0]:local(from)
      ox=x0+(ox-x0)*ease;oy=y0+(oy-y0)*ease
    }
    const width=w*home.z,height=h*home.z
    limitPan(view,ox/width,oy/height,810*k/width,428.5*k/height)
    ox-=view.panX*width
    oy-=view.panY*height
    poster.style.transform='translate('+(-ox*z)+'px,'+(-oy*z)+'px) scale('+z+')'
  }
  function tick(now){
    frame=0
    const w=host.clientWidth,h=host.clientHeight
    if(!w||!h||signal.aborted||document.hidden)return
    if(mode==='orbit'&&!gl&&now>=stopAt){
      const aisle=[13,14,2,12,3,0,7,11,4,17,10,16,15,9,8,6,5,1].filter(i=>plan.slots[i])
      if(!aisle.length || ++step>=aisle.length)reset()
      else{focus(aisle[step]);stopAt=now+3200}
    }
    if(anim){
      const t=anim.ms?clamp((now-anim.start)/anim.ms,0,1):1
      const ease=t*t*(3-2*t)
      for(const key of ['yaw','pitch','z','panX','panY'])view[key]=anim.from[key]+(anim.to[key]-anim.from[key])*ease
      view.index=anim.to.index
      view.blend={from:anim.from.index,to:anim.to.index,ease}
      if(t===1){anim=null;delete view.blend}
    }else if(mode==='orbit'&&gl)view.yaw+=Math.min(now-last,60)*.00023
    if(walker?.advance(last?(now-last)/1000:1/60))draw()
    last=now
    try{
      if(gl)gl.draw(view,w,h,walker?.pose)
      else fallback(w,h)
      if(gl){canvas.style.opacity=1;poster.style.visibility='hidden'}
    }catch{lose()}
    if(anim||(mode==='orbit'&&gl))draw()
    else if(mode==='orbit'){
      clearTimeout(nextStep)
      nextStep=setTimeout(draw,Math.max(0,stopAt-now))
    }
  }
  function lose(){
    walker?.dispose();walker=null
    if(!signal.aborted)events.current.setImmersive(false)
    gl?.dispose();gl=null;canvas.style.opacity=0;poster.style.visibility='visible'
    draw()
  }
  let phoneRequested=false
  function refreshShop(){
    if(!gl)return
    gl.stock(plan)
    if(!plan.hasPhone||phoneRequested)return
    phoneRequested=true
    // Keep navigation and the rest of the shop available during the larger download.
    loadPhone().then(phone=>{
      if(signal.aborted||!gl){release(phone);return}
      gl.installPhone(phone);gl.stock(plan);draw()
    }).catch(()=>{phoneRequested=false})
  }
  async function init(){
    await Promise.resolve()
    if(signal.aborted || !window.WebGL2RenderingContext||!window.DecompressionStream)return
    const c=canvas.getContext('webgl2',{alpha:true,antialias:true,failIfMajorPerformanceCaveat:true})
    if(!c)return
    const info=c.getExtension('WEBGL_debug_renderer_info')
    if(info&&/swiftshader|llvmpipe|software rasterizer/i.test(c.getParameter(info.UNMASKED_RENDERER_WEBGL)))return
    const face=new Image()
    face.src=salesArt
    const [T,{GLTFLoader},raw,image]=await Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js'),geometry(signal),
      face.decode().then(()=>face,()=>null)])
    if(signal.aborted)return
    const {scene}=await new GLTFLoader().parseAsync(raw,assetRoot)
    if(signal.aborted){release(scene);return}
    gl=stage(T,canvas,scene,image,motion,draw);refreshShop();draw();void enter()
  }
  const on=(obj,type,fn,options={})=>obj.addEventListener(type,fn,{signal,...options})
  const observer=new ResizeObserver(draw)
  observer.observe(host)
  on(motion,'change',draw)
  on(document,'visibilitychange',()=>{walker?.suspend(document.hidden);draw()})
  on(canvas,'webglcontextlost',lose)
  const separation=()=>{
    const [a,b]=touches.values()
    return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0
  }
  on(canvas,'contextmenu',e=>e.preventDefault())
  on(canvas,'pointerdown',e=>{
    const pan=e.button===2
    if((e.button!==0&&!pan)||touches.size>=2)return
    tap=false
    canvas.style.cursor=''
    changeMode('idle');anim=null;delete view.blend
    canvas.setPointerCapture(e.pointerId)
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY,pan})
    moved=pan||touches.size>1
    gap=separation()
  })
  on(canvas,'pointermove',e=>{
    const p=touches.get(e.pointerId)
    if(!p){
      if(e.pointerType==='mouse'&&!touches.size){
        const rect=(gl?canvas:poster).getBoundingClientRect()
        const x=e.clientX-rect.left,y=e.clientY-rect.top,k=Math.min(rect.width/1620,rect.height/857)
        const sales=gl?gl.overMonitor(x/rect.width,y/rect.height)
          :hitsFlatComputer(810+(x-rect.width/2)/k,428.5+(y-rect.height/2)/k)
        canvas.style.cursor=sales?'pointer':''
      }
      return
    }
    const dx=e.clientX-p.x,dy=e.clientY-p.y
    if(!moved && Math.hypot(dx,dy)<5)return
    moved=true;p.x=e.clientX;p.y=e.clientY
    const w=host.clientWidth,h=host.clientHeight
    if(!w||!h)return
    if(walker){
      if(p.pan||touches.size>1)walker.pan(-dx*8/(w*touches.size),dy*1.66/(h*touches.size))
      else walker.look(-dx*2.1/w,dy*1.66/h)
    }else if(touches.size>1){
      // Track the pinch midpoint so the item between the fingers stays there.
      const [a,b]=touches.values(),rect=canvas.getBoundingClientRect()
      const x=(a.x+b.x)/2-rect.left-w/2,y=(a.y+b.y)/2-rect.top-h/2
      const n=separation(),z=gap>0?clamp(view.z*n/gap,.84,4.8):view.z
      view.panX+=(x/z-(x-dx/2)/view.z)/w
      view.panY+=(y/z-(y-dy/2)/view.z)/h
      view.z=z
      gap=n
    }else if(p.pan){
      view.panX+=dx/(w*view.z)
      view.panY+=dy/(h*view.z)
    }else if(gl){
      view.yaw-=dx*4.9/w;view.pitch=clamp(view.pitch+dy*2.36/h,.08,1.48)
    }
    draw()
  })
  on(canvas,'pointerup',e=>{
    tap=touches.delete(e.pointerId)&&e.button===0&&!moved&&touches.size===0
  })
  // Opening on pointerup lets the browser's subsequent touch click land on
  // an action inside the newly opened sheet. Consume the activation here.
  on(canvas,'click',e=>{
    if(!tap)return
    tap=false
    const rect=(gl?canvas:poster).getBoundingClientRect()
    const x=e.clientX-rect.left,y=e.clientY-rect.top,w=rect.width,h=rect.height
    const k=Math.min(w/1620,h/857),px=810+(x-w/2)/k,py=428.5+(y-h/2)/k
    // Signs extend beyond some product bounds. Test the actual SVG transforms first.
    let i
    if(gl)i=gl.pick(x/w,y/h)
    else{
      const point=new DOMPoint(e.clientX,e.clientY)
      const card=Array.from(poster.querySelectorAll('[data-plate]')).reverse().find(el=>{
        const matrix=el.getScreenCTM()
        return matrix && el.isPointInFill(point.matrixTransform(matrix.inverse()))
      })
      i=card?Number(card.dataset.plate):boxes.findIndex(([a,b,c,d],j)=>plan.slots[j]&&px>=a&&px<=a+c&&py>=b&&py<=b+d+24)
    }
    if(i==='sale'||(!gl&&hitsFlatComputer(px,py))){
      walker?.halt()
      events.current.onSales?.()
    }else if(plan.slots[i]){
      if(walker)walker.halt()
      else focus(i)
      events.current.onSelect?.(plan.slots[i],anchors[i][0]/11)
    }else if(walker){
      const floor=gl.floor(x/w,y/h)
      if(floor)walker.walkTo(...floor)
    }
  })
  for(const event of ['pointercancel','lostpointercapture'])on(canvas,event,e=>touches.delete(e.pointerId))
  on(canvas,'wheel',e=>{
    if(walker||e.ctrlKey||e.metaKey)return
    e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-155,155)*.002))
  },{passive:false})
  on(canvas,'keydown',e=>{
    if(walker||e.metaKey||e.altKey||e.ctrlKey)return
    if(e.key==='Home'||e.key==='0'||e.key==='Escape')reset()
    else if(['+','=','-'].includes(e.key))zoom(e.key==='-' ? .8 : 1.25)
    else if(e.key.startsWith('Arrow')){
      changeMode('idle')
      if(gl)move({yaw:view.yaw+(e.key==='ArrowLeft' ? .29 : e.key==='ArrowRight'?-.29:0),pitch:clamp(view.pitch+(e.key==='ArrowUp' ? .16 : e.key==='ArrowDown'?-.16:0),.08,1.48)})
      else zoom(['ArrowLeft','ArrowDown'].includes(e.key) ? .8 : 1.25)
    }else return
    e.preventDefault()
  })
  draw()
  init().catch(()=>{if(!signal.aborted)lose()})
  return {
    api:{reset,zoom,orbit:()=>run('orbit'),setWalk,jump,focus:id=>{
      changeMode('idle')
      if(walker)walker.halt()
      else focus(plan.slots.findIndex(p=>p&&p.id===id))
    }},
    update(next){plan=next;refreshShop();draw()},
    dispose(){lifetime.abort();walker?.dispose();clearTimeout(nextStep);observer.disconnect();cancelAnimationFrame(frame);gl?.dispose()}
  }
}


const styles = `
.p146-stage{position:absolute;inset:0;overflow:hidden;isolation:isolate;container-type:inline-size}
.p146-stage>canvas,.p146-stage>svg{position:absolute;inset:0;display:block;height:100%;width:100%;user-select:none}
.p146-stage>canvas{cursor:grab;touch-action:pan-y;opacity:0;outline-offset:-3px}
.p146-stage>canvas:active{cursor:grabbing}
.p146-stage>svg,.p146-stage>canvas{filter:drop-shadow(0 9px 10px #010b1780) drop-shadow(0 16px 27px #22ddff26)}
.p146-stage .p146-access{position:absolute;left:10%;bottom:10px;display:flex;flex-direction:column;pointer-events:none;width:80%}
.p146-stage .p146-access button:not(:focus){position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden}
.p146-stage .p146-access button:focus{padding:10px;border-radius:15px;color:#fff;background:#10253c;outline:2px solid #7ceaff}
.p146-register-cursor{transform:translate(512px,259px)}
.p146-register-tap{opacity:0;transform-origin:464px 239px}
@media(prefers-reduced-motion:no-preference){
 .p146-register-cursor{animation:p146-press 4s ease-in-out infinite}
 .p146-register-tap{animation:p146-ripple 4s ease-out infinite}
 @keyframes p146-press{
   9%,19%{transform:translate(464px,239px)}
   13%{transform:translate(464px,239px) scale(.84)}
   30%,100%{transform:translate(512px,259px)}
 }
 @keyframes p146-ripple{
   0%,12%{opacity:0;transform:scale(.18)}
   13%{opacity:1;transform:scale(.24)}
   30%,100%{opacity:0;transform:scale(1)}
 }
}
@media(pointer:fine){.p146-stage>canvas{touch-action:none}}
`
export default function StoreScene({items=[],onSelect,onSales,controlsRef,onModeChange,walking=false,spotlight}) {
  const plan=useMemo(()=>layout(items),[items])
  const [immersive,setImmersive]=useState(false)
  const host=useRef(null),canvas=useRef(null),poster=useRef(null)
  const scene=useRef(null),events=useRef({onSelect,onSales,onModeChange,setImmersive})
  const first=useRef(plan)
  const [layers,setLayers]=useState(null)
  useEffect(()=>{events.current={onSelect,onSales,onModeChange,setImmersive}},[onSelect,onSales,onModeChange])
  useEffect(()=>{
    const abort=new AbortController()
    fetchAsset('store-146-layers.json',abort.signal).then(r=>r.json()).then(data=>{
      if(!abort.signal.aborted)setLayers(data)
    }).catch(()=>{})
    const current=controller(host.current,canvas.current,poster.current,first.current,events)
    scene.current=current
    if(controlsRef)controlsRef.current=current.api
    return ()=>{
      if(controlsRef)controlsRef.current=null
      abort.abort();current.dispose();scene.current=null
    }
  },[controlsRef])
  useEffect(()=>scene.current?.update(plan),[plan])
  useEffect(()=>scene.current?.api.setWalk(walking),[walking])
  useEffect(()=>{
    if(!spotlight) return
    if(spotlight.length===1)scene.current?.api.focus(spotlight[0])
    else scene.current?.api.reset()
  },[spotlight])
  function select(p,i){scene.current?.api.focus(p.id);onSelect?.(p,anchors[i][0]/11)}
  return <div ref={host} className="p146-stage" data-walk={walking?(immersive?'3d':'plan'):undefined}>
    <style>{styles}</style>
    <svg viewBox="0 0 1620 857" aria-hidden="true" ref={poster}>
      {layers&&<>
        <image width={1620} height={857} href={layers.Fixed}/>
        <g className="p146-register" transform="matrix(.11974 .0166 -.00688 .11723 724.65 522.33)">
          <image width="600" height="360" href={salesArt}/>
          <circle className="p146-register-tap" cx="464" cy="239" r="74" fill="none" stroke="white" strokeWidth="11"/>
          <path className="p146-register-cursor" d={cursorPath} fill="white" stroke="#071d39" strokeWidth="12" strokeLinejoin="round" paintOrder="stroke"/>
        </g>
        {boxes.map(([x,y,w,h],i)=>{
          const p=plan.slots[i]
          if(!p||p.stock<=0)return null
          const kind=plan.displays.get(i)
          if(kind)return <DisplaySilhouette key={i} kind={kind} box={boxes[i]}/>
          return <image key={i} x={x} y={y} width={w} height={h} href={layers['Sku'+(i===1&&!plan.hasPhone?5:i)]}/>
        })}
        {plates.map((matrix,i)=>{
          const tag=plan.tags[i]
          const expand=tag?.[3]?' translate(252 130) scale('+plateWidth(i)+' 1.55) translate(-252 -130)':''
          return <g key={i} transform={'matrix('+matrix.join(' ')+')'+expand} fontFamily="system-ui" fontWeight={650}>
            <rect data-plate={plan.slots[i]?i:undefined} x={-12} y={-9} width={528} height={139} rx={8} fill="#0a192d"/>
            {tag?.[3]?<>
              <text x={14} y={54} fontSize={54} fontWeight={700} textLength={Math.min(364,tag[0].length*30)} lengthAdjust="spacingAndGlyphs" fill="#f5fbff">{tag[0]}</text>
              <text x={14} y={106} fontSize={46} textLength={Math.min(364,tag[3].length*25)} lengthAdjust="spacingAndGlyphs" fill="#a1eaff">{tag[3]}</text>
              <rect x={390} y={8} width={108} height={104} rx={10} fill={tag[2]}/>
              <text x={444} y={88} textAnchor="middle" fontSize={77} textLength={Math.min(96,tag[1].length*46)} lengthAdjust="spacingAndGlyphs" fill="#091a2c">{tag[1]}</text>
            </>:tag&&<>
              <text x={18} y={80} fontSize={55} textLength={Math.min(307,tag[0].length*32)} lengthAdjust="spacingAndGlyphs" fill="#f5fbff">{tag[0]}</text>
              <rect x={348} y={8} width={148} height={104} rx={12} fill={tag[2]}/>
              <text x={422} y={88} textAnchor="middle" fontSize={79} textLength={Math.min(133,tag[1].length*47)} lengthAdjust="spacingAndGlyphs" fill="#091a2c">{tag[1]}</text>
            </>}
          </g>
        })}
      </>}
    </svg>
    <canvas ref={canvas} tabIndex={0} aria-label={immersive?'Recorrer tienda. Toca el suelo para caminar o usa W A S D. Arrastra para mirar.':'Tienda en miniatura. Arrastra para girar y usa el botón derecho para desplazar. Flechas para explorar, más y menos para ampliar, Inicio para restablecer.'}/>
    {walking&&<div className="pl-walk-bar">
      <small>{immersive?'Toca el suelo para caminar · Arrastra para mirar':'Vista por zonas · Elige una sección para acercarte'}</small>
      <nav className="ice14" aria-label="Zonas de la tienda">
        {zones.map(([label],i)=><button key={label} type="button" data-cue="slide" onClick={()=>scene.current?.api.jump(i)}>{label}</button>)}
      </nav>
    </div>}
    <div className="p146-access">
      {onSales&&<button type="button" onClick={onSales}>Abrir Ventas desde la computadora</button>}
      {plan.slots.map((p,i)=>p&&<button key={i} type="button" onClick={()=>select(p,i)}>{accessLabel(p,plan.tags[i])}</button>)}
    </div>
  </div>
}

