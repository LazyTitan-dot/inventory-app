import { stockHealth } from './catalog';
import type { RetailData } from './contracts';
import { dashboardActivity, dashboardTasks } from './dashboard';
import {
  BUSINESS_TIMEZONE,
  businessDate,
  dateTime,
  documentNumber,
  integer,
  money,
  shortDate,
} from './format';
import { inventoryFinancialSummary } from './pricing';
import { stockOverview } from './reports';
import { spatialMetrics } from './spatialMetrics';

const calendar = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-DO', { ...options, timeZone: BUSINESS_TIMEZONE });
const longDate = calendar({ weekday: 'long', day: 'numeric', month: 'long' });
const day = calendar({ day: 'numeric', month: 'short' });
const weekday = calendar({ weekday: 'long' });
const capital = (text: string) => text.charAt(0).toLocaleUpperCase('es') + text.slice(1);
const flag = (value: boolean) => (value ? '1' : '0');
const cents = (value: number) => String(Math.round(value * 100));
const price = (value: number) =>
  (value < 0 ? '−' : '') +
  money(Math.abs(value))
    .replace(/^RD\$\s*/, 'RD$ ')
    .replace(/\.00$/, '');

type Row = { title: string; note: string; value: string; to: string };

// Only display fields cross into Swift. Routes stay in the authenticated React shell.
export function spatialSnapshot(
  data: RetailData,
  now: Date,
  dark: boolean,
): { fields: string[]; routes: string[] } {
  const p = data.permissions;
  const today = businessDate(now);
  const commerce = p.sell || p.manage_business;
  const rows = stockOverview(data);
  const counts = { available: 0, low: 0, out: 0 };
  for (const { available, variant } of rows) counts[stockHealth(available, variant.min_stock)]++;
  const financials = p.view_costs ? inventoryFinancialSummary(rows, data.settings.tax_rate) : null;
  const sales = commerce
    ? data.documents
        .filter(
          (d) =>
            d.type === 'sale' && ['completed', 'partially_returned', 'returned'].includes(d.status),
        )
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    : [];
  const pending = p.purchase
    ? data.documents.filter(
        (d) => d.type === 'purchase' && ['pending', 'partial'].includes(d.status),
      )
    : [];
  const deliveries =
    commerce || p.purchase
      ? data.deliveries.filter((d) => d.status !== 'delivered' && d.status !== 'cancelled')
      : [];

  // Version 1: a 30-field header, six fixed 100-field series blocks, then variable lists.
  const fields = Array<string>(630).fill('');
  const routes: string[] = [];
  const header = [
    '1',
    flag(dark),
    capital(longDate.format(now)),
    day.format(now),
    String(rows.reduce((sum, row) => sum + row.available, 0)),
    String(sales.filter((sale) => businessDate(new Date(sale.created_at)) === today).length),
    String(rows.length),
    String(pending.length),
    String(deliveries.filter((d) => businessDate(new Date(d.scheduled_at)) <= today).length),
    flag(p.view_costs),
    flag(p.view_costs && rows.some((r) => !!r.variant.pending_units)),
    financials ? cents(financials.value) : '',
    financials ? cents(financials.potentialProfit) : '',
    financials ? cents(financials.revenue) : '',
    String(counts.available),
    String(counts.low),
    String(counts.out),
    flag(p.sell),
    flag(p.purchase),
    flag(p.manage_catalog),
    flag(p.view_audit),
  ];
  header.forEach((value, index) => {
    fields[index] = value;
  });

  for (const days of [7, 30] as const) {
    const metrics = spatialMetrics(data, today, days);
    for (const [index, key] of (['sales', 'stock', 'deliveries'] as const).entries()) {
      const base = (days === 7 ? 30 : 330) + 100 * index;
      const series = metrics.find((m) => m.key === key);
      fields[base] = String(series?.points.length ?? 0);
      if (!series) continue;
      const number = key === 'sales' ? cents : String;
      fields[base + 1] = number(series.total);
      fields[base + 2] = series.previous === null ? '' : number(series.previous);
      series.points.forEach((point, j) => {
        const at = new Date(point.day + 'T12:00:00Z');
        fields[base + 3 + j * 3] = number(point.amount);
        fields[base + 4 + j * 3] = day.format(at);
        fields[base + 5 + j * 3] = capital(weekday.format(at));
      });
    }
  }

  function append(list: Row[]) {
    fields.push(String(list.length));
    for (const row of list) {
      fields.push(row.title, row.note, row.value, String(100 + routes.length));
      routes.push(row.to);
    }
  }

  // The task helper also supplies private contact/address text for the regular
  // dashboard. A document reference and date are enough to find the same record.
  const deliveryByTask = new Map(deliveries.map((d) => ['delivery-' + d.id, d]));
  const saleNumbers = new Map(sales.map((d) => [d.id, documentNumber(d)]));
  // Keep the list boundary synchronized with the Swift reader's size limit.
  append(
    dashboardTasks(data, now)
      .slice(0, 10000)
      .map((task) => {
        const { title, to } = task;
        if (task.kind === 'delivery') {
          const d = deliveryByTask.get(task.id);
          return {
            title,
            to,
            note: d ? dateTime(d.scheduled_at) : '',
            value: d ? (saleNumbers.get(d.sale_id) ?? '') : '',
          };
        }
        return task.kind === 'stock'
          ? { title, to, note: task.detail, value: task.context }
          : { title, to, note: task.context, value: '' };
      }),
  );
  append(
    sales.slice(0, 5).map((sale) => ({
      title: documentNumber(sale),
      note: shortDate(sale.created_at),
      value: price(sale.total),
      to: '/ventas?documento=' + encodeURIComponent(sale.id),
    })),
  );
  append(
    dashboardActivity(data)
      .slice(0, 6)
      .map(({ title, at, amount, quantity, to }) => ({
        title,
        to,
        note: dateTime(at),
        value:
          amount !== null
            ? price(amount)
            : quantity !== null
              ? integer(quantity) + (Math.abs(quantity) === 1 ? ' ud.' : ' uds.')
              : '',
      })),
  );
  return { fields, routes };
}
