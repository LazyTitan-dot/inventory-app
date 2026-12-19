import { productSearchStyles, useProductSearchSuggestions } from './ProductSearchSuggestions';
import { useMobileHeaderSearch } from './useMobileHeaderSearch';
import * as React from 'react';
import { HomeCards, Icon, type HomeProduct } from './NativeCatalog';
import { NativeEvents } from './NativeEvents';
import { BrandCarousel } from './BrandCarousel';
import { categoryCards, featuredBrands } from '../data/editorial';
import { UtilityBar, EditorialHero, EditorialPromos, EditorialDelivery, EditorialFooter } from './HomeEditorial';
import { ManagedHero, ManagedStrip } from './ManagedCampaign';
import { CampaignContext, type Campaign } from '../data/commercial/campaigns';
import type { Product } from '../data/contracts';
import type { ShellNode } from './ApprovedShell';
import type { Mode, Route, SessionSnapshot } from '../integration/controller';
import { homeItems, homeRoute } from '../integration/home-model';
import type { NativeDispatch } from '../integration/shop-actions';
import { productPath } from '../integration/product-links';
import { catalogImage } from '../integration/catalog-image';
import { revealRailFocus } from '../integration/catalog-focus';


const editorialSlides = [
  {title:'Celulares para tu ritmo',subtitle:'Rendimiento, cámara y conectividad.',category:'Celulares',asset:'/editorial/promo-phone.png'},
  {title:'Electrodomésticos para tu hogar',subtitle:'Funcionalidad, diseño y eficiencia.',category:'Neveras',asset:'/editorial/promo-fridge.png'},
  {title:'Ambientes más frescos',subtitle:'Aires acondicionados para tu comodidad.',category:'Aires',asset:'/editorial/promo-air.png'},
] as const;

const burgundyHero = {
  variant: 'ea906094-1f0a-43f8-9ca0-f1c9eedc68b9',
  theme: 'burgundy', brand: 'APPLE', title: 'iPhone 18 Pro Max',
  subtitle: '256 GB · Borgoña · Nuevo y sellado',
  asset: '/story-media/iphone-18-pro-max-burgundy/apple-burgundy-front-back.webp',
  alt: 'iPhone 18 Pro Max Borgoña, vistas frontal y trasera',
  width: 640, height: 783,
} as const;

const samsungHero = {
  variant: '30ed7848-fd49-437f-b01b-ac5139270190',
  theme: 'samsung', brand: 'SAMSUNG', title: 'Samsung U8000H',
  subtitle: 'Crystal UHD 4K · 50″, 55″ y 65″',
  asset: '/story-media/samsung-u8000h/official-front.jpg',
  alt: 'Televisor Samsung U8000H Crystal UHD 4K, vista frontal',
  width: 1368, height: 1094,
} as const;

const hisenseHero = {
  variant: 'f3397a54-0639-49d1-a554-3676744a5e8a',
  theme: 'hisense', brand: 'HISENSE', title: 'Hisense AC122CE',
  subtitle: 'Aire acondicionado · 12,000 BTU',
  asset: '/story-media/hisense-ac122ce/official-front.webp',
  alt: 'Unidad interior del aire acondicionado Hisense AC122CE, vista frontal',
  width: 1000, height: 1000,
} as const;

type ProductHeroData = typeof burgundyHero | typeof samsungHero | typeof hisenseHero;
export type LinkedHero = { data: ProductHeroData; href: string; slug?: string };
export type LiveBanner = Campaign & { preset?: LinkedHero };

function ProductHero({ mobile, slide, campaign }: { mobile: boolean; slide: LinkedHero; campaign?: Campaign }) {
  const { data, href } = slide;
  const img = <img src={data.asset} alt={data.alt} width={data.width} height={data.height} />;
  return <>
    <div className={mobile ? 'mobile-hero-copy product-hero-copy' : 'desktop-hero-copy product-hero-copy'}>
      <span className="product-hero-kicker">{data.brand}</span>
      <h2>{campaign?.title ?? data.title}</h2>
      <p>{campaign?.subtitle ?? data.subtitle}</p>
      <div className="hero-actions">
        <a className="actionprimary product-hero-link" href={href}>Ver producto <Icon name="chevron-right" /></a>
      </div>
    </div>
    <div className="product-hero-art" data-hero-theme={data.theme}>
      {data.theme === 'samsung' ? <div className="samsung-hero-screen">{img}</div> : data.theme === 'hisense' ? <div className="hisense-hero-unit">{img}</div> : img}
    </div>
  </>;
}

