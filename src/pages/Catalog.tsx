import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownToLine, ChevronLeft, ChevronRight, Plus, ScanLine, ZoomIn } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useRetail } from '../state/useRetail';
import { useOperation } from '../state/useOperation';
import type { Product, Variant } from '../lib/contracts';
import { categoryName, downloadCsv, integer, matches, money } from '../lib/format';
import { EmptyState, ErrorNotice, Modal, PageHeader, SearchInput, StatCard } from '../components/ui';
import { ProductImage } from '../components/ProductImage';
import { parseProductImageSource } from '../lib/media';
import { NavigationChevron } from '../components/NavigationChevron';
import { calculateUnitPrice, inventoryFinancialSummary } from '../lib/pricing';
import { BarcodeScanner } from '../components/BarcodeScanner';
import { barcodeMatches, getVariantBarcodes } from '../lib/barcode';
import { stockHealth, stockHealthLabels, unresolvedCostUnits } from '../lib/catalog';
import { ProductEditor } from './CatalogProductEditor';
import { InventoryRowActions } from './InventoryRowActions';
import { InventoryDetails, StockEditor, StockMeter } from './CatalogDetails';
import { VariantIdentifiers } from './VariantIdentifiers';
import { taxRateLabel } from '../lib/format';
import './catalog.css';
import './inventory-visual-v1.css';
import './inventory-sales-glass-v2.css';
import './apple-spacing-v2-1.css';

const loadPulsoInventory = () => import('../pulso/Inventory');
const PulsoInventory = lazy(loadPulsoInventory);
CatalogPage.preloadPulso = loadPulsoInventory;

function CatalogThumbnail({ product, onOpen }: { product: Product; onOpen: () => void }) {
  const source = product.images[0];
  if (!parseProductImageSource(source)) {
    return <ProductImage productId={product.id} source={source} alt="" className="product-thumbnail" />;
  }
  return (
    <button type="button" className="product-thumbnail inventory-photo-trigger"
      aria-label={`Ampliar foto de ${product.brand} ${product.model}`} aria-haspopup="dialog"
      onClick={(event) => {
        // Safari does not consistently focus buttons on tap; return to this thumbnail on close.
        event.currentTarget.focus({ preventScroll: true });
        onOpen();
      }}>
      <ProductImage productId={product.id} source={source} alt="" className="inventory-photo-thumb" />
      <ZoomIn size={13} className="inventory-photo-hint" aria-hidden="true" />
    </button>
  );
}

function CatalogPhotoPreview({ product, onClose }: { product: Product; onClose: () => void }) {
  const photos = [...new Set(product.images.filter((source) => parseProductImageSource(source)))];
  const [index, setIndex] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const count = photos.length;
  const multiple = count > 1;
  const productName = `${product.brand} ${product.model}`;
  const step = useCallback((direction: number) => {
    setIndex((current) => (current + direction + count) % count);
  }, [count]);

  useEffect(() => {
    if (!multiple) return;
    const dialog = stage.current?.closest('dialog');
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
    dialog?.addEventListener('keydown', onKey);
    return () => dialog?.removeEventListener('keydown', onKey);
  }, [multiple, step]);

  return (
    <Modal title={`Foto: ${productName}`} onClose={onClose}
      className={`inventory-photo-dialog${multiple ? ' inventory-photo-dialog-multiple' : ''}`}>
      <div ref={stage} className="inventory-photo-stage"
        onTouchStart={(event) => {
          const touch = event.touches[0];
          touchStart.current = multiple && event.touches.length === 1 && touch
            ? { x: touch.clientX, y: touch.clientY } : null;
        }}
        onTouchCancel={() => { touchStart.current = null; }}
        onTouchEnd={(event) => {
          const start = touchStart.current;
          touchStart.current = null;
          const touch = event.changedTouches[0];
          if (!start || !touch || event.touches.length) return;
          const deltaX = touch.clientX - start.x;
          const deltaY = touch.clientY - start.y;
          if (Math.abs(deltaX) >= 40 && Math.abs(deltaX) > Math.abs(deltaY) * 1.4) {
            step(deltaX < 0 ? 1 : -1);
          }
        }}>
        <ProductImage productId={product.id} source={photos[index]}
          alt={productName} className="inventory-photo-preview" />
      </div>
      {multiple && (
        <div className="inventory-photo-controls" role="group" aria-label="Navegación de fotos">
          <button type="button" className="icon-button" aria-label="Foto anterior" onClick={() => step(-1)}>
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <span role="status" aria-atomic="true">Foto {index + 1} de {count}</span>
          <button type="button" className="icon-button" aria-label="Foto siguiente" onClick={() => step(1)}>
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      )}
    </Modal>
  );
}

