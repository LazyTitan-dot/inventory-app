import * as React from 'react';
import { ChevronDown, ChevronRight, LayoutGrid, List, SearchX, SlidersHorizontal, X } from 'lucide-react';
import type { Product } from '../data/contracts';
import { categoryCards } from '../data/editorial';
import { facetKeys, facetLabel } from '../integration/catalog-facets';
import type { Draft, FilterState } from '../integration/catalog-flow-model';
import { brandsFor, selectProducts } from '../integration/shop-actions';
import { revealRailFocus } from '../integration/catalog-focus';
import { CatalogFacets } from './CatalogFacets';
import { CategoryIcon, categoryOrder } from './HomeCategoryIcon';
import { CatalogCards, BrandFilters, money } from './NativeCatalog';
import { NativeEvents, ActionButton } from './NativeEvents';
import { Drawer } from './StoreNavigation';

const sorts = {
  featured: 'Recomendados', newest: 'Más nuevo', priceAsc: 'Menor precio', priceDesc: 'Mayor precio', name: 'Nombre A–Z',
};
function chips(state: FilterState) {
  const active: [string, string][] = [];
  if (state.cat !== 'Todos') active.push([state.cat, 'cat']);
  state.brands.forEach(b => active.push([b, 'brand:' + b]));
  if (state.minimum) active.push(['Desde ' + money(state.minimum), 'minimum']);
  if (Number.isFinite(state.budget)) active.push(['Hasta ' + money(state.budget), 'budget']);
  if (state.onlyAvailable) active.push(['Disponibles', 'available']);
  if (state.offers) active.push(['Ofertas', 'offers']);
  if (state.search.trim()) active.push(['«' + state.search.trim() + '»', 'search']);
  for (const key of facetKeys) if (state.facets[key]) active.push([facetLabel(key, state.facets[key]!), 'facet:' + key]);
  return active;
}

function Filters({ state, products, mobile, reset }: {
  state: FilterState; products: Product[]; mobile: boolean; reset: () => void;
}) {
  const dispatch = React.useContext(NativeEvents)!;
  const [low, setLow] = React.useState(state.minimum ? String(state.minimum) : '');
  const [high, setHigh] = React.useState(Number.isFinite(state.budget) ? String(state.budget) : '');
  const min = Number(low || 0), max = high ? Number(high) : Infinity;
  const invalid = min > max || [low, high].some(s => s && !/^\d{1,9}(?:\.\d{1,2})?$/.test(s));
  const result = selectProducts(products, { ...state, minimum: min, budget: max });
  const categories = categoryCards(products).sort((a,b) => categoryOrder(a.name) - categoryOrder(b.name));
  const pool = selectProducts(products, { ...state, cat: 'Todos', facets: {} });
  const brands = brandsFor(products, state.cat);
  return <form className="filters" onSubmit={e => {
    e.preventDefault();
    if (invalid) return;
    dispatch({ type: 'catalog-budget', minimum:min, value:max }, e.currentTarget);
    if (mobile) dispatch({type: 'shop-sheet', action: 'apply'}, e.currentTarget);
  }}>
    {!mobile && <div className="filters-header"><SlidersHorizontal size={18}/><h2>Filtros</h2></div>}
    <div className="filters-cats" id={mobile ? 'mobileSheetCats' : 'desktopFilterCategories'}>
      {['Todos', ...categories.map(c => c.name)].map(c => <ActionButton key={c} type="button"
        data-cat={c} aria-pressed={state.cat === c} action={{type:'category',category:c}}>
        {c === 'Todos' ? <LayoutGrid size={18}/> : <CategoryIcon name={c} size={18}/>}
        {c}<small>{c === 'Todos' ? pool.length : pool.filter(p => p.cat === c).length}</small>
      </ActionButton>)}
    </div>
    <CatalogFacets products={products} filters={state}/>
    {!!brands.length && <details open><summary>Marca <ChevronDown size={17}/></summary>
      <div className="checks" id={mobile ? 'mobileBrands' : 'desktopBrands'}>
        <BrandFilters brands={brands} selected={state.brands}/>
      </div>
    </details>}
    <details open><summary>Precio (RD$) <ChevronDown size={17}/></summary>
      <div className="prices">
        <label>Desde<input type="number" inputMode="decimal" min="0" step=".01" placeholder="0" value={low}
          onChange={e => setLow(e.currentTarget.value)} /></label>
        <label>Hasta<input type="number" inputMode="decimal" min="0" step=".01" placeholder="Sin límite" value={high}
          data-budget="" onChange={e => setHigh(e.currentTarget.value)} /></label>
      </div>
      {invalid && <p role="alert" className="bad-price">Revisa el rango de precios.</p>}
      {!mobile && <button className="ghost-btn" disabled={!!invalid}>Aplicar precio</button>}
    </details>
    <div className="checks">
      <label><input type="checkbox" checked={state.onlyAvailable} data-in-stock=""
        onChange={e => dispatch({ type:'catalog-stock', value:e.currentTarget.checked },e.currentTarget)}/>Solo disponibles</label>
      <label><input type="checkbox" checked={state.offers} data-offer=""
        onChange={e => dispatch({ type:'catalog-offer', value:e.currentTarget.checked },e.currentTarget)}/>Solo ofertas</label>
    </div>
    {mobile && <div className="filter-actions">
      <button type="button" data-sheet-reset="" onClick={() => { setLow(''); setHigh(''); reset(); }}>Limpiar</button>
      <button id="applyMobileFilters" className="listing-primary" disabled={!!invalid} data-sheet-count="">
        Ver {result.length} {result.length === 1 ? 'producto' : 'productos'} <ChevronRight size={18}/>
      </button>
    </div>}
  </form>;
}

