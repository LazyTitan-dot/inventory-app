import type { ReactNode } from 'react';
import { categoryCards } from '../data/editorial';
import { catalogImage } from '../integration/catalog-image';
import { revealRailFocus } from '../integration/catalog-focus';
import type { Product } from '../data/contracts';
import type { Route } from '../integration/controller';
import { productPath } from '../integration/product-links';
import { Icon } from './NativeCatalog';
import { UtilityBar, EditorialPromos } from './HomeEditorial';
import { commercialHeroStyles, resolveHomeHeroes, RotatingHero } from './NativeHome';
import type { CampaignContext } from '../data/commercial/campaigns';
import type { ContextType } from 'react';

type Props = {
  catalog?: boolean;
  product?: boolean;
  products?: Product[];
  campaigns?: ContextType<typeof CampaignContext>;
  error?: boolean;
  retry?: () => void;
};

const categoryHref = (category = 'Todos') => category === 'Todos' ? '/catalogo' : '/catalogo?categoria=' + encodeURIComponent(category);
function Bones({ variant, count }: { variant: string; count: number }) {
  return <div className={'opening-bones ' + variant} aria-hidden="true">
    {Array.from({ length: count }, (_, i) => <div key={i} className="opening-bone"><i /><span /><span /><span /></div>)}
  </div>;
}

// Same symbol artwork as the approved homepage. The opening view renders
// before the main homepage's (shadow-scoped) symbol sheet is mounted.
function OpeningSymbols() {
  return <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
    <symbol id="search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="m16 16 5 5" /></symbol>
    <symbol id="pin" viewBox="0 0 24 24"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></symbol>
    <symbol id="truck" viewBox="0 0 24 24"><path d="M2 6h12v11H2zm12 4h4l4 4v3h-8" /><circle cx="6" cy="18" r="2" /><circle cx="18" cy="18" r="2" /></symbol>
    <symbol id="card" viewBox="0 0 24 24"><rect x="2.5" y="5" width="19" height="14" rx="2" /><path d="M3 10h18" /></symbol>
    <symbol id="chevron-right" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6" /></symbol>
    <symbol id="phone" viewBox="0 0 24 24"><rect x="6" y="2" width="12" height="20" rx="2" /><path d="M10 18h4" /></symbol>
    <symbol id="tv" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="14" rx="1" /><path d="M8 21h8M12 18v3" /></symbol>
    <symbol id="air" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="10" rx="2" /><path d="M5 13h14M8 18v2m8-2v2" /></symbol>
  </svg>;
}

export function StorefrontOpening({ catalog, product, products, campaigns, error, retry }: Props) {
  const home = !catalog && !product;
  const categories = categoryCards(products ?? []);
  const navigate = (kind: Route, value?: string) => {
    if (kind === 'category') window.location.assign(categoryHref(value));
  };
  let hero: ReactNode;
  if (products && campaigns) {
    const { managed, productHeroes } = resolveHomeHeroes(products, campaigns);
    const open = (campaign: { target: string | null }) => {
      const variant = campaign.target && campaigns.variant(campaign.target);
      const item = products.find((candidate) => candidate.id === variant);
      window.location.assign((item && productPath(item, products)) || '/catalogo');
    };
    hero = <>
      <section className="opening-real-desktop desktop-hero">
        <RotatingHero catalog={products} mobile={false} managed={managed} productHeroes={productHeroes} open={open} route={navigate} />
      </section>
      <section className="opening-real-mobile phone"><div className="mobile-hero">
        <RotatingHero catalog={products} mobile managed={managed} productHeroes={productHeroes} open={open} route={navigate} />
      </div></section>
    </>;
  } else {
    hero = <div className="opening-hero" aria-hidden="true">
      <span className="opening-hero-lines"><i /><i /><i /></span>
      <span className="opening-hero-dots"><i /><i /><i /></span>
    </div>;
  }

  return <main className="store-opening" data-store-opening="" aria-label="S-Mart Living">
    <OpeningSymbols />
    <style>{commercialHeroStyles}</style>
    <div className="opening-utility"><UtilityBar /></div>
    <header className="opening-header">
      <a className="opening-logo" href="/" aria-label="S-Mart Living, inicio">
        <img src="/brand/official-v1-header-transparent.png" width={1536} height={512} alt="S-Mart Living" fetchPriority="high" />
      </a>
      <form className="opening-search" action="/catalogo" role="search">
        <Icon name="search" />
        <input name="q" type="search" aria-label="Buscar productos" placeholder="Buscar productos" maxLength={120} />
      </form>
      <a className="opening-browse" href="/catalogo" aria-label="Ver catálogo"><Icon name="search" /><span>Ver catálogo</span></a>
    </header>
    <nav className="opening-desktop-nav" aria-label="Categorías principales" onFocus={revealRailFocus}>
      <a href="/catalogo">Todas las categorías</a>
      {categories.map((c) => <a href={categoryHref(c.name)} key={c.name}>{c.label}</a>)}
    </nav>
    {home && !error && hero}
    {home && <>
      <nav className="opening-mobile-nav" aria-label="Categorías principales" onFocus={revealRailFocus}>
        {!categories.length && <a href="/catalogo"><span><Icon name="search" /></span>Catálogo</a>}
        {categories.map((c) => <a href={categoryHref(c.name)} key={c.name}>
          <span><img src={catalogImage(c.image, 192)} loading="lazy" decoding="async" width={60} height={55} alt="" /></span>{c.label}
        </a>)}
      </nav>
      <div className="opening-shortcuts phone"><EditorialPromos catalog={products ?? []} /></div>
    </>}
    {error ? <section className="opening-error" role="alert">
      <h1>No pudimos conectar con el catálogo</h1>
      <p>Intenta de nuevo para ver los productos actualizados.</p>
      <button type="button" onClick={retry}>Reintentar</button>
    </section> : <section className="opening-products" aria-busy="true">
      {home && <h2>Productos destacados</h2>}
      <Bones variant={product ? 'opening-detail' : home ? 'opening-featured' : 'opening-list'} count={product ? 2 : 4} />
    </section>}
  </main>;
}
