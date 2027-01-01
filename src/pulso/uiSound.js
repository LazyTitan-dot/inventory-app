// Original Pulso 14.6 resonators. The 32 kHz stereo buffers are independent
// of the playback device. Generate each effect only on first use.
function resonance14(c,kind){
 // Mono resonators feed a stereo room. Preserve Pulso's glass partials, low fifth,
 // arrival, map and confirmation intervals. Soften attacks and avoid pitch sweeps.
 const rate=32000,size={touch:.15,step:.12,soft:.34,close:.315,panel:.35,slide:.55,focus:.62,pin:.55,map:.96,rise:1.12,done:1.29,arrival:1.86,end:2.1,warn:.59,hold:.69,receive:.74}
 const duration=size[kind]||size.touch,tail=duration>.5?.29:.09,n=Math.ceil((duration+tail)*rate)
 const b=c.createBuffer(2,n,rate),L=b.getChannelData(0),R=b.getChannelData(1),tau=2*Math.PI
 let seed=8019+kind.charCodeAt(0)*97+kind.length
 function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
 function mode(f,t,d,v,p=0,a=.002){
  const phase=tau*f/rate,fall=Math.exp(-7.9/(rate*d)),rise=Math.exp(-4.6/(a*rate)),left=v*Math.sqrt(1-p),right=v*Math.sqrt(1+p)
  const A=2*fall*Math.cos(phase),B=fall*fall
  let old=0,now=Math.sin(phase),envelope=1
  for(let i=Math.floor(t*rate),stop=Math.min(n,i+Math.floor(d*rate));i<stop;i++){
   const x=now*(1-envelope)
   L[i]+=x*left;R[i]+=x*right
   envelope*=rise;const next=now*A-old*B;old=now;now=next
  }
 }
 function glass(hz,t,d,v,p=0){
  mode(hz,t,d,v,p,.007)
  mode(hz*1.0037,t,d*.8,v*.14,-p,.012)
  mode(hz*2.013,t,d*.5,v*.20,p,.004)
  mode(hz*3.09,t,d*.16,v*.13,p,.002)
  mode(hz*4.42,t,d*.085,v*.038,-p,.001)
  mode(hz*5.93,t,d*.054,v*.018,-p,.001)
 }
 function air(up,d,v,t=0){
  // Two uncorrelated strokes, each band-limited around a moving centre.
  for(let ch=0;ch<2;ch++){
   let lo=0,band=0,soft=0
   const end=Math.floor(d*rate),k=Math.floor((t+ch*.003)*rate),start=up?200:1400,to=up?1900:255
   let h=tau*start/rate,step=Math.pow(to/start,1/end)
   for(let j=0;j<end&&j+k<n;j++,h*=step){
    const u=j/end,pan=(up?-1:1)*(.48-u),amp=u<.39?u/.39:(1-u)/.61
    lo+=h*band;band+=h*(noise()-lo-1.1*band)
    soft+=.33*(band-soft)
    const x=soft*v*amp*amp
    L[j+k]+=x*(ch?.26:.95)*(1-pan);R[j+k]+=x*(ch?.95:.26)*(1+pan)
   }
  }
 }
 function contact(t,v,f=1){
  // Soft physical contact. The shorter, brighter modes decay before the body.
  mode(238*f,t,.112,v*.68,0,.002)
  mode(570*f,t,.061,v*.56,.04,.001)
  mode(1073*f,t,.044,v*.20,-.1,.001)
  mode(1410*f,t+.002,.032,v*.15,.1,.0007)
  mode(2540*f,t,.019,v*.09,0,.0005)
  let a=0,slow=0
  for(let i=0,j=t*rate|0;i<.026*rate&&i+j<n;i++){
   a+=.44*(noise()-a);slow+=.08*(a-slow)
   const x=(a-slow)*v*.63*Math.min(i/19,1)*Math.exp(-i/(.004*rate))
   L[i+j]+=x;R[i+j]+=x
  }
 }
 function body(f,t,d,v){mode(f,t,d,v,0,.013);mode(f*2.002,t,d*.54,v*.26,.09,.009)}
 switch(kind){
  case 'touch':contact(0,.148);break
  case 'step':contact(0,.098,1.22);break
  case 'soft':contact(0,.067,.98);glass(987.77,.004,.30,.043,.08);break
  case 'close':air(true,.29,.085);contact(0,.095,.74);mode(415,.015,.13,.042,0,.004);break
  case 'panel':air(false,.305,.134);contact(0,.08);body(245,.049,.241,.051);break
  case 'slide':air(false,.47,.17);body(160,.08,.39,.075);mode(320,.08,.28,.045,.08,.011);break
  case 'focus':air(true,.38,.129);body(207.65,.054,.456,.07);glass(830.61,.107,.465,.053,-.15);break
  case 'pin':contact(0,.067);air(true,.245,.094);glass(830.61,.023,.374,.060,-.15);glass(1244.51,.097,.405,.035,.16);break
  case 'map':air(true,.48,.17);body(207.65,.051,.69,.076);glass(830.61,.12,.49,.073,-.15);glass(1244.51,.195,.65,.055,.16);break
  case 'rise':air(false,.79,.182);body(207.65,.072,.95,.065);[415.3,554.37,830.61,987.77].forEach((f,j)=>glass(f,.085*j+.08,.68,.056-j*.005,(j-1.5)*.13));break
  case 'arrival':air(true,.72,.195);body(138.59,.13,1.67,.10);glass(554,.175,.82,.105,-.2);glass(830.61,.27,.75,.066,.18);glass(1108.73,.38,.98,.053,.12);break
  case 'done':contact(0,.049);glass(554.37,0,.55,.104,-.12);glass(830.61,.082,.56,.082);glass(1108.73,.175,1,.068,.15);body(277.18,.16,.95,.079);break
  case 'hold':contact(0,.109,.79);body(277.18,.013,.51,.064);glass(554.37,.042,.60,.078,.12);break
  case 'receive':air(true,.32,.09);contact(0,.107);glass(554.37,.015,.46,.072,-.11);glass(830.61,.092,.57,.062,.12);break
  case 'warn':contact(0,.07,.79);body(349,0,.315,.081);body(293.67,.13,.4,.076);break
  case 'end':air(false,.66,.167);[138.59,277.18,415.3,554.37,830.61].forEach((f,j)=>mode(f,.03*j+.09,2-j*.08,j?.065:.114,(j-2)*.12,.026));break
 }
 // Damped short reflections and the original 145 ms echo, with no live feedback loop.
 const room=kind==='touch'||kind==='step'?.35:duration<.5?.59:1
 for(const [ms,level] of [[17,.117],[31,.089],[54,.055],[82,.044],[145,.115],[290,.034]]){
  if(ms>tail*1000)break
  const delay=ms*32,amp=room*level
  let l=0,r=0
  for(let i=n-1;i>=delay;i--){
   l+=.45*(R[i-delay]-l);r+=.45*(L[i-delay]-r)
   L[i]+=amp*l;R[i]+=amp*r
  }
 }
 // Remove sub-bass offset from the short contact strokes.
 for(const signal of [L,R]){
  let low=0
  for(let i=0;i<n;i++){low+=.009*(signal[i]-low);signal[i]-=low}
 }
 const fade=Math.floor(rate*.009)
 for(let i=0;i<fade;i++){L[n-1-i]*=i/fade;R[n-1-i]*=i/fade}
 return b
}

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

