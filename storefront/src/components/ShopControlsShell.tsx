import { isHisenseUltra } from '../data/hisense-ultra';
import { hisenseUltraStyles } from './hisenseUltraStyles';
import { isBurgundyUltra } from '../data/iphone-ultra';
import { iphoneUltraStyles } from './iphoneUltraStyles';
import { SamsungUltraIcon } from './SamsungUltraDetails';
import { shoppingStyles } from './shoppingStyles';
import { samsungProductStyles } from './samsungProductStyles';
import { samsungU8000h, samsungSize } from '../data/samsung-u8000h';
import { CatalogFacets } from './CatalogFacets';
import { facetKeys, facetLabel } from '../integration/catalog-facets';
import { productSearchStyles, useProductSearchSuggestions } from './ProductSearchSuggestions';
import { useMobileViewerZoom } from './useMobileViewerZoom';
import { useMobileHeaderSearch } from './useMobileHeaderSearch';
import { categoryCards } from '../data/editorial';
import { revealRailFocus } from '../integration/catalog-focus';
import * as React from 'react';
import type { ShellNode } from './ApprovedShell';
import { selectProducts, brandsFor, type NativeAction } from '../integration/shop-actions';
import { NativeEvents } from './NativeEvents';
import { CatalogCards, Categories, BrandFilters, FilterChips, Detail, money, priceOf } from './NativeCatalog';
import { Commerce } from './NativeCommerce';
import { galleryImages } from '../integration/gallery-model';
import { commercialSubtotal, isCommercial } from '../data/commercial/contract';
import type { Product } from '../data/contracts';
const sorts: Record<string, string> = {
  featured: 'Recomendados',
  newest: 'Más Nuevo',
  priceAsc: 'Menor precio',
  priceDesc: 'Mayor precio',
  name: 'Nombre A–Z',
};
/** Declarative shop view backed by domain stores and typed React actions. */
import { useShopActions, type ShopActionOptions } from '../integration/use-shop-actions';
import { useShopBrowserEffects } from './useShopBrowserEffects';
export function ShopControlsShell(options: ShopActionOptions & { tree: ShellNode[] }) {
  const { tree, store, products, session, root } = options;
  const actions = useShopActions(options);
  const { dispatch, shell } = actions;
  const { state, flow } = React.useSyncExternalStore(store.subscribe, store.getSnapshot);
  const tvDetail = !flow.commerceActive && flow.currentProduct?.productId === samsungU8000h;
  const iphoneDetail = !flow.commerceActive && isBurgundyUltra(flow.currentProduct);
  const hisenseDetail = !flow.commerceActive && isHisenseUltra(flow.currentProduct);
  const onDetail = !flow.commerceActive && !!flow.currentProduct;
  const list = React.useMemo(() => selectProducts(products, state), [products, state]);
  const mobileSearch = useMobileHeaderSearch(root, state.mode === 'iphone');
  const submitMobileSearch = () => { mobileSearch.close(); options.route('catalog-search', state.search); };
  const suggestions = useProductSearchSuggestions(
    products, state.search,
    (id) => { mobileSearch.close(); options.route('detail', id); },
    submitMobileSearch, () => mobileSearch.close(true), list,
  );
  const browser = useShopBrowserEffects({
    root,
    viewer: actions.viewer,
    zoomed: flow.viewerZoomed,
    mode: state.mode,
    step: shell.stepViewer,
    close: shell.closeViewer,
  });
  const mobileViewer = state.mode === 'iphone';
  const mobileZoom = useMobileViewerZoom(root, mobileViewer && actions.viewer,
    (flow.currentProduct?.id ?? '') + ':' + flow.galleryView, shell.stepViewer);
  React.useLayoutEffect(() => {
    root.querySelector('.shop-body')?.classList.toggle('viewer-open', actions.viewer);
  }, [actions.viewer, root]);
  React.useLayoutEffect(() => {
    const media = window.matchMedia('(max-width: 830px)');
    const host = root.host;
    const sync = () => {
      const locked = media.matches && !host.hasAttribute('hidden') &&
        Boolean(state.sheet || flow.dialog || actions.viewer);
      if (locked) document.documentElement.setAttribute('data-mobile-store-modal', '');
      else document.documentElement.removeAttribute('data-mobile-store-modal');
    };
    const observer = new MutationObserver(sync);
    observer.observe(host, { attributes: true, attributeFilter: ['hidden'] });
    media.addEventListener('change', sync);
    sync();
    return () => {
      observer.disconnect();
      media.removeEventListener('change', sync);
      document.documentElement.removeAttribute('data-mobile-store-modal');
    };
  }, [root, state.sheet, flow.dialog, actions.viewer]);
  const sessionState = React.useSyncExternalStore(session.subscribe, session.read);
  const count =
      Number(state.cat !== 'Todos') +
      state.brands.length +
      Object.keys(state.facets).length +
      Number(state.budget < 80000) +
      Number(state.onlyAvailable) +
      Number(state.offers);
  const lines = [...sessionState.cart.entries()].flatMap(([id, n]) => {
    const p = products.find((x) => x.id === id);
    return p && n > 0 ? [{ p, n }] : [];
  });
  const cartCount = lines.reduce((a, l) => a + l.n, 0),
    subtotal = commercialSubtotal(lines);
  const favorites = [...sessionState.favorites];
  const cards = categoryCards(products);
  const active: [string, string][] = [];
  if (state.cat !== 'Todos') active.push([state.cat, 'cat']);
  state.brands.forEach((b) => active.push([b, 'brand:' + b]));
  if (state.budget < 80000) active.push([`Hasta ${money(state.budget)}`, 'budget']);
  if (state.onlyAvailable) active.push(['Disponibles', 'available']);
  if (state.offers) active.push(['Ofertas', 'offers']);
  if (state.search.trim()) active.push([`«${state.search.trim()}»`, 'search']);
  for (const key of facetKeys) if (state.facets[key]) active.push([facetLabel(key, state.facets[key]!), 'facet:' + key]);
  const emit = (a: NativeAction, e: React.SyntheticEvent<HTMLElement>) => {
    e.stopPropagation();
    dispatch(a, e.currentTarget);
  };
  function render(
    n: ShellNode,
    i: number,
    draft = false,
    mobile = false,
    inPhone = false,
  ): React.ReactNode {
    if (typeof n === 'string') return n;
    // Desktop already has the category navigation and persistent facet panel.
    if (n.props.className === 'category-discovery' || n.props.className === 'catalog-section-heading') return null;
    if (n.props.className === 'intro-row') {
      const heading = state.search.trim() ? 'Resultados para “' + state.search.trim() + '”'
        : state.cat === 'Todos' ? 'Catálogo' : state.cat;
      return <div className="intro-row" key={i}><h2>{heading}</h2></div>;
    }
    const p = n.props;
    draft = draft || p.id === 'mobileFilterSheet';
    mobile = mobile || p.className === 'phone-screen';
    const f = draft && flow.draft ? flow.draft : state;
    const props: Record<string, unknown> = { ...p, key: i };
    let children: React.ReactNode[] = n.children.map((c, j) =>
      render(c, j, draft, mobile, p.className === 'phone-screen'),
    );
    const id = String(p.id || '');
    if (id === 'stage' || id === 'conceptDialog' || id === 'conceptBackdrop')
      props.onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape' && !actions.viewer) shell.escape();
      };
    if (id === 'stage')
      props.className = `stage${state.mode === 'desktop' ? ' only-desktop' : state.mode === 'iphone' ? ' only-phone' : ''}${onDetail ? ' tv-product' : ''}${iphoneDetail ? ' iphone-ultra-product' : ''}${hisenseDetail ? ' hisense-ultra-product' : ''}`;
    if ('data-mode' in p) return null;
    if (id === 'submenu')
      props.className = String(p.className) + (actions.submenu ? ' visible' : '');
    if (id === 'submenu')
      children = ['Todos', ...cards.map((c) => c.name)].map((c) => (
        <button key={c} onClick={() => shell.category(c)}>
          {c}
        </button>
      ));
    if (p.className === 'desktop-nav') children.push(...cards.map(c=><button type="button" key={c.name} onClick={()=>shell.category(c.name)}>{c.label}<span aria-hidden="true">›</span></button>));
    if (id === 'categoryToggle' || 'data-disclose' in p) {
      const key = id || String(p['data-disclose']);
      props['aria-expanded'] = actions.submenu === key;
      props.onClick = () => shell.toggleMenu(key);
    }
    if ('data-select-cat' in p) props.onClick = () => shell.category(String(p['data-select-cat']));
    if ('data-cat' in p)
      props.onClick = (e: React.MouseEvent<HTMLElement>) =>
        emit({ type: 'category', category: String(p['data-cat']) }, e);
    if ('data-reset' in p)
      props.onClick = (e: React.MouseEvent<HTMLElement>) => emit({ type: 'filter-reset' }, e);
    if ('data-pdp-add' in p)
      props.onClick = (e: React.MouseEvent<HTMLElement>) => emit({ type: 'detail-add' }, e);
    if ('data-mobiletab' in p) {
      const tab = String(p['data-mobiletab']);
      props.className = (flow.commerceActive ? tab === 'carrito' : tab === 'categorias')
        ? 'active'
        : undefined;
      props.onClick = () => { mobileSearch.close(); shell.tab(tab); };
    }
    if (p.className === 'brand') {
      props.onClick = (e: React.MouseEvent) => {
        e.preventDefault();
        shell.home();
      };
    }
    if (
      (p.className === 'crumb' || p.className === 'mobile-crumb') &&
      typeof n.children[0] !== 'string'
    ) {
      children[0] = React.createElement(
        'span',
        {
          ...(n.children[0] as Exclude<ShellNode, string>).props,
          key: 0,
          role: 'link',
          tabIndex: 0,
          'data-integration-home': '',
          onClick: shell.home,
          onKeyDown: (e: React.KeyboardEvent) => {
            if (e.key === 'Enter') shell.home();
          },
        },
        ...(n.children[0] as Exclude<ShellNode, string>).children.map((c, j) =>
          render(c, j, draft, mobile),
        ),
      );
    }
    if (p.className === 'desktop-nav' || id === 'mobileCatalogCategories')
      props.onFocus = revealRailFocus;
    if (id === 'desktopCategories' || id === 'mobileCatalogCategories')
      props.onScroll = browser.updateRails;
    if (id === 'desktopCategoryNext' || id === 'mobileCategoryNext') {
      const m = id === 'mobileCategoryNext';
      props.hidden = m ? browser.rails.mobileHidden : browser.rails.desktopHidden;
      props.disabled = m ? browser.rails.mobileDisabled : browser.rails.desktopDisabled;
      props.onClick = () => browser.scrollRail(m);
    }
    if (id === 'mobileCategoryCarousel')
      props.className = String(p.className) + (browser.rails.mobileHidden ? ' no-overflow' : '');
    if (id === 'imageViewer') Object.assign(props, browser.dialogEvents);
    if (id === 'viewerCanvas') {
      if (!mobileViewer) Object.assign(props, browser.viewerEvents);
      props.className =
        String(p.className) +
        (mobileViewer ? ' touch-zoom-canvas' : (flow.viewerZoomed ? ' zoomed' : '') +
        (browser.dragging ? ' is-mouse-dragging' : ''));
    }
    if (id === 'viewerClose') props.onClick = shell.closeViewer;
    if (id === 'viewerZoom') {
      const zoomed = mobileViewer ? mobileZoom.zoomed : flow.viewerZoomed;
      props.onClick = mobileViewer ? mobileZoom.toggle : shell.zoom;
      props['aria-pressed'] = zoomed;
      props['aria-label'] = zoomed ? 'Reducir ampliación' : 'Ampliar imagen';
    }
    if (id === 'viewerPrev' || id === 'viewerNext') {
      const images = flow.currentProduct ? galleryImages(flow.currentProduct) : [];
      props.disabled =
        id === 'viewerPrev' ? flow.galleryView === 0 : flow.galleryView >= images.length - 1;
      props.onClick = () => shell.stepViewer(id === 'viewerPrev' ? -1 : 1);
    }
    if (id === 'viewerImage' && flow.currentProduct) {
      props.src = galleryImages(flow.currentProduct)[flow.galleryView];
      props.alt = flow.currentProduct.name + ' — imagen ' + (flow.galleryView + 1);
    }
    if (id === 'viewerCount' && flow.currentProduct) {
      const images = galleryImages(flow.currentProduct);
      children = [
        flow.galleryView + 1 + ' / ' + images.length + (images.length === 1 ? ' · Foto' : ''),
      ];
    }
    if (id === 'viewerDragHint') {
      props.hidden = mobileViewer ? false :
        !flow.viewerZoomed || !window.matchMedia('(hover: hover) and (pointer: fine)').matches;
      if (mobileViewer) children = [' · Pellizca para ampliar'];
    }
    if (id === 'conceptDialog' || id === 'conceptBackdrop') props.hidden = !flow.dialog;
    if (id === 'conceptToast') {
      props.className = String(p.className) + (flow.toast ? ' visible' : '');
      props['aria-atomic'] = true;
      props['data-tv-toast'] = onDetail ? '' : undefined;
      children = [flow.toast];
    }
    if (id === 'conceptDialogContents')
      children = flow.dialog
        ? [
            <div key="favorites">
              <h3 id="conceptTitle">Favoritos</h3>
              {favorites.length ? (
                products
                  .filter((p) => favorites.includes(p.id))
                  .map((p) => (
                    <button
                      key={p.id}
                      onClick={(e) => {
                        dispatch({ type: 'shop-dialog-close' }, e.currentTarget);
                        dispatch({ type: 'product', id: p.id }, e.currentTarget);
                      }}
                    >
                      {p.name}
                    </button>
                  ))
              ) : (
                <p>Aún no has guardado productos.</p>
              )}
            </div>,
          ]
        : [];
    if (id === 'mobileFilterSheet' || id === 'mobileSheetBackdrop') props.hidden = !state.sheet;
    if (
      id === 'mobileSheetBackdrop' ||
      id === 'openMobileFilters' ||
      id === 'closeMobileFilters' ||
      id === 'applyMobileFilters' ||
      'data-sheet-reset' in p
    ) {
      const action =
        id === 'openMobileFilters'
          ? 'open'
          : id === 'applyMobileFilters'
            ? 'apply'
            : 'data-sheet-reset' in p
              ? 'reset'
              : 'close';
      props.onClick = (e: React.MouseEvent<HTMLElement>) => emit({ type: 'shop-sheet', action }, e);
    }
    if (id === 'conceptBackdrop' || id === 'closeConcept')
      props.onClick = (e: React.MouseEvent<HTMLElement>) => emit({ type: 'shop-dialog-close' }, e);
    if ('data-dialog' in p)
      props.onClick = (e: React.MouseEvent<HTMLElement>) =>
        emit({ type: 'shop-dialog', kind: String(p['data-dialog']) }, e);
    if (id === 'desktopDetail' || id === 'mobileDetail') {
      const current = flow.currentProduct;
      props.hidden = !current || flow.commerceActive;
      children = current && !flow.commerceActive && id === (state.mode === 'iphone' ? 'mobileDetail' : 'desktopDetail')
        ? [
            <Detail
              key={current.productId === samsungU8000h ? current.productId : current.id}
              p={current}
              desktop={id === 'desktopDetail'}
              allProducts={products}
              variants={
                isCommercial(current)
                  ? products.filter((x) => x.productId === current.productId)
                  : []
              }
              related={products
                .filter((x) => x.cat === current.cat && x.id !== current.id && (!current.productId || x.productId !== current.productId))
                .slice(0, 2)}
              images={galleryImages(current)}
              view={flow.galleryView}
              qty={flow.qty}
              favorites={favorites}
              onGallery={(index, source) => dispatch({ type: 'detail-gallery', index }, source)}
              onQuantity={(delta, source) => dispatch({ type: 'detail-quantity', delta }, source)}
            />,
          ]
        : [];
    }
    if (id === 'desktopCommerce' || id === 'mobileCommerce') {
      props.hidden = !flow.commerceActive;
      const activeLayout = id === (state.mode === 'iphone' ? 'mobileCommerce' : 'desktopCommerce');
      children = flow.commerceActive && activeLayout
        ? [<Commerce key="commerce" lines={lines} subtotal={subtotal} />]
        : [];
    }
    if (id === 'desktopCatalogPage' || id === 'mobileCatalogPage')
      props.hidden = !!flow.currentProduct || flow.commerceActive;
    if (id === 'mobileDetailBar') {
      props.hidden = !onDetail;
      const item = flow.currentProduct;
      if (item) {
        const size = tvDetail ? samsungSize(item.variantName || item.name) : undefined;
        children = [
          <div key="cost" aria-live="polite">
            <small>{size ? size + '″ · ' : ''}ITBIS incluido</small>
            <strong id="mobileDetailPrice">{priceOf(item)}</strong>
          </div>,
          ...children.slice(1),
        ];
      }
    }
    if (id === 'mobileDetailAdd') {
      props.disabled = !flow.currentProduct?.available;
      children = props.disabled ? ['Agotado'] : [<SamsungUltraIcon key="add" name="add" />, 'Añadir al carrito'];
    }
    if ('data-count' in p) children = [String(cartCount)];
    if (id === 'desktopCatalogGrid' || id === 'mobileCatalogGrid') {
      children = [<CatalogCards key="catalog" items={list} favorites={favorites} frameCatalogCovers />];
      if (id === 'desktopCatalogGrid')
        props.className = String(p.className) + (state.view === 'list' ? ' list' : '');
    }
    if (id === 'desktopBrands' || id === 'mobileBrands')
      children = [
        <BrandFilters key="brands" brands={brandsFor(products, f.cat)} selected={f.brands} />,
      ];
    if (id === 'activeFilters' || id === 'mobileActiveFilters') {
      const bar = React.createElement(n.tag, { ...props, key: 'chips' }, <FilterChips active={active} />);
      return <React.Fragment key={i}>{bar}<CatalogFacets products={products} filters={state} /></React.Fragment>;
    }
    if (p.className === 'sheet-content')
      children.splice(1, 0, <CatalogFacets key="spec-facets" products={products} filters={{ ...state, ...f }} />);
    const kind = (
      {
        desktopCategories: 'desktop',
        desktopFilterCategories: 'filter',
        mobileCatalogCategories: 'mobile',
        mobileSheetCats: 'sheet',
      } as const
    )[
      id as
        | 'desktopCategories'
        | 'desktopFilterCategories'
        | 'mobileCatalogCategories'
        | 'mobileSheetCats'
    ];
    if (kind)
      children = [
        <Categories
          key="categories"
          cards={cards}
          items={
            kind === 'filter' ? selectProducts(products, { ...state, cat: 'Todos', facets: {} }) : products
          }
          kind={kind}
          selected={f.cat}
        />,
      ];
    if (id === 'desktopEmpty' || id === 'mobileEmpty') props.hidden = list.length > 0;
    if (id === 'desktopEmpty')
      children = n.children.map((c, j) =>
        typeof c !== 'string' && c.tag === 'p'
          ? React.createElement(
              'p',
              { ...c.props, key: j },
              state.search.trim()
                ? 'Prueba otra búsqueda o elimina algún filtro.'
                : 'Consulta el catálogo más adelante o ajusta los filtros.',
            )
          : render(c, j, draft, mobile, p.className === 'phone-screen'),
      );
    if (id === 'mobileFilterCount') {
      props.hidden = count === 0;
      children = [String(count)];
    }
    if (p.className === 'mob-searchwrap') props.hidden = !mobileSearch.open;
    if ('data-mobile-search-toggle' in p) {
      props['aria-expanded'] = mobileSearch.open;
      props['aria-label'] = mobileSearch.open ? 'Cerrar búsqueda' : 'Buscar productos';
      props.onClick = mobileSearch.toggle;
    }
    if ('data-mobile-search-submit' in p) props.onClick = submitMobileSearch;
    if (p.className === 'search refined-search') {
      const mobileField = n.children.some((child) => typeof child !== 'string' && child.props['data-search'] === 'iphone');
      children.push(suggestions.list(mobileField ? 'iphone' : 'desktop'));
    }
    if ('data-search' in p) {
      const mode = p['data-search'] === 'iphone' ? 'iphone' : 'desktop';
      Object.assign(props, suggestions.input(mode));
      props.value = state.search;
      props.onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        emit({ type: 'catalog-search', value: e.currentTarget.value }, e);
        suggestions.reopen(mode);
      };
    }
    if ('data-budget' in p) {
      delete props.defaultValue;
      props.value = f.budget;
      props.onChange = (e: React.ChangeEvent<HTMLInputElement>) =>
        emit({ type: 'catalog-budget', value: Number(e.currentTarget.value) }, e);
    }
    if ('data-in-stock' in p || 'data-offer' in p) {
      const stock = 'data-in-stock' in p;
      props.checked = stock ? f.onlyAvailable : f.offers;
      props.onChange = (e: React.ChangeEvent<HTMLInputElement>) =>
        emit(
          { type: stock ? 'catalog-stock' : 'catalog-offer', value: e.currentTarget.checked },
          e,
        );
    }
    if ('data-sort' in p) {
      children = Object.entries(sorts).map(([key, label]) => <option key={key} value={key}>{label}</option>);
      props.value = state.sort;
      props.onChange = (e: React.ChangeEvent<HTMLSelectElement>) =>
        emit({ type: 'catalog-sort', value: e.currentTarget.value }, e);
    }
    if ('data-view' in p) {
      const active = p['data-view'] === state.view;
      props.className = active ? 'selected' : undefined;
      props['aria-pressed'] = active;
      props.onClick = (e: React.MouseEvent<HTMLElement>) =>
        emit({ type: 'catalog-view', value: p['data-view'] as 'grid' | 'list' }, e);
    }
    if ('data-clear-search' in p) {
      props.hidden = !state.search;
      props.onClick = (e: React.MouseEvent<HTMLElement>) =>
        emit({ type: 'catalog-clear-search' }, e);
    }
    if ('data-budget-label' in p)
      children = [f.budget >= 80000 ? 'Sin límite' : `Hasta ${money(f.budget)}`];
    if ('data-result-count' in p)
      children = [`${list.length} ${list.length === 1 ? 'producto' : 'productos'}`];
    if ('data-result-desc' in p)
      children = [state.cat === 'Todos' ? ' · Todas las categorías' : ` · ${state.cat}`];
    if ('data-mobile-count' in p)
      children = [`${list.length} ${list.length === 1 ? 'artículo' : 'artículos'}`];
    if ('data-filter-summary' in p)
      children = [
        count
          ? `${count} ${count === 1 ? 'filtro activo' : 'filtros activos'}`
          : 'Todas las categorías',
      ];
    if ('data-mobile-sort-label' in p) children = [sorts[state.sort]];
    if ('data-sheet-count' in p) {
      const n = selectProducts(products, { ...state, ...f }).length;
      children = [`Ver ${n} ${n === 1 ? 'producto' : 'productos'}`];
    }
    return React.createElement(n.tag, props, ...children);
  }
  return (
    <NativeEvents.Provider value={dispatch}>
      <React.Fragment><style>{productSearchStyles + samsungProductStyles + iphoneUltraStyles + hisenseUltraStyles + shoppingStyles}</style>
        <style>{`@media (max-width: 830px) {
          .mobile-bottom button > svg, .mobile-bottom button > svg * { pointer-events: none; }
          #conceptToast { bottom: calc(96px + env(safe-area-inset-bottom, 0px)); max-width: calc(100vw - 32px); width: max-content; }
        }`}</style>{tree.map((n, i) => render(n, i))}</React.Fragment>
    </NativeEvents.Provider>
  );
}
