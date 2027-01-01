import { useEffect, useRef, useState } from 'react'
import { Aperture, Cable, ChevronLeft, ChevronRight, Minus, PanelRight, Pause, Play, Plus, Scan, Smartphone, Sun, Wallpaper } from 'lucide-react'
import { ACESFilmicToneMapping, WebGLRenderer } from 'three'
import { loadPhone, release } from './PhoneModel'
import { phoneStage } from './PhoneStage'
import './PhoneInspector.css'

const poses=[
  ['rear',Smartphone,'Trasera'],['front',Wallpaper,'Pantalla'],['camera',Aperture,'Cámaras'],
  ['edge',PanelRight,'Titanio'],['port',Cable,'USB-C']
]

export default function PhoneInspector({product,onClose,onDetails}){
  const dialog=useRef(null),canvas=useRef(null),viewer=useRef(null)
  const [pose,setPose]=useState('rear'),[spinning,setSpinning]=useState(false)
  const [light,setLight]=useState(0),[state,setState]=useState('loading')
  const [attempt,setAttempt]=useState(0)
  useEffect(()=>{
    const node=dialog.current
    node.showModal()
    return ()=>node.close()
  },[])
  useEffect(()=>{
    const screen=canvas.current
    const abort=new AbortController(),{signal}=abort
    let frame,renderer,stage
    function fail(){
      if(!signal.aborted)setState('failed')
    }
    function draw(){
      if(!frame&&!signal.aborted)frame=requestAnimationFrame(render)
    }
    function render(time){
      frame=0
      const w=screen.clientWidth,h=screen.clientHeight
      if(!stage||!w||!h||document.hidden)return
      try{
        const ratio=Math.min(2,window.devicePixelRatio||1,Math.sqrt(2200000/(w*h)))
        if(screen.width!==Math.floor(w*ratio)||screen.height!==Math.floor(h*ratio)){
          renderer.setPixelRatio(ratio)
          renderer.setSize(w,h,false)
        }
        stage.draw(time,w,h)
        setState('ready')
      }catch{cancelAnimationFrame(frame);fail()}
    }
    const observer=new ResizeObserver(draw)
    observer.observe(screen)
    document.addEventListener('visibilitychange',draw,{signal})
    screen.addEventListener('webglcontextlost',fail,{signal})
    const pointers=new Map()
    const gap=()=>{
      const [a,b]=pointers.values()
      return Math.hypot(a.x-b.x,a.y-b.y)
    }
    function manual(){
      stage.spin(false)
      setSpinning(false)
    }
    screen.addEventListener('pointerdown',e=>{
      if(!stage||pointers.size>=2||![0,2].includes(e.button))return
      screen.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button===2})
      manual()
    },{signal})
    screen.addEventListener('pointermove',e=>{
      const p=pointers.get(e.pointerId)
      if(!p)return
      const count=pointers.size,d=count===2?gap():0
      const x=(e.clientX-p.x)/screen.clientWidth,y=(e.clientY-p.y)/screen.clientHeight
      p.x=e.clientX;p.y=e.clientY
      if(count===2&&d>0)stage.scaleBy(gap()/d)
      if(count===2||p.pan)stage.pan(x/count,y/count)
      else stage.rotation(x*5,y*3.6)
    },{signal})
    for(const type of ['lostpointercapture','pointercancel','pointerup']){
      screen.addEventListener(type,e=>pointers.delete(e.pointerId),{signal})
    }
    screen.addEventListener('contextmenu',e=>e.preventDefault(),{signal})
    screen.addEventListener('wheel',e=>{
      if(!stage||e.ctrlKey||e.metaKey)return
      e.preventDefault()
      stage.scaleBy(Math.exp(-Math.max(-160,Math.min(160,e.deltaY))*.002))
    },{passive:false,signal})
    screen.addEventListener('keydown',e=>{
      if(!stage||e.metaKey||e.ctrlKey||e.altKey)return
      const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft')
      const dy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp')
      if(dx||dy){manual();stage.rotation(dx*.2,dy*.2)}
      else if(['+','=','-'].includes(e.key))stage.scaleBy(e.key==='-'?.8:1.25)
      else return
      e.preventDefault()
    },{signal})
    loadPhone().then(phone=>{
      if(signal.aborted){release(phone);return}
      try{
        renderer=new WebGLRenderer({canvas:screen,alpha:true,antialias:true})
        renderer.toneMapping=ACESFilmicToneMapping
        stage=phoneStage(renderer,phone,draw,matchMedia('(prefers-reduced-motion: reduce)').matches)
        viewer.current=stage
        stage.jump('rear',true)
      }catch{release(phone);fail()}
    }).catch(fail)
    return ()=>{
      abort.abort();observer.disconnect();cancelAnimationFrame(frame)
      viewer.current=null
      stage?.destroy();renderer?.dispose()
    }
  },[attempt])

  function preset(next){
    setSpinning(false);setPose(next);viewer.current?.jump(next)
  }
  function spin(){
    if(!spinning&&!['rear','front'].includes(pose))preset('rear')
    viewer.current?.spin(!spinning);setSpinning(!spinning)
  }
  function lighting(value){setLight(value);viewer.current?.light(value*Math.PI/180)}
  function retry(){
    setState('loading');setLight(0);setPose('rear');setSpinning(false);setAttempt(n=>n+1)
  }
  return <dialog ref={dialog} className="pl-phone" aria-labelledby="pl-phone-title" onCancel={onClose}
    onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
    <section>
      <header>
        <button type="button" aria-label="Volver a la tienda" onClick={onClose}><ChevronLeft/><span>Tienda</span></button>
        <div><h2 id="pl-phone-title">iPhone 16 Pro Max</h2><small>{product.variantName}</small></div>
        <button type="button" aria-label="Detalle del producto" onClick={onDetails}>Detalles<ChevronRight/></button>
      </header>
      <div className="pl-phone-art">
        <canvas key={attempt} ref={canvas} tabIndex={0} aria-label="iPhone 16 Pro Max en 3D. Arrastra para girar, usa el botón derecho para desplazar y la rueda para ampliar."/>
        {state==='loading'&&<p role="status">Preparando el iPhone en 3D…</p>}
        {state==='failed'&&<div role="alert">No se pudo mostrar la vista 3D.<button type="button" onClick={retry}>Reintentar</button></div>}
      </div>
      <fieldset disabled={state!=='ready'} aria-label="Inspección de producto">
        <div className="pl-phone-tools">
          <button type="button" aria-label="Giro automático" title="Giro automático" aria-pressed={spinning} onClick={spin}>{spinning?<Pause/>:<Play/>}</button>
          <button type="button" aria-label="Alejar" onClick={()=>viewer.current?.scaleBy(1/1.34)}><Minus/></button>
          <button type="button" aria-label="Restablecer vista" title="Restablecer vista" onClick={()=>{preset(pose);lighting(0)}}><Scan/></button>
          <button type="button" aria-label="Acercar" onClick={()=>viewer.current?.scaleBy(1.34)}><Plus/></button>
          <label><Sun/><input type="range" aria-label="Ángulo de la luz" min="-168" max="168" value={light} onChange={e=>lighting(Number(e.target.value))}/></label>
        </div>
        <div className="pl-phone-poses">
          {poses.map(([key,Icon,name])=><button type="button" key={key} aria-pressed={key===pose} onClick={()=>preset(key)}><Icon/>{name}</button>)}
        </div>
      </fieldset>
    </section>
  </dialog>
}
