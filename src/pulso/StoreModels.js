// Unbranded display pieces. Front is +Z, shelf is Y=0, one unit across.
// Standard materials and ordinary indexed meshes work in both WebGL and USDZ.
const finishes = {
  porcelain: [0xedeff2, .27, .08],
  steel: [0xbac4cf, .32, .54],
  chrome: [0xe1e7ef, .17, .74],
  graphite: [0x333d49, .32, .4],
  black: [0x101621, .46, .15],
  glass: [0x102239, .12, .38],
  led: [0x83edff, .25, .05, 0x329dbe],
}

// Project the edge bands of a segmented cube onto a small radius. The normals
// stay continuous across the seams, giving the doors a narrow specular edge.
function cabinet(T, w, h, d, r) {
  if (!r) return new T.BoxGeometry(w,h,d)
  const n = r > .012 ? 5 : 3
  const geometry = new T.BoxGeometry(1,1,1,n,n,n)
  const {position,normal} = geometry.attributes
  const v = new T.Vector3()
  const band = x => Math.sign(x)*Math.round(Math.abs(x)*n-.5)
  for (let i=0; i<position.count; i++) {
    const x=position.getX(i), y=position.getY(i), z=position.getZ(i)
    v.set(band(x),band(y),band(z)).normalize()
    normal.setXYZ(i,v.x,v.y,v.z)
    position.setXYZ(i,
      Math.sign(x)*(w/2-r)+v.x*r,
      Math.sign(y)*(h/2-r)+v.y*r,
      Math.sign(z)*(d/2-r)+v.z*r)
  }
  return geometry
}

function workshop(T) {
  // Batch the controls, vents and trim by finish. No per-part draw calls,
  // texture downloads or mutable resources shared between inventory slots.
  const batches = new Map()
  function put(finish, geometry, x, y, z) {
    if (!batches.has(finish)) batches.set(finish, {points:[], normals:[], indices:[]})
    const batch = batches.get(finish)
    const base = batch.points.length / 3
    geometry.translate(x,y,z)
    batch.points.push(...geometry.attributes.position.array)
    batch.normals.push(...geometry.attributes.normal.array)
    for (const i of geometry.index.array) batch.indices.push(i+base)
    geometry.dispose()
  }
  function panel(finish,w,h,d,x,y,z,r=0) {
    put(finish,cabinet(T,w,h,d,r),x,y,z)
  }
  function dial(finish,r,d,x,y,z,front=true) {
    const shape = new T.CylinderGeometry(r,r,d,r>.2?40:18)
    if (front) shape.rotateX(Math.PI/2)
    put(finish,shape,x,y,z)
  }
  function ring(finish,r,t,y,z,arc=Math.PI*2) {
    put(finish,new T.TorusGeometry(r,t,8,40,arc),0,y,z)
  }
  function build(kind) {
    const group = new T.Group()
    group.name = 'Display_'+kind
    for (const [name,{points,normals,indices}] of batches) {
      const [color,roughness,metalness,emissive=0] = finishes[name]
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
      geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
      geometry.setIndex(indices)
      const material = new T.MeshStandardMaterial({color,roughness,metalness,emissive})
      group.add(new T.Mesh(geometry,material))
    }
    const bounds = new T.Box3().setFromObject(group)
    const center = bounds.getCenter(new T.Vector3())
    for (const mesh of group.children) mesh.geometry.translate(-center.x,-bounds.min.y,-center.z)
    return group
  }
  return {panel,dial,ring,build}
}

