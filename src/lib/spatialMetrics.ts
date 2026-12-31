import type { RetailData } from './contracts';
import { calendarDaysEnding, salesTrend } from './dashboard';
import { businessDate } from './format';
import { stockOverview } from './reports';

export type MetricKey = 'sales' | 'stock' | 'deliveries';
type Point = { day: string; amount: number };
export type MetricSeries = {
  key: MetricKey;
  points: Point[];
  total: number;
  previous: number | null;
};

function sum(points: Point[]) {
  return points.reduce((cents, point) => cents + Math.round(point.amount * 100), 0) / 100;
}

// Rewind the available bucket for today's active catalog. A balance is a snapshot,
// not the sum of daily balances. Reservations remain part of physical stock.
function stockSeries(data: RetailData, dates: string[]): MetricSeries {
  const today = dates.at(-1)!;
  const rows = stockOverview(data);
  const total = rows.reduce((n, row) => n + row.available, 0);
  const snapshot: MetricSeries = {
    key: 'stock',
    total,
    previous: null,
    points: [{ day: today, amount: total }],
  };
  // The read API intentionally omits the ledger for viewers.
  if (data.profile.role === 'viewer' || !rows.length) return snapshot;

  const balances = new Map(rows.map(({ variant, available }) => [variant.id, available]));
  const changes = new Map(dates.map((day) => [day, 0]));
  const ledger = data.movements
    .filter((m) => m.bucket === 'available' && balances.has(m.variant_id))
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));

  // Never extrapolate a hidden or incomplete ledger into a flat historical line.
  if (!ledger.length) return snapshot;
  const firstDate = dates[0]!;
  let earliest = ledger.at(-1)!.created_at;
  const oldest = new Map<string, string>();
  for (const m of ledger) {
    if (balances.get(m.variant_id) !== m.after_quantity) return snapshot;
    balances.set(m.variant_id, m.before_quantity);
    oldest.set(m.variant_id, m.created_at);
    const day = businessDate(new Date(m.created_at));
    if (day > today) return snapshot;
    if (changes.has(day))
      changes.set(day, changes.get(day)! + m.after_quantity - m.before_quantity);
  }
  // A positive balance before a variant's first record means its history
  // begins mid-stream. Only show dates we can verify for the entire catalog.
  for (const [id, opening] of balances) {
    if (!opening) continue;
    const at = oldest.get(id);
    if (!at) return snapshot;
    if (Date.parse(at) > Date.parse(earliest)) earliest = at;
  }
  const earliestRecord = businessDate(new Date(earliest));

  let balance = total;
  const points: Point[] = [];
  for (const day of [...dates].reverse()) {
    if (day < earliestRecord) break;
    points.push({ day, amount: balance });
    balance -= changes.get(day)!;
  }
  return {
    key: 'stock',
    total,
    points: points.reverse(),
    previous: earliestRecord < firstDate ? balance : null,
  };
}

export function spatialMetrics(data: RetailData, today: string, days: 7 | 14 | 30): MetricSeries[] {
  const dates = calendarDaysEnding(today, days);
  const end = new Date(today + 'T12:00:00Z');
  end.setUTCDate(end.getUTCDate() - days);
  const previousEnd = end.toISOString().slice(0, 10);
  const commerce = data.permissions.sell || data.permissions.manage_business;
  const metrics: MetricSeries[] = [];
  if (commerce) {
    const points = salesTrend(data.documents, today, days);
    const prior = salesTrend(data.documents, previousEnd, days);
    metrics.push({ key: 'sales', points, total: sum(points), previous: sum(prior) });
  }

  metrics.push(stockSeries(data, dates));

  if (commerce || data.permissions.purchase) {
    const previousStart = calendarDaysEnding(previousEnd, days)[0]!;
    const counts = new Map(dates.map((day) => [day, 0]));
    let previous = 0;
    for (const delivery of data.deliveries) {
      if (delivery.status !== 'delivered' || !delivery.delivered_at) continue;
      const day = businessDate(new Date(delivery.delivered_at));
      if (day >= previousStart && day <= previousEnd) previous++;
      if (counts.has(day)) counts.set(day, counts.get(day)! + 1);
    }
    const points = dates.map((day) => ({ day, amount: counts.get(day)! }));
    metrics.push({ key: 'deliveries', points, total: sum(points), previous });
  }
  return metrics;
}
