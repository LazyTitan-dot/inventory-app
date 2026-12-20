import * as React from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Heart, House, LayoutGrid, Menu, Search, ShoppingCart, Truck, X } from 'lucide-react';
import type { Mode, Route } from '../integration/controller';
import type { Product } from '../data/contracts';
import { categoryCards } from '../data/editorial';
import { productMatchesSearch } from '../data/product-search';
import { recordStoreEvent } from '../integration/metrics';
import { CategoryIcon } from './HomeCategoryIcon';
import { useProductSearchSuggestions } from './ProductSearchSuggestions';

type Navigation = { route: (kind: Route, value?: string) => void; count: number };
type HeaderProps = Navigation & {
  mode: Mode;
  products: Product[];
  candidates?: Product[];
  query: string;
  onQuery: (value: string) => void;
  category?: string;
  back?: (button: HTMLElement) => void;
  compact?: boolean;
  saved?: boolean;
};

/** Native modal keeps keyboard focus inside and restores it to the opener. */
export function Drawer({ children, close, id, title, closeId }: {
  children: React.ReactNode; close: () => void; id: string; title: string; closeId?: string;
}) {
  const ref = React.useRef<HTMLDialogElement>(null);
  React.useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    document.documentElement.setAttribute('data-store-drawer', '');
    return () => {
      dialog.close();
      document.documentElement.removeAttribute('data-store-drawer');
    };
  }, []);
  React.useEffect(() => {
    window.addEventListener('popstate', close);
    return () => window.removeEventListener('popstate', close);
  }, [close]);
  return <dialog ref={ref} id={id} className="astra-drawer" aria-labelledby={id + '-title'}
    onCancel={e => { e.preventDefault(); close(); }}
    onClick={e => { if (e.currentTarget === e.target) close(); }}>
    <div className="drawer-top">
      <h2 id={id + '-title'}>{title}</h2>
      <button type="button" aria-label="Cerrar" id={closeId} onClick={close}><X size={21} /></button>
    </div>
    {children}
  </dialog>;
}

