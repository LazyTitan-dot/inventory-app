import * as React from 'react';
import { ChevronRight, Pause, Play } from 'lucide-react';
import type { CampaignContext, Campaign } from '../data/commercial/campaigns';
import type { Product } from '../data/contracts';
import { samsungSize } from '../data/samsung-u8000h';
import { productPath } from '../integration/product-links';
import type { Route } from '../integration/controller';
import { priceOf } from './NativeCatalog';
import { ScreenTV } from './ScreenTV';
import { DeferredImage } from './DeferredImage';

const pair = '/story-media/iphone-18-pro-max-burgundy/apple-burgundy-front-back.webp';
const room = '/story-media/hisense-ac122ce/ac122ce-habitacion.webp';
const camera = '/story-media/iphone-18-pro-max-burgundy/burgundy-camara.webp';
const wine = '/story-media/iphone-18-pro-max-burgundy/burgundy-en-estudio.webp';
const screen = '/story-media/samsung-u8000h/official-front.jpg';
const presets = [
  { id: 'ea906094-1f0a-43f8-9ca0-f1c9eedc68b9', theme: 'burgundy', title: 'iPhone 18 Pro Max', subtitle: '256 GB · Borgoña · Nuevo y sellado' },
  { id: '30ed7848-fd49-437f-b01b-ac5139270190', theme: 'samsung', title: 'Samsung U8000H', subtitle: 'Crystal UHD 4K · 50″, 55″ y 65″' },
  { id: 'f3397a54-0639-49d1-a554-3676744a5e8a', theme: 'hisense', title: 'Hisense AC122CE', subtitle: 'Aire acondicionado · 12,000 BTU' },
] as const;

const editorialSlides = [
  { title: 'Celulares para tu ritmo', subtitle: 'Rendimiento, cámara y conectividad.', category: 'Celulares', asset: '/editorial/promo-phone.png' },
  { title: 'Electrodomésticos para tu hogar', subtitle: 'Funcionalidad, diseño y eficiencia.', category: 'Neveras', asset: '/editorial/promo-fridge.png' },
  { title: 'Ambientes más frescos', subtitle: 'Aires acondicionados para tu comodidad.', category: 'Aires', asset: '/editorial/promo-air.png' },
];
type Preset = typeof presets[number];
type Slide = {
  title: string;
  subtitle?: string;
  href: string;
  asset?: string | null;
  product?: Product;
  category?: string;
  preset?: Preset;
};
type Navigate = (kind: Route, value?: string) => void;
type Feed = React.ContextType<typeof CampaignContext>;

export function resolveHomeHeroes(catalog: readonly Product[], campaigns: Feed): Slide[] {
  const browse = { title: 'Tecnología y hogar, a tu alcance.', href: '/catalogo', asset: '/editorial/hero.png' };
  if (!campaigns) return [browse];
  const slides: Slide[] = [];
  const add = (item: Campaign, preset?: Preset) => {
    // Editorial artwork may only advertise the exact in-stock variant the editor linked.
    const id = preset?.id ?? (item.target && campaigns.variant(item.target));
    const product = id ? catalog.find(p => p.id === id && p.available) : undefined;
    const href = product ? productPath(product, catalog) : '/catalogo';
    if (!href || (item.target && !product)) return;
    slides.push({ ...item, product, href, preset });
  };
  for (const item of campaigns.banners) {
    if (item.slot !== 'Principal') continue;
    const preset = presets.find(p => p.id === item.id);
    const exact = preset && item.target && catalog.some(p => p.id === preset.id && p.slug === item.target);
    add(item, exact && !item.asset ? preset : undefined);
  }
  if (!campaigns.managedPrincipal) {
    for (const preset of presets) {
      const product = catalog.find(p => p.id === preset.id && p.available);
      if (product?.slug && !slides.some(s => s.product?.id === preset.id))
        add({ ...preset, target: product.slug }, preset);
    }
  }
  if (slides.length) return slides;
  return [browse, ...editorialSlides
    .filter(s => catalog.some(p => p.cat === s.category))
    .map(s => ({ ...s, href: '/catalogo?categoria=' + encodeURIComponent(s.category) }))];
}