// One audio graph per mounted Pulso. Construct it on the sound button's
// user gesture, including on Safari, and never start a sound on page load.
export function createPulsoSounds(onError) {
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
  const c = new Audio();
  const out = c.createDynamicsCompressor();
  out.threshold.value = -12;
  out.knee.value = 7;
  out.ratio.value = 5;
  out.attack.value = .003;
  out.release.value = .18;
  out.connect(c.destination);
  const buffers = new Map();
  const voices = new Set();
  let enabled = false;
  let disposed = false;

  function hush() {
    for (const {v, g} of voices) {
      try {
        g.gain.setTargetAtTime(0, c.currentTime, .004);
        v.stop(c.currentTime + .025);
      } catch { /* A suspended source may already have ended. */ }
    }
    voices.clear();
  }

  function mute() {
    enabled = false;
    hush();
  }

  function failure() {
    if (!enabled || disposed) return;
    mute();
    onError();
  }

  function play(tag = 'touch', pan = 0) {
    if (!enabled || disposed || globalThis.document.hidden) return;
    if (tag === 'tap') tag = 'soft';
    try {
      if (c.state !== 'running') c.resume().catch(() => {
        if (c.state !== 'running') failure();
      });
      if (!buffers.has(tag)) buffers.set(tag, resonance14(c, tag));
      const light = ['touch', 'step', 'soft'].includes(tag);
      const t = c.currentTime;
      for (const prior of voices) {
        if (light && !prior.light) continue;
        if (prior.tag === tag && t - prior.t < (light ? .048 : .083)) return;
        prior.g.gain.setTargetAtTime(0, t, light ? .011 : .032);
        prior.v.stop(t + (light ? .06 : .17));
        voices.delete(prior);
      }
      const v = c.createBufferSource(), g = c.createGain(), ch = c.createStereoPanner?.();
      const voice = {v, g, t, tag, light};
      voices.add(voice);
      v.buffer = buffers.get(tag);
      // Keep the Lab's subtle touch variation. Transitions and arrival are fixed.
      v.playbackRate.value = light ? .975 + Math.random() * .05 : 1;
      v.connect(g);
      g.gain.value = light ? .77 + Math.random() * .10 : .79;
      if (ch) {
        ch.pan.value = clamp(pan, -1, 1) * .49;
        g.connect(ch);
        ch.connect(out);
      } else g.connect(out);
      v.onended = () => {
        voices.delete(voice);
        v.disconnect();
        g.disconnect();
        ch?.disconnect();
      };
      v.start();
    } catch { failure(); }
  }

  function enable() {
    enabled = true;
    play('arrival');
  }

  function dispose() {
    disposed = true;
    enabled = false;
    buffers.clear();
    // A dock button can unmount Pulso in the same frame as its click.
    // Let that short navigation cue finish before closing the context.
    const close = () => { if (c.state !== 'closed') void c.close().catch(() => {}); };
    if (voices.size && c.state === 'running') globalThis.setTimeout(close, 520);
    else close();
  }

  return { enable, mute, hush, play, dispose };
}
