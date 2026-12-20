import * as React from 'react';
import { ChevronLeft, ChevronRight, Heart, ShoppingCart, X, ZoomIn, ZoomOut } from 'lucide-react';
import { commercialSubtotal, isCommercial } from '../data/commercial/contract';
import { samsungSize, samsungU8000h } from '../data/samsung-u8000h';
import { galleryImages } from '../integration/gallery-model';
import { catalogImage } from '../integration/catalog-image';
import type { Route } from '../integration/controller';
import { selectProducts } from '../integration/shop-actions';
import { useShopActions, type ShopActionOptions } from '../integration/use-shop-actions';
import { ActionButton, NativeEvents } from './NativeEvents';
import { Detail, money, priceOf } from './NativeCatalog';
import { Commerce } from './NativeCommerce';
import { CatalogListing } from './CatalogListing';
import { Drawer, StoreHeader, StoreDock } from './StoreNavigation';
import { useShopBrowserEffects } from './useShopBrowserEffects';
import { useMobileViewerZoom } from './useMobileViewerZoom';
import { ViewerPhoto } from './ViewerPhoto';
import { galleryStyles } from './galleryStyles';
import { listingStyles } from './listingStyles';

export function ShopControlsShell(options: ShopActionOptions) {
  const { store, products, session, root } = options;
  const { dispatch, shell, viewer, preview } = useShopActions(options);
  const { state, flow } = React.useSyncExternalStore(store.subscribe, store.getSnapshot);
  const sessionState = React.useSyncExternalStore(session.subscribe, session.read);
  const list = React.useMemo(() => selectProducts(products, state), [products, state]);
  const mobile = state.mode === 'iphone';
  const current = flow.commerceActive ? null : flow.currentProduct;
  const catalog = !current && !flow.commerceActive;
  const images = current ? galleryImages(current) : [];
  const browser = useShopBrowserEffects({
    root, viewer, zoomed: flow.viewerZoomed, zoom: shell.zoom, step: shell.stepViewer, close: shell.closeViewer,
  });
  const mobileZoom = useMobileViewerZoom(root, mobile && viewer,
    (current?.id ?? '') + ':' + flow.galleryView, shell.stepViewer);
  const zoomed = mobile ? mobileZoom.zoomed : flow.viewerZoomed;
  React.useLayoutEffect(() => {
    if (!viewer) return;
    document.documentElement.setAttribute('data-mobile-store-modal', '');
    return () => document.documentElement.removeAttribute('data-mobile-store-modal');
  }, [viewer]);

  const lines = [...sessionState.cart.entries()].flatMap(([id, n]) => {
    const p = products.find(x => x.id === id);
    return p && n > 0 ? [{ p, n }] : [];
  });
  const count = lines.reduce((a, l) => a + l.n, 0);
  const favorites = [...sessionState.favorites];
  const inCart = current ? sessionState.cart.get(current.id) ?? 0 : 0;
  const remaining = (current?.maxQuantity ?? 9) - inCart;
  const full = inCart > 0 && remaining <= 0;
  const qty = Math.max(1, Math.min(flow.qty, remaining));
  const size = current?.productId === samsungU8000h ? samsungSize(current.variantName || current.name) : undefined;
  const [term, setTerm] = React.useState('');
  const route = (kind: Route, value?: string) => {
    setTerm('');
    options.route(kind, value);
  };
  const mode = mobile ? 'mobile' : 'desktop';
  const saved = products.filter(p => favorites.includes(p.id));
  return <NativeEvents.Provider value={dispatch}>
    <style>{galleryStyles + listingStyles}</style>
    <div id="stage" className={'stage ' + (mobile ? 'only-phone phone' : 'only-desktop') + (current ? ' tv-product' : '')}>
      <StoreHeader mode={mobile ? 'iphone' : 'desktop'} products={products} count={count} route={route}
        back={current ? button => dispatch({ type: 'detail-back' }, button) : undefined}
        compact={!catalog} query={catalog ? state.search : term} category={catalog ? state.cat : undefined}
        candidates={catalog ? list : products} saved={!!saved.length}
        onQuery={value => catalog ? dispatch({ type: 'catalog-search', value }, options.viewport) : setTerm(value)} />
      <main id={mobile ? 'phoneContent' : undefined}>
        {catalog && <CatalogListing products={products} list={list} favorites={favorites} state={state} draft={flow.draft} />}
        {current && <section className="pdp" id={mode + 'Detail'} aria-label="Detalle de producto">
          <Detail key={current.productId === samsungU8000h ? current.productId : current.id}
            p={current} onHome={() => route('home')} desktop={!mobile} allProducts={products} inCart={inCart}
            variants={isCommercial(current) ? products.filter(x => x.productId === current.productId) : []}
            related={products.filter(x => x.cat === current.cat && x.id !== current.id &&
              (!current.productId || x.productId !== current.productId)).slice(0, 4)}
            images={images} view={flow.galleryView} qty={flow.qty} favorites={favorites}
            onGallery={(index, source) => dispatch({ type: 'detail-gallery', index }, source)}
            onQuantity={(delta, source) => dispatch({ type: 'detail-quantity', delta }, source)} />
          {mobile && <div id="mobileDetailBar" className="pdp-mobile-bar">
            <div aria-live="polite">
              <strong id="mobileDetailPrice">{qty > 1 ? money(qty * current.price) : priceOf(current)}</strong>
              <small>{qty > 1 ? qty + ' uds. · ' : size ? size + '″ · ' : ''}ITBIS incluido</small>
            </div>
            <ActionButton type="button" id="mobileDetailAdd" className="pdp-add" data-pdp-add=""
              disabled={!current.available} action={full ? { type: 'shop-dialog', kind: 'carrito' } : { type: 'detail-add' }}>
              <ShoppingCart size={20}/>{!current.available ? 'Agotado' : full ? 'Ver carrito' : 'Añadir al carrito'}
            </ActionButton>
          </div>}
        </section>}
        {flow.commerceActive && <section id={mode + 'Commerce'} className="commerce" aria-label="Carrito y pedido">
          <Commerce lines={lines} subtotal={commercialSubtotal(lines)} favorites={favorites} />
        </section>}
      </main>
      {mobile && !current && <StoreDock route={route} count={count}
        active={flow.dialog ? 'favoritos' : flow.commerceActive ? 'carrito' : 'category'}/>}
    </div>
    {flow.dialog && <Drawer id="conceptDialog" title="Favoritos" closeId="closeConcept"
      close={() => dispatch({ type:'shop-dialog-close' }, options.viewport)}>
      <div id="conceptDialogContents">
        {saved.length ? saved.map(p => <div className="saved-item" key={p.id}>
          <button onClick={e => {
            dispatch({ type:'shop-dialog-close' }, e.currentTarget);
            dispatch({ type:'product', id:p.id }, e.currentTarget);
          }}>
            <img src={catalogImage(p.img,192)} alt=""/>
            <span>{p.name}<small>{p.variantName}</small><b>{priceOf(p)}</b></span>
          </button>
          <ActionButton action={{ type: 'favorite', id:p.id }} aria-label={'Quitar de favoritos ' + p.name}>
            <Heart size={20} fill="currentColor"/>
          </ActionButton>
        </div>) : <div className="saved-empty">
          <Heart size={32}/><p>Aún no has guardado productos.</p>
          <button className="listing-primary" onClick={e => {
            dispatch({type:'shop-dialog-close'}, e.currentTarget);
            route('category','Todos');
          }}>Ver catálogo <ChevronRight size={18}/></button>
        </div>}
      </div>
    </Drawer>}
    <div role="status" aria-atomic="true" id="conceptToast" className={flow.toast ? 'visible' : ''}>{flow.toast}</div>
    <dialog id="imageViewer" aria-label="Galería de imágenes a pantalla completa" {...browser.dialogEvents}>
      {viewer && current && <div className="viewer-layout">
        <div className="viewer-toolbar">
          <button id="viewerZoom" className="viewer-btn" aria-pressed={zoomed}
            aria-label={zoomed ? 'Reducir ampliación' : 'Ampliar imagen'} onClick={mobile ? mobileZoom.toggle : browser.toggleZoom}>
            {zoomed ? <ZoomOut/> : <ZoomIn/>}
          </button>
          <button id="viewerClose" className="viewer-btn" aria-label="Cerrar visor" onClick={browser.dismiss}><X/></button>
        </div>
        <div className="viewer-main">
          <button id="viewerPrev" className="viewer-btn viewer-arrow prev" aria-label="Imagen anterior"
            disabled={!flow.galleryView} onClick={() => browser.navigate(-1)}><ChevronLeft/></button>
          <div id="viewerCanvas" {...mobile ? {} : browser.viewerEvents}
            className={'viewer-canvas' + (mobile ? ' touch-zoom-canvas' : (zoomed ? ' zoomed' : '') + (browser.dragging ? ' is-mouse-dragging' : ''))}>
            <ViewerPhoto preview={preview} src={images[flow.galleryView]} index={flow.galleryView} title={current.name}/>
          </div>
          <button id="viewerNext" className="viewer-btn viewer-arrow" aria-label="Imagen siguiente"
            disabled={flow.galleryView >= images.length - 1} onClick={() => browser.navigate(1)}><ChevronRight/></button>
        </div>
        <div className="viewer-footer"><span id="viewerCount" aria-live="polite">{flow.galleryView + 1} / {images.length}</span>
          <span id="viewerDragHint" hidden={!mobile && !zoomed}>{mobile ? ' · Pellizca para ampliar' : ' · Arrastra para mover'}</span>
        </div>
      </div>}
    </dialog>
  </NativeEvents.Provider>;
}