export function StoreHeader({ mode, products, candidates, query, onQuery, category, route, count, compact, back, saved }: HeaderProps) {
  const [panel, setPanel] = React.useState<'menu' | 'delivery' | null>(null);
  const [expanded, setExpanded] = React.useState(false);
  const input = React.useRef<HTMLInputElement>(null);
  const mobile = mode === 'iphone';
  const cards = React.useMemo(() => categoryCards(products), [products]);
  const close = () => setPanel(null);
  const leave = () => { input.current?.blur(); setExpanded(false); close(); };
  const go = (kind: Route, value?: string) => { leave(); route(kind, value); };
  const submit = () => {
    const term = query.trim();
    // Count submitted searches only. Catalog candidates already reflect the filters.
    if (term && !(candidates ?? products).some(product => productMatchesSearch(product, term))) {
      recordStoreEvent('zero_results');
    }
    go(category && !compact ? 'catalog-search' : 'search', term);
  };
  const suggestions = useProductSearchSuggestions(products, query, id => go('detail', id), submit, leave, candidates);
  React.useEffect(() => { if (expanded) input.current?.focus(); }, [expanded]);
  const search = !compact || expanded;
  const menu = <button type="button" className={mobile ? 'icon-btn mob-only' : undefined}
    onClick={() => setPanel('menu')} aria-haspopup="dialog" data-menu-trigger="" aria-label="Categorías">
    <Menu size={mobile ? 23 : 19} />{!mobile && <>Categorías <ChevronDown size={15}/></>}
  </button>;
  return <>
    <header className="mast">
      <div className="astra-wrap">
        <div className="mast-bar">
          {mobile && (back ? <button className="icon-btn mob-only" aria-label="Volver" data-pdp-back=""
            onClick={e => back(e.currentTarget)}><ChevronLeft size={26}/></button> : menu)}
          <button aria-label="S-Mart Living · Inicio" onClick={() => go('home')} className="logo-link">
            <img className="logo" src="/brand/official-v1-header-transparent.png" alt="S-Mart Living" />
          </button>
          <div className={'headsearch' + (search ? ' expanded' : '')}>
            <form role="search" className="searchbar" onSubmit={e => { e.preventDefault(); submit(); }}>
              <button className="search-glass" type="submit" aria-label="Buscar"><Search size={20} /></button>
              <input ref={input} type="text" inputMode="search" enterKeyHint="search" autoComplete="off"
                placeholder="Buscar productos o marcas" data-search={mode} maxLength={90}
                {...suggestions.input(mode)} aria-autocomplete="list" value={query}
                onChange={e => { onQuery(e.currentTarget.value); suggestions.reopen(mode); }}/>
              {(query || expanded) && <button type="button" className="icon-btn" data-clear-search=""
                aria-label={query ? 'Limpiar búsqueda' : 'Cerrar búsqueda'}
                onMouseDown={e => e.preventDefault()}
                onClick={() => {
                  if (!query) return leave();
                  onQuery(''); input.current?.focus(); suggestions.reopen(mode);
                }}><X size={19}/></button>}
              <button type="submit" className="search-submit">Buscar</button>
              {suggestions.list(mode)}
            </form>
          </div>
          <div className="mast-actions">
            {mobile && !search && <button className="icon-btn mob-only" data-mobile-search-toggle="" aria-label="Abrir buscador"
              onClick={() => setExpanded(true)}><Search size={21}/></button>}
            <button aria-label="Favoritos" data-dialog="favoritos" className="head-fav" onClick={() => go('favoritos')}>
              <Heart size={22} fill={saved ? 'var(--sky)' : 'none'} color={saved ? 'var(--sky)' : 'currentColor'} /><span>Favoritos</span>
            </button>
            <button aria-label={'Carrito, ' + count + (count === 1 ? ' artículo' : ' artículos')}
              data-dialog="carrito" data-mobiletab={mobile ? 'carrito' : undefined} className="head-cart" onClick={() => go('carrito')}>
              <ShoppingCart size={22}/><span>Carrito</span><b data-count="">{count}</b>
            </button>
          </div>
        </div>
      </div>
      {!mobile && <nav className="desk-links desktop-nav" aria-label="Departamentos">
        <div className="astra-wrap">
          {menu}
          <button onClick={() => go('category', 'Todos')} aria-current={category === 'Todos' ? 'page' : undefined}>Catálogo</button>
          {cards.slice(0,5).map(c => <button key={c.name} data-cat={c.name}
            aria-current={category === c.name ? 'page' : undefined} onClick={() => go('category', c.name)}>{c.label}</button>)}
          <button onClick={() => setPanel('delivery')}><Truck size={19}/> Entrega gratis en Santo Domingo</button>
        </div>
      </nav>}
    </header>
    {panel === 'menu' && <Drawer id="store-menu" title="Categorías" close={close}>
      <nav className="drawer-links">
        <button onClick={() => go('category','Todos')}><LayoutGrid size={21}/>Todo el catálogo <ChevronRight size={18}/></button>
        {cards.map(c => <button key={c.name} data-cat={c.name} onClick={() => go('category', c.name)}>
          <CategoryIcon name={c.name} size={21}/>{c.label}<ChevronRight size={18}/></button>)}
        <button onClick={() => setPanel('delivery')}><Truck size={21}/>Envíos y pagos <ChevronRight size={18}/></button>
      </nav>
    </Drawer>}
    {panel === 'delivery' && <Drawer id="store-delivery" title="Envíos y pagos" close={close}>
      <div className="drawer-copy">
        <h3>Entrega en Santo Domingo</h3><p>El envío es gratis. Coordinamos la entrega al confirmar tu pedido.</p>
        <h3>Otras provincias</h3><p>Te confirmamos el costo de envío y la forma de pago antes de despachar.</p>
        <h3>Retiro y pago</h3><p>También puedes retirar en tienda. Al enviar tu pedido no se realiza ningún cobro.</p>
      </div>
    </Drawer>}
  </>;
}

const tabs = [
  { Icon: House, label: 'Inicio', route: 'home', tab: 'inicio' },
  { Icon: LayoutGrid, label: 'Catálogo', route: 'category', tab: 'categorias' },
  { Icon: Heart, label: 'Favoritos', route: 'favoritos', tab: 'favoritos' },
  { Icon: ShoppingCart, label: 'Carrito', route: 'carrito', tab: 'carrito' },
] as const;
export function StoreDock({ active, count, route }: Navigation & { active: Route }) {
  return <nav className="dock" aria-label="Navegación principal">
    {tabs.map(({ Icon, label, route: kind, tab }) => (
      <button key={tab} data-mobiletab={tab} aria-current={active === kind ? 'page' : undefined}
        onClick={() => route(kind, kind === 'category' ? 'Todos' : undefined)}>
        <span><Icon strokeWidth={active === kind ? 2.5 : 1.85} size={22}/>
          {kind === 'carrito' && count > 0 && <b>{count}</b>}</span>{label}
      </button>
    ))}
  </nav>;
}
