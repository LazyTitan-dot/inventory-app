import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Modal } from '../components/ui';
import Glide from './Glide';
import {
  AirVent, ArrowDownToLine, Blender, Boxes, ChartNoAxesCombined, CookingPot,
  LayoutGrid, List, Microwave, Package, Plus, Refrigerator, ScanLine, Search, SearchX, SlidersHorizontal, Ellipsis,
  Smartphone, Snowflake, Tv, WashingMachine, Wind, X, ZoomIn, type LucideIcon,
} from 'lucide-react';
import { NavigationChevron } from '../components/NavigationChevron';
import { ProductImage } from '../components/ProductImage';
import { stockHealth, unresolvedCostUnits } from '../lib/catalog';
import type { Product, RetailData, Variant } from '../lib/contracts';
import { categoryName, integer, money, taxRateLabel } from '../lib/format';
import { parseProductImageSource } from '../lib/media';
import { calculateUnitPrice } from '../lib/pricing';
import { StockMeter } from '../pages/CatalogDetails';
import { InventoryRowActions } from '../pages/InventoryRowActions';
import { useRetail } from '../state/useRetail';
import { Ring } from './Charts';
import './Inventory.css';
import './InventoryPanels.css';

type Row = { product: Product; variant: Variant; stock?: RetailData['stocks'][number] };

interface InventoryProps {
  visible: Row[];
  activeRows: Row[];
  counts: Record<'active' | 'available' | 'low_stock' | 'out' | 'low' | 'units' | 'reserved', number>;
  financials: { value: number; revenue: number; potentialProfit: number; unpriced: number } | null;
  filters: {
    query: string; category: string; status: string; sort: string;
    setQuery: (query: string) => void;
    setSort: (sort: string) => void;
  };
  actions: {
    scan: () => void;
    exportRows: () => void;
    openDetail: (variant: Variant) => void;
    setPhoto: (product: Product) => void;
    setEditor: (product: Product | 'new') => void;
    setAdjustment: (variant: Variant) => void;
    setIdentifiers?: (variant: Variant) => void;
    setArchiving: (product: Product) => void;
  };
}

const groups = [
  { status: 'available', label: 'En stock', color: '#46defa' },
  { status: 'low_stock', label: 'Stock bajo', color: '#b69bff' },
  { status: 'out', label: 'Sin stock', color: '#ffbb7b' },
] as const;

const categoryIcons: Record<string, LucideIcon> = {
  tv: Tv, phone: Smartphone, refrigerator: Refrigerator, washing_machine: WashingMachine,
  blender: Blender, microwave: Microwave, stove: CookingPot, air_conditioner: AirVent,
  freezer: Snowflake, dryer: Wind,
};

const compactStatuses: Record<string, string> = {
  active: 'Activos', low: 'Reposición', low_stock: 'Stock bajo', available: 'En stock',
  out: 'Sin stock', unpriced: 'Sin precio', archived: 'Archivados',
};

function ProductPhoto({ product, onOpen }: { product: Product; onOpen: (product: Product) => void }) {
  const source = product.images.find((image) => parseProductImageSource(image));
  if (!source) {
    const Icon = Object.hasOwn(categoryIcons, product.category) ? categoryIcons[product.category]! : Package;
    return (
      <div className="pi-photo pi-placeholder" aria-label="Sin fotografía" role="img">
        <Icon aria-hidden="true" strokeWidth={1.25} />
        <small>{categoryName(product.category)}</small>
      </div>
    );
  }
  const name = `${product.brand} ${product.model}`;
  return (
    <button type="button" className="pi-photo pi-zoom" data-cue="panel"
      aria-label={`Ampliar foto de ${name}`} aria-haspopup="dialog"
      onClick={(event) => {
        event.currentTarget.focus({ preventScroll: true });
        onOpen(product);
      }}>
      <ProductImage productId={product.id} source={source} alt={name} />
      <span><ZoomIn size={16} aria-hidden="true" /></span>
    </button>
  );
}