export function RotatingHero({mobile,managed,open,route,productHeroes,catalog}:{catalog:readonly Product[];mobile:boolean;managed:readonly LiveBanner[];open:(item:Campaign)=>void;route:(r:Route,v?:string)=>void;productHeroes:readonly LinkedHero[]}) {
  const [index,setIndex]=React.useState(0);
  const [paused,setPaused]=React.useState(false);
  const [reduced,setReduced]=React.useState(false);
  const controls=React.useRef<HTMLDivElement>(null);
  // The public campaign feed is ordered and only includes campaigns active now.
  const slideTitles = [...managed.map((item) => item.title), ...productHeroes.map((item) => item.data.title)];
  const slides = editorialSlides.filter(slide => catalog.some(p => p.cat === slide.category));
  const count = slideTitles.length || slides.length + 1;
  const activeIndex=index%count;
  React.useEffect(()=>{
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync=()=>setReduced(media.matches);
    sync();
    media.addEventListener('change',sync);
    return ()=>media.removeEventListener('change',sync);
  },[]);
  React.useEffect(()=>{
    if(paused||reduced||count===1)return;
    const timer=window.setInterval(()=>{
      const section=controls.current?.parentElement;
      if(!section||document.hidden||section.getClientRects().length===0)return;
      const root=section.getRootNode() as ShadowRoot;
      if(mobile ? section.matches(':focus-within') && Boolean(section.querySelector(':focus-visible')) : section.matches(':hover')||section.contains(root.activeElement))return;
      setIndex(v=>(v+1)%count);
    },6500);
    return ()=>window.clearInterval(timer);
  },[paused,reduced,index,count,mobile]);
  React.useEffect(()=>{
    const section=controls.current?.parentElement;
    if(!mobile||!section)return;
    let start:{x:number;y:number}|null=null;
    const begin=(e:TouchEvent)=>{
      const target=e.target;
      start=e.touches.length===1 && !(target instanceof Element && target.closest('button,a,input'))
        ? {x:e.touches[0].clientX,y:e.touches[0].clientY}:null;
    };
    const move=(e:TouchEvent)=>{if(e.touches.length!==1)start=null;};
    const end=(e:TouchEvent)=>{
      const origin=start;start=null;
      if(!origin||e.touches.length||!e.changedTouches.length)return;
      const dx=e.changedTouches[0].clientX-origin.x,dy=e.changedTouches[0].clientY-origin.y;
      if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)setIndex(v=>(v+(dx<0?1:count-1))%count);
    };
    const cancel=()=>{start=null;};
    section.addEventListener('touchstart',begin,{passive:true});
    section.addEventListener('touchmove',move,{passive:true});
    section.addEventListener('touchend',end,{passive:true});
    section.addEventListener('touchcancel',cancel,{passive:true});
    return ()=>{
      section.removeEventListener('touchstart',begin);
      section.removeEventListener('touchmove',move);
      section.removeEventListener('touchend',end);
      section.removeEventListener('touchcancel',cancel);
    };
  },[mobile,count]);
  const slide=slideTitles.length===0&&activeIndex>0?slides[activeIndex-1]:undefined;
  const art=slide&&<img src={slide.asset} alt="" className={mobile?'hero-image editorial-slide-image':'editorial-slide-image'}/>;
  const campaign=managed[activeIndex];
  const productSlide=productHeroes[activeIndex-managed.length];
  const current=campaign?.preset
    ? <ProductHero mobile={mobile} slide={campaign.preset} campaign={campaign}/>
    : campaign
    ? <><ManagedHero campaign={campaign} mobile={mobile} open={()=>open(campaign)}/>
      {!campaign.asset&&(mobile?<img className="hero-image" src="/editorial/hero.png" alt=""/>:<div className="desktop-hero-art"><img src="/editorial/hero.png" alt=""/></div>)}</>
    : productSlide
      ? <ProductHero mobile={mobile} slide={productSlide}/>
      : slide
        ? <><div className={mobile?'mobile-hero-copy':'desktop-hero-copy'}><h2>{slide.title}</h2><p>{slide.subtitle}</p><div className="hero-actions"><button type="button" className="actionprimary" onClick={()=>route('category',slide.category)}>Explorar productos <Icon name="chevron-right"/></button></div></div>{mobile?art:<div className="desktop-hero-art editorial-slide-art">{art}</div>}</>
        : <EditorialHero mobile={mobile} route={route}/>;
  if (count === 1) return current;
  return <>{current}<div ref={controls} className="commercial-hero-controls" role="group" aria-label="Banners comerciales">
    {Array.from({length:count},(_,i)=><button key={i} type="button" aria-label={'Banner '+(i+1)+' de '+count+(slideTitles[i]?': '+slideTitles[i]:'')} aria-current={i===activeIndex?'true':undefined} onClick={()=>setIndex(i)}><span className={'commercial-dot'+(i===activeIndex?' active':'')}/></button>)}
    <button type="button" className="commercial-play" aria-label={reduced?'Carrusel detenido por preferencia de movimiento':paused?'Reproducir banners':'Pausar banners'} aria-pressed={paused||reduced} disabled={reduced} onClick={()=>setPaused(v=>!v)}><svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="currentColor">{paused||reduced?<path d="M6 3.5 16 10 6 16.5Z"/>:<><rect x="5" y="4" width="3.5" height="12" rx="1"/><rect x="11.5" y="4" width="3.5" height="12" rx="1"/></>}</svg></button>
  </div></>;
}
export const commercialHeroStyles=`
.commercial-hero-controls{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);z-index:5;display:flex;align-items:center;gap:0;background:none;border:0;padding:0;color:#fff}
.commercial-hero-controls button{border:0;background:transparent;color:#fff;display:grid;place-items:center;width:44px;height:44px;padding:0;border-radius:50%;font-weight:750}
.commercial-hero-controls button:disabled{opacity:.55}.commercial-hero-controls button:focus-visible{outline:2px solid #65d8f4;outline-offset:-3px;background:#06173477}
.commercial-dot{width:8px;height:8px;border-radius:50%;background:#f4fbff;border:1px solid #0b2749;box-shadow:0 0 4px 1px #06173499}
.commercial-dot.active{background:#65e5ff;border-color:#087d9c;box-shadow:0 0 0 2px #06274677,0 0 8px 2px #65d8f4aa}
.commercial-play svg{filter:drop-shadow(0 0 2px #061734) drop-shadow(0 1px 2px #061734)}
.desktop-hero .editorial-slide-art{background:linear-gradient(125deg,#e8f3ff,#a6cdea)}.desktop-hero .editorial-slide-art .editorial-slide-image{object-fit:contain;padding:18px 36px 48px;mix-blend-mode:multiply}
.phone .mobile-hero .editorial-slide-image{object-fit:contain;background:#dcebf9;padding:8px 16px 38px}
.phone .commercial-hero-controls{bottom:8px;gap:0}.phone .commercial-hero-controls button{width:40px;height:44px}
@media(max-width:370px){.phone .commercial-hero-controls button{width:34px}}
.phone .mobile-hero{touch-action:pan-y pinch-zoom}
.phone .commercial-hero-controls{background:none;border:0;box-shadow:none;padding:0;bottom:5px;gap:0;color:#fff}
.phone .commercial-hero-controls button{width:44px;height:44px;background:none}
.phone .commercial-hero-controls button:hover{background:none}
.phone .commercial-hero-controls button:focus-visible{outline:2px solid #65d8f4;outline-offset:-3px;background:#06173477}
.phone .commercial-dot{width:8px;height:8px;background:#f4fbff;border:1px solid #0b2749;box-shadow:0 0 4px 1px #06173499}
.phone .commercial-dot.active{background:#65e5ff;border-color:#087d9c;box-shadow:0 0 0 2px #06274677,0 0 8px 2px #65d8f4aa}
.phone .commercial-play svg{filter:drop-shadow(0 0 2px #061734) drop-shadow(0 1px 2px #061734)}

/* Featured products share the same frame; the background and image treatment are slide-specific. */
.desktop-hero:has(.product-hero-art),.phone .mobile-hero:has(.product-hero-art[data-hero-theme="burgundy"]){
  background:radial-gradient(ellipse at 76% 66%,#58304b 0%,#2b182e 35%,transparent 69%),linear-gradient(120deg,#110e1a,#211125 63%,#140d19);color:#fff
}
.phone .mobile-hero:has(.product-hero-art)::before{display:none}
.product-hero-copy .product-hero-kicker{color:#f0b6ce;letter-spacing:.24em;font-weight:750;font-size:10px;line-height:1.2}
.desktop-hero .product-hero-copy h2,.phone .mobile-hero .product-hero-copy h2{color:#fff6fb;margin-top:6px}
.desktop-hero .product-hero-copy p,.phone .mobile-hero .product-hero-copy p{color:#ead7e3;margin-top:9px}
.product-hero-copy .product-hero-link{min-height:44px;background:#f8d9e8;color:#2d1425;border-color:#f8d9e8;text-decoration:none}
.product-hero-copy .product-hero-link:hover{background:#ffedf5;color:#2d1425;border-color:#ffedf5}
.product-hero-copy .product-hero-link:focus-visible{outline:2px solid #fff;outline-offset:3px}
.product-hero-art{position:relative;isolation:isolate;display:grid;place-items:center;min-width:0;min-height:0;overflow:hidden;padding:18px 18px 48px}
.product-hero-art[data-hero-theme="burgundy"]::before{content:"";position:absolute;z-index:-1;width:86%;height:64%;left:7%;top:13%;border:1px solid #f3a9ca45;border-radius:50%;transform:rotate(-23deg);box-shadow:0 0 34px #e294bf25,inset 0 0 48px #d988b428;background:radial-gradient(ellipse,#ef81ac41,transparent 70%)}
.product-hero-art::after{content:"";position:absolute;z-index:-1;bottom:14%;left:20%;width:60%;height:11%;border-radius:50%;background:#08050cbb;filter:blur(13px)}
.product-hero-art[data-hero-theme="burgundy"] img{display:block;width:auto;height:100%;max-width:100%;max-height:278px;object-fit:contain;filter:drop-shadow(0 14px 19px #09040e88)}
.phone .mobile-hero .product-hero-copy{padding:19px 19px 2px}
.phone .mobile-hero .product-hero-art{height:clamp(220px,61vw,308px);padding:10px 12px 42px}
.phone .mobile-hero .product-hero-art::before{top:7%;height:67%}
.phone .mobile-hero .product-hero-art[data-hero-theme="burgundy"] img{max-height:100%}

.desktop-hero:has(.product-hero-art[data-hero-theme="samsung"]),.phone .mobile-hero:has(.product-hero-art[data-hero-theme="samsung"]){
  background:radial-gradient(ellipse at 76% 52%,#125c8a 0%,#102d4c 44%,transparent 70%),linear-gradient(112deg,#081326,#0d233b);color:#fff
}
:has(> .product-hero-art[data-hero-theme="samsung"]) > .product-hero-copy .product-hero-kicker{color:#9de0ff}
:has(> .product-hero-art[data-hero-theme="samsung"]) > .product-hero-copy p{color:#d6e7fa}
:has(> .product-hero-art[data-hero-theme="samsung"]) > .product-hero-copy .product-hero-link{color:#0a2946;background:#daefff;border-color:#daefff}
:has(> .product-hero-art[data-hero-theme="samsung"]) > .product-hero-copy .product-hero-link:hover{background:#f1faff;border-color:#f1faff}
.product-hero-art[data-hero-theme="samsung"]::before{content:"";position:absolute;z-index:-1;inset:0;background:linear-gradient(146deg,transparent 36%,#49c4fc18 36.3%,#24b2f117 47%,transparent 64%),radial-gradient(ellipse at 50% 66%,#53cbff56,transparent 55%)}
.product-hero-art[data-hero-theme="samsung"]::after{bottom:12%;background:#020817d1}
.samsung-hero-screen{position:relative;width:min(100%,410px);aspect-ratio:1184/724;filter:drop-shadow(0 12px 16px #021220a8)}
.samsung-hero-screen img{position:absolute;left:-7.77%;top:-25.41%;width:115.54%;max-width:none;height:auto;display:block;clip-path:polygon(6.725% 16.819%,93.275% 16.819%,93.275% 78.793%,82.164% 78.793%,82.164% 80.439%,83.260% 82.267%,83.260% 82.998%,82.602% 82.998%,80.556% 80.713%,80.556% 79.616%,81.433% 78.793%,18.640% 78.793%,19.664% 79.707%,19.664% 80.530%,17.617% 82.998%,16.886% 82.998%,16.886% 82.267%,17.982% 80.347%,17.982% 78.793%,6.725% 78.793%)}
.phone .mobile-hero .samsung-hero-screen{width:min(90%,355px)}

/* Keep the original catalog artwork; the mask only hides the white backdrop. */
.desktop-hero:has(.product-hero-art[data-hero-theme="hisense"]),.phone .mobile-hero:has(.product-hero-art[data-hero-theme="hisense"]){
  background:radial-gradient(ellipse at 76% 54%,#177773 0%,#104341 39%,transparent 70%),linear-gradient(112deg,#071822,#102e39);color:#fff
}
:has(> .product-hero-art[data-hero-theme="hisense"]) > .product-hero-copy .product-hero-kicker{color:#a1f3db}
:has(> .product-hero-art[data-hero-theme="hisense"]) > .product-hero-copy p{color:#e1f4ee}
:has(> .product-hero-art[data-hero-theme="hisense"]) > .product-hero-copy .product-hero-link{color:#092e2c;background:#cbf5e9;border-color:#cbf5e9}
:has(> .product-hero-art[data-hero-theme="hisense"]) > .product-hero-copy .product-hero-link:hover{background:#e8fff7;border-color:#e8fff7}
.product-hero-art[data-hero-theme="hisense"]::before{content:"";position:absolute;z-index:-1;inset:0;background:radial-gradient(ellipse at 58% 31%,#adfff437,transparent 52%)}
.product-hero-art[data-hero-theme="hisense"]::after{bottom:10%;width:62%;left:19%;height:42%;border-radius:45%;transform:rotate(-12deg);filter:none;background:repeating-radial-gradient(ellipse at 54% -60%,transparent 0 14px,#8bf7e72c 15px,#8bf7e716 16px,transparent 18px 23px);mask-image:radial-gradient(ellipse at center,#000 15%,transparent 73%)}
.hisense-hero-unit{position:relative;width:min(100%,490px);aspect-ratio:969/286;transform:translateY(-7px);filter:drop-shadow(0 17px 17px #0310139c)}
.hisense-hero-unit img{position:absolute;left:-1.55%;top:-124.47%;width:103.2%;max-width:none;height:auto;display:block;clip-path:polygon(2.4% 35.8%,29% 35.6%,75% 35.7%,97.6% 35.9%,98.4% 39%,98.4% 50%,98.3% 57.5%,97.5% 62.2%,96% 63.5%,91% 64%,64% 64.2%,33% 64.2%,7% 64%,3.9% 63.6%,2.6% 62.7%,1.8% 60.5%,1.5% 54%,1.5% 48.5%,1.8% 41%,2.1% 36.9%)}
.phone .mobile-hero .hisense-hero-unit{width:min(90%,373px)}

/* An always-visible path to useful filters, independent of the hero rotation. */
.home-shop-shortcuts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;padding:16px clamp(20px,2.2vw,44px)}
.home-shop-shortcuts a{display:flex;align-items:center;gap:12px;min-width:0;padding:12px 14px;border:1px solid #d5e6f3;border-radius:14px;background:#f2f9ff;color:#0a2a4d;text-decoration:none}
.home-shop-shortcuts a:hover{background:#eaf6ff;border-color:#8dbbde}
.home-shop-shortcuts a:focus-visible,.home-featured-filters button:focus-visible,.footer-whatsapp:focus-visible{outline:2px solid #087aaa;outline-offset:2px}
.home-shop-shortcuts .shortcut-icon{display:grid;place-items:center;flex:0 0 34px;width:34px;height:34px;border-radius:9px;color:#075f93;background:#dff0ff}
.home-shop-shortcuts .shortcut-icon .icon{height:19px;width:19px;flex:none}
.home-shop-shortcuts .shortcut-copy{display:flex;flex:1;min-width:0;flex-direction:column;gap:4px}
.home-shop-shortcuts strong{font-size:14px;line-height:1.2}
.home-shop-shortcuts small{font-size:11px;color:#42647d;line-height:1.35}
.home-shop-shortcuts a>.icon{flex:none;color:#0b6c9e}
.phone .home-shop-shortcuts{gap:6px;padding:4px 14px 14px}
.phone .home-shop-shortcuts a{min-height:72px;padding:8px 4px;gap:5px;text-align:center;flex-direction:column;justify-content:center}
.phone .home-shop-shortcuts .shortcut-icon{flex:0 0 23px;width:23px;height:23px;border-radius:6px}
.phone .home-shop-shortcuts .shortcut-icon .icon{width:15px;height:15px}
.phone .home-shop-shortcuts .shortcut-copy{flex:0 0 auto}
.phone .home-shop-shortcuts strong{font-size:clamp(10px,2.8vw,13px)}
.phone .home-shop-shortcuts small,.phone .home-shop-shortcuts a>.icon{display:none}
.home-featured-filters{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:5px 0 12px}
.home-featured-filters button{min-height:36px;padding:4px 12px;border:1px solid #d4e6f5;border-radius:999px;background:#f7fbff;color:#16476d;font-size:12px;font-weight:650}
.home-featured-filters button[aria-pressed=true]{border-color:#17689c;background:#e3f4ff;color:#0b426e}
.phone .home-featured-filters{margin:5px 14px 10px;gap:5px}
.phone .home-featured-filters button{min-height:44px;font-size:11px;padding:4px 9px}
.home-cart-announcement:empty{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.home-cart-announcement:not(:empty){position:fixed;z-index:30;inset:auto 22px 22px auto;max-width:min(380px,calc(100vw - 44px));padding:11px 15px;border:1px solid #bde7f6;border-radius:12px;background:#09274a;color:white;font-size:13px;box-shadow:0 6px 20px #081b3d33;pointer-events:none}
.phone .home-cart-announcement:not(:empty){right:14px;bottom:calc(85px + env(safe-area-inset-bottom,0px));max-width:calc(100vw - 28px)}
.footer-social .footer-whatsapp{display:inline-flex;align-items:center;min-height:44px;padding:7px 0;color:#b5f3ee;font-size:12px;font-weight:700;text-underline-offset:3px}
.footer-social .footer-whatsapp:focus-visible{outline-color:#b5f3ee}
.shipping-banner .shipping-fleet{object-fit:contain;align-self:center;height:auto;width:100%;max-width:none}

`;

