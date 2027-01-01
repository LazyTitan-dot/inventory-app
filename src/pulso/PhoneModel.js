// Original Sku1, including its stand, from the 14.6 showroom. Share the download
// between the store, the inspector and Quick Look, but not disposable GPU objects.
let phoneData
async function readPhone(){
  const blocks=await Promise.all(Array.from({length:8},async(_,i)=>{
    const response=await globalThis.fetch('/assets/pulso/iphone16pm-'+i+'.bin')
    if(!response.ok)throw Error('No se pudo descargar el iPhone')
    return response.arrayBuffer()
  }))
  const stream=new globalThis.Blob(blocks).stream().pipeThrough(new globalThis.DecompressionStream('gzip'))
  return new globalThis.Response(stream).arrayBuffer()
}

export async function loadPhone(){
  const [{GLTFLoader},{TextureLoader},bytes]=await Promise.all([
    import('three/addons/loaders/GLTFLoader.js'),import('three'),
    phoneData??=readPhone().catch(error=>{phoneData=null;throw error})
  ])
  // The three embedded images become blob URLs. Our CSP permits those for
  // <img> (TextureLoader), while ImageBitmapLoader would fetch them via connect-src.
  const loader=new GLTFLoader()
  loader.register(parser=>{
    parser.textureLoader=new TextureLoader(loader.manager)
    return {name:'PulsoEmbeddedImages'}
  })
  const {scene}=await loader.parseAsync(bytes,'')
  return scene
}

export function release(root){
  const maps=new Set(),materials=new Set(),geometries=new Set()
  root.traverse(o=>{
    if(o.isMesh){geometries.add(o.geometry);materials.add(o.material)}
    if(o.shadow)o.shadow.dispose()
  })
  for(const m of materials){
    for(const value of Object.values(m)) if(value?.isTexture)maps.add(value)
    m.dispose()
  }
  for(const t of maps){t.dispose();t.image?.close?.()}
  for(const g of geometries)g.dispose()
  root.environment?.dispose()
}