function InventoryItem({ row, actions }: { row: Row; actions: InventoryProps['actions'] }) {
  const { data } = useRetail();
  const { product, variant, stock } = row;
  const available = stock?.available ?? 0;
  const status = product.active && variant.active ? stockHealth(available, variant.min_stock) : 'archived';
  const label = { archived: 'Archivado', available: 'En stock', low: 'Stock bajo', out: 'Sin stock' }[status];
  const price = calculateUnitPrice(variant.price, data.settings.tax_rate);
  const pending = data.permissions.view_costs ? unresolvedCostUnits(variant) : 0;
  const name = `${product.brand} ${product.model}`;
  const showDetails = () => actions.openDetail(variant);

  return (
    <article className="pi-item" data-health={status}>
      <ProductPhoto product={product} onOpen={actions.setPhoto} />
      <button type="button" className="pi-ficha" aria-label={`Ver ficha de ${product.model} · ${variant.sku}`}
        aria-haspopup="dialog" title={`${name} · ${variant.name} · ${variant.sku}`}
        data-cue="panel" onClick={showDetails}>
        <strong>{name}<NavigationChevron size={15} /></strong>
        <span>{variant.name}{variant.name && ' · '}{categoryName(product.category)}</span>
        <small className="pi-sku" title={variant.sku}>{variant.sku}</small>
        {pending > 0 && <small className="pi-pending">Costo pendiente ({integer(pending)})</small>}
      </button>
      <div className="pi-stock" title={label} aria-label={label + " · " + integer(available) + " disponibles"}>
        <span><i aria-hidden="true" /><span>{label}</span></span>
        <strong>{integer(available)} <small>disp.</small></strong>
        <StockMeter available={available} minimum={variant.min_stock} target={variant.reorder_target} />
      </div>
      <div className="pi-minimum">
        <span>Mínimo <b>{integer(variant.min_stock)}</b></span>
        <span>En revisión <b>{integer(stock?.quarantine ?? 0)}</b></span>
      </div>
      <strong className={price ? 'pi-price' : 'pi-price pi-missing'}>
        {price ? money(price.total) : 'Precio pendiente'}
      </strong>
      <InventoryRowActions
        sku={variant.sku} productName={product.model} active={product.active}
        canManage={data.permissions.manage_catalog} onView={showDetails}
        onEdit={() => actions.setEditor(product)} onAdjust={() => actions.setAdjustment(variant)}
        onIdentifiers={actions.setIdentifiers ? () => actions.setIdentifiers?.(variant) : undefined}
        onArchive={() => actions.setArchiving(product)}
      />
    </article>
  );
}

function Finance({ value, revenue, potentialProfit, unpriced }: NonNullable<InventoryProps['financials']>) {
  return (
    <section id="pi-finance" className="pi-finance ice14" aria-label="Resumen financiero del inventario">
      <div>
        <span>Valor del inventario</span>
        <strong>{money(value)}</strong>
        <small>{unpriced ? `Valor parcial · ${integer(unpriced)} sin costo confirmado` : 'Existencias disponibles a costo'}</small>
      </div>
      <div>
        <span>Ingreso potencial</span>
        <strong>{money(revenue)}</strong>
        <small>Precio final con ITBIS × unidades disponibles</small>
      </div>
      <div>
        <span>Ganancia potencial</span>
        <strong>{money(potentialProfit)}</strong>
        <small>{unpriced ? 'Solo unidades con costo confirmado' : '(Precio final con ITBIS − costo) × unidades con precio'}</small>
      </div>
      <small>Estimaciones del inventario activo a precios actuales. No representan ventas realizadas.</small>
    </section>
  );
}

const models = new Set(['tv', 'phone', 'refrigerator', 'washing_machine', 'dryer', 'blender',
  'small_appliance', 'air_conditioner', 'stove', 'freezer', 'dishwasher', 'microwave']);
const art = (category: string) => '/assets/pulso/categories/' + (models.has(category) ? category : 'other') + '.webp';

function Categories({ rows, onPick }: { rows: Row[]; onPick: (key: string) => void }) {
  const totals = new Map<string, number>();
  for (const { product } of rows) totals.set(product.category, (totals.get(product.category) ?? 0) + 1);
  const groups = [...totals].sort(([a, x], [b, y]) => y - x || categoryName(a).localeCompare(categoryName(b), 'es'));
  return (
    <Glide kind="categories" label="Categorías">
      {groups.map(([key, total]) => (
        <button key={key} type="button" className="pi-category" data-cue="focus"
          aria-label={categoryName(key)} aria-description={integer(total) + (total === 1 ? ' variante' : ' variantes')}
          onClick={() => onPick(key)}>
          <span className="pi-object"><img src={art(key)} alt="" draggable={false} /></span>
          <span className="pi-caption"><strong>{categoryName(key)}</strong><b>{integer(total)}</b></span>
        </button>
      ))}
    </Glide>
  );
}

