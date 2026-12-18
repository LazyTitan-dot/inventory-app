'use client';
import { catalogFromLocation } from '../integration/catalog-facets';
import * as React from 'react';
import type { HomePayload } from '../integration/shadow-home';
import { initialSession, type Session } from '../integration/session-model';
import { cartFromBrowser, saveCartToBrowser, sameCart } from '../integration/cart-recovery';
import { CheckoutDraftContext, emptyCheckoutDraft } from './CheckoutDraft';
import type { SessionBridge } from '../integration/session';
import type { CommercialSnapshot } from '../data/commercial/contract';
import { validateSnapshot } from '../data/commercial/repository';
import { commercialPayloads } from '../data/commercial/payload';
import { sameCatalog, reconcileSession, REVALIDATE_MS } from '../data/commercial/revalidation';
import { SessionShell } from './SessionShell';
import { StorefrontOpening } from './StorefrontOpening';
import { productAtPath } from '../integration/product-links';
import { CampaignContext, readCampaigns, type Campaigns } from '../data/commercial/campaigns';
import { inStockCampaigns } from '../data/commercial/content';
interface Props {
  catalog?: boolean;
  productSlug?: string;
  home?: HomePayload;
  shop?: HomePayload;
  visualError?: boolean;
  read: () => Promise<CommercialSnapshot>;
}
interface Current {
  data: CommercialSnapshot;
  revision: number;
  seed?: Session;
}
export function CommercialSession({ home, shop, visualError, read, catalog = false, productSlug }: Props) {
  const [current, setCurrent] = React.useState<Current | null>(null),
    [failed, setFailed] = React.useState(false),
    [notice, setNotice] = React.useState('');
  const [draft, setDraft] = React.useState(emptyCheckoutDraft);
  const [painted, setPainted] = React.useState(false);
  const [shellError, setShellError] = React.useState(false);
  const unavailable = visualError || shellError;
  const [campaigns, setCampaigns] = React.useState<Campaigns | null>(null);
  const latest = React.useRef<Current | null>(null),
    session = React.useRef<SessionBridge | null>(null),
    saved = React.useRef<Session | undefined>(undefined),
    refresh = React.useRef<() => Promise<void>>(async () => {});
  React.useEffect(() => {
    let active = true,
      failedLast = false;
    let inFlight: Promise<void> | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      if (!active) return Promise.resolve();
      return inFlight ??= runUpdate();
    };
    const runUpdate = async () => {
      try {
        const [snapshot, content] = await Promise.all([read(), readCampaigns()]);
        const data = validateSnapshot(snapshot);
        if (!active) return;
        setCampaigns(content);
        if (!latest.current || failedLast || !sameCatalog(latest.current.data, data)) {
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
          const variant = productAtPath(path, data.products);
          if (variant) {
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
          session.current = null;
          latest.current = next;
          setCurrent(next);
          if (!sameCart(before.cart, next.seed.cart)) {
            setNotice('Ajustamos tu carrito a las existencias actuales. Revisa los artículos y cantidades.');
          } else if (!initial) {
            setNotice('El catálogo se actualizó. Revisa los precios y las cantidades.');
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
          timer = setTimeout(update, REVALIDATE_MS);
        }
      }
    };
    refresh.current = update;
    const focus = () => {
      if (document.visibilityState === 'visible') void update();
    };
    window.addEventListener('focus', focus);
    document.addEventListener('visibilitychange', focus);
    void update();
    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener('focus', focus);
      document.removeEventListener('visibilitychange', focus);
      refresh.current = async () => {};
    };
  }, [read, catalog, productSlug]);
  const liveCampaigns = campaigns && current ? inStockCampaigns(campaigns, current.data.products) : null;
  const showShell = !failed && !unavailable && current && home && shop;
  return (
    <>
      {(!showShell || !painted) && (
        <StorefrontOpening
          catalog={catalog}
          product={!!productSlug}
          products={current?.data.products}
          campaigns={liveCampaigns}
          error={failed || unavailable}
          retry={() => unavailable ? window.location.reload() : refresh.current()}
        />
      )}
      {showShell && (
        <>
          {notice && painted && (
            <aside
              role="status"
              style={{ padding: '6px 10px', fontSize: 12, background: '#e7f3f8' }}
            >
              {notice} <button onClick={() => setNotice('')}>Cerrar</button>
            </aside>
          )}
          <CheckoutDraftContext.Provider value={{ draft, setDraft, reviewCart: () => refresh.current() }}>
            <CampaignContext.Provider value={liveCampaigns}>
              <SessionShell
                key={current.revision}
                {...commercialPayloads(home, shop, current.data)}
                initialSession={current.seed}
                saveCart={(cart) => {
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
                }}
              />
            </CampaignContext.Provider>
          </CheckoutDraftContext.Provider>
        </>
      )}
    </>
  );
}
