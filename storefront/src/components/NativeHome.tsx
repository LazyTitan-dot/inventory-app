import * as React from 'react';
import { ChevronRight, ChevronDown, SlidersHorizontal } from 'lucide-react';
import { HomeCards, type HomeProduct } from './NativeCatalog';
import { NativeEvents } from './NativeEvents';
import { StoreHeader, StoreDock } from './StoreNavigation';
import { featuredBrands } from '../data/editorial';
import { HomeCategories, EditorialPromos, EditorialDelivery, EditorialFooter } from './HomeEditorial';
import { EditorialCampaigns, navigateHomeLink, resolveHomeHeroes, RotatingHero } from './HomeCampaigns';
import { ManagedStrip } from './ManagedCampaign';
import { CampaignContext, type Campaign } from '../data/commercial/campaigns';
import type { Product } from '../data/contracts';
import type { Mode, Route, SessionSnapshot } from '../integration/controller';
import { homeItems } from '../integration/home-model';
import type { NativeDispatch } from '../integration/shop-actions';
import { homeStyles, campaignStyles } from './homeStyles';

// Only published brands with local artwork get a logo. Other catalog names remain text.
const brandLogos = new Map<string, [file: string, width: number]>([
  ['samsung', ['samsung.svg', 116]],
  ['lg', ['lg.svg', 71]],
  ['hisense', ['hisense.png', 102]],
  ['frigidaire', ['frigidaire.svg', 119]],
  ['apple', ['apple.svg', 29]],
  ['casio', ['casio.svg', 87]],
  ['midea', ['midea.png', 77]],
  ['bosch', ['bosch.svg', 104]],
  ['cuisinart', ['cuisinart.svg', 109]],
]);

function BrandMark({ name }: { name: string }) {
  const [failed, setFailed] = React.useState(false);
  const logo = brandLogos.get(name.toLowerCase());
  if (!logo || failed) return name;
  const [file, width] = logo;
  return <span className="brand-mark">
    <img src={'/brand/catalog/' + file} width={width} alt="" loading="lazy" decoding="async"
      draggable={false} onError={() => setFailed(true)} />
  </span>;
}

interface HomeProps {
  active: boolean;
  products: HomeProduct[];
  catalog: Product[];
  root: ShadowRoot;
  mode: Mode;
  session: SessionSnapshot;
  onRoute: (route: Route, value?: string) => void;
  onAdd: (id: string) => string;
}