export function resolveHomeHeroes(catalog: readonly Product[], campaigns: React.ContextType<typeof CampaignContext>) {
  const productHeroes = [burgundyHero, samsungHero, hisenseHero].map((data) => {
    const variant = catalog.find((p) => p.id === data.variant && p.available);
    const href = variant ? productPath(variant, catalog) : null;
    return href ? ({ data, href, slug: variant?.slug } as LinkedHero) : null;
  }).filter((slide): slide is LinkedHero => slide !== null);
  const managed: LiveBanner[] = (campaigns?.banners ?? []).flatMap((banner) => {
    if (banner.slot !== 'Principal' || (banner.target && !campaigns?.variant(banner.target))) return [];
    const themed = [burgundyHero, samsungHero, hisenseHero].find((item) => item.variant === banner.id);
    if (!themed || banner.asset || !banner.target) return [banner];
    const preset = productHeroes.find((item) => item.data === themed);
    if (preset?.slug === banner.target) return [{ ...banner, preset }];
    // A themed slide remains tied to the exact variant while its destination is unchanged.
    const source = catalog.find((item) => item.id === themed.variant);
    return source?.slug === banner.target ? [] : [banner];
  });
  return { managed, productHeroes: campaigns?.managedPrincipal ? [] : productHeroes };
}
interface HomeProps {
  active: boolean;
  tree: ShellNode[];
  products: HomeProduct[];
  catalog: Product[];
  root: ShadowRoot;
  mode: Mode;
  session: SessionSnapshot;
  onRoute: (route: Route, value?: string) => void;
  onAdd: (id: string) => string;
}
export function NativeHome({ active, tree, products, catalog, root, mode, session, onRoute, onAdd }: HomeProps) {
  const [term, setTerm] = React.useState('');
  const mobileSearch = useMobileHeaderSearch(root, mode === 'iphone');
  const suggestions = useProductSearchSuggestions(
    catalog, term, (id) => route('detail', id),
    () => route('search', term), () => mobileSearch.close(true),
  );
  const [expanded, setExpanded] = React.useState(false);
  const campaigns = React.useContext(CampaignContext);
  const { managed, productHeroes } = resolveHomeHeroes(catalog, campaigns);
  const [featuredCategory, setFeaturedCategory] = React.useState('Todos');
  const [cartAnnouncement, setCartAnnouncement] = React.useState<{text: string} | null>(null);
  React.useEffect(() => {
    if (!cartAnnouncement) return;
    const timer = window.setTimeout(() => setCartAnnouncement(null), 3400);
    return () => window.clearTimeout(timer);
  }, [cartAnnouncement]);
  const featured = homeItems(products, term, catalog);
  const featuredCategories = Array.from(new Set(featured.map((item) => item.cat).filter(Boolean)));
  const effectiveFeaturedCategory = featuredCategories.includes(featuredCategory) ? featuredCategory : 'Todos';
  const featuredMatches = featured.filter((item) => effectiveFeaturedCategory === 'Todos' || item.cat === effectiveFeaturedCategory);
  const cards = categoryCards(catalog);
  const categories = cards.map(c => c.name);
  const brands = featuredBrands(catalog);
  const route = (r: Route, value?: string) => {
    setExpanded(false);
    if (r !== 'favorite') mobileSearch.close();
    onRoute(r, value);
  };
  const dispatch: NativeDispatch = (a) => {
    if (a.type === 'card-add') { setCartAnnouncement({text: onAdd(a.id)}); return; }
    if (a.type === 'favorite' || a.type === 'product')
      route(a.type === 'favorite' ? 'favorite' : 'detail', a.id);
  };
  const live = (item: Campaign) => !item.target || Boolean(campaigns?.variant(item.target));
  const open = (item: Campaign) => {
    const variant = item.target && campaigns?.variant(item.target);
    if (variant) route('detail', variant);
    else route('category', 'Todos');
  };
  function render(n: ShellNode, i: number): React.ReactNode {
    if (typeof n === 'string') return n;
    const p = n.props,
      id = p.id,
      cls = p.className;
    const props: Record<string, unknown> = { ...p, key: i };
    let children: React.ReactNode[] = n.children.map(render);
    if (id === 'stage')
      props.className = 'stage ' + (mode === 'desktop' ? 'only-desktop' : 'only-phone');
    if (cls === 'mob-searchwrap') props.hidden = !mobileSearch.open;
    if ('data-mobile-search-toggle' in p) {
      props['aria-expanded'] = mobileSearch.open;
      props['aria-label'] = mobileSearch.open ? 'Cerrar búsqueda' : 'Buscar productos';
      props.onClick = mobileSearch.toggle;
    }
    if ('data-mobile-search-submit' in p) props.onClick = () => route('search', term);
    if (cls === 'search') {
      const mobileField = n.children.some((child) => typeof child !== 'string' && child.props['data-search'] === 'iphone');
      children.push(suggestions.list(mobileField ? 'iphone' : 'desktop'));
    }
    if ('data-search' in p) {
      const mode = p['data-search'] === 'iphone' ? 'iphone' : 'desktop';
      Object.assign(props, suggestions.input(mode));
      props.value = term;
      props.onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setTerm(e.currentTarget.value);
        suggestions.reopen(mode);
      };
    }
    const dest = homeRoute(p);
    if (dest) props.onClick = () => route(dest.route, dest.value);
    if (p['data-scroll'] === 'top' || p['data-mobiletab'] === 'inicio')
      props.onClick = (e: React.MouseEvent) => {
        e.preventDefault();
        const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
        if (mode === 'iphone') window.scrollTo({ top: 0, behavior });
        else root.querySelector('.home-viewport')?.scrollTo({ top: 0, behavior });
      };
    if (id === 'categoryToggle') {
      props['aria-expanded'] = expanded;
      props.onClick = () => setExpanded((v) => !v);
    }
    if (id === 'submenu') {
      props.className = 'submenu' + (expanded ? ' visible' : '');
      children = ['Todos', ...categories].map((c) => (
        <button key={c} onClick={() => route('category', c)}>
          {c}
          <Icon name="chevron-right" />
        </button>
      ));
    }
    if (cls === 'editorial-utility') return <UtilityBar key={i} />;
    if (cls === 'editorial-promo-slot') return <EditorialPromos key={i} catalog={catalog} />;
    if (cls === 'mobile-category') return <div className="mobile-category" onFocus={revealRailFocus} key={i}>{cards.map(c=><button type="button" key={c.name} onClick={()=>route('category',c.name)}><span className="cat-icon"><img src={catalogImage(c.image, 192)} alt="" loading="lazy" decoding="async" /></span>{c.label}</button>)}</div>;
    if (cls === 'desktop-nav') {
      props.onFocus = revealRailFocus;
      children.push(
        ...categories.map((c) => (
          <button key={c} onClick={() => route('category', c)}>
            {c}
            <Icon name="chevron-right" />
          </button>
        )),
      );
    }
    if ('data-count' in p) children = [String(session.count)];
    if (id === 'desktopHero' || id === 'mobileHero') {
      // The inactive home portal stays mounted while the shopper browses.
      if (!active || (id === 'mobileHero') !== (mode === 'iphone')) return null;
      children = campaigns
        ? [<RotatingHero key="hero" catalog={catalog} managed={managed} productHeroes={productHeroes} mobile={id === 'mobileHero'} open={open} route={route} />]
        : [<div key="browse" className={id === 'mobileHero' ? 'mobile-hero-copy' : 'desktop-hero-copy'}>
            <h2>Tecnología y hogar, a tu alcance.</h2>
            <div className="hero-actions"><a className="actionprimary product-hero-link" href="/catalogo">Ver catálogo <Icon name="chevron-right" /></a></div>
          </div>];
    }
    if ((id === 'desktopProducts' || id === 'mobileProducts') && featuredCategories.length >= 2 && featured.length >= 4) {
      children.splice(1, 0, <div key="featured-filters" className="home-featured-filters" role="group" aria-label="Filtrar productos destacados">
        {['Todos', ...featuredCategories].map((category) => (
          <button key={category} type="button" aria-pressed={category === effectiveFeaturedCategory}
            onClick={() => setFeaturedCategory(category)}>{category}</button>
        ))}
      </div>);
    }
    if (id === 'desktopProducts' || id === 'mobileProducts') {
      if ((id === 'mobileProducts') === (mode === 'iphone')) children.push(
        <div key="cart-announcement" className="home-cart-announcement" role="status" aria-atomic="true">{cartAnnouncement?.text}</div>,
      );
    }
    if (id === 'desktopGrid' || id === 'mobileGrid')
      children = [
        <NativeEvents.Provider key="cards" value={dispatch}>
          {products.length ? (
            <HomeCards
              items={featuredMatches}
              favorites={session.favorites}
              mobile={id === 'mobileGrid'}
            />
          ) : (
            <p className="catalog-empty">
              {catalog.length
                ? 'Aún no hay productos destacados.'
                : 'Aún no hay productos publicados.'}
            </p>
          )}
        </NativeEvents.Provider>,
      ];
    if (cls === 'home-extra') {
      const strips = [
        ...(campaigns?.banners.filter((b) => b.slot === 'Franja superior') ?? []),
        ...(campaigns?.promos ?? []),
      ].filter(live);
      children = [<EditorialDelivery key="delivery" route={route} />, ...strips.map((item) => (
        <ManagedStrip key={item.id} campaign={item} open={() => open(item)} />
      ))];
      if (brands.length)
        children.push(
          <BrandCarousel
            key={brands.join('|')}
            names={brands}
            onBrand={(name) => route('brand', name)}
          />,
        );
    }
    if (cls === 'store-footer') children = [<EditorialFooter key="footer" route={route} mobile={mode === 'iphone'} />];
    return React.createElement(n.tag, props, ...children);
  }
  return <><style>{commercialHeroStyles}{productSearchStyles}</style>{tree.map(render)}</>;
}
