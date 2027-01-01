// Pulso 14.6 Lab movement, collision and route planner. Bind keys only on the active canvas.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const len=Math.hypot
const finite=Number.isFinite
const bounds=[-11.63,-2.91,11.63,8.56]
const boxes=[
 [-11.52,-5.74,-5.393,-2.244],
 [-5.395,-5.74,5.395,-3.396],
 [5.393,-5.74,11.52,-2.613],
 [-9.884,1.044,-1.69,3.314],
 [2.94,.741,9.281,3.313],
 [-1.094,2.936,2.396,4.508]
]
const palms=[[-10.801,1.173,.66],[10.806,1.857,.66]]
const stops=[
 [-1.391,8.415,.099,-.166],
 [-8.306,.727,-.019,-.228],
 [0,2.585,0,.008],
 [8.375,.448,.016,-.15],
 [-5.862,7.376,.016,-.331],
 [6.107,6.764,-.02,-.307],
 [-9.816,3.81,.561,-.405]
]
const obstacles=boxes.concat(palms.map(([x,z,r])=>[x-r,z-r,x+r,z+r]))
// Leave the two short, narrow passages either side of the checkout traversable.
const walls=obstacles.map(([l,t,r,b])=>[l-.212,t-.212,r+.212,b+.212])
const inside=(x,z,[l,t,r,b])=>x>l&&x<r&&z>t&&z<b
const valid=([x,z])=>x>=bounds[0]&&z>=bounds[1]&&x<=bounds[2]&&z<=bounds[3]&&!walls.some(w=>inside(x,z,w))
function nearest(x,z){
 x=clamp(x,bounds[0],bounds[2])
 z=clamp(z,bounds[1],bounds[3])
 if(valid([x,z]))return [x,z]
 let best=null,distance=Infinity
 for(const [left,top,right,bottom] of walls){
  const l=left-.014,t=top-.014,r=right+.014,b=bottom+.014
  const a=clamp(x,l,r),c=clamp(z,t,b)
  for(const p of [[l,c],[r,c],[a,t],[a,b],[l,t],[l,b],[r,t],[r,b]]){
   const d=len(p[0]-x,p[1]-z)
   if(d<distance&&valid(p)){best=p;distance=d}
  }
 }
 return best
}
// Segment / obstacle tests and a small line-of-sight route graph.
function clear([x,z],[X,Z]){
 const dx=X-x,dz=Z-z
 for(const [l,t,r,b] of walls){
  if(Math.max(x,X)<=l||Math.min(x,X)>=r||Math.max(z,Z)<=t||Math.min(z,Z)>=b)continue
  if(!dx||!dz)return false
  const a=(l-x)/dx,c=(r-x)/dx,d=(t-z)/dz,e=(b-z)/dz
  if(Math.max(Math.min(a,c),Math.min(d,e))<Math.min(Math.max(a,c),Math.max(d,e)))return false
 }
 return true
}
const nodes=walls.flatMap(([l,t,r,b])=>[[l-.035,t-.035],[r+.035,t-.035],[l-.035,b+.035],[r+.035,b+.035]]).filter(valid)
function route(start,goal){
 if(clear(start,goal))return [goal]
 const list=[start,goal,...nodes],done=new Set(),from=[],cost=list.map(()=>Infinity)
 cost[0]=0
 for(;;){
  let at=-1
  for(let i=0;i<list.length;i++)if(!done.has(i)&&cost[i]<(at<0?Infinity:cost[at]))at=i
  if(at<0)return []
  if(at===1){
   let path=[]
   while(at!==0){path.unshift(list[at]);at=from[at]}
   return path
  }
  done.add(at)
  for(let i=0;i<list.length;i++){
   if(done.has(i))continue
   const d=cost[at]+len(list[i][0]-list[at][0],list[i][1]-list[at][1])
   if(d<cost[i]&&clear(list[at],list[i])){cost[i]=d;from[i]=at}
  }
 }
}
function eye(z){
 const a=clamp((z-5.8)/2.74,0,1)
 return 3.781+.668*a*a*(3-2*a)
}
export function StoreWalk(opts={}){
 const pose={x:stops[0][0],z:stops[0][1],y:eye(stops[0][1]),yaw:stops[0][2],pitch:stops[0][3],goal:null}
 const keys=new Set(),pulses=new Map()
 const events=opts.canvas
 let paused=false,disposed=false,axisX=0,axisY=0,vx=0,vz=0,turn=0,phase=0,bob=0,waypoints=[],speed=0
 const wake=()=>{if(!disposed)opts.redraw?.()}
 const cancel=()=>{pose.goal=null;speed=0;waypoints.length=0}
 // Fire on intent, before the first translated frame, even against a wall.
 function beginWalk(){
  pose.featured=false
  opts.onTravel?.()
 }
 function halt(){
  cancel();pulses.clear()
  vx=vz=turn=bob=0
  pose.y=eye(pose.z)
 }
 const reduced=!!(opts.reduced||opts.calm)
 const directions=['KeyA','KeyD','KeyW','KeyS','KeyQ','KeyE','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']
 function keydown(e){
  if(paused||disposed||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return
  if(e.target?.isContentEditable||e.target?.closest?.('input,select,textarea,[contenteditable=true]'))return
  if(e.code==='ShiftLeft'||e.code==='ShiftRight'){keys.add(e.code);return}
  if(!directions.includes(e.code))return
  e.preventDefault()
  if(!keys.has(e.code)){
   if(e.code!=='ArrowLeft'&&e.code!=='ArrowRight')beginWalk()
   cancel();keys.add(e.code)
   // A quick key press and release may arrive before the next rendered frame.
   pulses.set(e.code,.078);wake()
  }
 }
 function keyup(e){if(keys.delete(e.code))wake()}
 function clearInputs(){
  axisX=axisY=vx=vz=turn=bob=0
  pose.y=eye(pose.z)
  keys.clear();pulses.clear();cancel()
 }
 function axis(x,y){
  if(disposed)return
  const atRest=!axisX&&!axisY
  axisX=finite(x)?clamp(x,-1,1):0;axisY=finite(y)?clamp(y,-1,1):0
  if(axisX||axisY){if(atRest)beginWalk();cancel()}
  wake()
 }
 function look(right,up){
  if(disposed||!finite(right)||!finite(up))return
  pose.yaw+=right
  pose.pitch=clamp(pose.pitch+up,-1.29,1.08)
  wake()
 }
 // Side-step with the same wall constraints as walking. Height follows
 // the floor, so a vertical drag adjusts the sight line instead.
 function pan(right,up){
  if(disposed||paused||!finite(right)||!finite(up))return
  halt();beginWalk()
  move(Math.cos(pose.yaw)*right,Math.sin(pose.yaw)*right)
  pose.y=eye(pose.z)
  look(0,up)
 }
 function jump(i){
  if(disposed||!Number.isInteger(+i)||!stops[i])return
  clearInputs()
  const [x,z,yaw,pitch]=stops[i]
  Object.assign(pose,{featured:+i===6,x,y:eye(z),z,yaw,pitch})
  if(!reduced)opts.jumpFX?.(+i)
  wake()
 }
 function walkTo(x,z){
  if(disposed||!finite(x)||!finite(z))return false
  const goal=nearest(x,z)
  if(!goal)return false
  const path=route([pose.x,pose.z],goal)
  if(!path.length)return false
  beginWalk();clearInputs()
  waypoints=path;pose.goal=goal;wake()
  return true
 }
 // Sweeping each axis separately lets the shopper slide along a display.
 function move(dx,dz){
  let x=clamp(pose.x+dx,bounds[0],bounds[2]),z=clamp(pose.z+dz,bounds[1],bounds[3])
  for(const w of walls)if(inside(x,pose.z,w))x=dx>0?w[0]:w[2]
  for(const w of walls)if(inside(x,z,w))z=dz>0?w[1]:w[3]
  pose.x=x;pose.z=z
 }
 function tick(dt){
  const x=pose.x,z=pose.z
  if(waypoints.length){
   speed+=(3.66-speed)*(1-Math.exp(-13*dt))
   let travel=dt*speed
   while(travel>0&&waypoints.length){
    const p=waypoints[0]
    const dx=p[0]-pose.x,dz=p[1]-pose.z,d=len(dx,dz)
    if(d<=travel){
     pose.x=p[0];pose.z=p[1];travel-=d;waypoints.shift()
    }else{
     pose.x+=dx*travel/d;pose.z+=dz*travel/d;travel=0
    }
   }
   if(!waypoints.length)cancel()
  }else{
   const down=k=>Number(keys.has(k)||pulses.has(k))
   const right=clamp(axisX+down('KeyD')+down('KeyE')-down('KeyA')-down('KeyQ'),-1,1)
   const forward=clamp(axisY+down('KeyW')+down('ArrowUp')-down('KeyS')-down('ArrowDown'),-1,1)
   const spin=down('ArrowRight')-down('ArrowLeft')
   turn+=(spin*1.73-turn)*(1-Math.exp(-21*dt))
   pose.yaw+=turn*dt
   const pace=(down('ShiftLeft')||down('ShiftRight')?4.48:2.93)/Math.max(1,len(right,forward))
   const c=Math.cos(pose.yaw),s=Math.sin(pose.yaw)
   const k=1-Math.exp(-(right||forward?13:19)*dt)
   vx+=((c*right+s*forward)*pace-vx)*k
   vz+=((s*right-c*forward)*pace-vz)*k
   let dx=vx*dt
   // Assist a straight approach through either of the two checkout gaps.
   if(Math.abs(vz)>1.96*Math.abs(vx)&&Math.abs(vz)>.07&&
      (vz<0?z>2.51&&z<5.64:z>1.83&&z<3.84)){
    const gate=x<0?-1.392:2.668
    if(Math.abs(gate-x)<.62)dx=.08*dx+(gate-x)*(1-Math.exp(-11*dt))
   }
   move(dx,vz*dt)
   for(const [code,left] of pulses){
    if(left<=dt)pulses.delete(code)
    else pulses.set(code,left-dt)
   }
  }
  if(!reduced){
   const dist=len(pose.x-x,pose.z-z)
   phase+=dist*3.49
   bob+=(Math.min(1,dist/(2.7*dt))-bob)*(1-Math.exp(-14*dt))
  }
  pose.y=eye(pose.z)+.016*bob*Math.sin(phase)
 }
 function advance(seconds){
  if(disposed)return false
  const dt=clamp(finite(seconds)?seconds:0,0,.125)
  if(dt){
   const n=Math.ceil(dt*90)
   for(let i=0;i<n;i++)tick(dt/n)
  }
  const running=waypoints.length||pulses.size||axisX||axisY||directions.some(k=>keys.has(k))||Math.abs(vx)+Math.abs(vz)+Math.abs(turn)+bob>.002
  if(!running){vx=vz=turn=bob=0;pose.y=eye(pose.z)}
  return !!running
 }
 function blur(){clearInputs();wake()}
 function dispose(){
  disposed=true;clearInputs()
  events.removeEventListener('keydown',keydown)
  events.removeEventListener('keyup',keyup)
  events.removeEventListener('blur',blur)
  globalThis.removeEventListener('blur',blur)
 }
 events.addEventListener('keydown',keydown)
 events.addEventListener('keyup',keyup)
 events.addEventListener('blur',blur)
 globalThis.addEventListener('blur',blur)
 return {pose,halt,advance,axis,look,pan,jump,walkTo,dispose,suspend(v){paused=v;clearInputs()}}
}