function laundry({panel,dial,ring}, dryer) {
  const caseColor = dryer ? 'steel' : 'porcelain'
  panel('black',.90,.05,.79,0,.025,0)
  panel(caseColor,1,1.37,.91,0,.725,0,.021)
  panel('graphite',.99,.012,.90,0,1.17,.007)
  panel('black',dryer ? .94 : .64,.16,.024,dryer ? 0 : .15,1.287,.457,.01)
  if (!dryer) panel('graphite',.23,.036,.018,-.32,1.29,.456,.007)
  const knob = dryer ? -.31 : -.036
  dial('chrome',.093,.049,knob,1.289,.475)
  dial('graphite',.077,.051,knob,1.289,.482)
  panel('porcelain',.008,.028,.005,knob,1.34,.509)
  for (let i=0;i<4;i++) panel(i===0?'led':'steel',.042,.009,.007,.105+i*.064,1.255,.47)
  panel('led',.082,.026,.007,.378,1.31,.47)
  dial('black',.405,.055,0,.695,.468)
  ring(dryer?'chrome':'graphite',.366,.037,.695,.493)
  ring('black',.312,.025,.695,.502)
  dial('glass',.30,.049,0,.695,.493)
  ring('graphite',.271,.008,.695,.517,2.74)
  if (dryer) {
    panel('graphite',.98,.011,.014,0,.242,.45)
    for (let i=0;i<5;i++) panel('graphite',.39,.013,.007,.20,.10+i*.025,.456)
    panel('chrome',.18,.025,.019,-.28,.185,.46,.007)
  }
}

function dishwasher({panel}) {
  panel('black',.92,.15,.83,0,.075,0)
  panel('graphite',.99,1.28,.87,0,.77,-.035,.014)
  panel('steel',1,1.272,.075,0,.773,.429,.016)
  panel('black',.98,.065,.018,0,1.35,.466,.007)
  for (let i=0;i<5;i++) panel('steel',.046,.011,.012,-.394+i*.074,1.35,.476)
  panel('led',.083,.018,.012,.366,1.35,.476)
  panel('graphite',.60,.088,.024,0,1.197,.46,.01)
  for (const x of [-.376,.376]) panel('steel',.045,.047,.10,x,1.23,.50,.01)
  panel('chrome',.83,.056,.054,0,1.23,.551,.022)
}

function stove({panel,dial}) {
  panel('black',.93,.092,.75,0,.046,0)
  panel('steel',1,1.07,.825,0,.615,0,.018)
  panel('black',.992,.045,.812,0,1.153,0,.009)
  panel('steel',.99,.141,.063,0,1.199,-.385,.014)
  for (const x of [-.235,.235]) for (const z of [-.182,.182]) {
    dial('graphite',.13,.02,x,1.18,z,false)
    dial('black',.084,.031,x,1.194,z,false)
    panel('graphite',.383,.023,.023,x,1.212,z)
    panel('graphite',.023,.023,.303,x,1.212,z)
  }
  for (let i=-2;i<=2;i++) {
    const x=i*.196
    dial('chrome',.068,.041,x,1.045,.424)
    dial('black',.054,.081,x,1.045,.436)
    panel('steel',.009,.028,.006,x,1.072,.477)
  }
  panel('black',.97,.675,.05,0,.605,.42,.016)
  panel('glass',.802,.402,.023,0,.563,.444,.01)
  for (const y of [.459,.554,.649]) panel('graphite',.747,.008,.006,0,y,.456)
  for (const x of [-.38,.38]) panel('graphite',.064,.046,.096,x,.861,.479,.01)
  panel('chrome',.89,.063,.063,0,.861,.529,.025)
  panel('graphite',.37,.025,.017,0,.195,.415,.007)
}

function pedestal({panel,dial}) {
  panel('graphite',.932,.045,.856,0,.0225,0)
  panel('porcelain',1,.463,.94,0,.267,0,.019)
  panel('black',.97,.42,.026,0,.263,.47)
  panel('porcelain',.95,.399,.08,0,.263,.503,.014)
  panel('graphite',.518,.061,.017,0,.395,.543,.008)
  panel('chrome',.555,.018,.034,0,.423,.545,.007)
  for (const x of [-.396,.396]) for (const z of [-.38,.38]) dial('graphite',.048,.01,x,.5,z,false)
}