export function CatalogListing({ products, list, favorites, state, draft }: {
  products: Product[]; list: Product[]; favorites: string[]; state: FilterState; draft: Draft | null;
}) {
  const dispatch = React.useContext(NativeEvents)!;
  const mobile = state.mode === 'iphone';
  const mode = mobile ? 'mobile' : 'desktop';
  const grid = React.useRef<HTMLDivElement>(null);
  const active = chips(state);
  const draftState = draft ? { ...state, ...draft } : state;
  const panel = <Filters key={draftState.minimum + '-' + draftState.budget} state={draftState} products={products} mobile={mobile}
    reset={() => dispatch({ type:'shop-sheet', action:'reset' },document.body)} />;
  const close = () => dispatch({type:'shop-sheet',action:'close'}, document.body);
  React.useEffect(() => { if (!mobile && state.sheet) close(); }, [mobile, state.sheet]);
  return <div id={mode + 'CatalogPage'} className="astra-wrap catalog-listing">
    <div className="listing-top">
      <h1 tabIndex={-1}>{state.search.trim() ? 'Resultados' : state.cat === 'Todos' ? 'Catálogo' : state.cat}
        <span data-result-count="" aria-live="polite">{list.length} {list.length === 1 ? 'artículo' : 'artículos'}</span>
      </h1>
      {list.length > 0 && <button type="button" className="skip-products" onClick={() => {
        const link = grid.current?.querySelector<HTMLAnchorElement>('[data-card-product] .ac-title a');
        link?.focus({ preventScroll: true });
        link?.scrollIntoView({ block: 'center', behavior: 'instant' });
      }}>Saltar a productos</button>}
      <div className="list-tools">
        <ActionButton type="button" id="openMobileFilters" className="filter-launch" action={{type:'shop-sheet',action:'open'}}>
          <SlidersHorizontal size={17}/>Filtros
        </ActionButton>
        <label className="sort-label"><span>Ordenar por</span>
          <div className="select-order"><select value={state.sort} data-sort="" aria-label="Ordenar por"
            onChange={e => dispatch({type:'catalog-sort',value:e.currentTarget.value},e.currentTarget)}>
            {Object.entries(sorts).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
          </select><ChevronDown size={16}/></div>
        </label>
        <div className="view-switch" role="group" aria-label="Vista del catálogo">
          {(['grid','list'] as const).map(v => <ActionButton key={v} type="button" data-view={v}
            aria-label={v === 'list' ? 'Lista' : 'Cuadrícula'} aria-pressed={state.view===v} action={{type:'catalog-view',value:v}}>
            {v === 'list' ? <List size={18}/> : <LayoutGrid size={18}/>}
          </ActionButton>)}
        </div>
      </div>
    </div>
    {mobile && state.cat !== 'Todos' && <nav className="listing-cats" aria-label="Filtrar por categoría" onFocus={revealRailFocus}>
      {['Todos', ...categoryCards(products).map(c => c.name)].map(c => <ActionButton type="button" key={c}
        data-cat={c} aria-pressed={c === state.cat} action={{type:'category',category:c}}>{c}</ActionButton>)}
    </nav>}
    <div className="results-layout">
      {!mobile && <aside className="filter-rail">{panel}</aside>}
      <div>
        {!!active.length && <div id={mobile ? 'mobileActiveFilters' : 'activeFilters'} className="chips">
          {active.map(([name,key]) => <ActionButton type="button" key={key} aria-label={'Quitar filtro ' + name}
            data-remove={key} action={{type:'filter-remove',key}}>{name} <X size={14}/></ActionButton>)}
          <ActionButton type="button" className="clear-all" data-reset="" action={{type:'filter-reset'}}>Limpiar todo</ActionButton>
        </div>}
        <div ref={grid} id={mode + 'CatalogGrid'}>
          <CatalogCards products={products} items={list} favorites={favorites} frameCatalogCovers view={state.view === 'grid' ? 'grid' : 'list'}/>
        </div>
        {!list.length && <div className="no-items" id={mode + 'Empty'}>
          <SearchX size={36}/><h2>{active.length ? 'Sin resultados' : 'Catálogo sin productos'}</h2>
          <p>{active.length ? 'Prueba otra búsqueda o cambia los filtros.' : 'Vuelve más adelante para ver nuevos productos.'}</p>
          {!!active.length && <ActionButton className="listing-primary" data-reset="" action={{type:'filter-reset'}}>Ver todo el catálogo <ChevronRight size={18}/></ActionButton>}
        </div>}
      </div>
    </div>
    {mobile && state.sheet && <Drawer id="mobileFilterSheet" closeId="closeMobileFilters" title="Filtros" close={close}>{panel}</Drawer>}
  </div>;
}
