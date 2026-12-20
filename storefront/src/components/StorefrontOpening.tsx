import { useEffect, useState, type ContextType } from 'react';
import { ChevronRight, LayoutGrid, Menu, Search, Truck } from 'lucide-react';
import type { Product } from '../data/contracts';
import type { CampaignContext } from '../data/commercial/campaigns';
import { resolveHomeHeroes, RotatingHero } from './HomeCampaigns';
import { HomeCategories } from './HomeEditorial';
import { campaignStyles } from './homeStyles';

type Props = {
  children?: React.ReactNode;
  catalog?: boolean;
  product?: boolean;
  products?: Product[];
  campaigns?: ContextType<typeof CampaignContext>;
  error?: boolean;
  retry?: () => void;
};

function Bones({ variant, count }: { variant: string; count: number }) {
  return <div className={'opening-bones ' + variant} aria-hidden="true">
    {Array.from({ length: count }, (_, i) => <div key={i} className="opening-bone"><i /><span /><span /><span /></div>)}
  </div>;
}

export function StorefrontOpening({ catalog, product, products, campaigns, error, retry, children }: Props) {
  const home = !catalog && !product;
  const [mobile, setMobile] = useState<boolean>();
  useEffect(() => {
    const media = window.matchMedia('(max-width: 830px)');
    const sync = () => setMobile(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  return <main className="store-opening" data-store-opening="" aria-label="S-Mart Living">
    {home && <style>{campaignStyles}</style>}
    <header className="opening-header">
      <div className="opening-wrap">
        <a className="opening-menu" href="/catalogo" aria-label="Ver catálogo"><Menu size={23} /></a>
        <a className="opening-logo" href="/" aria-label="S-Mart Living, inicio">
          <img src="/brand/official-v1-header-transparent.png" width={768} height={340} alt="S-Mart Living" fetchPriority="high" />
        </a>
        {mobile == null
          ? <a className="opening-search" href="/catalogo"><Search size={20} /> Buscar productos o marcas</a>
          : <form className="opening-search" role="search" onSubmit={e => {
            e.preventDefault();
            const q = String(new FormData(e.currentTarget).get('q') ?? '').trim();
            window.location.assign(q ? '/catalogo?q=' + encodeURIComponent(q) : '/catalogo');
          }}>
          <button type="submit" aria-label="Buscar"><Search size={20} /></button>
          <input name="q" type="search" aria-label="Buscar productos" placeholder="Buscar productos o marcas" maxLength={90} />
          <button type="submit">Buscar</button>
        </form>}
        <a href="/catalogo" className="opening-browse"><LayoutGrid size={19} /> Catálogo</a>
      </div>
    </header>
    <div className="opening-info">
      <div className="opening-wrap">
        <a href="/catalogo"><Menu size={19} /> Categorías <ChevronRight size={16} /></a>
        <span><Truck size={19} /> Entrega gratis en Santo Domingo</span>
      </div>
    </div>
    <div className="opening-wrap">
      {home && !error && <>
        {products && campaigns
          ? <RotatingHero catalog={products} mobile={!!mobile} slides={resolveHomeHeroes(products, campaigns)} />
          : <div className="campaigns opening-hero" aria-hidden="true"><i className="hero-stage"><b /><b /><b /></i><i /><i /></div>}
      </>}
      {home && <HomeCategories catalog={products ?? []} mobile={!!mobile} />}
      {error ? <section className="opening-error" role="alert">
        <h1>No pudimos conectar con el catálogo</h1>
        <p>Intenta de nuevo para ver los productos actualizados.</p>
        <button type="button" onClick={retry}>Reintentar</button>
      </section> : children ?? <section className="opening-products" aria-busy="true">
        {home && <div className="section-head"><h2>Destacados</h2>
          <a className="home-link" href="/catalogo">Ver catálogo <ChevronRight size={17} /></a>
        </div>}
        <Bones variant={product ? 'opening-detail' : home ? 'opening-featured' : 'opening-list'} count={product ? 2 : home ? 5 : 4} />
      </section>}
    </div>
  </main>;
}
