import { useState } from 'react';
import {
  AirVent, ArrowDownToLine, Blender, Boxes, ChartNoAxesCombined, ChevronDown, CookingPot,
  LayoutGrid, List, Microwave, Package, Plus, Refrigerator, ScanLine, Search, SearchX,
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
  categories: string[];
  counts: Record<'active' | 'available' | 'low_stock' | 'out' | 'low' | 'units' | 'reserved', number>;
  financials: { value: number; revenue: number; potentialProfit: number; unpriced: number } | null;
  filters: {
    query: string; category: string; status: string; sort: string;
    setQuery: (query: string) => void;
    setCategory: (category: string) => void;
    selectStatus: (status: string) => void;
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
    const Icon = categoryIcons[product.category] ?? Package;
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
      <div className="pi-stock">
        <span><i aria-hidden="true" />{label}</span>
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

export default function Inventory({ visible, categories, counts, financials, filters, actions }: InventoryProps) {
  const { data } = useRetail();
  const { query, category, status, sort, setQuery, setCategory, selectStatus, setSort } = filters;
  const [list, setList] = useState(false);
  const [financeOpen, setFinanceOpen] = useState(false);
  const products = data.products.filter((product) => product.active).length;
  const filtered = Boolean(query || category || status !== 'active');
  const clear = () => {
    setQuery('');
    setCategory('');
    setSort('name');
    selectStatus('active');
  };

  return (
    <div className="pi-inventory">
      <header className="pi-title">
        <div>
          <h1>Inventario</h1>
          <p>
            <span>{integer(products)} {products === 1 ? 'producto' : 'productos'}<span>{products === 1 ? ' activo' : ' activos'}</span></span>
            <span>{integer(counts.units)} {counts.units === 1 ? 'disponible' : 'disponibles'}</span>
            <span>{integer(counts.reserved)} {counts.reserved === 1 ? 'reservada' : 'reservadas'}</span>
          </p>
        </div>
        <div className="pi-tools">
          {financials && (
            <button type="button" className="ice14" aria-label="Resumen financiero del inventario"
              title="Resumen financiero del inventario" aria-expanded={financeOpen}
              aria-controls={financeOpen ? 'pi-finance' : undefined}
              data-cue={financeOpen ? 'close' : 'panel'} onClick={() => setFinanceOpen(!financeOpen)}>
              <ChartNoAxesCombined size={18} aria-hidden="true" /><span>Finanzas</span>
            </button>
          )}
          <button type="button" className="ice14" aria-label="Exportar" title="Exportar resultados a CSV"
            onClick={actions.exportRows} disabled={!visible.length}>
            <ArrowDownToLine size={18} aria-hidden="true" /><span>Exportar</span>
          </button>
          <button type="button" className="ice14" aria-label="Escanear código" title="Escanear código"
            data-cue="panel" onClick={actions.scan}>
            <ScanLine size={19} aria-hidden="true" /><span>Escanear código</span>
          </button>
          {data.permissions.manage_catalog && (
            <button type="button" className="pl-save" aria-label="Agregar producto" title="Agregar producto"
              data-cue="panel" onClick={() => actions.setEditor('new')}>
              <Plus size={19} aria-hidden="true" /><span>Agregar producto</span>
            </button>
          )}
        </div>
      </header>
      {financials && financeOpen && <Finance {...financials} />}
      <section aria-label="Catálogo de productos">
        <div className="pi-controls ice14">
          <div className="pi-summary" role="group" aria-label="Filtrar inventario">
            <button type="button" className="pi-all" aria-label="Todos" aria-pressed={status === 'active'}
              data-cue="step" onClick={() => selectStatus('active')}>
              <Boxes size={15} aria-hidden="true" />Todos<b>{integer(counts.active)}</b>
            </button>
            <Ring stock total={counts.active} selectedIndex={groups.findIndex((g) => g.status === status)}
              segments={groups.map((g) => ({ ...g, value: counts[g.status] }))}
              onSelect={(index) => selectStatus(groups[index]!.status)} />
          </div>
          <div className="pi-filters">
            <label className="pi-search">
              <Search size={18} aria-hidden="true" />
              <input type="search" aria-label="Buscar por marca, modelo, SKU o código"
                placeholder="Buscar por marca, modelo, SKU o código…" value={query}
                onChange={(event) => setQuery(event.target.value)} />
              <span aria-hidden="true">Buscar producto</span>
            </label>
            <div className="pi-view" role="group" aria-label="Vista de inventario">
              <button type="button" title="Vista de cuadrícula" aria-label="Vista de cuadrícula"
                aria-pressed={!list} onClick={() => setList(false)} data-cue="step">
                <LayoutGrid size={18} aria-hidden="true" />
              </button>
              <button type="button" title="Vista de lista" aria-label="Vista de lista"
                aria-pressed={list} onClick={() => setList(true)} data-cue="step">
                <List size={19} aria-hidden="true" />
              </button>
            </div>
            <div className="pi-selects">
              <label>
                <select aria-label="Filtrar por categoría" value={category} onChange={(event) => setCategory(event.target.value)}>
                  <option value="">Todas las categorías</option>
                  {categories.map((item) => <option key={item} value={item}>{categoryName(item)}</option>)}
                </select>
                <span aria-hidden="true">{category ? categoryName(category) : 'Categoría'}</span>
                <ChevronDown size={16} aria-hidden="true" />
              </label>
              <label>
                <select aria-label="Filtrar por estado del catálogo" value={status} onChange={(event) => selectStatus(event.target.value)}>
                  <option value="active">Productos activos</option>
                  <option value="low">Necesitan reposición ({integer(counts.low)})</option>
                  <option value="low_stock">Stock bajo</option>
                  <option value="available">En stock</option>
                  <option value="out">Sin stock</option>
                  <option value="unpriced">Precio pendiente</option>
                  <option value="archived">Archivados</option>
                </select>
                <span aria-hidden="true">{compactStatuses[status] ?? 'Activos'}</span>
                <ChevronDown size={16} aria-hidden="true" />
              </label>
              <label>
                <select aria-label="Ordenar inventario" value={sort} onChange={(event) => setSort(event.target.value)}>
                  <option value="name">Nombre A–Z</option>
                  <option value="stock">Menor stock</option>
                  <option value="price">Mayor precio</option>
                </select>
                <span aria-hidden="true">{sort === 'name' ? 'A–Z' : sort === 'stock' ? 'Stock ↑' : 'Precio ↓'}</span>
                <ChevronDown size={16} aria-hidden="true" />
              </label>
            </div>
          </div>
        </div>
        <div className="pi-meta">
          <span role="status">{integer(visible.length)} {visible.length === 1 ? 'variante' : 'variantes'}</span>
          {(filtered || sort !== 'name') && (
            <button type="button" data-cue="close" onClick={clear}><X size={14} aria-hidden="true" /> Limpiar filtros</button>
          )}
          <span>ITBIS incluido · {taxRateLabel(data.settings.tax_rate)}</span>
        </div>
        {visible.length ? (
          <div className={list ? 'pi-items pi-list' : 'pi-items pi-grid'}>
            {visible.map((row) => <InventoryItem key={row.variant.id} row={row} actions={actions} />)}
          </div>
        ) : (
          <div className="pi-empty ice14">
            <SearchX size={32} aria-hidden="true" />
            <h2>{filtered ? 'No encontramos productos' : 'Tu inventario empieza aquí'}</h2>
            <p>{filtered ? 'Prueba otra búsqueda o cambia los filtros.' : data.permissions.manage_catalog
              ? 'Agrega tu primer producto y registra sus existencias iniciales.'
              : 'Todavía no hay productos activos.'}</p>
          </div>
        )}
      </section>
    </div>
  );
}
