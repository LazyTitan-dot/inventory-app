import { useMemo, useState } from 'react';
import { WebOrdersPanel } from './WebOrdersPanel';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useRetail } from '../state/useRetail';
import { StorefrontAdminModule } from '../storefront-admin/StorefrontAdminModule';
import type { AdminRepository } from '../storefront-admin/AdminPage';
import type { AdminState, Command } from '../storefront-admin/presentation';
import { decodeAdminState } from '../storefront-admin/repository';
import approvedStyles from '../storefront-admin/embedded.css?inline';

export default function StorefrontAdmin({ theme }: { theme: 'light' | 'dark' }) {
  const { data } = useRetail();
  const [params, setParams] = useSearchParams();
  const orders = params.get('vista') === 'pedidos';
  function setOrders(show: boolean) {
    const next = new URLSearchParams(params);
    if (show) next.set('vista', 'pedidos');
    else if (orders) next.delete('vista');
    if (next.toString() !== params.toString()) setParams(next, { replace: true });
  }
  const [surface, setSurface] = useState<ShadowRoot | null>(null);
  const mount = useMemo(
    () => (element: HTMLDivElement | null) => {
      if (element) setSurface(element.shadowRoot ?? element.attachShadow({ mode: 'open' }));
    },
    [],
  );
  const repository = useMemo<AdminRepository>(() => {
    async function request(command?: Command): Promise<AdminState> {
      if (!supabase) throw Error('Conexión comercial no disponible.');
      const result = command
        ? await supabase.rpc('storefront_admin_command_v1', { command })
        : await supabase.rpc('storefront_admin_state_v1');
      if (result.error) throw Error(result.error.message || 'Acceso denegado.');
      return decodeAdminState(result.data, {
        products: data.products,
        promotions: data.promotions,
      });
    }
    return {
      read: () => request(), command: request,
      async prepareMedia(productId, indices) {
        if (!supabase) throw Error('Conexión comercial no disponible.');
        let prepared = 0, failed = 0;
        for (const index of indices) {
          try {
            const result = await supabase.functions.invoke('storefront-prepare-media-v1', { body: { productId, index } });
            if (result.error || result.data?.ready !== true) failed++;
            else prepared++;
          } catch { failed++; }
        }
        return {state: await request(), prepared, failed};
      },
    };
  }, [data.products, data.promotions]);
  return (
    <>
      {(data.profile.role === 'owner' || data.profile.role === 'admin') && (
        <div className="online-switch" aria-label="Gestión comercial" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          <button type="button" className={'button ' + (!orders ? 'primary' : 'secondary')} aria-pressed={!orders} onClick={() => setOrders(false)}>Tienda online</button>
          <button type="button" className={'button ' + (orders ? 'primary' : 'secondary')} aria-pressed={orders} onClick={() => setOrders(true)}>Pedidos web</button>
        </div>
      )}
      {orders && (data.profile.role === 'owner' || data.profile.role === 'admin') && <WebOrdersPanel />}
      <div ref={mount} hidden={orders}>
      {surface &&
        createPortal(
          <>
            <style>{approvedStyles}</style>
            <style>
              {`
                .storefront-admin[data-theme] {
                  background: transparent;
                  font-family: var(--sl-font);
                  --header: var(--pulso-hero);
                }
                .storefront-admin .page { padding: 0 }
                @media screen and (forced-colors: none) {
                  .storefront-admin :is(.panel, .stat) { background:var(--pulso-pane); box-shadow:var(--pulso-lift) }
                  .storefront-admin button.primary { background:var(--pulso-action); color:var(--pulso-on-action) }
                }
              `}
            </style>
            <StorefrontAdminModule
              role={data.profile.role}
              manage_storefront={data.profile.role === 'owner' || data.profile.role === 'admin'}
              repository={repository}
              theme={theme}
            />
          </>,
          surface,
        )}
      </div>
    </>
  );
}
