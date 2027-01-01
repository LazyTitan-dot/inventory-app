import { useState } from 'react';
import { Banknote, CreditCard, Landmark, ReceiptText, Search, SearchX, Wallet } from 'lucide-react';
import { NavigationChevron } from '../components/NavigationChevron';
import type { RetailDocument } from '../lib/contracts';
import { documentNumber, integer, money, paymentLabels, shortDate, statusLabels } from '../lib/format';
import './SalesHistory.css';

interface HistoryProps {
  documents: readonly RetailDocument[];
  filtered: readonly RetailDocument[];
  todayDocuments: readonly RetailDocument[];
  statuses: readonly string[];
  status: string;
  setStatus: (value: string) => void;
  query: string;
  setQuery: (value: string) => void;
  onSelect: (id: string) => void;
  onNew?: () => void;
}

function SaleRow({ sale, onSelect }: { sale: RetailDocument; onSelect: HistoryProps['onSelect'] }) {
  const number = documentNumber(sale);
  const customer = String(sale.contact_snapshot.name || 'Cliente de mostrador');
  const method = sale.payment_method;
  const payment = method ? paymentLabels[method] || method : 'No registrado';
  const Icon = method === 'cash' ? Banknote : method === 'card' ? CreditCard : method === 'transfer' ? Landmark : Wallet;
  const status = statusLabels[sale.status] || sale.status;
  const date = shortDate(sale.created_at);
  const total = money(sale.total);
  return (
    <button type="button" className="psh-row" data-cue="panel" aria-haspopup="dialog"
      aria-label={`Ver ${number}`} aria-description={[customer, date, status, payment, total].join(' · ')}
      onClick={() => onSelect(sale.id)}>
      <span className="psh-customer"><strong>{number}</strong><small title={customer}>{customer}</small></span>
      <time dateTime={sale.created_at}>{date}</time>
      <span className="psh-method"><Icon size={17} aria-hidden="true" />{payment}</span>
      <span className="psh-status" data-state={sale.status}>{status}</span>
      <strong className="psh-amount">{total}</strong>
      <NavigationChevron />
    </button>
  );
}

export default function SalesHistory({
  documents, filtered, todayDocuments, statuses, status, setStatus, query, setQuery, onSelect, onNew,
}: HistoryProps) {
  const [today, setToday] = useState(false);
  // Reuse the cashier's business day, status rules and original sale amounts.
  const ids = today ? new Set(todayDocuments.map(doc => doc.id)) : null;
  const rows = ids ? filtered.filter(doc => ids.has(doc.id)) : filtered;
  const amount = todayDocuments.reduce((sum, doc) => sum + doc.total, 0);
  function reset() {
    setStatus('all');
    setQuery('');
    setToday(false);
  }

  return (
    <section className="psh-history" aria-label="Historial de ventas">
      <header className="psh-header">
        {onNew && (
          <button type="button" className="pl-round" data-cue="close" aria-label="Volver a la caja" onClick={onNew}>
            <NavigationChevron direction="back" />
          </button>
        )}
        <div className="psh-title">
          <h1>Historial de ventas</h1>
          <small role="status">{integer(rows.length)} {rows.length === 1 ? 'venta' : 'ventas'}{today && ' de hoy'}</small>
        </div>
        <div className="psh-filters">
          <label className="psh-search ice14">
            <Search size={18} aria-hidden="true" />
            <input type="search" aria-label="Buscar número, contacto o nota…" placeholder="Número, cliente o nota"
              value={query} onChange={event => setQuery(event.target.value)} />
          </label>
          <select className="ice14" aria-label="Filtrar por estado" value={status} onChange={event => setStatus(event.target.value)}>
            <option value="all">Estados</option>
            {statuses.map(value => <option key={value} value={value}>{statusLabels[value] || value}</option>)}
          </select>
        </div>
      </header>
      <div className="psh-summary ice14">
        <img src="/assets/pulso/bag.webp" alt="" draggable={false} />
        <div>
          <span>Importe vendido hoy</span>
          <strong>{money(amount)}</strong>
          <small>Antes de devoluciones</small>
        </div>
        <button type="button" data-cue="step" aria-pressed={today} onClick={() => setToday(true)}
          aria-label="Ventas de hoy" aria-description="Incluye ventas con devoluciones">
          <span>Hoy</span><strong>{integer(todayDocuments.length)}</strong>
        </button>
        <button type="button" data-cue="step" aria-pressed={!today} onClick={() => setToday(false)}
          aria-label="Todas las ventas" aria-description="Documentos registrados">
          <span>Todas</span><strong>{integer(documents.length)}</strong>
        </button>
      </div>
      <div className="psh-results ice14">
        <div className="psh-columns" aria-hidden="true">
          <span>Documento y cliente</span><span>Fecha</span><span>Medio de pago</span>
          <span>Estado</span><span className="psh-amount">Total</span>
        </div>
        <div className="psh-scroll" key={JSON.stringify([query, status, today])}>
          {rows.map(sale => <SaleRow key={sale.id} sale={sale} onSelect={onSelect} />)}
          {!rows.length && (
            <div className="psh-empty">
              {documents.length ? <SearchX size={32} aria-hidden="true" /> : <ReceiptText size={32} aria-hidden="true" />}
              <h2>{documents.length ? 'No hay coincidencias' : 'Aún no hay ventas'}</h2>
              {documents.length ? (
                <button type="button" className="ice14" data-cue="close" onClick={reset}>Limpiar filtros</button>
              ) : onNew && (
                <button type="button" className="ice14" data-cue="panel" onClick={onNew}>Ir a la caja</button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