// Preserve direct links, opening in another tab and deep links before hydration.
export function navigateHomeLink(e: React.MouseEvent<HTMLAnchorElement>, route: Navigate | undefined, kind: Route, value?: string) {
  if (!route || e.button !== 0 || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  route(kind, value);
}

function Television() {
  return <span className="tv-front"><ScreenTV><img alt="" src={screen} /></ScreenTV></span>;
}

function SlideContent({ slide, catalog }: { slide: Slide; catalog: readonly Product[] }) {
  const { preset, product, asset, title, subtitle } = slide;
  const tv = preset?.theme === 'samsung';
  const apple = preset?.theme === 'burgundy';
  const air = preset?.theme === 'hisense';
  const builtInCopy = title === preset?.title && subtitle === preset?.subtitle;
  const sizes = tv && product?.productId
    ? catalog.filter(p => p.productId === product.productId && p.available && samsungSize(p.variantName))
      .sort((a, b) => a.price - b.price)
    : [];
  const spec = !builtInCopy ? subtitle : apple ? '256 GB · Borgoña'
    : air ? '12,000 BTU · Solo frío'
    : sizes.length ? sizes.map(p => samsungSize(p.variantName)).sort().join('″  ·  ') + '″' : subtitle;
  const label = tv && builtInCopy && sizes.length > 1 ? 'Ver tamaños' : product ? 'Ver producto' : 'Ver catálogo';
  return <span className="spot-content">
    {tv ? <><span className="shapes"><i /><i /><i /><i /></span><Television /></> :
      apple ? <span className="orb"><img src={pair} alt="" fetchPriority="high" /></span> :
      air ? <img alt="" className="room-cover" src={room} /> :
      <img alt="" className="campaign-cover" src={asset || '/editorial/hero.png'} />}
    <span className={'hero-copy' + (builtInCopy ? '' : ' custom-copy')}>
      {builtInCopy && <span className="eyebrow">{apple ? 'Apple' : title}</span>}
      <span className="hero-title">{!builtInCopy ? title : tv ? 'Smart TV 4K' : air ? <>Un respiro<br /><em>en casa.</em></> : title}</span>
      {spec && <span className="hero-spec">{spec}</span>}
      {product && <span className="hero-price">
        {sizes.length > 1 && <small>Desde</small>}{priceOf(sizes[0] ?? product)}
      </span>}
      <span className="light">{label} <ChevronRight size={17} /></span>
    </span>
  </span>;
}

function Secondary({ slide, route }: { slide: Slide; route?: Navigate }) {
  const { preset, product, category, title, href, asset } = slide;
  return <a className={'alt-hero ' + (preset?.theme ?? 'custom')} href={href}
    onClick={e => navigateHomeLink(e, route, product ? 'detail' : 'category', product?.id ?? category ?? 'Todos')}>
    {preset?.theme === 'samsung' ? <Television /> :
      <img alt="" src={preset?.theme === 'hisense' ? room : preset ? camera : asset || '/editorial/hero.png'} />}
    <span className="alt-copy">
      <strong>{preset?.theme === 'hisense' && title === preset.title && slide.subtitle === preset.subtitle
        ? <>Hisense<br />12,000 BTU</> : title}</strong>
      <small>{product ? 'Ver producto' : 'Ver catálogo'} <ChevronRight size={16} /></small>
    </span>
  </a>;
}

export function RotatingHero({ mobile, slides, catalog, route }: {
  mobile: boolean; slides: Slide[]; catalog: readonly Product[]; route?: Navigate;
}) {
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [reduced, setReduced] = React.useState(false);
  const section = React.useRef<HTMLElement>(null);
  const touch = React.useRef<{ x: number; y: number } | null>(null);
  const moved = React.useRef(false);
  const count = slides.length;
  const active = index % count;
  const slide = slides[active];
  const advance = (by: number) => setIndex(v => (v + count + by) % count);
  React.useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  React.useEffect(() => {
    if (paused || reduced || count <= 1) return;
    const timer = window.setInterval(() => {
      const el = section.current;
      if (!el || document.hidden || !el.getClientRects().length || touch.current) return;
      if (mobile ? el.querySelector(':focus-visible') : el.matches(':hover,:focus-within')) return;
      setIndex(v => (v + 1) % count);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, reduced, count, mobile, index]);

  return <section ref={section} aria-label="Campañas destacadas" className={'campaigns' + (count === 1 ? ' single' : '')}>
    <div className={'hero-stage hero-actions ' + (mobile ? 'mobile-hero' : 'desktop-hero')}
      id={route ? (mobile ? 'mobileHero' : 'desktopHero') : undefined}
      role="group" aria-roledescription="carrusel" aria-label="Productos destacados"
      onTouchStart={e => {
        moved.current = false;
        touch.current = e.touches.length === 1 && !(e.target as Element).closest('button')
          ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
      }}
      onTouchMove={e => { if (e.touches.length !== 1) touch.current = null; }}
      onTouchCancel={() => { touch.current = null; }}
      onTouchEnd={e => {
        const origin = touch.current;
        touch.current = null;
        if (!origin || e.touches.length || !e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - origin.x, dy = e.changedTouches[0].clientY - origin.y;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          moved.current = true;
          advance(dx < 0 ? 1 : -1);
        }
      }}
      onKeyDown={e => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        advance(e.key === 'ArrowRight' ? 1 : -1);
      }}>
      <a className={'spotlight ' + (slide.preset?.theme ?? 'custom')} href={slide.href}

        onClick={e => {
          if (e.detail && moved.current) { e.preventDefault(); moved.current = false; return; }
          navigateHomeLink(e, route, slide.product ? 'detail' : 'category', slide.product?.id ?? slide.category ?? 'Todos');
        }}>
        <SlideContent key={active} slide={slide} catalog={catalog} />
      </a>
      {count > 1 && <div className="hero-dots" role="group" aria-label="Banners comerciales">
        {slides.map((s, i) => <button key={i} type="button" aria-label={'Banner ' + (i + 1) + ' de ' + count + ': ' + s.title}
          aria-current={i === active ? 'true' : undefined} onClick={() => setIndex(i)}><span /></button>)}
        {!reduced && <button type="button" aria-label={paused ? 'Reproducir banners' : 'Pausar banners'}
          aria-pressed={paused} onClick={() => setPaused(v => !v)}>{paused ? <Play size={13} /> : <Pause size={13} />}</button>}
      </div>}
    </div>
    {!mobile && slides.filter((_, i) => i !== active).slice(0, 2).map((s, i) =>
      <Secondary key={i} slide={s} route={route} />)}
  </section>;
}

export function EditorialCampaigns({ slides, route }: { slides: Slide[]; route: Navigate }) {
  const tiles = ['hisense', 'burgundy'].flatMap(theme => slides.filter(s =>
    s.preset?.theme === theme && s.preset.title === s.title && s.preset.subtitle === s.subtitle));
  return tiles.length ? <section className="editorials" aria-label="Selección de hogar y tecnología">
    {tiles.map(({ preset, href }) => {
      const air = preset?.theme === 'hisense';
      return <a className={air ? 'ed-casa' : 'ed-wine'} key={href} href={href}
        onClick={e => navigateHomeLink(e, route, 'detail', preset?.id)}>
        <DeferredImage src={air ? room : wine} alt="" />
        <span>
          <small>{air ? 'Climatización' : 'Apple'}</small>
          <strong>{air ? <>Un respiro<br /><em>en casa.</em></> : <>iPhone 18<br />Pro Max</>}</strong>
          <b>{air ? 'Ver Hisense' : 'Ver producto'} <ChevronRight size={16} /></b>
        </span>
      </a>;
    })}
  </section> : null;
}