export function CatalogPage({ pulso = false }: { pulso?: boolean } = {}) {
  const { data, notify } = useRetail();
  const { run, busy, error } = useOperation();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [classicCategory, setCategory] = useState('');
  const category = pulso ? params.get('categoria') ?? '' : classicCategory;
  const [sort, setSort] = useState('name');
  const [scanner, setScanner] = useState(false);
  const [initialBarcode, setInitialBarcode] = useState('');
  const [unknownBarcode, setUnknownBarcode] = useState('');
  const status = params.get('estado') ?? 'active';
  const [photo, setPhoto] = useState<Product | null>(null);
  const [editor, setEditor] = useState<Product | 'new' | null>(null);
  const [adjustment, setAdjustment] = useState<Variant | null>(null);
  const [identifiers, setIdentifiers] = useState<Variant | null>(null);
  const [archiving, setArchiving] = useState<Product | null>(null);
  const productMap = useMemo(
    () => new Map(data.products.map((product) => [product.id, product])),
    [data.products],
  );
  const stockMap = useMemo(
    () => new Map(data.stocks.map((stock) => [stock.variant_id, stock])),
    [data.stocks],
  );
  const rows = useMemo(
    () =>
      data.variants
        .map((variant) => ({
          variant,
          product: productMap.get(variant.product_id),
          stock: stockMap.get(variant.id),
        }))
        .filter((row): row is typeof row & { product: Product } => Boolean(row.product)),
    [data.variants, productMap, stockMap],
  );
  const activeRows = rows.filter((row) => row.product.active && row.variant.active);
  const unpriced = activeRows.reduce((n, r) => n + (r.variant.pending_units ?? 0), 0);
  const lowRows = activeRows.filter((row) => (row.stock?.available ?? 0) <= row.variant.min_stock);
  const outRows = activeRows.filter((row) => (row.stock?.available ?? 0) === 0);
  const positiveLowRows = activeRows.filter(
    (row) => stockHealth(row.stock?.available ?? 0, row.variant.min_stock) === 'low',
  );
  const availableRows = activeRows.filter(
    (row) => stockHealth(row.stock?.available ?? 0, row.variant.min_stock) === 'available',
  );
  const detail = data.variants.find(
    (variant) =>
      variant.id === params.get('variante') ||
      Boolean(params.get('etiqueta') && barcodeMatches(variant, params.get('etiqueta')!)),
  );
  const activeEditor =
    editor || (params.get('nuevo') === '1' && data.permissions.manage_catalog ? 'new' : null);
  function updateParams(patch: Record<string, string | null>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(patch)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    setParams(next, { replace: true });
  }
  function openDetail(variant: Variant) {
    updateParams({ variante: variant.id, etiqueta: null });
  }
  function closeDetail() {
    updateParams({ variante: null, etiqueta: null });
  }
  function closeEditor() {
    setEditor(null);
    setInitialBarcode('');
    updateParams({ nuevo: null });
  }
  function selectStatus(value: string) {
    updateParams({ estado: value === 'active' ? null : value });
  }
  const visible = rows
    .filter(({ product, variant, stock }) => {
      const available = stock?.available ?? 0;
      return (
        (status === 'archived'
          ? !product.active || !variant.active
          : product.active && variant.active) &&
        (status !== 'low' || available <= variant.min_stock) &&
        (status !== 'low_stock' || stockHealth(available, variant.min_stock) === 'low') &&
        (status !== 'out' || available === 0) &&
        (status !== 'available' || stockHealth(available, variant.min_stock) === 'available') &&
        (status !== 'unpriced' || variant.price === 0) &&
        (!category || product.category === category) &&
        matches(query, product.brand, product.model, variant.sku, variant.name, data.permissions.view_costs && unresolvedCostUnits(variant) ? "Costo pendiente" : "", ...getVariantBarcodes(variant))
      );
    })
    .sort((a, b) =>
      sort === 'stock'
        ? (a.stock?.available ?? 0) - (b.stock?.available ?? 0) ||
          a.variant.sku.localeCompare(b.variant.sku)
        : sort === 'price'
          ? b.variant.price - a.variant.price || a.variant.sku.localeCompare(b.variant.sku)
          : `${a.product.brand} ${a.product.model} ${a.variant.name}`.localeCompare(
              `${b.product.brand} ${b.product.model} ${b.variant.name}`,
              'es',
            ),
    );
  const units = activeRows.reduce((sum, row) => sum + (row.stock?.available ?? 0), 0);
  const { value, revenue, potentialProfit } = data.permissions.view_costs
    ? inventoryFinancialSummary(activeRows.map(row => ({ available: row.stock?.available ?? 0, variant: row.variant })), data.settings.tax_rate)
    : { value: 0, revenue: 0, potentialProfit: 0 };
  function exportRows() {
    downloadCsv('inventario-s-mart-living.csv', [
      [
        'SKU',
        'Código de barras',
        'Producto',
        'Variante',
        'Categoría',
        'Disponibles',
        'En revisión',
        'Mínimo',
        'Objetivo',
        'Precio sin ITBIS RD$',
        'ITBIS configurado %',
        'ITBIS por unidad RD$',
        'Precio con ITBIS RD$',
        'Estado de precio',
        ...(data.permissions.view_costs ? ['Costo conocido RD$', 'En stock con costo pendiente', 'Total con costo pendiente'] : []),
      ],
      ...visible.map(({ product, variant, stock }) => {
        const amounts = calculateUnitPrice(variant.price, data.settings.tax_rate);
        return [
          variant.sku,
          variant.barcode ?? '',
          `${product.brand} ${product.model}`,
          variant.name,
          categoryName(product.category),
          stock?.available ?? 0,
          stock?.quarantine ?? 0,
          variant.min_stock,
          variant.reorder_target,
          amounts?.base ?? '',
          data.settings.tax_rate,
          amounts?.tax ?? '',
          amounts?.total ?? '',
          amounts ? 'Definido' : 'Precio pendiente',
          ...(data.permissions.view_costs ? [unresolvedCostUnits(variant) && variant.pending_units === stock?.available ? '' : (variant.cost ?? 0), variant.pending_units ?? 0, unresolvedCostUnits(variant)] : []),
        ];
      }),
    ]);
  }
  function lookupBarcode(code: string) {
    const found = data.variants.filter((variant) =>
      barcodeMatches(variant, code) || variant.sku.trim().toLocaleUpperCase('en-US') === code.trim().toLocaleUpperCase('en-US'),
    );
    if (found.length === 1) openDetail(found[0]!);
    else if (!found.length && data.permissions.manage_catalog) setUnknownBarcode(code.trim());
    else notify(found.length
      ? 'Ese código coincide con varias referencias. Busca el SKU exacto y revisa sus códigos.'
      : 'No encontramos ese código. Revisa el valor con el equipo de inventario.');
  }
  async function archive() {
    if (!archiving) return;
    try {
      await run('archive_product', {
        id: archiving.id,
        active: !archiving.active,
        expected_updated_at: archiving.updated_at,
      });
      notify(
        archiving.active ? 'Producto archivado. Su historial se conserva.' : 'Producto reactivado.',
      );
      setArchiving(null);
    } catch {
      /* El error se presenta en el diálogo. */
    }
  }
  return (
    <div className={pulso ? 'inventory-visual-v1 sl-refined-theme pi-workspace' : 'inventory-visual-v1 sl-refined-theme'}>
      {pulso ? (
        <Suspense fallback={<p role="status">Cargando inventario…</p>}>
          <PulsoInventory
            visible={visible}
            activeRows={activeRows}
            counts={{
              active: activeRows.length, available: availableRows.length, low_stock: positiveLowRows.length,
              out: outRows.length, low: lowRows.length, units,
              reserved: activeRows.reduce((sum, row) => sum + (row.stock?.reserved_web ?? 0), 0),
            }}
            financials={data.permissions.view_costs ? { value, revenue, potentialProfit, unpriced } : null}
            filters={{ query, category, status, sort, setQuery, setSort }}
            actions={{
              scan: () => setScanner(true), exportRows, openDetail, setPhoto, setEditor, setAdjustment,
              setIdentifiers: data.features?.includes('serial_barcode_management_v1') ? setIdentifiers : undefined,
              setArchiving,
            }}
          />
        </Suspense>
      ) : <>
      <PageHeader
        eyebrow="CATÁLOGO Y EXISTENCIAS"
        title="Inventario"
        description="Todo tu catálogo, existencias y precios. Trabaja con cada referencia sin perder el contexto."
        actions={
          <div className="catalog-header-actions">
            <button className="button secondary" onClick={() => setScanner(true)}>
              <ScanLine size={17} /> Escanear código
            </button>
            <button className="button secondary" onClick={exportRows}>
              <ArrowDownToLine size={17} /> Exportar
            </button>
            {data.permissions.manage_catalog && (
              <button className="button primary" onClick={() => setEditor('new')}>
                <Plus size={18} /> Agregar producto
              </button>
            )}
          </div>
        }
      />
      <div className="stats-grid catalog-stats">
        <StatCard
          label="Productos activos"
          value={integer(data.products.filter((product) => product.active).length)}
          hint={`${activeRows.length} ${activeRows.length === 1 ? 'variante' : 'variantes'} en el catálogo`}
        />
        <StatCard label="Unidades disponibles" value={integer(units)} hint="Listas para vender" />
        <StatCard
          label="Necesitan reposición"
          value={integer(lowRows.length)}
          hint="En el mínimo o por debajo"
          tone="warning"
        />

      </div>
      {data.permissions.view_costs && (
        <details className="catalog-financial-disclosure">
          <summary><span>Resumen financiero del inventario</span><span className="inventory-financial-hint">Ver indicadores</span></summary>
        <div className="catalog-financials">
          <StatCard
            label="Valor del inventario"
            value={money(value)}
            hint={unpriced ? `Valor parcial · ${unpriced} sin costo confirmado` : "Existencias disponibles a costo"}
          />
          <StatCard
            label="Ingreso potencial"
            value={money(revenue)}
            hint="Precio final con ITBIS × unidades disponibles"
          />
          <StatCard
            label="Ganancia potencial"
            value={money(potentialProfit)}
            hint={unpriced ? "Solo unidades con costo confirmado" : "(Precio final con ITBIS − costo) × unidades con precio"}
          />
          <div className="catalog-financial-note">
            <strong>{integer(units)} unidades</strong>
            <span>
              Estimaciones sobre existencias y precios actuales; no representan ventas realizadas.
            </span>
          </div>
        </div>
        </details>
      )}
      <section className="panel catalog-panel" aria-label="Catálogo de productos">
        <div className="inventory-catalog-heading"><div><h2>Catálogo</h2><p>Compara existencias y precios por variante.</p></div><span>Precios con ITBIS: {taxRateLabel(data.settings.tax_rate)}</span></div>
        <div className="toolbar table-toolbar catalog-toolbar">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Buscar por marca, modelo, SKU o código…"
          />
          <select
            aria-label="Filtrar por categoría"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="">Todas las categorías</option>
            {Array.from(new Set(rows.map((row) => row.product.category)))
              .sort()
              .map((value) => (
                <option key={value} value={value}>
                  {categoryName(value)}
                </option>
              ))}
          </select>
          <select
            aria-label="Filtrar por estado del catálogo"
            value={status}
            onChange={(event) => selectStatus(event.target.value)}
          >
            <option value="active">Productos activos</option>
            <option value="low">Necesitan reposición</option>
            <option value="low_stock">Stock bajo</option>
            <option value="available">Disponibles</option>
            <option value="out">Agotados</option>
            <option value="unpriced">Precio pendiente</option>
            <option value="archived">Archivados</option>
          </select>
          <select
            aria-label="Ordenar inventario"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="name">Nombre A–Z</option>
            <option value="stock">Menor stock</option>
            <option value="price">Mayor precio</option>
          </select>
        </div>
        <div className="catalog-filter-tabs" role="group" aria-label="Filtrar inventario">
          {[
            ['active', 'Todos', activeRows.length],
            ['available', 'Disponibles', availableRows.length],
            ['low_stock', 'Bajo stock', positiveLowRows.length],
            ['out', 'Agotados', outRows.length],
          ].map(([key, label, count]) => (
            <button
              type="button"
              key={key}
              aria-pressed={status === key}
              onClick={() => selectStatus(String(key))}
            >
              {label}
              <span>{count}</span>
            </button>
          ))}
        </div>
        <div className="table-meta">
          <span>
            {visible.length} de {rows.length} {rows.length === 1 ? 'variante' : 'variantes'}
          </span>
          {query || category || status !== 'active' || sort !== 'name' ? (
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setQuery('');
                setCategory('');
                setSort('name');
                selectStatus('active');
              }}
            >
              Limpiar filtros
            </button>
          ) : (
            <span>Precios con ITBIS: {taxRateLabel(data.settings.tax_rate)}</span>
          )}
        </div>
        {visible.length ? (
          <>
            <div className="table-wrap catalog-desktop">
              <table className="data-table inventory-comparison-table">
                <colgroup><col className="inventory-col-product" /><col className="inventory-col-available" /><col className="inventory-col-quarantine" /><col className="inventory-col-minimum" /><col className="inventory-col-price" /><col className="inventory-col-status" /><col className="inventory-col-actions" /></colgroup>
                <thead>
                  <tr>
                    <th scope="col">Producto / variante</th>
                    <th scope="col" className="numeric">Disponibles</th>
                    <th scope="col" className="numeric">En revisión</th>
                    <th scope="col" className="numeric">Mínimo</th>
                    <th scope="col" className="numeric">Precio con ITBIS</th>
                    <th scope="col">Estado</th>
                    <th scope="col">
                      <span className="sr-only">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map(({ product, variant, stock }) => {
                    const amounts = calculateUnitPrice(variant.price, data.settings.tax_rate);
                    const available = stock?.available ?? 0;
                    const health = stockHealth(available, variant.min_stock);
                    return (
                      <tr key={variant.id}>
                        <td>
                          <div className="product-cell">
                            <CatalogThumbnail product={product} onOpen={() => setPhoto(product)} />
                            <button type="button" className="inventory-product-link" onClick={() => openDetail(variant)}>
                              <strong>
                                {product.brand} {product.model}
                              </strong>
                              <small>
                                {variant.name} · {categoryName(product.category)}{data.permissions.view_costs && !!unresolvedCostUnits(variant) && <strong> · Costo pendiente ({unresolvedCostUnits(variant)})</strong>}
                              </small>
                              <small className="catalog-row-sku">{variant.sku}</small>
                            </button>
                          </div>
                        </td>
                        <td className="numeric inventory-quantity"><strong>{integer(available)}</strong><StockMeter available={available} minimum={variant.min_stock} target={variant.reorder_target} /></td>
                        <td className="numeric inventory-quantity">{integer(stock?.quarantine ?? 0)}</td>
                        <td className="numeric inventory-quantity">{integer(variant.min_stock)}</td>
                        <td className="numeric">
                          {amounts ? (
                            <>
                              <strong>{money(amounts.total)}</strong>
                              <small>ITBIS incluido</small>
                            </>
                          ) : (
                            <small>Precio pendiente</small>
                          )}
                        </td>
                        <td><span className={`badge ${!product.active || !variant.active || health === 'out' ? 'danger' : health === 'low' ? 'warning' : 'success'}`}>{!product.active || !variant.active ? 'Archivado' : stockHealthLabels[health]}</span></td>
                        <td>
                          <InventoryRowActions
                            sku={variant.sku}
                            productName={product.model}
                            active={product.active}
                            canManage={data.permissions.manage_catalog}
                            onView={() => openDetail(variant)}
                            onEdit={() => setEditor(product)}
                            onAdjust={() => setAdjustment(variant)}
                            onIdentifiers={data.features?.includes('serial_barcode_management_v1') ? () => setIdentifiers(variant) : undefined}
                            onArchive={() => setArchiving(product)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="catalog-mobile">
              {visible.map(({ product, variant, stock }) => {
                const available = stock?.available ?? 0;
                const health = stockHealth(available, variant.min_stock);
                const price = calculateUnitPrice(variant.price, data.settings.tax_rate);
                return (
                  <article className="catalog-mobile-product" key={variant.id}>
                    <div className="catalog-mobile-top">
                      <CatalogThumbnail product={product} onOpen={() => setPhoto(product)} />
                      <button type="button" className="inventory-product-link" onClick={() => openDetail(variant)}>
                        <span>
                        <strong>
                          {product.brand} {product.model}
                        </strong>
                        <small>
                          {variant.name} · {variant.sku}{data.permissions.view_costs && !!unresolvedCostUnits(variant) && <strong> · Costo pendiente ({unresolvedCostUnits(variant)})</strong>}
                        </small>
                        </span>
                        <NavigationChevron size={18} />
                      </button>
                    </div>
                    <span className="catalog-mobile-bottom">
                      <span>
                        <strong>{integer(available)} disponibles</strong>
                        {Boolean(stock?.quarantine) && <small>{integer(stock?.quarantine ?? 0)} en revisión</small>}
                        <StockMeter
                          available={available}
                          minimum={variant.min_stock}
                          target={variant.reorder_target}
                        />
                        <span
                          className={`badge ${!product.active || !variant.active || health === 'out' ? 'danger' : health === 'low' ? 'warning' : 'success'}`}
                        >
                          {!product.active || !variant.active ? 'Archivado' : stockHealthLabels[health]}
                        </span>
                      </span>
                      <span>
                        <strong>{price ? money(price.total) : 'Precio pendiente'}</strong>
                        <small>Con ITBIS</small>
                      </span>
                    </span>
                  </article>
                );
              })}
            </div>
          </>
        ) : (
          <EmptyState
            title={
              query || category || status !== 'active'
                ? 'No encontramos productos'
                : 'Tu inventario empieza aquí'
            }
            description={
              query || category || status !== 'active'
                ? 'Prueba otra búsqueda o cambia los filtros.'
                : 'Agrega tu primer producto y registra sus existencias iniciales.'
            }
          />
        )}
      </section>
      </>}
      {photo && <CatalogPhotoPreview key={photo.id} product={photo} onClose={() => setPhoto(null)} />}
      {scanner && (
        <BarcodeScanner
          title="Buscar una referencia"
          onDetected={lookupBarcode}
          onClose={() => setScanner(false)}
        />
      )}
      {activeEditor && (
        <ProductEditor
          product={activeEditor === 'new' ? undefined : activeEditor}
          onClose={closeEditor}
          initialBarcode={initialBarcode}
          onSaved={(barcode) => updateParams({ etiqueta: barcode, nuevo: null })}
          onOpenExisting={(variantId) => {
            setEditor(null);
            setInitialBarcode('');
            updateParams({ nuevo: null, variante: variantId, etiqueta: null });
          }}
        />
      )}
      {unknownBarcode && data.permissions.manage_catalog && <Modal title="Código nuevo" onClose={() => setUnknownBarcode('')}>
        <p>Este código todavía no está asociado a un producto.</p>
        <code className="catalog-scanned-code">{unknownBarcode}</code>
        <div className="modal-footer">
          <button type="button" className="button secondary" onClick={() => setUnknownBarcode('')}>Volver</button>
          <button type="button" className="button primary" onClick={() => {
            setInitialBarcode(unknownBarcode);
            setUnknownBarcode('');
            setEditor('new');
          }}>Agregar con este código</button>
        </div>
      </Modal>}
      {adjustment && <StockEditor variant={adjustment} onClose={() => setAdjustment(null)} />}
      {identifiers && data.features?.includes('serial_barcode_management_v1') && <VariantIdentifiers variant={identifiers} onClose={() => setIdentifiers(null)} />}
      {detail && (
        <InventoryDetails
          key={detail.id}
          variant={detail}
          onClose={closeDetail}
          onManageIdentifiers={(v) => { closeDetail(); setIdentifiers(v); }}
          onEdit={(product) => {
            closeDetail();
            setEditor(product);
          }}
        />
      )}
      {(params.get('variante') || params.get('etiqueta')) && !detail && (
        <ErrorNotice message="No encontramos esa referencia en los datos actuales. Actualiza el catálogo y vuelve a intentar." />
      )}
      {archiving && (
        <Modal
          title={archiving.active ? 'Archivar producto' : 'Reactivar producto'}
          onClose={() => {
            if (!busy) setArchiving(null);
          }}
        >
          <p>
            {archiving.active
              ? 'El producto dejará de aparecer en nuevas ventas. Conservaremos todos sus documentos e historial. Debe estar sin existencias ni compras pendientes.'
              : 'El producto volverá a estar disponible en el catálogo.'}
          </p>
          <ErrorNotice message={error} />
          <div className="modal-footer">
            <button className="button secondary" disabled={busy} onClick={() => setArchiving(null)}>
              Volver
            </button>
            <button className="button primary" disabled={busy} onClick={() => void archive()}>
              {busy ? 'Guardando…' : archiving.active ? 'Archivar' : 'Reactivar'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
