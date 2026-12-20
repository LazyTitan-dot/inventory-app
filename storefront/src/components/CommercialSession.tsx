'use client';
import { catalogFromLocation } from '../integration/catalog-facets';
import * as React from 'react';
import { initialSession, type Session } from '../integration/session-model';
import { selectionChange } from '../data/commercial/catalog-change';
import { optionalCampaigns } from '../data/commercial/optional-campaigns';
import { rememberCatalogFocus } from '../integration/catalog-focus';
import { afterReceipt } from '../integration/order-attempt';
import { useOrders } from './useOrders';
import { cartFromBrowser, saveCartToBrowser, sameCart } from '../integration/cart-recovery';
import { CheckoutDraftContext, emptyCheckoutDraft } from './CheckoutDraft';
import type { SessionBridge } from '../integration/session';
import type { CommercialSnapshot } from '../data/commercial/contract';
import { validateSnapshot } from '../data/commercial/repository';
import { commercialPayloads } from '../data/commercial/payload';
import { sameCatalog, reconcileSession, REVALIDATE_MS } from '../data/commercial/revalidation';
import { ActivePublication } from './ActivePublication';
import { SessionShell } from './SessionShell';
import { StorefrontOpening } from './StorefrontOpening';
import { productAtPath } from '../integration/product-links';
import { CampaignContext, readCampaigns, type Campaigns } from '../data/commercial/campaigns';
import { inStockCampaigns } from '../data/commercial/content';
interface Props {
  children?: React.ReactNode;
  initial?: CommercialSnapshot;
  catalog?: boolean;
  productSlug?: string;
  read: () => Promise<CommercialSnapshot>;
}
interface Current {
  data: CommercialSnapshot;
  revision: number;
  seed?: Session;
}
export function CommercialSession({ read, catalog = false, productSlug, initial: pageCatalog, children }: Props) {
  const [current, setCurrent] = React.useState<Current | null>(null),
    [failed, setFailed] = React.useState(false),
    [notice, setNotice] = React.useState('');
  const [draft, setDraft] = React.useState(emptyCheckoutDraft);
  const [painted, setPainted] = React.useState(false);
  const [shellError, setShellError] = React.useState(false);
  const [campaigns, setCampaigns] = React.useState<Campaigns | null>(null);
  const latest = React.useRef<Current | null>(null),
    session = React.useRef<SessionBridge | null>(null),
    saved = React.useRef<Session | undefined>(undefined),
    refresh = React.useRef<(review?: boolean) => Promise<void>>(async () => {}),
    restoreFocus = React.useRef<ReturnType<typeof rememberCatalogFocus>>(undefined);
  const order = useOrders(items => {
    // A response can arrive while a fresh catalog is replacing the shop, or
    // while the product feed is offline. Settle the latest cart in either case.
    const bridge = session.current;
    const state = bridge?.read() ?? saved.current;
    if (state) {
      const cart = afterReceipt(state.cart, items);
      if (bridge) {
        for (const [id, old] of state.cart) {
          const quantity = cart.get(id) ?? 0;
          if (quantity !== old)
            bridge.dispatch(quantity ? { type: 'cart-set', id, quantity } : { type: 'cart-delete', id });
        }
      } else {
        saved.current = { ...state, cart };
        if (latest.current) latest.current.seed = saved.current;
        saveCartToBrowser(cart);
      }
    }
    setNotice('');
    setDraft(emptyCheckoutDraft());
  }, () => refresh.current(true));
  React.useEffect(() => {
    const promotions = optionalCampaigns(readCampaigns, setCampaigns);
    let active = true,
      failedLast = false;
    let inFlight: Promise<void> | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Only the first mount can use the server's fresh snapshot. Every focus,
    // reconnect, conflict and retry reads publication again, even after failure.
    let firstRead = true;
    const update = async (review = false): Promise<void> => {
      // A 409 requires a fresh read started after the rejection, even if a
      // background request is already in flight.
      if (review && inFlight) await inFlight;
      if (!active) return;
      return inFlight ??= runUpdate(review);
    };
    const runUpdate = async (review: boolean) => {
      const fromPage = firstRead && !review && pageCatalog && performance.now() < REVALIDATE_MS;
      firstRead = false;
      try {
        void promotions.refresh();
        const data = validateSnapshot(await (fromPage ? pageCatalog : read()));
        if (!active) return;
        if (review || !latest.current || failedLast || !sameCatalog(latest.current.data, data)) {
          const previous = session.current?.read() ?? saved.current;
          const initial = latest.current === null && !failedLast;
          const before = previous ?? { ...initialSession(), cart: cartFromBrowser() };
          const next = {
            data,
            revision: (latest.current?.revision ?? 0) + 1,
            seed: reconcileSession(before, data),
          };
          if (!previous) {
            next.seed.mode = window.innerWidth <= 830 ? 'iphone' : 'desktop';
          }
          // Revalidation must retain a published detail instead of sending customers home.
          const path = window.location.pathname + window.location.search;
          const last = latest.current?.data;
          const selected = last && productAtPath(path, last.products);
          const change = last && selectionChange(last, data, before.cart, selected?.id);
          const variant = productAtPath(path, data.products);
          if (review) {
            next.seed.route = 'carrito';
          } else if (variant && (!selected || selected.id === variant.id)) {
            next.seed.route = 'detail';
            next.seed.value = variant.id;
          } else if (window.location.pathname === '/catalogo') {
            if (window.history.state?.smlView === 'cart') {
              next.seed.route = 'carrito';
            } else {
              next.seed.route = 'category';
              next.seed.value = catalogFromLocation;
            }
          } else if (window.location.pathname.startsWith('/producto/') ||
              (initial && !previous && (catalog || productSlug))) {
            next.seed.route = 'category';
            next.seed.value = 'Todos';
          } else if (window.location.pathname === '/') {
            next.seed.route = 'home';
          }
          restoreFocus.current = !review && !change ? rememberCatalogFocus() : undefined;
          if (next.seed.value === catalogFromLocation)
            next.seed.searchDraft = restoreFocus.current?.searchDraft;
          session.current = null;
          saved.current = next.seed;
          latest.current = next;
          setCurrent(next);
          if (!sameCart(before.cart, next.seed.cart)) {
            setNotice('Ajustamos tu carrito a las existencias actuales. Revisa los artículos y cantidades.');
          } else if (change === 'withdrawn' || change === 'unavailable') {
            setNotice('Esta variante ya no está disponible. Revisa tu selección.');
          } else if (review || change) {
            setNotice('El catálogo se actualizó. Revisa los precios y las cantidades.');
          } else {
            setNotice('');
          }
        }
        failedLast = false;
        setFailed(false);
      } catch {
        if (!active) return;
        saved.current = session.current?.read() ?? saved.current;
        session.current = null;
        failedLast = true;
        setFailed(true);
        setCurrent(null);
        setPainted(false);
        setNotice('');
      } finally {
        inFlight = undefined;
        if (active) {
          clearTimeout(timer);
          const elapsed = fromPage ? performance.now() : 0;
          timer = setTimeout(update, Math.max(0, REVALIDATE_MS - elapsed));
        }
      }
    };
    refresh.current = update;
    const focus = () => {
      if (document.visibilityState === 'visible') void update();
    };
    window.addEventListener('focus', focus);
    window.addEventListener('online', focus);
    document.addEventListener('visibilitychange', focus);
    void update();
    return () => {
      active = false;
      promotions.cancel();
      clearTimeout(timer);
      window.removeEventListener('focus', focus);
      window.removeEventListener('online', focus);
      document.removeEventListener('visibilitychange', focus);
      refresh.current = async () => {};
    };
  }, [read, catalog, productSlug, pageCatalog]);
  const liveCampaigns = campaigns && current ? inStockCampaigns(campaigns, current.data.products) : null;
  const showShell = !failed && !shellError && current;
  return (
    <>
      {(!showShell || !painted) && (
        <StorefrontOpening
          catalog={catalog}
          product={!!productSlug}
          products={current?.data.products}
          campaigns={liveCampaigns}
          error={failed || shellError}
          retry={() => shellError ? window.location.reload() : refresh.current()}
        >{children}</StorefrontOpening>
      )}
      {showShell && (
        <>
          {painted && <ActivePublication products={current.data.products} />}
          {notice && painted && !order.receipt && (
            <aside role="status" className="store-notice">
              <span>{notice}</span> <button type="button" onClick={() => setNotice('')}>Cerrar</button>
            </aside>
          )}
          <CheckoutDraftContext.Provider value={{ draft, setDraft, order }}>
            <CampaignContext.Provider value={liveCampaigns}>
              <SessionShell
                key={current.revision}
                {...commercialPayloads(current.data)}
                initialSession={current.seed}
                saveCart={(cart) => {
                  order.cartChanged(cart);
                  saveCartToBrowser(cart);
                  if (!cart.size) setDraft(emptyCheckoutDraft());
                }}
                firstPaintPending={!painted}
                onPaint={() => setPainted(true)}
                onMountError={() => setShellError(true)}
                onSession={(bridge) => {
                  session.current = bridge;
                  saved.current = bridge.read();
                  saveCartToBrowser(saved.current.cart);
                  restoreFocus.current?.restore();
                  restoreFocus.current = undefined;
                }}
              />
            </CampaignContext.Provider>
          </CheckoutDraftContext.Provider>
        </>
      )}
    </>
  );
}
