import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useRetail } from '../state/useRetail';
import { CLASSIC_HOME } from '../lib/dashboardRoutes';
import { spatialSnapshot } from '../lib/spatialSnapshot';
import './spatial-dashboard.css';

type Snapshot = ReturnType<typeof spatialSnapshot>;
type PanelHost = Window & {
  spRead?: (source: Window, index: number) => string;
  spAct?: (source: Window, action: number) => void;
};

function Frame({ snapshot }: { snapshot: Snapshot }) {
  const { data, refresh, refreshing, notify } = useRetail();
  const navigate = useNavigate();
  const frame = useRef<HTMLIFrameElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const dark = snapshot.fields[1] === '1';
  useEffect(() => {
    if (status !== 'loading') return;
    const timer = setTimeout(() => setStatus('failed'), 45000);
    return () => clearTimeout(timer);
  }, [status]);

  useLayoutEffect(() => {
    if (status === 'failed') return;
    const host: PanelHost = window;
    const p = data.permissions;
    const shop = data.profile.role === 'owner' || data.profile.role === 'admin';
    // Only the fixed actions or relative destinations derived from this snapshot
    // can be opened. Swift never receives a session, network client or arbitrary URL.
    const paths: Record<number, string | false> = {
      0: CLASSIC_HOME,
      1: '/inventario',
      2: '/ventas',
      3: p.purchase && '/compras',
      4: '/entregas',
      5: shop && '/tienda-online?vista=pedidos',
      6: '/reportes',
      7: p.view_audit && '/auditoria',
      8: '/clientes',
      9: p.purchase && '/proveedores',
      10: '/configuracion',
      12: p.sell && '/ventas?nuevo=1',
      13: p.purchase && '/compras?nuevo=1',
      14: p.manage_catalog && '/inventario?nuevo=1',
      15: '/inventario?estado=low_stock',
      16: '/inventario?estado=available',
      17: '/inventario?estado=out',
    };
    host.spRead = (source, index) =>
      frame.current?.contentWindow === source && Number.isInteger(index)
        ? (snapshot.fields[index] ?? '')
        : '';
    host.spAct = (source, id) => {
      if (frame.current?.contentWindow !== source || !Number.isInteger(id)) return;
      if (id === -1) return setStatus('ready');
      if (id === -2) return setStatus('failed');
      if (id === 11) {
        window.dispatchEvent(new Event('smartliving:search'));
        return;
      }
      if (id === 18) {
        if (!refreshing)
          void refresh()
            .then(() => notify('Información actualizada'))
            .catch(() => {});
        return;
      }
      const path = id >= 100 ? snapshot.routes[id - 100] : paths[id];
      if (path && /^\/(?![\\/])/.test(path)) void navigate(path);
      else notify('Esta opción no está disponible para tu cuenta.');
    };
    return () => {
      delete host.spRead;
      delete host.spAct;
    };
  }, [data, navigate, notify, refresh, refreshing, snapshot, status]);

  // Static document only. Values are passed as length-delimited UTF-8, never as HTML.
  const document =
    '<!doctype html><html lang="es" data-color-scheme="' +
    (dark ? 'dark' : 'light') +
    '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
    '<base href="/assets/spatial/"></head><body><script type="module" src="/assets/spatial/bootstrap.js"></script></body></html>';
  return (
    <div className="sp-live">
      {status !== 'failed' && (
        <iframe title="Resumen de S-Mart Living" ref={frame} srcDoc={document} />
      )}
      {status !== 'ready' && (
        <div className="sp-loading" role={status === 'failed' ? 'alert' : 'status'}>
          <strong>
            {status === 'failed' ? 'No se pudo abrir el panel.' : 'Cargando el resumen…'}
          </strong>
          <Link to={CLASSIC_HOME}>Volver al resumen clásico</Link>
        </div>
      )}
    </div>
  );
}

function sameList(a: string[], b: string[]) {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

export default function SpatialDashboard({ dark }: { dark: boolean }) {
  const { data, lastUpdated } = useRetail();
  const snapshot = useMemo(
    () => spatialSnapshot(data, lastUpdated, dark),
    [data, lastUpdated, dark],
  );
  // Ignore unchanged 30-second refreshes so chart selection and scrolling survive.
  const [current, setCurrent] = useState({ snapshot, version: 0 });
  if (
    !sameList(snapshot.fields, current.snapshot.fields) ||
    !sameList(snapshot.routes, current.snapshot.routes)
  )
    setCurrent({ snapshot, version: current.version + 1 });
  return <Frame key={current.version} snapshot={current.snapshot} />;
}
