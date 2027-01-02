import { Activity, Fragment, lazy, useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PulsoDialog from '../pulso/Dialog';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Banknote,
  CreditCard,
  Landmark,
  Wallet,
  Check,
  Barcode,
  ChevronDown,
  Minus,
  ScanLine,
  SlidersHorizontal,
  ClipboardList,
  FileText,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react';
import type { DocumentItem, RetailData, RetailDocument } from '../lib/contracts';
import {
  businessDate,
  categoryName,
  dateTime,
  documentNumber,
  matches,
  money,
  paymentLabels,
  shortDate,
  statusLabels,
} from '../lib/format';
import { useRetail } from '../state/useRetail';
import { useOperation } from '../state/useOperation';
import {
  EmptyState,
  ErrorNotice,
  Field,
  Modal,
  PageHeader,
  SearchInput,
  StatCard,
  StatusBadge,
} from '../components/ui';
import { ProductImage } from '../components/ProductImage';
import { WhatsAppComposer } from '../components/WhatsAppComposer';
import { buildDocumentWhatsAppMessage } from '../lib/whatsapp';
import { BarcodeScanner } from '../components/BarcodeScanner';
import {
  ReceivePurchase,
  ClosePurchaseShort,
  PurchaseReceiptHistory,
} from '../components/PurchaseReceiving';
import { cashierPrefill, exactCashierMatches } from '../lib/cashier';
import { calculateUnitPrice, percentageAmount, priceDocument } from '../lib/pricing';
import { getVariantBarcodes } from '../lib/barcode';
import { PurchaseOrdersList, PurchaseOrderProgress } from './PurchaseVisual';
import { SalesHistory } from './SalesVisual';
import { ReceiptPrintAction, ReceiptBrand } from './SalePrintAction';
import { SaleSerialPicker, useSaleSerials } from '../components/SerialSalePicker';
import './commerce.css';
import './quotes.css';
import './sales-visual-v1.css';
import './purchase-visual-v1.css';
import './inventory-sales-glass-v2.css';
import './apple-spacing-v2-1.css';
import './sales-checkout-spacing-v2-2.css';
import './windows-sales-visual-v2-3.css';
import './mobile-sales-visual-v2-4.css';
import './sales-counter.css';
import './purchase-visual-v2.css';

const loadPulsoSales = () => import('../pulso/Sales');
const PulsoSales = lazy(loadPulsoSales);
const PulsoCheckout = lazy(() => loadPulsoSales().then(module => ({ default: module.SaleCheckout })));
const PulsoHistory = lazy(() => loadPulsoSales().then(module => ({ default: module.SalesHistory })));
CommercePage.preloadPulso = loadPulsoSales;

type Kind = 'sale' | 'purchase' | 'quote';
type CartLine = { variantId: string; quantity: number; expectedPrice: number; unitCost: number };
type DetailMode =
  | 'detail'
  | 'receive'
  | 'close_short'
  | 'convert'
  | 'cancel'
  | 'void'
  | 'cancel_quote'
  | 'confirm_draft'
  | 'link_item';
const labels = {
  sale: {
    title: 'Ventas',
    description: 'Del mostrador al inventario, cada venta queda registrada.',
    create: 'Nueva venta',
    singular: 'venta',
    icon: ShoppingBag,
  },
  purchase: {
    title: 'Compras',
    description: 'Ordena, recibe por partes y conoce lo que falta por llegar.',
    create: 'Nueva orden',
    singular: 'orden de compra',
    icon: Truck,
  },
  quote: {
    title: 'Cotizaciones',
    description: 'Prepara una propuesta y conviértela en venta cuando esté lista.',
    create: 'Nueva cotización',
    singular: 'cotización',
    icon: FileText,
  },
};
const round = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const contactName = (doc: RetailDocument) =>
  String(
    doc.contact_snapshot.name || (doc.type === 'purchase' ? 'Proveedor' : 'Cliente de mostrador'),
  );
const itemTitle = (item: DocumentItem) =>
  `${item.product_snapshot.brand} ${item.product_snapshot.model}`.trim();
const permittedCreate = (data: RetailData, kind: Kind) =>
  kind === 'purchase' ? data.permissions.purchase : data.permissions.sell;
const quoteExpired = (doc: RetailDocument, now: number) =>
  doc.status === 'open' && Boolean(doc.expires_at && new Date(doc.expires_at).getTime() <= now);
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

export function CommercePage({ kind, pulso = false }: { kind: Kind; pulso?: boolean }) {
  const { data } = useRetail();
  const now = useNow();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [supplierFilter, setSupplierFilter] = useState('all');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [purchaseAdvancedOpen, setPurchaseAdvancedOpen] = useState(false);
  const [purchaseSort, setPurchaseSort] = useState<'recent' | 'oldest' | 'expected' | 'supplier'>('recent');
  const [saleNumber, setSaleNumber] = useState(0);
  const [createdSaleId, setCreatedSaleId] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();
  const creating = params.get('nuevo') === '1';
  const selectedId = params.get('documento');
  const setCreating = (open: boolean) => {
    const next = new URLSearchParams(params);
    next.delete('editar');
    if (open) {
      if (kind === 'sale') next.delete('vista');
      next.set('nuevo', '1');
      next.delete('documento');
    } else {
      next.delete('nuevo');
      next.delete('contacto');
      next.delete('variante');
      next.delete('cantidad');
    }
    setParams(next);
  };
  const setSelectedId = (id: string | null) => {
    setCreatedSaleId(null);
    const next = new URLSearchParams(params);
    if (!pulso || params.get('vista') !== 'historial') {
      next.delete('nuevo');
      next.delete('contacto');
      next.delete('variante');
      next.delete('cantidad');
    }
    next.delete('editar');
    if (id) next.set('documento', id);
    else next.delete('documento');
    setParams(next);
  };
  const details = labels[kind];
  const documents = data.documents
    .filter((doc) => doc.type === kind)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const statuses = [
    ...new Set(documents.map((doc) => (quoteExpired(doc, now) ? 'expired' : doc.status))),
  ];
  const purchaseLate = (doc: RetailDocument) =>
    doc.type === 'purchase' &&
    ['pending', 'partial'].includes(doc.status) &&
    Boolean(doc.expected_at && doc.expected_at < businessDate(new Date(now)));
  const filtered = documents.filter(
    (doc) =>
      (status === 'all' ||
        (status === 'overdue'
          ? purchaseLate(doc)
          : (quoteExpired(doc, now) ? 'expired' : doc.status) === status)) &&
      (kind !== 'purchase' || supplierFilter === 'all' || doc.contact_id === supplierFilter) &&
      (kind !== 'purchase' || !purchaseDate || doc.expected_at === purchaseDate) &&
      matches(query, documentNumber(doc), contactName(doc), doc.notes),
  ).sort((a, b) => {
    if (kind !== 'purchase' || purchaseSort === 'recent') return 0;
    if (purchaseSort === 'oldest') return a.created_at.localeCompare(b.created_at);
    if (purchaseSort === 'supplier') return contactName(a).localeCompare(contactName(b), 'es');
    return (a.expected_at ?? '9999-12-31').localeCompare(b.expected_at ?? '9999-12-31') ||
      b.created_at.localeCompare(a.created_at);
  });
  const selected = data.documents.find((doc) => doc.id === selectedId);
  const editingQuote =
    params.get('editar') === '1' &&
    selected?.type === 'quote' &&
    selected.status === 'open' &&
    data.permissions.sell
      ? selected
      : undefined;
  const pending = documents.filter((doc) =>
    kind === 'purchase'
      ? ['pending', 'partial'].includes(doc.status)
      : kind === 'quote'
        ? doc.status === 'open' && !quoteExpired(doc, now)
        : ['completed', 'partially_returned'].includes(doc.status),
  );
  const incoming = data.document_items
    .filter((item) => pending.some((doc) => doc.id === item.document_id))
    .reduce((sum, item) => sum + item.quantity - item.received_quantity, 0);
  const today = businessDate(new Date(now));
  const todayDocuments = documents.filter(
    (doc) =>
      businessDate(new Date(doc.created_at)) === today &&
      (kind === 'sale'
        ? ['completed', 'partially_returned', 'returned'].includes(doc.status)
        : !['draft', 'cancelled', 'voided'].includes(doc.status)),
  );

  const purchaseEnhanced = data.features?.includes('purchase_receipts_v1') ?? false;
  const purchaseSuppliers = data.contacts.filter((contact) => contact.kind === 'supplier');
  const activePurchaseFilters = Number(status !== 'all') + Number(supplierFilter !== 'all') +
    Number(Boolean(purchaseDate)) + Number(purchaseSort !== 'recent');
  const incomingValue = data.document_items
    .filter((item) => pending.some((doc) => doc.id === item.document_id))
    .reduce(
      (sum, item) =>
        sum +
        Math.max(0, item.quantity - item.received_quantity) * (item.unit_cost ?? item.unit_price),
      0,
    );
  const replenishments =
    kind === 'purchase'
      ? data.variants
          .filter(
            (variant) =>
              variant.active &&
              data.products.some((product) => product.id === variant.product_id && product.active),
          )
          .map((variant) => {
            const product = data.products.find((item) => item.id === variant.product_id)!;
            const available =
              data.stocks.find((stock) => stock.variant_id === variant.id)?.available ?? 0;
            const inTransit = data.document_items
              .filter(
                (item) =>
                  item.variant_id === variant.id &&
                  pending.some((doc) => doc.id === item.document_id),
              )
              .reduce((sum, item) => sum + Math.max(0, item.quantity - item.received_quantity), 0);
            const target = Math.max(variant.reorder_target, variant.min_stock);
            return {
              variant,
              product,
              available,
              inTransit,
              quantity: Math.max(0, target - available - inTransit),
            };
          })
          .filter((row) => row.available <= row.variant.min_stock && row.quantity > 0)
      : [];

  const cashier =
    kind === 'sale' &&
    permittedCreate(data, kind) &&
    !selectedId &&
    params.get('vista') !== 'historial';
  function showHistory(open: boolean) {
    const next = new URLSearchParams(params);
    if (open) next.set('vista', 'historial');
    else next.delete('vista');
    next.delete('documento');
    setParams(next);
  }
  const detail = editingQuote ? (
    <CreateDocument
      key={`edit-${editingQuote.id}`}
      kind="quote"
      editingDocument={editingQuote}
      initialContactId={editingQuote.contact_id ?? ''}
      onClose={() => setSelectedId(editingQuote.id)}
      onCreated={setSelectedId}
    />
  ) : (
    selected && (
      <DocumentDetail
        key={selected.id}
        document={selected}
        pulso={pulso}
        onResumeOrder={pulso && params.get('vista') === 'historial' ? () => showHistory(false) : undefined}
        justCreated={selected.type === 'sale' && selected.id === createdSaleId}
        onClose={() => setSelectedId(null)}
        onSelect={setSelectedId}
        onEdit={() => {
          const next = new URLSearchParams(params);
          next.delete('nuevo');
          next.set('editar', '1');
          setParams(next);
        }}
      />
    )
  );
  if (pulso && kind === 'sale') {
    // Hide the open order when consulting receipts. A successful sale alone
    // starts a fresh cashier, including when revisiting the receipt via Back.
    return (
      <div className="pi-workspace pv-workspace">
        {data.permissions.sell && (
          <Activity mode={cashier ? 'visible' : 'hidden'}>
            <CreateDocument inline pulso kind="sale"
              key={JSON.stringify([saleNumber, params.get('variante'), params.get('cantidad'), params.get('contacto')])}
              initialContactId={params.get('contacto') ?? ''}
              initialVariantId={params.get('variante') ?? ''}
              initialQuantity={params.get('cantidad') ?? '1'}
              onClose={() => showHistory(true)}
              onResume={cashier ? undefined : () => showHistory(false)}
              onCreated={id => {
                setSaleNumber(n => n + 1);
                setParams({ documento: id }, { replace: true });
                setCreatedSaleId(id);
              }}
            />
          </Activity>
        )}
        {!cashier && (
          <PulsoHistory documents={documents} filtered={filtered} todayDocuments={todayDocuments}
            statuses={statuses} status={status} setStatus={setStatus} query={query} setQuery={setQuery}
            onSelect={setSelectedId} onNew={data.permissions.sell ? () => showHistory(false) : undefined} />
        )}
        {selectedId && !selected && (
          <Modal title="Documento no disponible" className="pv-clear" onClose={() => setSelectedId(null)}>
            <p>Revisa tu acceso o actualiza los datos de la tienda.</p>
          </Modal>
        )}
        {detail}
      </div>
    );
  }
  if (cashier)
    return (
      <div className="sales-visual-v1 sl-refined-theme">
        <CreateDocument
          key={`cashier-${params.get('variante') ?? ''}-${params.get('cantidad') ?? ''}-${params.get('contacto') ?? ''}`}
          inline
          kind="sale"
          initialContactId={params.get('contacto') ?? ''}
          initialVariantId={params.get('variante') ?? ''}
          initialQuantity={params.get('cantidad') ?? '1'}
          onClose={() => setParams({ vista: 'historial' })}
          onCreated={(id) => { setSelectedId(id); setCreatedSaleId(id); }}
        />
      </div>
    );

  const content = (
    <>
      <PageHeader
        eyebrow={kind === 'purchase' ? 'ABASTECIMIENTO Y RECEPCIÓN' : 'OPERACIONES'}
        title={details.title}
        description={details.description}
        actions={
          permittedCreate(data, kind) ? (
            <button className="button primary" onClick={() => setCreating(true)}>
              <Plus size={18} />
              {details.create}
            </button>
          ) : undefined
        }
      />
      {selectedId && !selected && (
        <ErrorNotice message="El documento solicitado no está disponible. Puede que tu rol no tenga acceso o que debas actualizar los datos." />
      )}
      <div className={`stats-grid commerce-stats${kind === 'purchase' ? ' purchase-kpis' : kind === 'sale' ? ' sales-kpis' : ''}`}>
        <StatCard
          label={
            kind === 'purchase'
              ? 'Órdenes abiertas'
              : kind === 'quote'
                ? 'Cotizaciones vigentes'
                : 'Ventas de hoy'
          }
          value={kind === 'sale' ? todayDocuments.length : pending.length}
          hint={
            kind === 'sale' ? 'Incluye ventas con devolución parcial' : 'Pendientes de completar'
          }
        />
        <StatCard
          label={
            kind === 'purchase'
              ? 'Unidades por recibir'
              : kind === 'quote'
                ? 'Valor de propuestas vigentes'
                : 'Importe vendido hoy'
          }
          value={
            kind === 'purchase'
              ? incoming
              : money(
                  (kind === 'sale' ? todayDocuments : pending).reduce(
                    (sum, doc) => sum + doc.total,
                    0,
                  ),
                )
          }
          hint={
            kind === 'sale'
              ? 'Importe original; devoluciones en Reportes'
              : kind === 'purchase'
                ? 'Solo cantidades pendientes'
                : 'Sin reserva de inventario'
          }
        />
        <StatCard
          tone={kind === 'purchase' && documents.some(purchaseLate) ? 'warning' : ''}
          label={kind === 'purchase' ? 'Compras atrasadas' : 'Documentos registrados'}
          value={kind === 'purchase' ? documents.filter(purchaseLate).length : documents.length}
          hint={
            kind === 'purchase'
              ? 'Fecha esperada vencida y mercancía pendiente'
              : 'Historial conservado'
          }
        />
        {kind === 'purchase' && (
          <StatCard
            label="Valor pendiente de recepción"
            value={money(incomingValue)}
            hint="Costo de unidades que faltan por recibir"
          />
        )}
      </div>
      {kind === 'purchase' && data.permissions.purchase && replenishments.length > 0 && (
        <details className="panel commerce-replenishment">
          <summary>
            <Package size={18} />
            <strong>Sugerencias de reposición</strong>
            <span>{replenishments.length} variantes</span>
          </summary>
          <p>
            Se descuenta la mercancía que ya está en órdenes abiertas. Revisa el proveedor y las
            cantidades antes de confirmar.
          </p>
          <div className="commerce-replenishment-list">
            {replenishments.map(({ variant, product, available, inTransit, quantity }) => (
              <div key={variant.id}>
                <div>
                  <strong>
                    {product.brand} {product.model} · {variant.name}
                  </strong>
                  <small>
                    {variant.sku} · {available} disponibles · {inTransit} por recibir
                  </small>
                </div>
                <button
                  className="button secondary"
                  onClick={() =>
                    setParams({ nuevo: '1', variante: variant.id, cantidad: String(quantity) })
                  }
                >
                  <Plus size={15} />
                  Pedir {quantity}
                </button>
              </div>
            ))}
          </div>
        </details>
      )}
      <section className={kind === 'purchase' ? 'panel purchase-orders-panel' : kind === 'sale' ? 'panel sales-history-panel' : 'panel'}>
        {kind === 'sale' && <div className="sales-history-heading"><h2>Historial de ventas</h2><span>{filtered.length} {filtered.length === 1 ? 'venta' : 'ventas'}</span></div>}
        {kind === 'purchase' && <div className="purchase-list-heading"><h2>Órdenes de compra</h2><span>{filtered.length} {filtered.length === 1 ? 'orden' : 'órdenes'}</span></div>}
        {kind === 'purchase' ? (
          <div className="purchase-filter-layout">
            <div className="purchase-search-row">
              <SearchInput
                value={query}
                onChange={setQuery}
                placeholder="Buscar orden, proveedor o nota…"
              />
              <button type="button" className="button secondary purchase-filter-toggle"
                aria-controls="purchase-advanced-filters" aria-expanded={purchaseAdvancedOpen}
                onClick={() => setPurchaseAdvancedOpen(open => !open)}>
                <SlidersHorizontal size={17} aria-hidden="true" />
                Filtros{activePurchaseFilters ? ` (${activePurchaseFilters})` : ''}
              </button>
              {(query || activePurchaseFilters > 0) && (
                <button type="button" className="button ghost purchase-clear-filters" onClick={() => {
                  setQuery(''); setStatus('all'); setSupplierFilter('all'); setPurchaseDate(''); setPurchaseSort('recent');
                }}>Limpiar filtros</button>
              )}
            </div>
            <div className="purchase-advanced-filters" id="purchase-advanced-filters" data-open={purchaseAdvancedOpen}>
              <label className="purchase-filter-field">
                <span>Estado</span>
                <select aria-label="Filtrar por estado" value={status} onChange={event => setStatus(event.target.value)}>
                  <option value="all">Todos los estados</option>
                  {purchaseEnhanced && <option value="overdue">Atrasadas</option>}
                  {statuses.map(value => (
                    <option key={value} value={value}>{statusLabels[value] || value}</option>
                  ))}
                </select>
              </label>
              <label className="purchase-filter-field">
                <span>Proveedor</span>
                <select aria-label="Filtrar compras por proveedor" value={supplierFilter} onChange={event => setSupplierFilter(event.target.value)}>
                  <option value="all">Todos los proveedores</option>
                  {purchaseSuppliers.map(supplier => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
                </select>
              </label>
              {purchaseEnhanced && <label className="purchase-filter-field">
                <span>Fecha esperada</span>
                <input type="date" aria-label="Fecha esperada de compra" value={purchaseDate} onChange={event => setPurchaseDate(event.target.value)} />
              </label>}
              <label className="purchase-filter-field">
                <span>Ordenar por</span>
                <select aria-label="Ordenar órdenes de compra" value={purchaseSort} onChange={event => setPurchaseSort(event.target.value as typeof purchaseSort)}>
                  <option value="recent">Más recientes</option>
                  <option value="oldest">Más antiguas</option>
                  <option value="expected">Fecha prevista</option>
                  <option value="supplier">Proveedor A–Z</option>
                </select>
              </label>
            </div>
          </div>
        ) : (
          <div className="toolbar commerce-toolbar">
            <SearchInput value={query} onChange={setQuery} placeholder="Buscar número, contacto o nota…" />
            <select aria-label="Filtrar por estado" value={status} onChange={event => setStatus(event.target.value)}>
              <option value="all">Todos los estados</option>
              {statuses.map(value => (
                <option key={value} value={value}>{value === 'expired' ? 'Vencida' : statusLabels[value] || value}</option>
              ))}
            </select>
            <span className="muted commerce-result-count">{filtered.length} {filtered.length === 1 ? 'documento' : 'documentos'}</span>
          </div>
        )}
        {kind === 'purchase' && documents.length > 0 && pending.length === 0 && (
          <div className="purchase-zero-pending" role="status">
            <Check size={17} aria-hidden="true"/>
            <span>No hay órdenes pendientes. Puedes consultar las compras recibidas y canceladas en el historial.</span>
          </div>
        )}
        {!filtered.length ? (
          <EmptyState
            title={
              documents.length
                ? 'No hay coincidencias'
                : `Aún no hay ${details.title.toLowerCase()}`
            }
            description={
              documents.length
                ? 'Prueba otro número, contacto o estado.'
                : `Crea tu primera ${details.singular} para comenzar.`
            }
            action={
              documents.length ? (
                <button
                  className="button secondary"
                  onClick={() => {
                    setQuery('');
                    setStatus('all');
                    setSupplierFilter('all');
                    setPurchaseDate('');
                  }}
                >
                  Limpiar filtros
                </button>
              ) : permittedCreate(data, kind) ? (
                <button className="button primary" onClick={() => setCreating(true)}>
                  {details.create}
                </button>
              ) : undefined
            }
          />
        ) : kind === 'purchase' ? (
          <PurchaseOrdersList documents={filtered} items={data.document_items} isLate={purchaseLate} onOpen={setSelectedId} />
        ) : kind === 'sale' ? (
          <SalesHistory documents={filtered} onOpen={setSelectedId} />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Documento</th>
                  <th>Cliente</th>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th className="number">Total</th>
                  <th>
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((doc) => (
                  <tr key={doc.id}>
                    <td>
                      <strong>{documentNumber(doc)}</strong>
                      {kind === 'quote' && doc.expires_at && (
                        <small className="commerce-table-meta">
                          Vence {shortDate(doc.expires_at)}
                        </small>
                      )}
                    </td>
                    <td>{contactName(doc)}</td>
                    <td>
                      {shortDate(doc.created_at)}

                    </td>
                    <td>
                      {quoteExpired(doc, now) ? (
                        <span className="badge commerce-warning">Vencida</span>
                      ) : (
                        <StatusBadge status={doc.status} />
                      )}
                    </td>
                    <td className="number">{money(doc.total)}</td>
                    <td>
                      <button
                        className="button ghost quote-open"
                        onClick={() => setSelectedId(doc.id)}
                        aria-label={`Ver ${documentNumber(doc)}`}
                      >
                        <ChevronRight size={20} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {creating && permittedCreate(data, kind) && (
        <CreateDocument
          key={kind}
          kind={kind}
          initialContactId={params.get('contacto') ?? ''}
          initialVariantId={params.get('variante') ?? ''}
          initialQuantity={params.get('cantidad') ?? '1'}
          onClose={() => setCreating(false)}
          onCreated={(id) => { setSelectedId(id); if (kind === 'sale') setCreatedSaleId(id); }}
        />
      )}
      {detail}
    </>
  );
  return kind === 'purchase' ? <div className="purchase-visual-v1 sl-refined-theme">{content}</div> : kind === 'sale' ? <div className="sales-visual-v1 sl-refined-theme">{content}</div> : <div className="quotes-page sl-refined-theme">{content}</div>;
}

function CreateDocument({
  kind,
  inline = false,
  pulso = false,
  onResume,
  initialVariantId = '',
  initialQuantity = '1',
  initialContactId,
  editingDocument,
  onClose,
  onCreated,
}: {
  kind: Kind;
  inline?: boolean;
  pulso?: boolean;
  onResume?: () => void;
  initialVariantId?: string;
  initialQuantity?: string;
  initialContactId: string;
  editingDocument?: RetailDocument;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const { data, notify, refresh } = useRetail();
  const { run, busy, error, clearError } = useOperation();
  const now = useNow();
  const generatedId = useId();
  const formId = pulso ? 'pv-register' : generatedId;
  const searchInput = useRef<HTMLInputElement>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [quoteReview, setQuoteReview] = useState(Boolean(editingDocument));
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [clearRequested, setClearRequested] = useState(false);
  const [scanMessage, setScanMessage] = useState('');
  const [compact, setCompact] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 800px)').matches,
  );
  useEffect(() => {
    const media = window.matchMedia('(max-width: 800px)');
    const update = () => {
      setCompact(media.matches);
      if (!media.matches && !pulso) setCheckoutOpen(false);
    };
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [pulso]);
  const ticketRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const panel = ticketRef.current;
    const lines = panel?.querySelector<HTMLElement>('.commerce-cart-lines');
    if (kind !== 'sale' || !inline || compact || !panel || !lines) return;

    const desktop = window.matchMedia('screen and (min-width: 801px) and (min-height: 620px)');
    let frame = 0;
    const clearSizing = () => {
      panel.style.removeProperty('max-height');
      lines.style.removeProperty('max-height');
    };
    const resize = () => {
      frame = 0;
      if (!desktop.matches) {
        clearSizing();
        return;
      }
      lines.style.maxHeight = 'none';
      const lineHeight = lines.querySelector('.commerce-cart-line') ? lines.offsetHeight : 0;
      const available = window.innerHeight - Math.max(0, panel.getBoundingClientRect().top) - 12;
      // Reserve room for the order controls and grow with the rendered product rows.
      panel.style.maxHeight = `${Math.max(160, Math.min(480 + lineHeight, available))}px`;
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(resize);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(lines);
    resize();
    desktop.addEventListener('change', schedule);
    window.addEventListener('resize', schedule);
    document.addEventListener('scroll', schedule, true);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      desktop.removeEventListener('change', schedule);
      window.removeEventListener('resize', schedule);
      document.removeEventListener('scroll', schedule, true);
      clearSizing();
    };
  }, [compact, inline, kind]);
  const [prefill] = useState(() => cashierPrefill(pulso ? {
    ...data, stocks: data.stocks.map(s => ({ ...s, available: Math.max(0, s.available - (s.reserved_web ?? 0)) })),
  } : data, kind, initialVariantId, initialQuantity));
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [selectedSerials, setSelectedSerials] = useState<Record<string,string[]>>({});
  const salesSerialEnabled = kind === 'sale' && (data.features?.includes('serial_sales_v2') ?? false);
  const [cart, setCart] = useState<CartLine[]>(() =>
    editingDocument
      ? data.document_items
          .filter((item) => item.document_id === editingDocument.id)
          .map((item) => ({
            variantId: item.variant_id ?? '',
            quantity: item.quantity,
            expectedPrice: item.unit_price,
            unitCost: item.unit_cost ?? 0,
          }))
      : prefill.line
        ? [prefill.line]
        : [],
  );
  const [openedVersion] = useState(editingDocument?.updated_at);
  const [taxRate, setTaxRate] = useState(editingDocument?.tax_rate ?? data.settings.tax_rate);
  const [contactId, setContactId] = useState(initialContactId);
  const [payment, setPayment] = useState('cash');
  const [tendered, setTendered] = useState('');
  const [discount, setDiscount] = useState(String(editingDocument?.discount ?? 0));
  const [discountMode, setDiscountMode] = useState<'amount' | 'percent'>('amount');
  const [coupon, setCoupon] = useState(
    () =>
      data.promotions.find((promotion) => promotion.id === editingDocument?.promotion_id)?.code ??
      '',
  );
  const [notes, setNotes] = useState(editingDocument?.notes ?? '');
  const [expectedAt, setExpectedAt] = useState('');
  const purchaseEnhanced = data.features?.includes('purchase_receipts_v1') ?? false;
  const [expires, setExpires] = useState(() =>
    businessDate(new Date(editingDocument?.expires_at ?? Date.now() + 15 * 86400000)),
  );
  const [validation, setValidation] = useState(prefill.message);
  const stock = new Map(data.stocks.map((item) => [item.variant_id, kind === 'purchase' ? item.available : Math.max(0, item.available - (item.reserved_web ?? 0))]));
  const products = new Map(data.products.map((product) => [product.id, product]));
  const variants = data.variants.filter(
    (variant) => variant.active && products.get(variant.product_id)?.active,
  );
  const categories = [
    ...new Set(variants.map((variant) => products.get(variant.product_id)?.category || 'other')),
  ];
  const filtered = variants.filter((variant) => {
    const product = products.get(variant.product_id);
    return (
      (category === 'all' || product?.category === category) &&
      matches(query, variant.sku, ...getVariantBarcodes(variant), variant.name, product?.brand, product?.model)
    );
  });
  if (kind === 'sale')
    filtered.sort(
      (a, b) =>
        Number((stock.get(a.id) ?? 0) <= 0) - Number((stock.get(b.id) ?? 0) <= 0) ||
        `${products.get(a.product_id)?.brand} ${products.get(a.product_id)?.model} ${a.name}`.localeCompare(
          `${products.get(b.product_id)?.brand} ${products.get(b.product_id)?.model} ${b.name}`,
          'es',
        ),
    );
  const contacts = data.contacts.filter(
    (contact) => contact.active && contact.kind === (kind === 'purchase' ? 'supplier' : 'customer'),
  );
  const units = cart.reduce((sum, line) => sum + line.quantity, 0);
  const promotion = coupon.trim()
    ? data.promotions.find(
        (promo) =>
          promo.code?.toLowerCase() === coupon.trim().toLowerCase() &&
          promo.active &&
          new Date(promo.starts_at).getTime() <= now &&
          new Date(promo.ends_at).getTime() > now,
      )
    : undefined;
  const pricingLines = cart.map((line) => {
    const variant = data.variants.find((entry) => entry.id === line.variantId);
    const product = variant && products.get(variant.product_id);
    const eligible = !promotion || Boolean(product &&
      (!promotion.category || promotion.category === product.category) &&
      (!promotion.product_ids.length || promotion.product_ids.includes(product.id)));
    return { variantId: line.variantId, unitPrice: kind === 'purchase' ? line.unitCost : line.expectedPrice,
      quantity: line.quantity, eligible };
  });
  const { subtotal, eligible, discount: discountAmount, tax, total } = priceDocument(
    pricingLines, kind === 'purchase' ? 0 : taxRate,
    kind === 'purchase' ? { kind: 'amount', value: 0 } :
      promotion ? { kind: promotion.kind === 'percent' ? 'percent' : 'amount', value: promotion.value } :
        { kind: discountMode, value: Number(discount) },
  );
  const manualDiscount = discountMode === 'percent' ? percentageAmount(subtotal, Number(discount)) : Number(discount);
  const change = payment === 'cash' ? Math.max(0, round(Number(tendered) - total)) : 0;
  const maxDiscount = data.permissions.manage_business
    ? subtotal
    : percentageAmount(subtotal, data.settings.max_sale_discount_percent);
  const changedPrices =
    kind !== 'purchase' &&
    cart.some(
      (line) =>
        data.variants.find((variant) => variant.id === line.variantId)?.price !==
        line.expectedPrice,
    );
  const changedDocument = Boolean(editingDocument && editingDocument.updated_at !== openedVersion);
  const changedTax =
    kind !== 'purchase' && !data.permissions.manage_business && taxRate !== data.settings.tax_rate;

  async function refreshCatalog() {
    setRefreshing(true);
    try {
      await refresh();
      setValidation('');
    } catch {
      setValidation('No se pudo actualizar el catálogo. Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      setRefreshing(false);
    }
  }

  const [catalogError, setCatalogError] = useState('');
  const reportCatalogError = kind === 'sale' ? setCatalogError : setValidation;
  function editSearch(value: string) {
    setQuery(value);
    if (kind === 'sale') {
      setCatalogError('');
      setScanMessage('');
    }
  }
  function addVariant(id: string) {
    setCatalogError('');
    setScanMessage('');
    const variant = variants.find((v) => v.id === id);
    if (!variant) return false;
    if (kind !== 'purchase' && variant.price <= 0) {
      reportCatalogError(
        'Este artículo tiene el precio pendiente. Completa su precio en Inventario antes de venderlo o cotizarlo.',
      );
      return false;
    }
    const inCart = cart.find((line) => line.variantId === id)?.quantity || 0;
    if (kind === 'sale' && inCart >= (stock.get(id) || 0)) {
      reportCatalogError('No quedan más unidades disponibles de esta variante para agregar.');
      return false;
    }
    setCart((lines) =>
      lines.some((line) => line.variantId === id)
        ? lines.map((line) =>
            line.variantId === id ? { ...line, quantity: line.quantity + 1 } : line,
          )
        : [
            ...lines,
            {
              variantId: id,
              quantity: 1,
              expectedPrice: variant.price,
              unitCost: variant.cost ?? 0,
            },
          ],
    );
    reportCatalogError('');
    const product = products.get(variant.product_id);
    setScanMessage(`Agregado: ${product?.brand ?? ''} ${product?.model ?? ''} · ${variant.name}`);
    return true;
  }

  function addSearchResult() {
    const exact = exactCashierMatches(variants, query);
    if (exact.length === 1 && exact[0]) {
      if (addVariant(exact[0])) setQuery('');
    } else if (exact.length > 1)
      reportCatalogError(
        'El código coincide con más de una variante. Selecciona el artículo correcto de los resultados.',
      );
    else if (filtered.length === 1 && filtered[0]) {
      if (addVariant(filtered[0].id)) setQuery('');
    } else reportCatalogError('Selecciona una variante de los resultados.');
  }

  function scanCode(value: string) {
    const ids = exactCashierMatches(variants, value);
    setScannerOpen(false);
    setScanMessage('');
    if (ids.length === 1 && ids[0]) {
      if (addVariant(ids[0])) setQuery('');
    } else {
      setQuery(value);
      setCategory('all');
      reportCatalogError(
        ids.length > 1
          ? 'El código coincide con varias variantes. Selecciona la correcta.'
          : 'Código no encontrado. Busca por nombre o SKU para seleccionar el artículo correcto.',
      );
    }
  }
  function changeQuantity(id: string, delta: number) {
    const current = cart.find((line) => line.variantId === id);
    if (!current) return;
    const next = current.quantity + delta;
    if (kind === 'sale' && next > (stock.get(id) ?? 0)) {
      setValidation('No quedan más unidades disponibles de esta variante.');
      return;
    }
    if (pulso) {
      setCatalogError('');
      setScanMessage('');
      if (next <= 0) setSelectedSerials(previous => {
        const updated = { ...previous };
        delete updated[id];
        return updated;
      });
    }
    setCart((lines) =>
      next <= 0
        ? lines.filter((line) => line.variantId !== id)
        : lines.map((line) => (line.variantId === id ? { ...line, quantity: next } : line)),
    );
    setValidation('');
  }
  function clearCart() {
    setCatalogError('');
    setCart([]);
    setSelectedSerials({});
    setContactId('');
    setPayment('cash');
    setTendered('');
    setDiscount('0');
    setDiscountMode('amount');
    setCoupon('');
    setNotes('');
    setValidation('');
    clearError();
    setScanMessage(cart.length ? 'Pedido vaciado.' : '');
    setClearRequested(false);
    if (pulso) {
      setQuery('');
      setCategory('all');
    }
    setCheckoutOpen(false);
    setPaying(false);
    if (!compact) searchInput.current?.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Review runs the same order checks as a sale. Only the final payment
    // button may issue the command, never Enter in a search or an editor.
    const action = (event.nativeEvent as SubmitEvent).submitter?.dataset.checkout;
    if (pulso && (!checkoutOpen || busy || action !== (paying ? 'confirm' : 'review'))) return;
    if (kind === 'quote' && compact && !quoteReview) {
      setQuoteReview(true);
      return;
    }
    clearError();
    setValidation('');
    if (refreshing) return;
    if (changedDocument) {
      setValidation(
        'Esta cotización cambió mientras la editabas. Vuelve al documento y abre la versión actual antes de guardar.',
      );
      return;
    }
    if (changedTax) {
      setValidation(
        'La tasa de impuesto cambió. Revisa y acepta la tasa vigente antes de guardar.',
      );
      return;
    }
    if (!cart.length) {
      setValidation('Agrega al menos una variante.');
      return;
    }
    if (kind === 'purchase' && !contactId) {
      setValidation('Selecciona un proveedor activo.');
      return;
    }
    if (contactId && !contacts.some((contact) => contact.id === contactId)) {
      setValidation(
        'El contacto original ya no está disponible. Selecciona un contacto activo para continuar.',
      );
      return;
    }
    if (
      cart.some(
        (line) =>
          !Number.isSafeInteger(line.quantity) ||
          line.quantity < 1 ||
          line.quantity > 999999 ||
          !variants.some((v) => v.id === line.variantId),
      )
    ) {
      setValidation('Revisa las cantidades y las variantes del documento.');
      return;
    }
    if (
      kind !== 'purchase' &&
      cart.some(
        (line) => (variants.find((variant) => variant.id === line.variantId)?.price ?? 0) <= 0,
      )
    ) {
      setValidation(
        'Hay artículos con precio pendiente. Completa sus precios en Inventario antes de continuar.',
      );
      return;
    }
    if (salesSerialEnabled && cart.some((line)=> (selectedSerials[line.variantId]?.length??0)>line.quantity)) {
      setValidation('Hay más números de serie seleccionados que unidades en el carrito. Revisa cada producto.');
      return;
    }
    if (kind === 'sale' && cart.some((line) => line.quantity > (stock.get(line.variantId) || 0))) {
      setValidation(
        'Una cantidad supera las existencias actuales. Ajusta el carrito para continuar.',
      );
      return;
    }
    if (
      kind === 'purchase' &&
      cart.some((line) => !Number.isFinite(line.unitCost) || line.unitCost < 0)
    ) {
      setValidation('Ingresa un costo válido en cada variante.');
      return;
    }
    if (
      kind !== 'purchase' &&
      !coupon.trim() &&
      (!Number.isFinite(Number(discount)) ||
        Number(discount) < 0 ||
        Number(Number(discount).toFixed(2)) !== Number(discount) ||
        manualDiscount > maxDiscount ||
        (discountMode === 'percent' && Number(discount) > 100))
    ) {
      setValidation(`El descuento permitido es de hasta ${money(maxDiscount)}.`);
      return;
    }
    if (changedPrices) {
      setValidation(
        'Hay precios actualizados. Revisa y acepta los nuevos precios antes de confirmar.',
      );
      return;
    }
    if (coupon.trim() && (!promotion || eligible <= 0)) {
      setValidation('El cupón no está vigente o no aplica a los productos del carrito.');
      return;
    }
    if (pulso && !paying) {
      setPaying(true);
      return;
    }
    if (
      kind === 'sale' &&
      payment === 'cash' &&
      (!tendered || !Number.isFinite(Number(tendered)) || Number(tendered) < total)
    ) {
      setValidation('El efectivo recibido debe cubrir el total de la venta.');
      return;
    }
    if (kind === 'quote' && (!expires || expires < businessDate())) {
      setValidation('Selecciona una vigencia a partir de hoy.');
      return;
    }
    const payload: Record<string, unknown> = {
      ...(contactId ? { contact_id: contactId } : {}),
      items: cart.map((line) =>
        kind === 'purchase'
          ? { variant_id: line.variantId, quantity: line.quantity, unit_cost: line.unitCost }
          : {
              variant_id: line.variantId,
              quantity: line.quantity,
              expected_price: line.expectedPrice,
            },
      ),
      notes: notes.trim(),
    };
    if (kind !== 'purchase')
      Object.assign(payload, {
        discount: coupon.trim() ? 0 : discountAmount,
        tax_rate: taxRate,
        expected_total: total,
        ...(coupon.trim() ? { promotion_code: coupon.trim() } : {}),
      });
    if (kind === 'sale')
      Object.assign(payload, {
        ...(salesSerialEnabled ? {serial_assignments:cart.map(line=>({variant_id:line.variantId,serial_ids:selectedSerials[line.variantId]??[]})).filter(a=>a.serial_ids.length>0)} : {}),
        payment_method: payment,
        ...(payment === 'cash' ? { tendered: Number(tendered) } : {}),
      });
    if (kind === 'purchase' && purchaseEnhanced) payload.expected_at = expectedAt || null;
    if (kind === 'quote') payload.expires_at = `${expires}T23:59:59-04:00`;
    if (editingDocument)
      Object.assign(payload, { id: editingDocument.id, expected_updated_at: openedVersion });
    try {
      const result = await run(
        editingDocument
          ? 'update_quote'
          : kind === 'sale'
            ? 'create_sale'
            : kind === 'purchase'
              ? 'create_purchase'
              : 'create_quote',
        payload,
      );
      if (!result.entity_id) {
        setValidation(
          'La respuesta no identifica el documento. Actualiza los datos para comprobar el registro antes de crear otro.',
        );
        return;
      }
      notify(
        editingDocument
          ? 'Cotización actualizada.'
          : kind === 'sale'
            ? 'Venta registrada e inventario actualizado.'
            : kind === 'purchase'
              ? 'Orden de compra registrada.'
              : 'Cotización guardada.',
      );
      onCreated(result.entity_id);
    } catch {
      /* El hook conserva el error y el identificador para reintentar. */
    }
  }

  const Adjustments = kind === 'purchase' ? Fragment : 'details';
  const priceUpdate = changedPrices && (
        <div className="commerce-price-change">
          <p>El precio de una variante cambió. Revisa el nuevo total antes de continuar.</p>
          <button
            type="button"
            className="button secondary"
            onClick={() =>
              setCart((lines) =>
                lines.map((line) => ({
                  ...line,
                  expectedPrice:
                    data.variants.find((variant) => variant.id === line.variantId)?.price ??
                    line.expectedPrice,
                })),
              )
            }
          >
            Aceptar precios actualizados
          </button>
        </div>
      );
  const adjustments = (
      <Adjustments>
        {kind !== 'purchase' && <summary className="sales-section-label">Descuentos, cupón y nota{(Number(discount) > 0 || coupon.trim() || notes.trim()) && ' · Aplicados'}</summary>}
      {kind !== 'purchase' && (
        <div className="form-grid commerce-small-grid">
          <div className="commerce-discount-mode" role="group" aria-label="Tipo de descuento">
            <button
              type="button"
              aria-pressed={discountMode === 'amount'}
              onClick={() => {
                setDiscountMode('amount');
                setDiscount('0');
              }}
            >
              Importe RD$
            </button>
            <button
              type="button"
              aria-pressed={discountMode === 'percent'}
              onClick={() => {
                setDiscountMode('percent');
                setDiscount('0');
              }}
            >
              Porcentaje %
            </button>
          </div>
          <Field
            label={discountMode === 'percent' ? 'Descuento %' : 'Descuento RD$'}
            hint={
              coupon.trim()
                ? 'El cupón reemplaza el descuento manual.'
                : `Hasta ${money(maxDiscount)}`
            }
          >
            <input
              type="number"
              min="0"
              step="0.01"
              max={
                discountMode === 'percent'
                  ? data.permissions.manage_business
                    ? 100
                    : data.settings.max_sale_discount_percent
                  : maxDiscount
              }
              value={discount}
              disabled={Boolean(coupon.trim())}
              onChange={(event) => setDiscount(event.target.value)}
            />
          </Field>
          <Field
            label="Cupón"
            hint={
              coupon.trim()
                ? promotion && eligible > 0
                  ? `${promotion.name}: ${money(discountAmount)}`
                  : 'No aplicable a este carrito'
                : 'Opcional'
            }
          >
            <input
              value={coupon}
              onChange={(event) => setCoupon(event.target.value)}
              placeholder="Código"
              maxLength={60}
            />
          </Field>
        </div>
      )}
      {kind === 'purchase' && purchaseEnhanced && (
        <Field
          label="Fecha esperada de recepción"
          hint="Opcional; permite identificar compras atrasadas."
        >
          <input
            type="date"
            value={expectedAt}
            onChange={(event) => setExpectedAt(event.target.value)}
          />
        </Field>
      )}
      <Field label="Nota" hint="Opcional">
        <textarea
          rows={2}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={4000}
          placeholder={
            kind === 'purchase'
              ? 'Condiciones o referencia del proveedor'
              : 'Información adicional del documento'
          }
        />
      </Field>
      </Adjustments>
  );
  const cartContent = !pulso && (
    <>
      {priceUpdate}
      <div className="commerce-cart-heading">
        <h3>
          {kind === 'purchase' ? 'Tu orden' : kind === 'quote' ? 'Tu propuesta' : 'Venta actual'}
        </h3>
        <div className="commerce-cart-actions">
          <span className="badge">{units} {units === 1 ? 'unidad' : 'uds.'}</span>
          {inline && cart.length > 0 && (
            <button type="button" className="text-button" onClick={() => setClearRequested(true)}>
              Vaciar pedido
            </button>
          )}
        </div>
      </div>
      <Field label={kind === 'purchase' ? 'Proveedor' : 'Cliente'}>
        <select
          value={contactId}
          onChange={(event) => setContactId(event.target.value)}
          required={kind === 'purchase'}
        >
          <option value="">
            {kind === 'purchase' ? 'Selecciona un proveedor' : 'Cliente de mostrador'}
          </option>
          {contactId && !contacts.some((contact) => contact.id === contactId) && (
            <option value={contactId} disabled>
              Contacto original no disponible
            </option>
          )}
          {contacts.map((contact) => (
            <option key={contact.id} value={contact.id}>
              {contact.name}
            </option>
          ))}
        </select>
      </Field>
      {kind === 'purchase' && !contacts.length && (
        <p className="commerce-inline-note">
          Agrega un proveedor en Proveedores antes de crear la orden.
        </p>
      )}
      <div className="commerce-cart-lines">
        {cart.map((line) => {
          const variant = data.variants.find((v) => v.id === line.variantId);
          const product = variant && products.get(variant.product_id);
          const unitGross = calculateUnitPrice(line.expectedPrice, taxRate)?.total ?? 0;
          return (
            <div key={line.variantId} className="commerce-cart-line">
              <div className="commerce-line-name">
                <strong>
                  {product?.brand} {product?.model}
                </strong>
                <button
                  type="button"
                  className="button ghost commerce-icon-button commerce-remove-item"
                  aria-label={`Quitar ${product?.model} ${variant?.name}`}
                  onClick={() => {
                    setCart((lines) => lines.filter((item) => item.variantId !== line.variantId));
                    setSelectedSerials((previous) => {const next={...previous};delete next[line.variantId];return next;});
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <small className="muted">
                {variant?.name} · {variant?.sku}
              </small>
              <div className="commerce-line-controls">
                <div
                  className="commerce-quantity"
                  role="group"
                  aria-label={`Cantidad de ${product?.model} ${variant?.name}`}
                >
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Reducir ${product?.model} ${variant?.name}`}
                    onClick={() => changeQuantity(line.variantId, -1)}
                  >
                    <Minus size={15} />
                  </button>
                  <label>
                    Cantidad
                    <input
                      aria-label={`Cantidad de ${product?.model} ${variant?.name}`}
                      type="number"
                      min="1"
                      step="1"
                      max={kind === 'sale' ? stock.get(line.variantId) || 0 : undefined}
                      required
                      value={line.quantity || ''}
                      onChange={(event) =>
                        setCart((lines) =>
                          lines.map((item) =>
                            item.variantId === line.variantId
                              ? { ...item, quantity: Number(event.target.value) }
                              : item,
                          ),
                        )
                      }
                    />
                  </label>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Aumentar ${product?.model} ${variant?.name}`}
                    disabled={kind === 'sale' && line.quantity >= (stock.get(line.variantId) ?? 0)}
                    onClick={() => changeQuantity(line.variantId, 1)}
                  >
                    <Plus size={15} />
                  </button>
                </div>
                {kind === 'purchase' ? (
                  <label>
                    Costo unitario RD$
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={line.unitCost}
                      onChange={(event) =>
                        setCart((lines) =>
                          lines.map((item) =>
                            item.variantId === line.variantId
                              ? { ...item, unitCost: Number(event.target.value) }
                              : item,
                          ),
                        )
                      }
                    />
                  </label>
                ) : kind === 'sale' ? (
                  <div className="sales-line-price">
                    <strong>{money(unitGross)}</strong>
                    <small>Precio final / ud.</small>
                    {line.quantity > 1 && <span className="sales-line-extended">{money(line.quantity * unitGross)}<small>Importe antes de descuentos</small></span>}
                  </div>
                ) : (
                  <span className="muted">× {money(unitGross)} con ITBIS</span>
                )}
                {kind !== 'sale' && <strong>{money(line.quantity * (kind === 'purchase' ? line.unitCost : unitGross))}</strong>}
              </div>
              {salesSerialEnabled && <details className="sale-serial-details"><summary>Identificar unidades · {selectedSerials[line.variantId]?.length ?? 0} de {line.quantity} · Opcional</summary><SaleSerialPicker key={line.variantId}
                variantId={line.variantId} quantity={line.quantity}
                selected={selectedSerials[line.variantId]??[]}
                onChange={ids=>setSelectedSerials(previous=>({...previous,[line.variantId]:ids}))}
                disabled={busy} /></details>}
                            {kind === 'sale' && line.quantity > (stock.get(line.variantId) || 0) && (
                <p className="commerce-error-text">
                  Solo quedan {stock.get(line.variantId) || 0} disponibles.
                </p>
              )}
            </div>
          );
        })}
        {!cart.length && (
          <div className="commerce-cart-empty">
            <ShoppingBag size={28} />
            <p>Agrega productos para comenzar.</p>
          </div>
        )}
      </div>
      {kind === 'quote' && (
        <Field label="Válida hasta">
          <input
            type="date"
            min={businessDate(new Date(now))}
            max={businessDate(new Date(now + 365 * 86400000))}
            required
            value={expires}
            onChange={(event) => setExpires(event.target.value)}
          />
        </Field>
      )}
      {adjustments}
      <div className="commerce-totals">
        <div>
          <span>{kind === 'sale' ? 'Subtotal antes de ITBIS' : 'Subtotal'}</span>
          <span>{money(subtotal)}</span>
        </div>
        {kind !== 'purchase' && (
          <>
            <div>
              <span>Descuento</span>
              <span>−{money(discountAmount)}</span>
            </div>
            <div>
              <span>{kind === 'sale' ? 'ITBIS' : 'Impuestos'} ({taxRate}%)</span>
              <span>{money(tax)}</span>
            </div>
          </>
        )}
        <div className="commerce-grand-total">
          <strong>{kind === 'sale' ? 'Total a cobrar' : 'Total'}</strong>
          <strong>{money(total)}</strong>
        </div>
      </div>
      {kind === 'sale' && (
        <>
          <h4 className="sales-section-label">Cobro</h4>
          <fieldset className="sales-payment-options">
            <legend>Medio de pago</legend>
            <div className="sales-payment-grid">
              {([{ value: 'cash', Icon: Banknote }, { value: 'card', Icon: CreditCard }, { value: 'transfer', Icon: Landmark }, { value: 'other', Icon: Wallet }]).map(({ value, Icon }) => (
                <label className="sales-payment-option" key={value}>
                  <input type="radio" name={`${formId}-payment`} value={value} checked={payment === value} onChange={() => setPayment(value)} />
                  <span className="sales-payment-tile"><Icon size={21} aria-hidden="true" /><span>{paymentLabels[value]}</span>{payment === value && <Check className="sales-payment-check" size={16} aria-hidden="true" />}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {payment === 'cash' ? (
            <div className="commerce-cash">
              <Field label="Efectivo recibido RD$">
                <input
                  type="number"
                  min={total}
                  step="0.01"
                  inputMode="decimal"
                  required
                  value={tendered}
                  onChange={(event) => setTendered(event.target.value)}
                />
              </Field>
              <button
                type="button"
                className="button ghost"
                onClick={() => setTendered(total.toFixed(2))}
              >
                Monto exacto
              </button>
              <div>
                Cambio <strong>{money(change)}</strong>
              </div>
            </div>
          ) : (
            <p className="commerce-inline-note">
              Confirma el cobro en tu terminal o cuenta antes de registrar la venta. Esta aplicación
              registra el medio de pago.
            </p>
          )}
        </>
      )}
      {kind === 'quote' && (
        <p className="commerce-inline-note">La cotización no reserva ni descuenta existencias.</p>
      )}
    </>
  );
  const regularActions = (
    <div className="modal-footer">
          <button type="button" className="button secondary" disabled={busy} onClick={onClose}>
            Cancelar
          </button>
          <button
            className="button primary"
            type="submit"
            disabled={
              busy ||
              refreshing ||
              changedDocument ||
              !cart.length ||
              (kind === 'purchase' && !contacts.length)
            }
          >
            <Check size={17} />
            {busy
              ? 'Guardando…'
              : editingDocument
                ? 'Guardar cambios de cotización'
                : kind === 'sale'
                  ? `Completar venta · ${money(total)}`
                  : kind === 'purchase'
                    ? 'Crear orden de compra'
                    : 'Guardar cotización'}
          </button>
        </div>
  );
  const startSale = () => cart.length || notes || tendered ? setClearRequested(true) : clearCart();
  const newSaleAction = (
    <button type="button" className="button secondary" disabled={busy}
      onClick={startSale}>
      <Plus size={16} aria-hidden="true" /> Nueva venta
    </button>
  );
  const viewOrder = (
    <button type="button" className={cart.length ? 'button primary' : 'button secondary'}
      onClick={() => setCheckoutOpen(true)} aria-haspopup="dialog">
      <ShoppingBag size={17} aria-hidden="true" />
      Ver pedido
      {cart.length > 0 && <ChevronDown size={16} aria-hidden="true" />}
    </button>
  );
  const checkout = !pulso && checkoutOpen && (
    <Modal
      title="Pedido y cobro"
      className="sales-checkout-v1 sl-refined-theme"
      variant="drawer"
      onClose={busy ? () => undefined : () => setCheckoutOpen(false)}
    >
      <fieldset disabled={busy || refreshing} className="commerce-fieldset commerce-cart">
        {cartContent}
      </fieldset>
      <ErrorNotice message={validation || error} />
      <div className="modal-footer">
        <button
          type="button"
          className="button secondary"
          disabled={busy}
          onClick={() => setCheckoutOpen(false)}
        >
          Seguir agregando
        </button>
        <button
          type="submit"
          form={formId}
          className="button primary"
          disabled={busy || refreshing || !cart.length}
        >
          <Check size={17} />
          {busy ? 'Guardando…' : `Completar venta · ${money(total)}`}
        </button>
      </div>
    </Modal>
  );
  const showCategoryList = kind === 'sale' || kind === 'purchase';
  const editor = !pulso && (
    <form
      id={formId}
      onSubmit={submit}
      className={`commerce-editor ${inline ? 'commerce-cashier-editor' : ''} ${kind === 'quote' ? (quoteReview ? 'quote-review' : 'quote-catalog') : ''}`}
    >
      {inline && (
        <div className="commerce-cashier-status">
          {compact && !cart.length ? viewOrder : (
            <span>
              <Barcode size={16} aria-hidden="true" />
              Lector USB/Bluetooth · Enter para agregar
            </span>
          )}
          {compact && newSaleAction}
        </div>
      )}
      {kind === 'quote' && compact && quoteReview && (
        <button type="button" className="button ghost" onClick={() => setQuoteReview(false)}>
          <ChevronLeft size={18} /> Volver al catálogo
        </button>
      )}
      {editingDocument && (
        <p className="commerce-inline-note">
          Revisa las cantidades, la vigencia y el total antes de guardar. Se aplicarán los precios
          del catálogo y las promociones vigentes que confirmes aquí. Se conserva el número de
          cotización.
          {editingDocument.total !== total && (
            <> Total guardado {money(editingDocument.total)}. Total revisado {money(total)}.</>
          )}
        </p>
      )}
      {changedDocument && (
        <ErrorNotice message="Esta cotización cambió. Vuelve al documento para revisar la versión actual; tus cambios no se guardarán encima." />
      )}
      {changedTax && (
        <div className="commerce-price-change">
          <p>La tasa vigente es {data.settings.tax_rate}%. Revisa el total antes de guardar.</p>
          <button
            type="button"
            className="button secondary"
            disabled={busy}
            onClick={() => setTaxRate(data.settings.tax_rate)}
          >
            Usar tasa vigente
          </button>
        </div>
      )}
      <fieldset disabled={busy || refreshing} className="commerce-fieldset">
        <div className="commerce-workbench">
          <section className={showCategoryList ? 'commerce-catalog astra-catalog' : 'commerce-catalog'} aria-label="Catálogo de variantes">
            {showCategoryList && (
              <h3 className="commerce-catalog-title">
                Catálogo <span>{filtered.length}</span>
              </h3>
            )}
            <button
              type="button"
              aria-label={showCategoryList ? (refreshing ? 'Actualizando…' : 'Actualizar catálogo y existencias') : undefined}
              className="button ghost commerce-refresh"
              onClick={() => void refreshCatalog()}
            >
              {showCategoryList && <RotateCcw size={16} aria-hidden="true" />}
              {refreshing ? 'Actualizando…' : showCategoryList ? 'Actualizar' : 'Actualizar catálogo y existencias'}
            </button>
            <div className="commerce-search-actions">
            <div className="commerce-catalog-search">
              <Search size={18} />
              <input
                autoFocus={kind === 'quote' || !compact}
                ref={searchInput}
                value={query}
                placeholder={showCategoryList ? 'Nombre, SKU o código…' : 'Nombre, SKU o código de barras…'}
                aria-label="Buscar productos para agregar"
                onChange={(event) => editSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter') return;
                  event.preventDefault();
                  addSearchResult();
                }}
              />
              {showCategoryList && query && (
                <button type="button" className="icon-button" aria-label="Limpiar búsqueda"
                  onClick={() => { editSearch(''); setScanMessage(''); searchInput.current?.focus(); }}>
                  <X size={18} aria-hidden="true" />
                </button>
              )}
            </div>
            {showCategoryList && (
              <select
                aria-label="Categoría"
                className="commerce-category-select"
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  if (kind === 'sale') setCatalogError('');
                  setScanMessage('');
                }}
              >
                <option value="all">Todas las categorías</option>
                {categories.map(value => <option key={value} value={value}>{categoryName(value)}</option>)}
              </select>
            )}
            <button
              type="button"
              className="button secondary commerce-scan-button"
              aria-label={showCategoryList ? 'Escanear código de barras' : undefined}
              title={showCategoryList ? 'Escanear código de barras' : undefined}
              onClick={() => setScannerOpen(true)}
            >
              <ScanLine size={17} aria-hidden="true" />
              {showCategoryList ? <span>Escanear</span> : 'Escanear código de barras'}
            </button>
            </div>
            {kind === 'sale' && <div className="sale-catalog-status">
              <span role="status" aria-live="polite">{catalogError || scanMessage}</span>
              <small>Precios finales con ITBIS</small>
            </div>}
            {!showCategoryList && <div className="commerce-category-row" role="group" aria-label="Filtrar categoría">
              <button
                type="button"
                className={category === 'all' ? 'commerce-category selected' : 'commerce-category'}
                aria-pressed={category === 'all'}
                onClick={() => setCategory('all')}
              >
                Todos
              </button>
              {categories.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={
                    category === value ? 'commerce-category selected' : 'commerce-category'
                  }
                  aria-pressed={category === value}
                  onClick={() => setCategory(value)}
                >
                  {categoryName(value)}
                </button>
              ))}
            </div>}
            <div className="commerce-product-grid">
              {filtered.map((variant) => {
                const product = products.get(variant.product_id);
                const available = stock.get(variant.id) || 0;
                const quantityInCart =
                  cart.find((line) => line.variantId === variant.id)?.quantity || 0;
                return (
                  <button
                    type="button"
                    key={variant.id}
                    className="commerce-product"
                    disabled={
                      (kind !== 'purchase' && variant.price <= 0) ||
                      (kind === 'sale' && available <= quantityInCart)
                    }
                    onClick={() => addVariant(variant.id)}
                  >
                    <span className="commerce-product-visual">
                      {product ? (
                        <ProductImage productId={product.id} source={product.images[0]} alt="" />
                      ) : (
                        <Package size={28} />
                      )}
                      {quantityInCart > 0 && (
                        <span className="commerce-cart-count">{quantityInCart}</span>
                      )}
                    </span>
                    <strong>
                      {product?.brand} {product?.model}
                    </strong>
                    <span className="muted">{variant.name}</span>
                    <small>{kind !== 'quote' && 'SKU · '}{variant.sku}</small>
                    <span className="commerce-product-bottom">
                      <b>
                        {kind !== 'purchase' && variant.price <= 0
                          ? 'Precio pendiente'
                          : money(
                              kind === 'purchase'
                                ? (variant.cost ?? 0)
                                : (calculateUnitPrice(variant.price, taxRate)?.total ?? 0),
                            )}
                      </b>
                      <span className={available ? 'muted' : 'commerce-out'}>
                        {Math.max(0, available - quantityInCart) > 0
                          ? `${Math.max(0, available - quantityInCart)} disp.`
                          : 'Agotado'}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            {kind !== 'sale' && (<p className="commerce-scan-feedback" role="status" aria-live="polite">
              {scanMessage || (kind === 'purchase'
                ? `${filtered.length} ${filtered.length === 1 ? 'variante' : 'variantes'} · Costos unitarios`
                : `${filtered.length} variantes · Precios finales con ITBIS`)}
            </p>)}
            {!filtered.length && (
              <div className="commerce-catalog-empty">
                <Package size={30} />
                <strong>No encontramos variantes</strong>
                <p>Prueba con otro nombre, SKU o código.</p>
              </div>
            )}
          </section>
          {inline && compact ? (
            checkout
          ) : (
            <section ref={ticketRef} className="commerce-cart" aria-label="Documento actual">
              {kind === 'sale' ? <div className="sale-ticket-body">{cartContent}</div> : cartContent}
              {kind === 'sale' && <div className="sales-desktop-actions"><ErrorNotice message={validation || error} />{regularActions}</div>}
            </section>
          )}
        </div>
      </fieldset>
      {(kind !== 'sale' || (inline && compact && !checkoutOpen)) && <ErrorNotice message={validation || error} />}
      {inline && compact && cart.length > 0 && (
        <div className="commerce-mobile-checkout">
          <div>
            <strong>{money(total)}</strong>
            <small>
              {units} {units === 1 ? 'unidad' : 'unidades'} en el pedido
            </small>
          </div>
          {viewOrder}
        </div>
      )}
      {kind === 'quote' ? (
        <div className="quote-actions">
          <strong>Total · {money(total)}</strong>
          {compact && !quoteReview ? (
            <button type="button" className="button primary" onClick={() => setQuoteReview(true)}>
              Ver propuesta · {units} {units === 1 ? 'ud.' : 'uds.'}
            </button>
          ) : regularActions}
        </div>
      ) : kind === 'purchase' && !(inline && compact) && regularActions}
    </form>
  );
  const content: ReactNode = pulso ? (
    <form id={formId} className="pv-register" onSubmit={submit}
      onKeyDown={e => {
        if (checkoutOpen && e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault();
      }}
      onReset={event => {
        event.preventDefault();
        if (busy || refreshing) return;
        onResume?.();
        startSale();
      }}>
      <Activity mode={checkoutOpen ? 'hidden' : 'visible'}>
        <PulsoSales
          variants={variants} products={products} filtered={filtered} stock={stock} taxRate={taxRate}
          query={query} category={category} searchInput={searchInput} onSearch={editSearch}
          onCategory={value => { setCategory(value); editSearch(''); }}
          onEnter={addSearchResult} onAdd={addVariant} onQuantity={changeQuantity}
          cart={cart} units={units} total={total} discount={discountAmount}
          onScan={() => setScannerOpen(true)} onHistory={onClose} onCheckout={() => {
            setPaying(false);
            setCheckoutOpen(true);
          }}
          locked={busy || refreshing} message={scanMessage}
          warning={catalogError || validation || error || (changedPrices ? 'Revisa los precios actualizados en el pedido.' : '')}
          customer={contacts.find(contact => contact.id === contactId)?.name}
        />
      </Activity>
      {checkoutOpen && (
        <PulsoCheckout
          paying={paying} busy={busy} locked={busy || refreshing} formId={formId}
          onBack={() => {
            clearError();
            setValidation('');
            if (paying) setPaying(false);
            else setCheckoutOpen(false);
          }}
          onClear={() => setClearRequested(true)}
          cart={cart} units={units} products={products} stock={stock}
          onQuantity={changeQuantity} contacts={contacts} contactId={contactId} setContactId={setContactId}
          serialEnabled={salesSerialEnabled} serials={selectedSerials}
          onSerials={(id, ids) => setSelectedSerials(previous => ({ ...previous, [id]: ids }))}
          adjustments={adjustments} priceUpdate={priceUpdate} error={validation || error}
          subtotal={subtotal} discount={discountAmount} tax={tax} taxRate={taxRate} total={total}
          payment={payment} setPayment={setPayment} tendered={tendered} setTendered={setTendered} change={change}
        />
      )}
    </form>
  ) : inline ? (
    <>
      <PageHeader eyebrow={compact ? 'CAJA' : 'S-Mart Living / CAJA'} title="Ventas"
        actions={<>
          <button type="button" className="button secondary" aria-label="Historial de ventas" onClick={onClose}>
            <ClipboardList size={17} aria-hidden="true" /> {compact ? 'Historial' : 'Historial de ventas'}
          </button>
          {!compact && newSaleAction}
        </>}
      />
      <section className="commerce-cashier" aria-label="Caja de ventas">{editor}</section>
    </>
  ) : (
    <Modal
      title={editingDocument ? `Editar ${documentNumber(editingDocument)}` : labels[kind].create}
      onClose={busy ? () => undefined : onClose}
      wide
      backLabel={kind === 'purchase' ? 'Volver a Compras' : undefined}
      className={kind === 'purchase' ? 'purchase-create-v1 sl-refined-theme' : kind === 'sale' ? 'sales-create-v1 sl-refined-theme' : 'quote-editor sl-refined-theme' }
    >
      {editor}
    </Modal>
  );
  return (
    <>
      {content}
      {scannerOpen && (
        <BarcodeScanner
          title="Escanear producto para el pedido"
          onDetected={scanCode}
          onClose={() => setScannerOpen(false)}
        />
      )}
      {clearRequested && pulso && (
        <PulsoDialog kind="order" title="Vaciar pedido" onClose={() => setClearRequested(false)}>
          {units > 0 && <div className="pl-order-value">
            {units} {units === 1 ? 'unidad' : 'unidades'} <span>·</span> {money(total)}
          </div>}
          <p>Se quitarán los artículos y los datos del cobro. Todavía no se ha registrado ninguna venta.</p>
          <div className="pl-order-actions">
            <button type="button" className="pl-save" data-initial-focus data-cue="close"
              onClick={() => setClearRequested(false)}>Conservar pedido</button>
            <button type="button" className="pl-discard" onClick={clearCart}>
              <Trash2 size={18} aria-hidden="true" /> Vaciar pedido
            </button>
          </div>
        </PulsoDialog>
      )}
      {clearRequested && !pulso && (
        <Modal title="Vaciar pedido" onClose={() => setClearRequested(false)}>
          <p>
            Se quitarán los artículos y los datos del cobro de este pedido. Todavía no se ha
            registrado ninguna venta.
          </p>
          <div className="modal-footer">
            <button
              type="button"
              className="button secondary"
              onClick={() => setClearRequested(false)}
            >
              Conservar pedido
            </button>
            <button type="button" className="button primary" onClick={clearCart}>
              Vaciar pedido
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

function DocumentContext({
  document: doc,
  items,
}: {
  document: RetailDocument;
  items: DocumentItem[];
}) {
  const historical = Boolean(doc.legacy?.source);
  const unlinked = items.filter((item) => !item.variant_id).length;
  const taxDisagrees =
    historical && round(((doc.subtotal - doc.discount) * doc.tax_rate) / 100) !== round(doc.tax);
  const ncf = typeof doc.legacy?.ncf_number === 'string' ? doc.legacy.ncf_number : '';
  if (!historical && !unlinked && doc.status !== 'draft' && !doc.status_reason) return null;
  return (
    <div className="stack commerce-inline-note">
      {historical && (
        <p>
          <strong>Documento del sistema anterior.</strong> Se conservan la fecha, los importes y las
          condiciones que quedaron registradas.
        </p>
      )}
      {doc.status === 'legacy_pending' && (
        <p>
          <strong>Venta pendiente de revisión.</strong> No forma parte de las ventas confirmadas. Su
          cobro y efecto en las existencias deben verificarse antes de completarla; por ahora se
          conserva para consulta.
        </p>
      )}
      {doc.status === 'draft' && (
        <p>
          <strong>Borrador de compra.</strong> Revisa el proveedor y los artículos antes de
          confirmar la orden. Después podrás registrar las recepciones; los importes originales se
          conservan.
        </p>
      )}
      {unlinked > 0 && (
        <p>
          <strong>
            {unlinked}{' '}
            {unlinked === 1
              ? 'artículo sin vínculo con el inventario'
              : 'artículos sin vínculo con el inventario'}
            .
          </strong>{' '}
          Estos renglones requieren revisión antes de registrar recepciones, devoluciones o una
          anulación.
        </p>
      )}
      {taxDisagrees && (
        <p>
          El impuesto histórico no coincide con la tasa indicada. Se conserva el importe original;
          revisa el documento de origen.
        </p>
      )}
      {doc.type === 'sale' && doc.legacy?.payment_evidence === 'method_only' && (
        <p>
          El medio de pago proviene del registro anterior. Este documento no incluye evidencia del
          cobro.
        </p>
      )}
      {ncf && (
        <p>
          NCF registrado anteriormente: <strong>{ncf}</strong>. Pendiente de verificación.
        </p>
      )}
      {doc.status_reason && (
        <p>
          <strong>Motivo del cambio de estado:</strong> {doc.status_reason}
        </p>
      )}
    </div>
  );
}

function DocumentDetail({
  document: doc,
  pulso = false,
  onResumeOrder,
  justCreated = false,
  onClose,
  onSelect,
  onEdit,
}: {
  document: RetailDocument;
  pulso?: boolean;
  onResumeOrder?: () => void;
  justCreated?: boolean;
  onClose: () => void;
  onSelect: (id: string) => void;
  onEdit: () => void;
}) {
  const { data, notify } = useRetail();
  const operation = useOperation();
  const now = useNow();
  const [receiptOpen, setReceiptOpen] = useState(false);
  const confirmation = pulso && justCreated && doc.type === 'sale' && doc.status === 'completed';
  const [mode, setMode] = useState<DetailMode>('detail');
  const [whatsAppOpen, setWhatsAppOpen] = useState(false);
  const receiptRef = useRef<HTMLElement>(null);
  const saleSerialEnabled = data.features?.includes('serial_sales_v2') ?? false;
  const {rows:saleSerialLinks,loading:serialLoading,error:serialError} =
    useSaleSerials(doc.type==='sale'?doc.id:null,saleSerialEnabled);
  const [linkItemId, setLinkItemId] = useState<string | null>(null);
  const items = data.document_items.filter((item) => item.document_id === doc.id);
  // The printed prices are the persisted tax-inclusive line amounts. Sum those
  // same figures so the receipt remains internally consistent without showing ITBIS.
  const printedSaleSubtotal = round(items.reduce((sum, item) => sum + item.line_total, 0));
  const printedSaleDiscount = Math.max(0, (items.length ? printedSaleSubtotal : doc.total) - doc.total);
  const discountText = (amount: number) => (amount > 0 ? '−' : '') + money(amount);
  const linkItem = items.find((item) => item.id === linkItemId);
  const linkedSale =
    doc.type === 'quote'
      ? data.documents.find((document) => document.type === 'sale' && document.parent_id === doc.id)
      : undefined;
  const linkedQuote =
    doc.type === 'sale'
      ? data.documents.find(
          (document) => document.type === 'quote' && document.id === doc.parent_id,
        )
      : undefined;
  const delivery =
    doc.type === 'sale'
      ? data.deliveries.find((item) => item.sale_id === doc.id && item.status !== 'cancelled')
      : undefined;
  const returns = data.documents.filter(
    (item) => item.type === 'return' && item.parent_id === doc.id,
  );
  const currentSale =
    doc.type === 'sale' && ['completed', 'partially_returned'].includes(doc.status);
  const canReceive = items.some(
    (item) => item.variant_id && item.quantity > item.received_quantity,
  );
  const canRestoreAll = items.length > 0 && items.every((item) => item.variant_id);
  const draftSupplier = data.contacts.find(
    (contact) => contact.id === doc.contact_id && contact.kind === 'supplier' && contact.active,
  );
  const canShare = data.permissions.sell && (doc.type === 'sale' || doc.type === 'quote');
  const customer = data.contacts.find(
    (contact) => contact.id === doc.contact_id && contact.kind === 'customer',
  );
  const recipientPhone = customer
    ? (customer.phone ?? '')
    : typeof doc.contact_snapshot.phone === 'string'
      ? doc.contact_snapshot.phone
      : '';
  const voidAction = doc.type === 'sale' && data.permissions.refund && doc.status === 'completed' && (
    <button className="button danger" disabled={!canRestoreAll} onClick={() => setMode('void')}>
      Anular venta
    </button>
  );
  if (whatsAppOpen && canShare) {
    return (
      <WhatsAppComposer
        title={`${doc.type === 'quote' ? 'Cotización' : 'Recibo de venta'} por WhatsApp`}
        contactName={customer?.name || contactName(doc)}
        phone={recipientPhone}
        message={buildDocumentWhatsAppMessage({
          document: doc,
          items,
          businessName: data.settings.business_name,
        })}
        onClose={() => setWhatsAppOpen(false)}
      />
    );
  }
  return (
    <Modal title={documentNumber(doc)} onClose={operation.busy ? () => undefined : onClose} wide variant={doc.type === 'purchase' || doc.type === 'sale' ? 'drawer' : 'dialog'} backLabel={doc.type === 'purchase' ? 'Volver a Compras' : undefined} className={doc.type === 'purchase' ? 'purchase-detail-v1 receipt-detail sl-refined-theme' : doc.type === 'sale' ? 'sales-detail-v1 receipt-detail sl-refined-theme' + (pulso ? ' pv-receipt' : '') : 'quote-detail sl-refined-theme'}>
      {mode !== 'detail' && (
        <button
          className="button ghost commerce-back"
          disabled={operation.busy}
          onClick={() => {
            operation.clearError();
            setMode('detail');
          }}
        >
          <ChevronLeft size={18} />
          Volver al documento
        </button>
      )}
      {mode === 'detail' ? (
        <>
          {confirmation ? (
            <section className="sales-confirmation pv-finish" aria-label="Venta registrada" data-open={receiptOpen}>
              {!receiptOpen && <>
                <img src="/assets/pulso/bag.webp" alt="" />
                <h2>Venta registrada</h2>
                <strong>{money(doc.total)}</strong>
                <p>{contactName(doc)}{doc.payment_method && ' · ' + paymentLabels[doc.payment_method]}</p>
                {doc.payment_method === 'cash' && doc.tendered !== null && (
                  <div className="pv-return"><span>Cambio</span><b>{money(doc.change_amount || 0)}</b></div>
                )}
              </>}
              <button type="button" data-cue="panel" aria-expanded={receiptOpen} aria-controls="pv-receipt-document"
                onClick={() => setReceiptOpen(value => !value)}>
                {receiptOpen ? 'Volver al resumen' : 'Ver recibo'} <ChevronDown size={18} aria-hidden="true" />
              </button>
            </section>
          ) : justCreated && doc.type === 'sale' && doc.status === 'completed' && <section className="sales-confirmation" aria-label="Venta registrada"><Check size={26} aria-hidden="true"/><div><strong>Venta registrada</strong><span>{documentNumber(doc)} · Recibo comercial</span></div><strong>{money(doc.total)}</strong></section>}
          <article ref={receiptRef} className="retail-print commerce-document"
            id={confirmation ? 'pv-receipt-document' : undefined} aria-hidden={confirmation && !receiptOpen || undefined}>
            {doc.type !== 'sale' && doc.type !== 'purchase' && <DocumentContext document={doc} items={items} />}
            <div className="commerce-document-heading">
              <div>
                {doc.type === 'sale' || doc.type === 'purchase' ? <ReceiptBrand /> : <span className="commerce-document-eyebrow">{data.settings.business_name}</span>}
                <h2>
                  {doc.type === 'purchase'
                    ? 'Orden de compra'
                    : doc.type === 'quote'
                      ? 'Cotización'
                      : doc.type === 'return'
                        ? 'Devolución'
                        : 'Recibo de venta'}
                </h2>
                <p>
                  {documentNumber(doc)} · {dateTime(doc.created_at)}
                </p>
              </div>
              <div>
                {quoteExpired(doc, now) ? (
                  <span className="badge commerce-warning">Vencida</span>
                ) : (
                  <StatusBadge status={doc.status} />
                )}
                {doc.type === 'purchase' && data.settings.business_name.trim().toLowerCase() !== 's-mart living' && (
                  <small className="order-business">{data.settings.business_name}</small>
                )}
                {data.settings.tax_id && <small>Identificación: {data.settings.tax_id}</small>}
              </div>
            </div>
            {(doc.type === 'sale' || doc.type === 'purchase') && <DocumentContext document={doc} items={items} />}
            <div className="commerce-document-contact">
              <div>
                <span className="muted">{doc.type === 'purchase' ? 'Proveedor' : 'Cliente'}</span>
                <strong>{contactName(doc)}</strong>
                {Boolean(doc.contact_snapshot.phone) && (
                  <span>{String(doc.contact_snapshot.phone)}</span>
                )}
                {Boolean(doc.contact_snapshot.address) && (
                  <span>{String(doc.contact_snapshot.address)}</span>
                )}
              </div>
              <div>
                {doc.payment_method && (
                  <>
                    <span className="muted">Medio de pago</span>
                    <strong>{paymentLabels[doc.payment_method] || doc.payment_method}</strong>
                  </>
                )}
                {doc.type === 'purchase' && doc.expected_at && (
                  <>
                    <span className="muted">Recepción esperada</span>
                    <strong>{shortDate(`${doc.expected_at}T12:00:00-04:00`)}</strong>
                  </>
                )}
                {doc.expires_at && (
                  <>
                    <span className="muted">Válida hasta</span>
                    <strong>{shortDate(doc.expires_at)}</strong>
                  </>
                )}
              </div>
            </div>
            {doc.type === 'purchase' && <PurchaseOrderProgress document={doc} items={items} />}
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th className="number">Cantidad</th>
                    {doc.type === 'purchase' && <th className="number">Recibido</th>}
                    <th className="number">
                      {doc.type === 'sale' ? (
                        <>
                          <span className="receipt-screen-only">Precio unitario sin ITBIS</span>
                          <span className="receipt-print-only">Precio unitario</span>
                        </>
                      ) : doc.type === 'purchase' ? 'Costo unitario' : 'Precio unitario'}
                    </th>
                    <th className="number">{doc.type === 'sale' ? (
                      <>
                        <span className="receipt-screen-only">Importe con ITBIS</span>
                        <span className="receipt-print-only">Importe</span>
                      </>
                    ) : 'Importe'}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{itemTitle(item)}</strong>
                        <small className="commerce-table-meta">
                          {item.product_snapshot.name} · {item.product_snapshot.sku}
                        </small>
                        {!item.variant_id && (
                          <small className="commerce-table-meta commerce-warning">
                            Sin vínculo con el inventario
                          </small>
                        )}
                        {doc.type==='sale' && saleSerialLinks.filter(link=>link.item_id===item.id).map(link=>(
                          <small className="receipt-serial-number" key={link.id}>
                            Serie: {link.serial}
                            {link.returned_at && <span className="receipt-serial-status"> · Devuelta</span>}
                          </small>
                        ))}
                                                {doc.type !== 'purchase' && (
                          <small>
                            {item.product_snapshot.warranty_unknown ||
                            item.product_snapshot.warranty_months === null
                              ? 'Garantía no registrada en el sistema anterior'
                              : item.product_snapshot.warranty_months === 0
                                ? 'Sin garantía comercial'
                                : 'Garantía: ' + item.product_snapshot.warranty_months + ' meses'}
                          </small>
                        )}
                      </td>
                      <td className="number">{item.quantity}</td>
                      {doc.type === 'purchase' && (
                        <td className="number">
                          <span>{item.received_quantity} / {item.quantity}</span>
                          {(item.damaged_quantity ?? 0) > 0 && (
                            <small className="commerce-table-meta commerce-error-text">
                              {item.damaged_quantity} en cuarentena
                            </small>
                          )}
                        </td>
                      )}
                      <td className="number">
                        {doc.type === 'sale' ? (
                          <>
                            <span className="receipt-screen-only">{money(item.unit_price)}</span>
                            <span className="receipt-print-only">{money(item.line_total / Math.max(1, item.quantity))}</span>
                          </>
                        ) : money(item.unit_price)}
                      </td>
                      <td className="number">{money(item.line_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="commerce-document-summary">
              <div className="commerce-document-notes">
                {doc.notes && (
                  <>
                    <strong>Nota</strong>
                    <p>{doc.notes}</p>
                  </>
                )}
                {doc.type === 'quote' && (
                  <p>
                    Esta cotización no reserva existencias. Revisa su vigencia antes de confirmar la
                    compra.
                  </p>
                )}
                <p>Documento comercial. No es un comprobante fiscal.</p>
                {doc.type === 'purchase' && (
                  <p className="order-footer">Conserve esta orden para verificar la mercancía recibida.</p>
                )}
                {doc.type === 'sale' && data.settings.receipt_footer && (
                  <p className="sales-screen-footer">{data.settings.receipt_footer}</p>
                )}
              </div>
              <div className="commerce-totals">
                <div>
                  <span>Subtotal</span>
                  <span>{doc.type === 'sale' ? (
                    <>
                      <span className="receipt-screen-only">{money(doc.subtotal)}</span>
                      <span className="receipt-print-only">{money(items.length ? printedSaleSubtotal : doc.total)}</span>
                    </>
                  ) : money(doc.subtotal)}</span>
                </div>
                <div>
                  <span>Descuento</span>
                  <span>{doc.type === 'sale' ? (
                    <>
                      <span className="receipt-screen-only">{discountText(doc.discount)}</span>
                      <span className="receipt-print-only">{discountText(printedSaleDiscount)}</span>
                    </>
                  ) : doc.type === 'purchase' ? discountText(doc.discount) : '−' + money(doc.discount)}</span>
                </div>
                <div className={doc.type === 'sale' ? 'receipt-tax-row' : undefined}>
                  <span>Impuestos ({doc.tax_rate}%)</span>
                  <span>{money(doc.tax)}</span>
                </div>
                <div className="commerce-grand-total">
                  <strong>Total</strong>
                  <strong>{money(doc.total)}</strong>
                </div>
                {doc.payment_method === 'cash' && doc.tendered !== null && (
                  <>
                    <div>
                      <span>Efectivo recibido</span>
                      <span>{money(doc.tendered)}</span>
                    </div>
                    <div>
                      <span>Cambio</span>
                      <span>{money(doc.change_amount || 0)}</span>
                    </div>
                  </>
                )}
              </div>
            </div>
            {doc.type === 'sale' && (
              <p className="sales-print-footer">{data.settings.receipt_footer || 'Gracias por su compra. Conserve este recibo.'}</p>
            )}
          </article>
          {doc.type === 'purchase' && <PurchaseReceiptHistory purchaseId={doc.id} />}
          {data.permissions.manage_business &&
            Boolean(doc.legacy?.source) &&
            items
              .filter((item) => !item.variant_id)
              .map((item) => (
                <div className="commerce-linked-note" key={item.id}>
                  <Package size={18} />
                  <span>
                    {itemTitle(item)} · {item.product_snapshot.name} ·{' '}
                    {item.product_snapshot.sku || 'Sin SKU'}
                  </span>
                  <button
                    className="button secondary"
                    onClick={() => {
                      operation.clearError();
                      setLinkItemId(item.id);
                      setMode('link_item');
                    }}
                  >
                    Vincular artículo
                  </button>
                </div>
              ))}
          {linkedSale && (
            <div className="commerce-linked-note">
              <Check size={18} />
              <span>Convertida en {documentNumber(linkedSale)}</span>
              <button className="button primary" onClick={() => onSelect(linkedSale.id)}>
                Ver venta
              </button>
            </div>
          )}
          {linkedQuote && (
            <div className="commerce-linked-note">
              <FileText size={18} />
              <span>Venta de {documentNumber(linkedQuote)}</span>
              <Link className="button ghost" to={`/cotizaciones?documento=${linkedQuote.id}`}>
                Ver cotización
              </Link>
            </div>
          )}
          {delivery && (
            <div className="commerce-linked-note">
              <Truck size={18} />
              <span>Entrega: {statusLabels[delivery.status]}</span>
              <Link className="button ghost" to={`/entregas?documento=${delivery.id}`}>
                Ver entrega
              </Link>
            </div>
          )}
          {returns.map((item) => (
            <div className="commerce-linked-note" key={item.id}>
              <RotateCcw size={18} />
              <span>
                {documentNumber(item)} · {money(item.total)}
              </span>
              <Link className="button ghost" to={`/posventa?documento=${item.id}`}>
                Ver devolución
              </Link>
            </div>
          ))}
          {currentSale && (
            <div className="toolbar">
              {data.permissions.refund && (
                <Link className="button secondary" to={`/posventa?nuevo=1&venta=${doc.id}`}>
                  <RotateCcw size={17} />
                  Registrar devolución
                </Link>
              )}
              {data.permissions.sell && !delivery && (
                <Link className="button secondary" to={`/entregas?nuevo=1&venta=${doc.id}`}>
                  <Truck size={17} />
                  Programar entrega
                </Link>
              )}
              {pulso && voidAction}
            </div>
          )}
          {doc.type === 'purchase' && doc.status === 'draft' && !draftSupplier && (
            <ErrorNotice message="El borrador necesita un proveedor activo para poder confirmarse. Revisa el proveedor original antes de continuar." />
          )}
          {doc.type === 'purchase' && doc.status === 'draft' && data.permissions.purchase && (
            <div className="toolbar">
              <button className="button ghost danger" onClick={() => setMode('cancel')}>
                Cancelar borrador
              </button>
              <button
                className="button primary"
                disabled={!canRestoreAll || !draftSupplier}
                onClick={() => setMode('confirm_draft')}
              >
                <Check size={17} />
                Confirmar orden
              </button>
            </div>
          )}
          {doc.type === 'quote' && doc.status === 'open' && data.permissions.sell && (
            <div className="toolbar">
              <button className="button ghost danger" onClick={() => setMode('cancel_quote')}>
                Cancelar cotización
              </button>
              <button className={`button ${quoteExpired(doc, now) ? 'primary' : 'secondary'}`} disabled={!canRestoreAll} onClick={onEdit}>
                <Pencil size={17} />
                {quoteExpired(doc, now) ? 'Revisar y renovar' : 'Editar cotización'}
              </button>
            </div>
          )}
          <div className="modal-footer commerce-document-actions">
            {doc.type === 'sale' && data.permissions.sell && (onResumeOrder
              ? <button type="button" className="button primary" onClick={onResumeOrder}><ChevronLeft size={17} aria-hidden="true" /> Ir a caja</button>
              : <Link className="button primary" to="/ventas"><Plus size={17}/> Nueva venta</Link>)}
            {canShare && (
              <button className="button secondary" onClick={() => setWhatsAppOpen(true)}>
                <MessageCircle size={17} />
                WhatsApp
              </button>
            )}
            {doc.type === 'sale' || doc.type === 'purchase' ? (
              doc.type === 'sale' && saleSerialEnabled && (serialLoading || serialError)
                ? <>
                  {serialLoading && <span className="receipt-serial-loading">Verificando series del recibo…</span>}
                  {serialError && <ErrorNotice message="No se pudo consultar las series de esta factura. Actualiza el documento antes de imprimir." />}
                  <button type="button" className="button secondary" disabled><Printer size={17}/> Imprimir</button>
                </>
                : <ReceiptPrintAction key={doc.id + doc.updated_at} kind={doc.type} receiptRef={receiptRef} number={documentNumber(doc)} />
            ) : (
              <button className="button secondary" onClick={() => window.print()}>
                <Printer size={17} />
                Imprimir
              </button>
            )}
            {doc.type === 'purchase' &&
              data.permissions.purchase &&
              ['pending', 'partial'].includes(doc.status) && (
                <>
                  <button className="button ghost danger" onClick={() => setMode('cancel')}>
                    Cancelar pendiente
                  </button>
                  {data.features?.includes('purchase_receipts_v1') && (
                    <button className="button secondary" onClick={() => setMode('close_short')}>
                      Cerrar con faltantes
                    </button>
                  )}
                  <button
                    className="button primary"
                    disabled={!canReceive}
                    onClick={() => setMode('receive')}
                  >
                    <Truck size={17} />
                    Recibir mercancía
                  </button>
                </>
              )}
            {doc.type === 'quote' &&
              data.permissions.sell &&
              doc.status === 'open' &&
              !quoteExpired(doc, now) && (
                <button className="button primary" onClick={() => setMode('convert')}>
                  <ShoppingBag size={17} />
                  Convertir en venta
                </button>
              )}
            {!pulso && voidAction}
          </div>
        </>
      ) : mode === 'receive' ? (
        <ReceivePurchase
          document={doc}
          items={items}
          operation={operation}
          onDone={() => setMode('detail')}
        />
      ) : mode === 'convert' ? (
        <ConvertQuote
          document={doc}
          operation={operation}
          onDone={(id) => {
            notify('Cotización convertida en venta.');
            setMode('detail');
            onSelect(id);
          }}
        />
      ) : mode === 'close_short' ? (
        data.permissions.purchase &&
        data.features?.includes('purchase_receipts_v1') &&
        ['pending', 'partial'].includes(doc.status) ? (
          <ClosePurchaseShort
            document={doc}
            items={items}
            operation={operation}
            onDone={() => setMode('detail')}
          />
        ) : (
          <ErrorNotice message="Esta orden ya no permite cerrar cantidades pendientes." />
        )
      ) : mode === 'confirm_draft' ? (
        <ConfirmPurchaseDraft
          document={doc}
          items={items}
          operation={operation}
          onDone={() => setMode('detail')}
        />
      ) : mode === 'link_item' ? (
        linkItem ? (
          <LinkHistoricalItem
            key={linkItem.id}
            document={doc}
            item={linkItem}
            operation={operation}
            onDone={() => setMode('detail')}
          />
        ) : (
          <ErrorNotice message="El artículo cambió. Vuelve al documento para revisarlo." />
        )
      ) : (
        <ReverseDocument
          document={doc}
          mode={mode}
          operation={operation}
          onDone={() => setMode('detail')}
        />
      )}
    </Modal>
  );
}

function ConvertQuote({
  document: doc,
  operation,
  onDone,
}: {
  document: RetailDocument;
  operation: ReturnType<typeof useOperation>;
  onDone: (id: string) => void;
}) {
  const { data } = useRetail();
  const { run, busy, error } = operation;
  const [payment, setPayment] = useState('cash');
  const [tendered, setTendered] = useState(doc.total.toFixed(2));
  const [validation, setValidation] = useState('');
  const [selectedSerials,setSelectedSerials] = useState<Record<string,string[]>>({});
  const salesSerialEnabled = data.features?.includes('serial_sales_v2') ?? false;
  const items = useMemo(
    () => data.document_items.filter((item) => item.document_id === doc.id),
    [data.document_items, doc.id],
  );
  const shortages = items.filter(
    (item) =>
      item.quantity >
      Math.max(0, (data.stocks.find((stock) => stock.variant_id === item.variant_id)?.available ?? 0) - (data.stocks.find((stock) => stock.variant_id === item.variant_id)?.reserved_web ?? 0)),
  );
  const unavailable = items.filter((item) => {
    const variant = data.variants.find((value) => value.id === item.variant_id);
    return (
      !variant?.active ||
      !data.products.find((product) => product.id === variant.product_id)?.active
    );
  });
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidation('');
    if (shortages.length || unavailable.length) {
      setValidation('Revisa los artículos y sus existencias antes de convertir la cotización.');
      return;
    }
    if (
      payment === 'cash' &&
      (!Number.isFinite(Number(tendered)) || Number(tendered) < doc.total)
    ) {
      setValidation('El efectivo recibido debe cubrir el total.');
      return;
    }
    if (salesSerialEnabled && items.some(item=>item.variant_id &&
      (selectedSerials[item.variant_id]?.length??0)>item.quantity)) {
      setValidation('Hay más series seleccionadas que unidades cotizadas.');return;
    }
    try {
      const result = await run('convert_quote', {
        id: doc.id,
        expected_total: doc.total,
        ...(salesSerialEnabled ? {serial_assignments:items.filter(item=>item.variant_id&&selectedSerials[item.variant_id]?.length)
          .map(item=>({variant_id:item.variant_id,serial_ids:selectedSerials[item.variant_id!]}))} : {}),
        payment_method: payment,
        ...(payment === 'cash' ? { tendered: Number(tendered) } : {}),
      });
      const saleId =
        typeof result.result.sale_id === 'string' ? result.result.sale_id : result.entity_id;
      if (!saleId) {
        setValidation(
          'La respuesta no identifica la venta. Actualiza los datos para comprobar la conversión.',
        );
        return;
      }
      onDone(saleId);
    } catch {
      /* El error del servidor permanece visible. */
    }
  }
  return (
    <form onSubmit={submit} className="stack">
      <div className="commerce-convert-summary">
        <ClipboardList size={30} />
        <div>
          <h3>Completar la venta</h3>
          <p>
            {documentNumber(doc)} · {contactName(doc)}
          </p>
        </div>
        <strong>{money(doc.total)}</strong>
      </div>
      <p className="muted">
        Se conservan los precios, descuentos e impuestos cotizados. Las existencias se validan al
        confirmar.
      </p>
      {unavailable.length > 0 && (
        <ErrorNotice message="Hay artículos archivados o sin vínculo con el inventario. Revisa el catálogo antes de convertir esta cotización." />
      )}
      {shortages.length > 0 && (
        <ErrorNotice
          message={`Existencias insuficientes: ${shortages.map((item) => `${itemTitle(item)} (${item.product_snapshot.name})`).join(', ')}.`}
        />
      )}
      {salesSerialEnabled && items.filter(item=>item.variant_id).map(item=>(
        <div key={item.id}>
          <strong>{itemTitle(item)} · {item.product_snapshot.name}</strong>
          <SaleSerialPicker variantId={item.variant_id!} quantity={item.quantity}
            selected={selectedSerials[item.variant_id!]??[]}
            disabled={busy} onChange={ids=>setSelectedSerials(previous=>({...previous,[item.variant_id!]:ids}))}/>
        </div>
      ))}
      <fieldset disabled={busy} className="commerce-fieldset form-grid">
        <Field label="Medio de pago">
          <select value={payment} onChange={(event) => setPayment(event.target.value)}>
            {Object.entries(paymentLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        {payment === 'cash' && (
          <Field
            label="Efectivo recibido RD$"
            hint={`Cambio: ${money(Math.max(0, round(Number(tendered) - doc.total)))}`}
          >
            <input
              type="number"
              min={doc.total}
              step="0.01"
              required
              value={tendered}
              onChange={(event) => setTendered(event.target.value)}
            />
          </Field>
        )}
      </fieldset>
      {payment !== 'cash' && (
        <p className="commerce-inline-note">Verifica el cobro antes de registrar la venta.</p>
      )}
      <ErrorNotice message={validation || error} />
      <div className="modal-footer">
        <button
          className="button primary"
          disabled={busy || shortages.length > 0 || unavailable.length > 0}
        >
          {busy ? 'Convirtiendo…' : `Registrar venta · ${money(doc.total)}`}
        </button>
      </div>
    </form>
  );
}

function LinkHistoricalItem({
  document: doc,
  item,
  operation,
  onDone,
}: {
  document: RetailDocument;
  item: DocumentItem;
  operation: ReturnType<typeof useOperation>;
  onDone: () => void;
}) {
  const { data, notify, refresh } = useRetail();
  const { run, busy, error } = operation;
  const [openedVersion] = useState(doc.updated_at);
  const [variantId, setVariantId] = useState('');
  const [reason, setReason] = useState('');
  const [validation, setValidation] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const norm = (value: string) => value.trim().toLowerCase();
  const snapshot = item.product_snapshot;
  const evidencePresent = Boolean(
    norm(snapshot.brand) && norm(snapshot.model) && norm(snapshot.name),
  );
  const candidates = data.variants.filter((variant) => {
    const product = data.products.find((value) => value.id === variant.product_id);
    return (
      evidencePresent &&
      variant.active &&
      product?.active &&
      norm(product.brand) === norm(snapshot.brand) &&
      norm(product.model) === norm(snapshot.model) &&
      norm(variant.name) === norm(snapshot.name)
    );
  });
  const changed = doc.updated_at !== openedVersion || item.variant_id !== null;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidation('');
    if (
      !data.permissions.manage_business ||
      changed ||
      !candidates.some((variant) => variant.id === variantId) ||
      !reason.trim()
    ) {
      setValidation('Selecciona una variante coincidente y explica cómo verificaste el vínculo.');
      return;
    }
    try {
      await run('link_historical_item', {
        item_id: item.id,
        variant_id: variantId,
        reason: reason.trim(),
        expected_updated_at: openedVersion,
      });
      notify('Artículo histórico vinculado. Sus existencias e importes se conservan.');
      onDone();
    } catch {
      /* Conservar selección y evidencia. */
    }
  }
  async function refreshCandidates() {
    setRefreshing(true);
    try {
      await refresh();
      setValidation('');
    } catch {
      setValidation('No se pudo actualizar el catálogo. Inténtalo de nuevo.');
    } finally {
      setRefreshing(false);
    }
  }
  return (
    <form onSubmit={submit} className="stack">
      <h3>Vincular artículo histórico</h3>
      <p>
        <strong>
          {snapshot.brand} {snapshot.model}
        </strong>
        <br />
        Variante: {snapshot.name || 'Sin nombre registrado'} · SKU original:{' '}
        {snapshot.sku || 'Sin SKU registrado'}
      </p>
      <p className="muted">
        Solo aparecen variantes activas con la misma marca, modelo y nombre. Verifica el SKU y el
        documento original: este vínculo identifica el artículo sin cambiar su descripción histórica
        ni sus existencias.
      </p>
      {!evidencePresent ? (
        <ErrorNotice message="El registro original no tiene marca, modelo y nombre suficientes para verificar el vínculo. Requiere revisión del documento de origen." />
      ) : !candidates.length ? (
        <div className="commerce-inline-note">
          <p>
            No hay una variante activa que coincida. Crea o reactiva el producto y la variante
            correspondientes en Inventario, luego vuelve a este documento.
          </p>
          <Link className="button secondary" to="/inventario">
            Ir a Inventario
          </Link>
        </div>
      ) : (
        <Field label="Variante verificada">
          <select
            required
            value={variantId}
            disabled={busy || refreshing}
            onChange={(event) => setVariantId(event.target.value)}
          >
            <option value="">Selecciona la variante que verificaste…</option>
            {candidates.map((variant) => (
              <option key={variant.id} value={variant.id}>
                {variant.name} · {variant.sku}
              </option>
            ))}
          </select>
        </Field>
      )}
      <button
        className="button ghost"
        type="button"
        disabled={busy || refreshing}
        onClick={() => void refreshCandidates()}
      >
        {refreshing ? 'Actualizando…' : 'Actualizar catálogo'}
      </button>
      <Field label="Motivo y evidencia de la vinculación">
        <textarea
          required
          maxLength={1000}
          rows={3}
          value={reason}
          disabled={busy || refreshing}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Indica el documento o dato con el que verificaste que es el mismo artículo"
        />
      </Field>
      {changed && (
        <ErrorNotice message="El documento cambió. Vuelve al detalle para revisar su versión actual antes de vincular." />
      )}
      <ErrorNotice message={validation || error} />
      <div className="modal-footer">
        <button type="button" className="button secondary" disabled={busy} onClick={onDone}>
          Volver al documento
        </button>
        <button
          className="button primary"
          disabled={busy || refreshing || changed || !variantId || !reason.trim()}
        >
          {busy ? 'Vinculando…' : 'Confirmar vínculo'}
        </button>
      </div>
    </form>
  );
}

function ConfirmPurchaseDraft({
  document: doc,
  items,
  operation,
  onDone,
}: {
  document: RetailDocument;
  items: DocumentItem[];
  operation: ReturnType<typeof useOperation>;
  onDone: () => void;
}) {
  const { data, notify } = useRetail();
  const { run, busy, error } = operation;
  const [openedVersion] = useState(doc.updated_at);
  const changed = doc.updated_at !== openedVersion || doc.status !== 'draft';
  const supplier = data.contacts.find(
    (contact) => contact.id === doc.contact_id && contact.kind === 'supplier' && contact.active,
  );
  const unresolved =
    !items.length ||
    items.some((item) => {
      const variant = data.variants.find((value) => value.id === item.variant_id);
      return (
        item.received_quantity > 0 ||
        !variant?.active ||
        !data.products.find((product) => product.id === variant.product_id)?.active
      );
    });
  const blocked = changed || unresolved || !supplier;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (blocked) return;
    try {
      await run('confirm_purchase_draft', { id: doc.id, expected_updated_at: openedVersion });
      notify('Orden confirmada. Ya puedes registrar las recepciones de mercancía.');
      onDone();
    } catch {
      /* Conservar revisión; el servidor valida la versión y los vínculos históricos. */
    }
  }
  return (
    <form onSubmit={submit} className="stack">
      <div className="commerce-convert-summary">
        <Truck size={28} />
        <div>
          <h3>Confirmar orden de compra</h3>
          <p>
            {documentNumber(doc)} · {contactName(doc)}
          </p>
        </div>
        <strong>{money(doc.total)}</strong>
      </div>
      <p>
        Se conservan los artículos, costos e impuestos del borrador. La orden pasará a pendiente de
        recepción y sus unidades se agregarán al inventario cuando registres lo recibido.
      </p>
      <p className="muted">
        {items.reduce((sum, item) => sum + item.quantity, 0)} unidades en {items.length} renglones.
      </p>
      {changed && (
        <ErrorNotice message="El borrador cambió mientras lo revisabas. Vuelve al documento para comprobar la versión actual." />
      )}
      {(!supplier || unresolved) && (
        <ErrorNotice message="Revisa el proveedor activo y la vinculación de todos los artículos antes de confirmar esta orden." />
      )}
      <ErrorNotice message={error} />
      <div className="modal-footer">
        <button type="button" className="button secondary" disabled={busy} onClick={onDone}>
          Volver al borrador
        </button>
        <button className="button primary" disabled={busy || blocked}>
          {busy ? 'Confirmando…' : 'Confirmar orden'}
        </button>
      </div>
    </form>
  );
}

function ReverseDocument({
  document: doc,
  mode,
  operation,
  onDone,
}: {
  document: RetailDocument;
  mode: 'cancel' | 'void' | 'cancel_quote';
  operation: ReturnType<typeof useOperation>;
  onDone: () => void;
}) {
  const { data, notify } = useRetail();
  const { run, busy, error } = operation;
  const [reason, setReason] = useState('');
  const [openedVersion] = useState(doc.updated_at);
  const changed = doc.updated_at !== openedVersion;
  const blocked =
    mode === 'void' &&
    data.deliveries.some(
      (delivery) => delivery.sale_id === doc.id && delivery.status !== 'cancelled',
    );
  const title =
    mode === 'void'
      ? 'Anular esta venta'
      : mode === 'cancel_quote'
        ? 'Cancelar cotización'
        : doc.status === 'draft'
          ? 'Cancelar borrador'
          : 'Cancelar las cantidades pendientes';
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reason.trim() || blocked || changed) return;
    try {
      await run(
        mode === 'void'
          ? 'void_sale'
          : mode === 'cancel_quote'
            ? 'cancel_quote'
            : 'cancel_purchase',
        { id: doc.id, reason: reason.trim(), expected_updated_at: openedVersion },
      );
      notify(
        mode === 'void'
          ? 'Venta anulada e inventario restituido.'
          : mode === 'cancel_quote'
            ? 'Cotización cancelada. Se conserva su historial.'
            : doc.status === 'draft'
              ? 'Borrador cancelado.'
              : 'Cantidades pendientes canceladas.',
      );
      onDone();
    } catch {
      /* Conservar motivo. */
    }
  }
  return (
    <form onSubmit={submit} className="stack">
      <h3>{title}</h3>
      <p className="muted">
        {mode === 'void'
          ? 'La venta quedará anulada y sus unidades volverán a estar disponibles. La anulación no realiza un reembolso en una terminal o cuenta bancaria.'
          : mode === 'cancel_quote'
            ? 'La cotización quedará cancelada y ya no podrá convertirse en venta. Sus artículos, importes y motivo se conservarán para consulta.'
            : doc.status === 'draft'
              ? 'El borrador quedará cancelado. Se conservarán su contenido y el motivo sin cambiar las existencias.'
              : 'Las unidades ya recibidas y su historial se conservan. Lo pendiente dejará de contarse como mercancía en camino.'}
      </p>
      {blocked && (
        <ErrorNotice message="Esta venta tiene una entrega vinculada no cancelada. Resuelve la entrega antes de anular." />
      )}
      {changed && (
        <ErrorNotice message="Este documento cambió mientras lo revisabas. Vuelve al detalle antes de continuar." />
      )}
      <Field label="Motivo obligatorio">
        <textarea
          required
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          rows={3}
          maxLength={1000}
          disabled={busy}
        />
      </Field>
      <ErrorNotice message={error} />
      <div className="modal-footer">
        <button type="button" className="button secondary" disabled={busy} onClick={onDone}>
          Conservar documento
        </button>
        <button className="button danger" disabled={busy || !reason.trim() || blocked || changed}>
          {busy ? 'Guardando…' : mode === 'void' ? 'Confirmar anulación' : title}
        </button>
      </div>
    </form>
  );
}