function Scan({ scan }: { scan: () => void }) {
  return (
    <button type="button" className="pi-scanner ice14 board14" aria-label="Escanear código" onClick={scan} data-cue="panel">
      <span className="pi-barcode" aria-hidden="true"><i /><b /><i /></span>
      <strong>Escanear código <NavigationChevron size={17} /></strong>
    </button>
  );
}

export default function Inventory({ visible, activeRows, counts, financials, filters, actions }: InventoryProps) {
  const { data } = useRetail();
  const { query, category, status, sort, setQuery, setSort } = filters;
  const [params, setParams] = useSearchParams();
  const [list, setList] = useState(false);
  const [panel, setPanel] = useState<'finance' | 'filter' | 'tools' | null>(null);
  const categories = useMemo(() => Array.from(new Set(data.products.map(p => p.category)))
    .sort((a, b) => categoryName(a).localeCompare(categoryName(b), 'es')), [data.products]);
  const filtered = Boolean(query || category || status !== 'active');
  const browsing = !filtered && params.get('vista') !== 'productos' && counts.active > 1;
  const categoryCount = new Set(activeRows.map(row => row.product.category)).size;
  const title = category ? categoryName(category) : browsing ? 'Inventario' : 'Productos';
  const close = () => setPanel(null);
  function browse(key = '', state = 'active', showAll = false, push = false) {
    const next = new URLSearchParams(params);
    for (const name of ['categoria', 'estado', 'vista', 'variante', 'etiqueta']) next.delete(name);
    if (key) next.set('categoria', key);
    if (state !== 'active') next.set('estado', state);
    if (showAll && !key && state === 'active' && counts.active > 1) next.set('vista', 'productos');
    setParams(next, { replace: !push });
  }
  function home() {
    setQuery('');
    setSort('name');
    browse();
  }
  function byStock(state: string) {
    close();
    setQuery('');
    browse('', state, true, browsing);
  }
  const segments = groups.map(g => ({ ...g, value: counts[g.status] }));
  const chart = (
    <section className="pi-summary ice14 board14" aria-label="Existencias">
      <header className="pl-head"><h2>Existencias</h2>
        <button className="pi-all" type="button" aria-label="Todos" aria-pressed={status === 'active' && !category}
          onClick={() => byStock('active')} data-cue="step">Todos</button>
      </header>
      <Ring stock total={counts.active} selectedIndex={groups.findIndex(g => g.status === status)}
        segments={segments} onSelect={index => byStock(groups[index]!.status)} />
      <div className="pl-inv-foot"><span>{integer(counts.units)} disponibles</span><span>{integer(counts.reserved)} reservadas</span></div>
    </section>
  );
  const tools = (
    <section className="pi-tools ice14 board14" aria-label="Gestión del inventario">
      {data.permissions.manage_catalog && (
        <button type="button" className="pl-save" data-cue="panel" onClick={() => { close(); actions.setEditor('new'); }}>
          <Plus size={20} />Agregar producto
        </button>
      )}
      {financials && (
        <button type="button" data-cue="panel" aria-label="Resumen financiero del inventario" onClick={() => setPanel('finance')}>
          <ChartNoAxesCombined />Finanzas<NavigationChevron />
        </button>
      )}
      <button type="button" aria-label="Exportar" onClick={() => { close(); actions.exportRows(); }} disabled={!visible.length}>
        <ArrowDownToLine />Exportar CSV<small>{integer(visible.length)}</small>
      </button>
    </section>
  );
  return (
    <div className="pi-inventory">
      <section className="pi-stage" aria-label="Catálogo de productos">
        <header className="pi-title">
          {!browsing && counts.active > 1 && (
            <button type="button" className="pl-round" aria-label="Volver a categorías" onClick={home} data-cue="close">
              <NavigationChevron direction="back" />
            </button>
          )}
          <div className="pi-heading">
            <h1 title={title}>{title}</h1>
            <small role="status">{browsing && <>{integer(categoryCount)} categorías · </>}
              {integer(visible.length)} {visible.length === 1 ? 'variante' : 'variantes'}
              {status !== 'active' && <> · {compactStatuses[status]}</>}
            </small>
          </div>
          <button type="button" className="pi-mobile pl-round" aria-label="Escanear código" data-cue="panel" onClick={actions.scan}><ScanLine /></button>
          <button type="button" className="pi-mobile pl-round" aria-label="Gestión y existencias" data-cue="panel" onClick={() => setPanel('tools')}><Ellipsis /></button>
          <div className="pi-controls">
            <label className="pi-search ice14"><Search aria-hidden="true" size={18} />
              <input type="search" aria-label="Buscar por marca, modelo, SKU o código" placeholder="Buscar producto"
                value={query} onChange={event => setQuery(event.target.value)} />
            </label>
            <button type="button" className="pl-round" data-cue="panel" aria-label="Filtrar y ordenar"
              onClick={() => setPanel('filter')}><SlidersHorizontal />{(status !== 'active' || sort !== 'name') && <i />}</button>
            {browsing ? (
              <button type="button" className="pi-see ice14" data-cue="panel" onClick={() => browse('', 'active', true, true)}>
                <Boxes size={17} />Ver todo
              </button>
            ) : (
              <button type="button" className="pl-round" data-cue="step" aria-label={list ? 'Vista de cuadrícula' : 'Vista de lista'}
                onClick={() => setList(!list)}>{list ? <LayoutGrid /> : <List />}</button>
            )}
            {!browsing && (query || status !== 'active' || sort !== 'name') &&
              <button type="button" className="pl-round" data-cue="close" aria-label="Limpiar filtros"
                onClick={() => { setQuery(''); setSort('name'); browse(category, 'active', true); }}><X /></button>}
          </div>
        </header>
        <div className={'pi-stage-body' + (list ? ' pi-list' : ' pi-grid')}>
          {browsing ? <Categories rows={activeRows} onPick={key => browse(key, 'active', false, true)} /> :
            visible.length ? (
              <Glide key={JSON.stringify([category, status, sort, query])} kind="products" label={title}>
                {visible.map(row => <InventoryItem key={row.variant.id} row={row} actions={actions} />)}
              </Glide>
            ) : (
              <div className="pi-empty ice14">
                <SearchX size={32} />
                <h2>{filtered ? 'No encontramos productos' : 'Tu inventario empieza aquí'}</h2>
                {filtered ? <button type="button" onClick={home}>Volver al inventario</button> :
                  data.permissions.manage_catalog && <button type="button" onClick={() => actions.setEditor('new')}>Agregar el primer producto</button>}
              </div>
            )}
        </div>
      </section>
      <aside className="pi-rail pl-boards" aria-label="Paneles de inventario">
        <Scan scan={actions.scan} />{chart}{tools}
      </aside>
      {panel === 'tools' && <Modal title="Gestión y existencias" onClose={close} className="pi-pop"><div className="pi-stack">{chart}{tools}</div></Modal>}
      {panel === 'finance' && financials && <Modal title="Finanzas" onClose={close} className="pi-pop"><Finance {...financials} /></Modal>}
      {panel === 'filter' && (
        <Modal title="Filtrar y ordenar" onClose={close} className="pi-pop">
          <div className="pi-stack">
            <label>Categoría
              <select aria-label="Filtrar por categoría" value={category} onChange={event => browse(event.target.value, status, true)}>
                <option value="">Todas las categorías</option>
                {categories.map(item => <option key={item} value={item}>{categoryName(item)}</option>)}
              </select>
            </label>
            <label>Estado
              <select aria-label="Filtrar por estado del catálogo" value={status} onChange={event => browse(category, event.target.value, true)}>
                <option value="active">Productos activos</option>
                <option value="low">Necesitan reposición ({integer(counts.low)})</option>
                <option value="low_stock">Stock bajo</option>
                <option value="available">En stock</option>
                <option value="out">Sin stock</option>
                <option value="unpriced">Precio pendiente</option>
                <option value="archived">Archivados</option>
              </select>
            </label>
            <label>Orden
              <select aria-label="Ordenar inventario" value={sort} onChange={event => { setSort(event.target.value); if (browsing) browse('', 'active', true); }}>
                <option value="name">Nombre A–Z</option><option value="stock">Menor stock</option><option value="price">Mayor precio</option>
              </select>
            </label>
            <small>Precios finales con ITBIS · {taxRateLabel(data.settings.tax_rate)}</small>
            <button type="button" className="pl-save" onClick={close}>Ver resultados ({integer(visible.length)})</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
