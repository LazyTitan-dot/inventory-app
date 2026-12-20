import { catalogFromLocation, catalogOptions, catalogPath } from './catalog-facets';
import * as React from 'react';
import { flushSync } from 'react-dom';
import type { Product } from '../data/contracts';
import type { CatalogFlowStore, CatalogFlowAction } from './catalog-flow-model';
import type { SessionBridge } from './session';
import { changeQuantity, type NativeDispatch, type CheckoutAction } from './shop-actions';
import type { Mode, Route } from './controller';
import { samsungSize, samsungU8000h } from '../data/samsung-u8000h';
import { galleryImages } from './gallery-model';
import { productPath, productAtPath } from './product-links';
export type ShopApi = {
  mode(m: Mode): void;
  snapshot(): { count: number; favorites: string[] };
  go(kind: Route, value?: string): void;
};
export type ShopActionOptions = {
  root: ShadowRoot;
  viewport: HTMLElement;
  store: CatalogFlowStore;
  products: Product[];
  session: SessionBridge;
  route: (kind: Route, value?: string) => void;
  onApi: (api: ShopApi) => void;
};
/** Business actions dispatch to the domain stores. Browser effects are limited to focus/scroll and cancellable timers. */
export function useShopActions(o: ShopActionOptions) {
  const { root, viewport, store, products, session, route, onApi } = o;
  const [viewer, setViewer] = React.useState(false);
  const [preview, setPreview] = React.useState<string>();
  // The shareable URL trims whitespace. Preserve the in-progress search
  // only for the first route after remount, never on browser history changes.
  const searchDraft = React.useRef(session.read().searchDraft);
  const viewerOrigin = React.useRef<HTMLElement | null>(null),
    toastTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const q = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector<T>(sel);
  const flow = () => store.getSnapshot().flow;
  const state = () => store.getSnapshot().state;
  const send = (a: CatalogFlowAction) => {
    const next = store.dispatch(a);
    if ((a.type === 'filter-patch' && Object.keys(a.patch).some((k) => k !== 'mode')) ||
        a.type === 'filter-reset' || a.type === 'filter-remove' || a.type === 'sheet-apply' ||
        ((a.type === 'brand' || a.type === 'category' || a.type === 'facet') && !a.draft)) {
      syncLocation(true);
    }
    return next;
  };
  const patch = (p: Partial<ReturnType<typeof flow>>) => send({ type: 'flow-patch', patch: p });
  const commit = (fn: () => void) => flushSync(fn);
  const focus = (sel: string) => q(sel)?.focus({ preventScroll: true });
  const nativeMobile = () => state().mode === 'iphone' && window.matchMedia('(max-width: 830px)').matches;
  const readScroll = () => nativeMobile() ? window.scrollY : viewport.scrollTop;
  const scrollPage = (top: number, behavior: ScrollBehavior = 'auto') => {
    if (nativeMobile()) window.scrollTo({ top, behavior });
    else viewport.scrollTo({ top, behavior });
  };
  const scrollTop = () => scrollPage(0);
  const toast = (message: string) => {
    patch({ toast: message });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => patch({ toast: '' }), 2300);
  };
  React.useEffect(
    () => () => {
      clearTimeout(toastTimer.current);
    },
    [],
  );
  // Keep the existing session and shop mounted: URL history is a projection of navigation.
  const historyPending = React.useRef(false);
  const restoring = React.useRef(false);
  const mounted = React.useRef(false);
  const syncLocation = (facetChange = false) => {
    if (historyPending.current) return;
    historyPending.current = true;
    queueMicrotask(() => {
      historyPending.current = false;
      if (!mounted.current) return;
      const f = flow();
      const home = session.read().route === 'home';
      const view = home ? 'home' : f.commerceActive ? 'cart' : f.currentProduct ? 'detail' : 'catalog';
      const path = home ? '/' : view === 'detail' && f.currentProduct
        ? productPath(f.currentProduct, products) : view === 'cart' ? '/catalogo' : catalogPath(state());
      if (!path) return;
      const current = window.location.pathname + window.location.search;
      const priorView = window.history.state?.smlView;
      if (restoring.current) {
        restoring.current = false;
        if (current !== path) window.history.replaceState({ smlView: view }, '', path);
        return;
      }
      if (current === path && (!priorView || priorView === view)) {
        if (!priorView) window.history.replaceState({ smlView: view }, '', path);
        return;
      }
      if (facetChange && priorView === 'catalog' && view === 'catalog') {
        window.history.replaceState({ smlView: view }, '', path);
      } else {
        window.history.pushState({ smlView: view }, '', path);
      }
    });
  };
  const back = (restore = true) => {
    const before = flow();
    if (!before.currentProduct) return;
    commit(() => send({ type: 'detail-close' }));
    syncLocation();
    if (restore) {
      scrollPage(before.savedPhoneScroll);
      const scope = q(nativeMobile() ? '#mobileCatalogPage' : '#desktopCatalogPage');
      // A different size or related product may be outside the active filter.
      const originId = before.originCardId ?? before.currentProduct.id;
      const b = scope?.querySelector<HTMLElement>(`[data-card-product="${CSS.escape(originId)}"]`);
      if (b?.offsetParent) {
        b.focus({ preventScroll: true });
        b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }
  };
  const exitCommerce = () => {
    commit(() => send({ type: 'commerce-close' }));
    syncLocation();
    scrollTop();
  };
  // The search bar blurs before routing and the home portal is hidden once
  // we navigate. Keep direct links and catalog revalidation free of autofocus.
  const initialRevision = React.useRef(session.read().revision);
  const shouldFocusPage = () => !!root.activeElement || session.read().revision !== initialRevision.current;
  const openDetail = (id: string, origin: string) => {
    const product = products.find((p) => p.id === id);
    if (!product) return;
    const transferFocus = shouldFocusPage();
    if (flow().commerceActive) exitCommerce();
    commit(() =>
      send({ type: 'detail-open', product, origin, scroll: readScroll() }),
    );
    syncLocation();
    scrollTop();
    if (transferFocus) focus('.pdp-title');
  };
  const openCommerce = (step = 'cart') => {
    const transferFocus = shouldFocusPage();
    back(false);
    commit(() => send({ type: 'commerce-open', step }));
    syncLocation();
    scrollTop();
    if (transferFocus) focus('.checkout-shell h1');
  };
  const toggle = (id: string) =>
    session.dispatch({ type: 'favorite', id, selected: !session.read().favorites.has(id) });
  const cartSet = (id: string, quantity: number) => {
    const p = products.find((p) => p.id === id);
    if (!p?.available) return;
    const cap = p.maxQuantity ?? 9;
    session.dispatch({ type: 'cart-set', id, quantity: Math.min(cap, quantity) });
  };
  const openDialog = (kind: string) => {
    if (kind === 'carrito') {
      openCommerce();
      return;
    }
    commit(() => patch({ dialog: { kind } }));
    focus('#closeConcept');
  };
  const closeDialog = () => patch({ dialog: null });
  const closeSheet = () => {
    commit(() => send({ type: 'sheet-close' }));
    focus('#openMobileFilters');
  };
  const checkout = (a: CheckoutAction) => {
    if (a === 'catalog') {
      exitCommerce();
      focus('.listing-top h1');
    } else if (a === 'cart') openCommerce();
  };
  const openViewer = (source: HTMLElement | null) => {
    if (!flow().currentProduct) return;
    viewerOrigin.current = source;
    const image = source?.querySelector('img');
    commit(() => {
      patch({ viewerZoomed: false });
      setPreview(image?.naturalWidth ? image.currentSrc : undefined);
      setViewer(true);
    });
  };
  const closeViewer = () => {
    commit(() => {
      setViewer(false);
      patch({ viewerZoomed: false });
    });
    if (viewerOrigin.current?.isConnected) viewerOrigin.current.focus({ preventScroll: true });
    viewerOrigin.current = null;
  };
  const stepViewer = (delta: number) => {
    const p = flow().currentProduct;
    if (!p) return;
    const next = flow().galleryView + delta;
    if (next < 0 || next >= galleryImages(p).length) return;
    commit(() => {
      send({ type: 'gallery', index: next });
      patch({ viewerZoomed: false });
    });
    const active = root.activeElement as HTMLButtonElement | null;
    if (!q('#imageViewer')?.contains(active) || active?.disabled) focus('#viewerClose');
  };
  const showCatalog = () => {
    if (flow().commerceActive) exitCommerce();
    back(false);
  };
  const mode = (m: Mode) => {
    send({ type: 'filter-patch', patch: { mode: m } });
  };
  const go = (kind: Route, value?: string) => {
    if (kind === 'category' && value === catalogFromLocation) {
      const filtersFromLink = catalogOptions(window.location.href, products);
      if (searchDraft.current !== undefined) {
        filtersFromLink.search = searchDraft.current;
        searchDraft.current = undefined;
      }
      if (flow().commerceActive) exitCommerce();
      send({ type: 'filter-patch', patch: filtersFromLink });
      back();
      syncLocation();
      return;
    }
    if (kind === 'favorite') {
      if (value) toggle(value);
      return;
    }
    if (kind === 'carrito') {
      openCommerce();
      return;
    }
    if (kind === 'favoritos') {
      openDialog('favoritos');
      syncLocation();
      return;
    }
    showCatalog();
    if (kind === 'detail') {
      if (value) openDetail(value, state().mode === 'iphone' ? 'mobile' : 'desktop');
      return;
    }
    if (kind !== 'catalog-search') send({ type: 'filter-reset' });
    if (kind === 'category') send({ type: 'category', category: value || 'Todos', draft: false });
    if (kind === 'brand' && value) send({ type: 'filter-patch', patch: { brands: [value] } });
    if (kind === 'search' || kind === 'catalog-search') send({ type: 'filter-patch', patch: { search: value || '' } });
    if (kind === 'ofertas') send({ type: 'filter-patch', patch: { offers: true } });
    scrollTop();
    if (shouldFocusPage()) focus('.listing-top h1');
    syncLocation();
  };
  React.useEffect(() => {
    mounted.current = true;
    const stop = session.subscribe(() => {
      if (session.read().route === 'home') syncLocation();
    });
    const pop = (event: PopStateEvent) => {
      const path = window.location.pathname + window.location.search;
      const product = productAtPath(path, products);
      restoring.current = true;
      setViewer(false);
      patch({ dialog: null, viewerZoomed: false });
      if (state().sheet) send({ type: 'sheet-close' });
      if (product) {
        route('detail', product.id);
      } else if (window.location.pathname === '/') {
        route('home');
        syncLocation();
      } else if (event.state?.smlView === 'cart') {
        route('carrito');
      } else {
        route('category', catalogFromLocation);
      }
    };
    window.addEventListener('popstate', pop);
    return () => {
      mounted.current = false;
      stop();
      window.removeEventListener('popstate', pop);
    };
  }, []);
  const apiRef = React.useRef<ShopApi>({ mode, go, snapshot: session.snapshot });
  apiRef.current = { mode, go, snapshot: session.snapshot };
  React.useLayoutEffect(() => {
    onApi({
      mode: (m) => apiRef.current.mode(m),
      go: (k, v) => apiRef.current.go(k, v),
      snapshot: () => apiRef.current.snapshot(),
    });
  }, []);
  const dispatch: NativeDispatch = (action, source) => {
    const f = flow();
    switch (action.type) {
      case 'shop-dialog':
        openDialog(action.kind);
        return;
      case 'shop-dialog-close':
        closeDialog();
        return;
      case 'shop-sheet':
        if (action.action === 'open') {
          commit(() => send({ type: 'sheet-open' }));
          focus('#closeMobileFilters');
        } else if (action.action === 'apply') {
          send({ type: 'sheet-apply' });
          closeSheet();
        } else if (action.action === 'close') closeSheet();
        else send({ type: 'sheet-reset' });
        return;
      case 'detail-gallery':
        send({ type: 'gallery', index: action.index });
        return;
      case 'detail-quantity':
        send({ type: 'quantity', delta: action.delta });
        return;
      case 'catalog-search':
        if (f.commerceActive) exitCommerce();
        back(false);
        send({ type: 'filter-patch', patch: { search: action.value } });
        return;
      case 'catalog-budget':
      case 'catalog-stock':
      case 'catalog-offer': {
        const p =
          action.type === 'catalog-budget'
            ? { minimum: action.minimum, budget: action.value }
            : action.type === 'catalog-stock'
              ? { onlyAvailable: action.value }
              : { offers: action.value };
        send({
          type: f.draft && source.closest('#mobileFilterSheet') ? 'draft-patch' : 'filter-patch',
          patch: p,
        });
        return;
      }
      case 'catalog-sort':
        send({ type: 'filter-patch', patch: { sort: action.value } });
        return;
      case 'catalog-view':
        send({ type: 'filter-patch', patch: { view: action.value } });
        return;
      case 'catalog-clear-search':
        back(false);
        send({ type: 'filter-patch', patch: { search: '' } });
        source.closest('.search')?.querySelector('input')?.focus();
        return;
      case 'brand':
        send({
          type: 'brand',
          brand: action.brand,
          selected: action.selected,
          draft: !!(f.draft && source.closest('#mobileFilterSheet')),
        });
        return;
      case 'catalog-facet':
        send({
          type: 'facet', key: action.key, value: action.value,
          draft: !!(f.draft && source.closest('#mobileFilterSheet')),
        });
        return;
      case 'category':
        if (f.commerceActive) exitCommerce();
        if (!f.draft) back(false);
        send({
          type: 'category',
          category: action.category,
          draft: !!(f.draft && source.closest('#mobileFilterSheet')),
        });
        return;
      case 'filter-remove':
      case 'filter-reset':
        commit(() => send(action));
        focus('.listing-top h1');
        scrollTop();
        return;
      case 'favorite': {
        const row = source.closest('.saved-item');
        if (row && root.activeElement === source) {
          const neighbor = row.nextElementSibling ?? row.previousElementSibling;
          (neighbor?.querySelector('button') ?? q('#closeConcept'))?.focus();
        }
        toggle(action.id);
        toast(
          session.read().favorites.has(action.id)
            ? 'Guardado en favoritos'
            : 'Eliminado de favoritos',
        );
        return;
      }
      case 'product':
        openDetail(action.id, source.closest('.phone') ? 'mobile' : 'desktop');
        return;
      case 'detail-variant': {
        const next = products.find(item => item.id === action.id);
        if (!f.currentProduct || !next || next.id === f.currentProduct.id ||
          next.productId !== samsungU8000h || f.currentProduct.productId !== next.productId) return;
        commit(() => patch({currentProduct: next, galleryView: Math.min(f.galleryView, galleryImages(next).length - 1),
          qty: Math.max(1, Math.min(f.qty, next.maxQuantity ?? 9))}));
        syncLocation();
        return;
      }
      case 'detail-back':
        back();
        return;
      case 'detail-zoom':
        openViewer(source);
        return;
      case 'detail-save':
        if (f.currentProduct) toggle(f.currentProduct.id);
        return;
      case 'card-add': {
        const p = products.find((item) => item.id === action.id);
        if (!p?.available) return;
        const before = session.read().cart.get(p.id) ?? 0;
        if (before >= (p.maxQuantity ?? 9)) {
          toast('Límite de unidades disponibles.');
          return;
        }
        cartSet(p.id, before + 1);
        toast('1 unidad añadida al carrito');
        return;
      }
      case 'detail-add':
        if (f.currentProduct?.available) {
          const p = f.currentProduct;
          const before = session.read().cart.get(p.id) || 0;
          const added = Math.max(0, Math.min(f.qty, (p.maxQuantity ?? 9) - before));
          if (!added) {
            toast('Límite de unidades disponibles.');
            return;
          }
          cartSet(p.id, before + added);
          patch({ qty: 1 });
          const size = p.productId === samsungU8000h ? samsungSize(p.variantName || p.name) : null;
          toast(size ? `Samsung U8000H de ${size}″ · ${added} ${added === 1 ? 'unidad añadida' : 'unidades añadidas'} al carrito`
            : `${added} ${added === 1 ? 'unidad añadida' : 'unidades añadidas'} al carrito`);
        }
        return;
      case 'checkout':
        checkout(action.action);
        return;
      case 'cart-quantity':
        cartSet(action.id, changeQuantity(session.read().cart.get(action.id) || 1, action.delta));
        return;
      case 'cart-remove': {
        const row = source.closest('li');
        const neighbor = row?.nextElementSibling ?? row?.previousElementSibling;
        const wasFocused = root.activeElement === source;
        commit(() => session.dispatch({ type: 'cart-delete', id: action.id }));
        if (wasFocused) {
          const next = neighbor?.querySelector<HTMLButtonElement>('button:enabled');
          if (next?.isConnected) next.focus();
          else {
            scrollTop();
            focus('.checkout-shell h1');
          }
        }
        return;
      }
    }
  };
  const shell = {
    closeViewer,
    stepViewer,
    zoom: () => patch({ viewerZoomed: !flow().viewerZoomed }),
  };
  return { dispatch, viewer, preview, shell };
}
