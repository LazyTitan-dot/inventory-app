// Match the oblique projection of the baked showroom. All fronts are 100 units wide.
const white='#edf1f6', steel='#bac4cf', shadow='#65738a', glass='#101d30', led='#83edff'

function cabinet(height, finish, details, cooktop=false) {
  return [116, height+24, <g transform="translate(0 24)">
    <path fill={shadow} d={`M99 0l17 -24v${height}l-17 24z`}/>
    <path fill={cooktop?glass:white} d="M0 0l16 -24h100L100 0z"/>
    <rect width="100" height={height} rx="2" fill={finish}/>
    {details}
  </g>]
}

function silhouette(kind) {
  switch(kind) {
    case 'dryer':
    case 'washing_machine':
      return cabinet(133,kind==='dryer'?steel:white,<>
        <rect x="4" y="4" width="92" height="18" rx="3" fill={glass}/>
        <circle cx="44" cy="13" r="7" fill={steel}/>
        <path d="M10 13h20" stroke={white} strokeWidth="2"/>
        <path d="M64 13h13m4 0h5" stroke={led} strokeWidth="4"/>
        <circle cx="50" cy="69" r="39" fill={glass} stroke={shadow} strokeWidth="2"/>
        <circle cx="50" cy="69" r="34" fill="none" stroke={kind==='dryer'?white:shadow} strokeWidth="5"/>
        <path d="M25 70a25 25 0 0 1 30-25L29 82z" fill={white} opacity=".16"/>
        {kind==='dryer'&&<path d="M8 116h38m-38 5h38m-38 5h38" stroke={shadow} strokeWidth="2.5"/>}
      </>)
    case 'dishwasher':
      return cabinet(138,steel,<>
        <path d="M0 0h100v15H0zM0 126h100v12H0z" fill={glass}/>
        <path d="M7 8h5m5 0h5m5 0h5m42 0h16" stroke={led} strokeWidth="3"/>
        <rect x="9" y="22" width="82" height="9" rx="3" fill={shadow}/>
        <rect x="8" y="20" width="82" height="6" rx="3" fill={white}/>
      </>)
    case 'stove':
      return cabinet(118,steel,<>
        {[25,73].map(x=><g key={x} fill="none" stroke={steel} strokeWidth="2">
          <ellipse cx={x+4} cy="-6" rx="15" ry="4"/><ellipse cx={x+12} cy="-18" rx="12" ry="3"/>
        </g>)}
        {[12,31,50,69,88].map(x=><circle key={x} cx={x} cy="11" r="6" fill={glass} stroke={white}/>)}
        <rect x="4" y="22" width="92" height="79" rx="3" fill={glass}/>
        <rect x="13" y="41" width="74" height="49" rx="4" stroke={shadow} fill="none" strokeWidth="3"/>
        <path d="M9 30h82" stroke={white} strokeWidth="5"/>
        <path d="M4 108h92" stroke={shadow} strokeWidth="2"/>
      </>,true)
    case 'microwave':
      return cabinet(55,steel,<>
        <path fill={glass} d="M2 4h70v47H2zM74 4h24v47H74z"/>
        <path fill={shadow} opacity=".4" d="M9 11h48L26 44H9z"/>
        <path stroke={white} strokeWidth="5" d="M66 9v37"/>
        <path stroke={led} strokeWidth="4" d="M79 13h14"/>
        <path stroke={steel} strokeWidth="4" strokeDasharray="3 3" d="M79 24h15m-15 8h15m-15 8h15"/>
      </>)
    case 'pedestal':
      return cabinet(50,white,<>
        <rect x="3" y="3" width="94" height="44" rx="3" stroke={steel} strokeWidth="3" fill="none"/>
        <path fill={shadow} d="M19 6h62l-4 9H23z"/>
      </>)
    case 'freezer':
      return cabinet(81,white,<>
        <path stroke={shadow} strokeWidth="3" d="M0 10h100M7 60h28M7 66h28M7 72h28"/>
        <rect x="32" y="6" width="36" height="9" rx="3" fill={glass}/>
        <rect x="76" y="60" width="16" height="12" rx="2" fill={shadow}/>
        <circle cx="84" cy="66" r="3" fill={led}/>
      </>)
    case 'stacking':
      return [100,70,<g>
        <path d="M0 59h100v11H0z" fill={glass}/>
        <path d="M8 0v56h84V0M8 38h84" fill="none" stroke={shadow} strokeWidth="14"/>
        <path d="M6 0v54h84V0M6 36h84" fill="none" stroke={steel} strokeWidth="10"/>
        <path d="M6 5v44M90 5v44" stroke={glass} strokeWidth="4" strokeDasharray="4 11"/>
      </g>]
    case 'bbq':
      return [100,56,<g>
        <path d="M15 4v47m66 -47v47M5 53h90" stroke={shadow} strokeWidth="6"/>
        <path d="M32 9h60M32 25h60M32 41h44l21 -5m-21 5l21 5" stroke={steel} strokeWidth="4"/>
        <path d="M0 9h36M0 25h36M0 41h36" stroke={glass} strokeWidth="9"/>
        <path d="M72 2h28v14H72zM77 20h23v3H81v4h19v3H77z" fill={steel}/>
      </g>]
    case 'phone':
      return [100,198,<g>
        <rect x="3" y="3" width="94" height="192" rx="14" fill={glass} stroke={steel} strokeWidth="6"/>
        <path fill={led} opacity=".55" d="M9 144Q27 50 91 37V87Q42 80 9 160z"/>
        <path d="M40 13h20m-28 170h36" stroke={white} strokeWidth="4" strokeLinecap="round"/>
      </g>]
    default:
      return [100,88,<g>
        <path d="M43 65h14v15h27v8H16v-8h27z" fill={shadow}/>
        <rect width="100" height="68" rx="7" fill={glass}/>
        <circle cx="50" cy="34" r="23" fill="none" stroke={led} strokeWidth="3"/>
        <path d="M50 20v6m0 5v17" stroke={led} strokeWidth="6"/>
      </g>]
  }
}

export function DisplaySilhouette({kind,box}) {
  const [x,y,w,h]=box
  const [width,height,art]=silhouette(kind)
  const scale=Math.min(w/width,(h-6)/(height+width*.141))
  const left=x+(w-width*scale)/2, top=y+h-6-(height+14.1)*scale
  return <g transform={`translate(${left} ${top}) scale(${scale}) skewY(8)`}>{art}</g>
}