export function NativeHome({ active, products, catalog, root, mode, session, onRoute, onAdd }: HomeProps) {
  const [term, setTerm] = React.useState('');
  const [featuredCategory, setFeaturedCategory] = React.useState('Todos');
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const [more, setMore] = React.useState(false);
  const [cartAnnouncement, setCartAnnouncement] = React.useState<{text: string} | null>(null);
  React.useEffect(() => {
    if (!cartAnnouncement) return;
    const timer = window.setTimeout(() => setCartAnnouncement(null), 3400);
    return () => window.clearTimeout(timer);
  }, [cartAnnouncement]);

  const campaigns = React.useContext(CampaignContext);
  const slides = resolveHomeHeroes(catalog, campaigns);
  const mobile = mode === 'iphone';
  const featured = homeItems(products, term, catalog);
  const categories = [...new Set(featured.map(item => item.cat).filter(Boolean))];
  const selected = categories.includes(featuredCategory) ? featuredCategory : 'Todos';
  const matches = featured.filter(item => selected === 'Todos' || item.cat === selected);
  const brands = featuredBrands(catalog);
  const strips = [
    ...(campaigns?.banners.filter(b => b.slot === 'Franja superior') ?? []),
    ...(campaigns?.promos ?? []),
  ].filter(item => !item.target || campaigns?.variant(item.target));

  const route = (kind: Route, value?: string) => {
    if (kind === 'home') {
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      if (mobile) window.scrollTo({ top: 0, behavior });
      else root.querySelector('.home-viewport')?.scrollTo({ top: 0, behavior });
      return;
    }
    onRoute(kind, value);
  };
  const dispatch: NativeDispatch = a => {
    if (a.type === 'card-add') setCartAnnouncement({ text: onAdd(a.id) });
    else if (a.type === 'favorite' || a.type === 'product')
      route(a.type === 'favorite' ? 'favorite' : 'detail', a.id);
  };
  const open = (item: Campaign) => {
    const variant = item.target && campaigns?.variant(item.target);
    if (variant) route('detail', variant);
    else route('category', 'Todos');
  };

  return <div id="stage" className="astra-home">
    <style>{campaignStyles}{homeStyles}</style>
    <StoreHeader mode={mode} products={catalog} count={session.count} saved={!!session.favorites.length} route={route} query={term} onQuery={setTerm} />
    <div className="astra-wrap">
      <h1 className="visually-hidden">S-Mart Living · Tecnología y electrodomésticos</h1>
      {active && <RotatingHero mobile={mobile} slides={slides} catalog={catalog} route={route} />}
      <HomeCategories catalog={catalog} mobile={mobile} route={route}
        menu={() => root.querySelector<HTMLButtonElement>('[data-menu-trigger]')?.click()} />
      <section className="shelf" id={mobile ? 'mobileProducts' : 'desktopProducts'}>
        <div className="section-head">
          <h2>Destacados</h2>
          {categories.length >= 2 && featured.length >= 4 &&
            <button className="shelf-filter" type="button" aria-label="Filtrar productos destacados" aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen(v => !v)}>
              <SlidersHorizontal size={17} />
              {selected !== 'Todos' && <span>{selected}</span>}
            </button>}
          <a className="home-link" href="/catalogo" onClick={e => navigateHomeLink(e, route, 'category', 'Todos')}>
            Ver catálogo <ChevronRight size={17} />
          </a>
        </div>
        {filtersOpen && <div className="home-featured-filters" role="group" aria-label="Filtrar productos destacados">
          {['Todos', ...categories].map(category =>
            <button key={category} type="button" aria-pressed={category === selected}
              onClick={() => setFeaturedCategory(category)}>{category}</button>)}
        </div>}
        <div id={mobile ? 'mobileGrid' : 'desktopGrid'} className={more ? '' : 'featured-preview'}>
          <NativeEvents.Provider value={dispatch}>
            {matches.length ? <HomeCards items={matches} favorites={session.favorites} mobile={mobile} catalog={catalog} /> :
              <p className="catalog-empty">
                {products.length ? 'No hay destacados para esta búsqueda.' : catalog.length
                  ? 'Aún no hay productos destacados.' : 'Aún no hay productos publicados.'}
              </p>}
          </NativeEvents.Provider>
          {matches.length > 3 &&
            <button type="button" className="home-link featured-more" aria-expanded={more} onClick={() => setMore(v => !v)}>
              {more ? 'Ver menos' : 'Ver más destacados'} <ChevronDown size={17} />
            </button>}
        </div>
        <div className="home-cart-announcement" role="status" aria-atomic="true">{cartAnnouncement?.text}</div>
      </section>
      <EditorialCampaigns slides={slides} route={route} />
      {!!brands.length && <section className="brand-section">
        <div className="section-head"><h2>Compra por marca</h2></div>
        <div className="brands">
          {brands.map(name => <button key={name} type="button" data-brand-route={name} aria-label={'Explorar marca ' + name}
            onClick={() => route('brand', name)}><BrandMark name={name} /> <ChevronRight size={17} /></button>)}
        </div>
      </section>}
      <EditorialPromos catalog={catalog} />
      {strips.map(item => <ManagedStrip key={item.id} campaign={item} open={() => open(item)} />)}
      <EditorialDelivery route={route} />
    </div>
    <EditorialFooter route={route} mobile={mobile} />
    {mobile && <StoreDock active="home" count={session.count} route={route} />}
  </div>;
}