function stacking({panel,dial}) {
  // Raise the crossbar above the plaque so the bracket still reads from the aisle.
  panel('steel',1,.085,.092,0,.043,0,.009)
  panel('chrome',1,.017,.096,0,.08,0)
  panel('steel',.85,.09,.04,0,.239,-.03,.008)
  panel('chrome',.85,.013,.05,0,.28,-.03)
  for (const sign of [-1,1]) {
    const x = sign*.439
    panel('steel',.122,.59,.046,x,.34,-.03,.009)
    panel('chrome',.027,.585,.097,sign*.486,.339,0,.008)
    for (const y of [.043,.239,.549]) {
      dial('graphite',.022,.012,x,y,y < .05 ? .048 : -.005)
      dial('chrome',.010,.016,x,y,y < .05 ? .049 : -.003)
    }
    panel('black',.102,.04,.085,x,.635,0,.009)
    panel('graphite',.122,.026,.285,x,.013,0,.008)
  }
}

function freezer({panel}) {
  panel('graphite',.94,.041,.573,0,.021,0)
  panel('porcelain',.979,.778,.638,0,.42,0,.016)
  panel('graphite',.986,.031,.65,0,.818,0)
  panel('porcelain',1,.102,.668,0,.884,0,.017)
  panel('graphite',.29,.051,.064,0,.861,.351,.011)
  panel('black',.225,.102,.017,.30,.16,.32,.008)
  panel('led',.086,.027,.009,.285,.16,.331)
  for (let i=0;i<5;i++) panel('graphite',.31,.012,.012,-.242,.105+i*.028,.318)
}

function microwave({panel}) {
  panel('steel',1,.565,.55,0,.283,0,.017)
  panel('black',.968,.514,.026,0,.282,.275,.01)
  panel('glass',.607,.341,.017,-.128,.282,.288,.008)
  panel('chrome',.032,.421,.063,.224,.282,.306,.012)
  panel('led',.113,.029,.011,.373,.456,.29)
  for (let i=0;i<4;i++) for (let j=0;j<3;j++)
    panel('steel',.034,.018,.009,.314+j*.058,.143+i*.061,.29)
}

function phone({panel,dial}) {
  panel('graphite',1,2.04,.123,0,1.02,0,.054)
  panel('glass',.936,1.965,.042,0,1.02,.053,.018)
  dial('black',.035,.011,0,1.926,.075)
  panel('steel',.234,.013,.01,0,.11,.076)
}

function bbq({panel,dial}) {
  // Utensils on an open display stand, with the handles pointing left.
  panel('graphite',1,.037,.243,0,.0185,0,.009)
  for (const x of [-.286,.155]) panel('graphite',.028,.49,.037,x,.265,-.039,.007)
  for (const y of [.485,.304,.133]) {
    panel('steel',.674,.026,.024,-.072,y,0,.005)
    panel('black',.332,.068,.061,-.314,y,.004,.019)
    for (const x of [-.422,-.194]) dial('chrome',.011,.007,x,y,.036)
  }
  // Slotted spatula, carving fork and tongs.
  panel('steel',.249,.148,.021,.355,.485,0,.009)
  for (const y of [.451,.485,.519]) panel('graphite',.139,.014,.005,.356,y,.011)
  panel('steel',.084,.073,.022,.278,.304,0,.009)
  panel('steel',.391,.014,.019,.041,.176,0)
  panel('steel',.02,.041,.02,-.148,.154,0)
  for (const s of [-1,1]) {
    panel('chrome',.169,.014,.017,.397,.304+s*.029,0)
    panel('steel',.192,.034,.024,.333,.154+s*.024,0,.009)
    dial('chrome',.031,.026,.437,.154+s*.032,0)
  }
}

function info({panel,ring,dial}) {
  panel('graphite',.68,.045,.38,0,.0225,0,.014)
  panel('steel',.14,.22,.08,0,.15,0)
  panel('glass',1,.68,.08,0,.54,0,.032)
  ring('led',.23,.016,.54,.04)
  dial('led',.03,.024,0,.66,.045)
  panel('led',.06,.17,.02,0,.485,.046,.008)
}

const models = {
  other:info, small_appliance:info,
  dryer: w => laundry(w,true), washing_machine: w => laundry(w,false),
  dishwasher, stove, pedestal, stacking, freezer, microwave, phone, bbq,
}

export function displayModel(T, kind) {
  if (!Object.hasOwn(models,kind)) return null
  const tools = workshop(T)
  models[kind](tools)
  return tools.build(kind)
}
