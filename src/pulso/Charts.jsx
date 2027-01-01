import { useId, useMemo, useRef, useState } from 'react';
import {
  Box, ChartColumn, ChartNoAxesCombined, ChevronDown, ChevronLeft, ChevronRight,
  Eye, EyeOff, Info, Maximize2, Package, RotateCw, ShoppingBag, Smartphone,
  TrendingDown, TrendingUp, Truck, Tv,
} from 'lucide-react';
import { businessDate, categoryName, integer } from '../lib/format';
import { inventoryFinancialSummary } from '../lib/pricing';
import { grossMargin, reportAnalytics, stockOverview } from '../lib/reports';
import { spatialMetrics } from '../lib/spatialMetrics';
import './Charts.css';

const labels = ['Ventas', 'Inventario', 'Entregas'];
const symbols = [ShoppingBag, Package, Truck];
const seriesKeys = ['sales', 'stock', 'deliveries'];
const periods = [7, 14, 30];
const decimals = new Intl.NumberFormat('es-DO', { maximumFractionDigits: 2 });
const short = new Intl.DateTimeFormat('es-DO', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const dateLabel = (day) => short.format(new Date(day + 'T12:00:00Z'));
const num = (value) => decimals.format(value);
const cash = (amount) => 'RD$ ' + num(amount);
const limit = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
const pct = (value) => num(Math.round(value * 1000) / 10) + '%';
const plural = (v, text) => integer(v) + ' ' + text + (v === 1 ? '' : 's');

function Price({ amount, hidden }) {
  return <span className="inNum">{hidden ? '••••' : <><span>RD$ </span>{num(amount)}</>}</span>;
}

// Use the same business-day windows, net returns and verified stock ledger as Resumen.
// A missing balance has no plot point. A day without sales or deliveries is a real zero.
function useFigures({ data, lastUpdated, days }) {
  const today = businessDate(lastUpdated);
  return useMemo(() => {
    const metrics = spatialMetrics(data, today, days);
    const sales = metrics.find((m) => m.key === 'sales');
    if (!sales) return null;
    const counts = new Map(sales.points.map((p) => [p.day, 0]));
    for (const doc of data.documents) {
      if (doc.type !== 'sale' || !['completed', 'partially_returned', 'returned'].includes(doc.status)) continue;
      const day = businessDate(new Date(doc.created_at));
      if (counts.has(day)) counts.set(day, counts.get(day) + 1);
    }
    const receipts = [...counts].map(([day, amount]) => ({ day, amount }));
    const average = sales.previous > 0 ? sales.previous / days : null;
    return {
      today, sales, counts, average,
      series: seriesKeys.map((key) => metrics.find((m) => m.key === key)),
      receipts: { points: receipts, total: receipts.reduce((sum, p) => sum + p.amount, 0), previous: null },
    };
  }, [data, today, days]);
}

function Delta({ value, previous, compact = false }) {
  if (!(previous > 0) || !Number.isFinite(value)) return null;
  const change = (value - previous) / previous;
  const Icon = change < 0 ? TrendingDown : TrendingUp;
  const text = pct(Math.abs(change));
  return <span className={'inTrend' + (change < 0 ? ' negative' : '') + (compact ? ' trend14' : '')}
    aria-label={(change < 0 ? 'Disminución ' : 'Aumento ') + text}
    title={compact ? 'Respecto al día anterior' : 'Respecto al período anterior'}>
    {change !== 0 && <Icon className="i" aria-hidden="true" />}{text}
  </span>;
}

// Shape-preserving interpolation keeps every segment between its measured endpoints.
function smooth(coords) {
  const deltas = coords.slice(1).map((p, i) => p[1] - coords[i][1]);
  const slopes = coords.map((_, i) => {
    if (!i) return deltas[0];
    if (i === deltas.length) return deltas.at(-1);
    const a = deltas[i - 1], b = deltas[i];
    return a * b > 0 ? (2 * a * b) / (a + b) : 0;
  });
  let path = 'M' + coords[0].join(' ');
  for (let i = 1; i < coords.length; i++) {
    const [a, b] = coords[i - 1], [x, y] = coords[i], d = (x - a) / 3;
    path += 'C' + [a + d, b + slopes[i - 1] / 3, x - d, y - slopes[i] / 3, x, y].join(' ');
  }
  return path;
}

function axisLabel(value) {
  const n = Math.abs(value);
  if (n >= 1e6) return num(value / 1e6) + 'M';
  if (n >= 1e3) return num(value / 1e3) + 'k';
  return num(value);
}

function scale(values, zoom, currency) {
  const top = Math.max(...values, currency ? 0.01 : 1), bottom = Math.min(...values);
  const min = zoom && bottom > 0 ? Math.max(0, bottom - Math.max(1, (top - bottom) * 0.1)) : Math.min(bottom, 0);
  const base = 10 ** Math.floor(Math.log10((top - min) / 3));
  const step = Math.max(currency ? 0.01 : 1, Math.ceil((top - min) / (3 * base)) * base);
  const low = Math.floor(min / step) * step;
  const intervals = Math.max(3, Math.ceil((top - low) / step));
  const coordinate = (value) => limit(100 - (value - low) * 100 / (intervals * step), 0, 100);
  return { coordinate, ticks: Array.from({ length: intervals + 1 }, (_, i) => low + i * step) };
}

function Line({ coords, baseline = 100 }) {
  const id = useId();
  const path = smooth(coords);
  return <svg className="pc144-curve" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop stopColor="var(--tone)" stopOpacity=".29" />
      <stop offset="1" stopColor="var(--end)" stopOpacity=".018" />
    </linearGradient></defs>
    <path d={path + 'V' + baseline + 'H' + coords[0][0] + 'Z'} fill={'url(#' + id + ')'} />
    <path d={path} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
  </svg>;
}

function Plot({ points, current, pinned, cue, preview, select, mode, compact, caption, format, currency, stock, today }) {
  const surface = useRef(null);
  const held = useRef(null), origin = useRef(0);
  const size = points.length, last = size - 1;
  const values = points.map((p) => p.amount);
  const { coordinate, ticks } = scale(values, mode === 0 && (stock || compact), currency);
  const baseline = coordinate(0);
  const coords = values.map((v, i) => [100 * (i + 0.5) / size, coordinate(v)]);
  const at = (event) => {
    const rect = surface.current.getBoundingClientRect();
    return limit(Math.floor((event.clientX - rect.left) * size / Math.max(1, rect.width)), 0, last);
  };
  const keys = { ArrowLeft: current - 1, ArrowDown: current - 1, ArrowRight: current + 1, ArrowUp: current + 1,
    Home: 0, End: last, PageDown: current - 7, PageUp: current + 7, ' ': current, Enter: current };
  function cancel(event) {
    if (held.current === event.pointerId) { held.current = null; preview(null); }
  }
  const day = points[current];
  const density = size > 14 ? 30 : size > 7 ? 14 : 7;
  return <div className={'pc144 pc144-' + (compact ? 'card' : 'main') + ' pc144-n' + density +
    (mode ? ' pc144-bars' : '') + (mode === 2 ? ' pc144-depth' : '')}
    role="slider" tabIndex={0} aria-label={caption + ' · ' + plural(size, 'día')}
    aria-valuemin={1} aria-valuemax={size} aria-valuenow={current + 1}
    aria-valuetext={dateLabel(day.day) + ' · ' + format(day.amount)}
    onPointerDown={(e) => {
      if (e.button !== 0 || !e.isPrimary || held.current !== null) return;
      held.current = e.pointerId;
      origin.current = e.clientX;
      e.currentTarget.setPointerCapture(e.pointerId);
      preview(at(e));
    }}
    onPointerMove={(e) => {
      if (held.current === e.pointerId || (held.current === null && e.pointerType === 'mouse')) preview(at(e));
    }}
    onPointerUp={(e) => {
      if (held.current === e.pointerId) {
        const hit = at(e);
        if (hit !== pinned && Math.abs(e.clientX - origin.current) < 6) cue?.('soft', .26);
        held.current = null;
        select(hit);
      }
    }}
    onPointerCancel={cancel} onLostPointerCapture={cancel}
    onPointerLeave={() => { if (held.current === null) preview(null); }}
    onKeyDown={(e) => {
      if (!Object.hasOwn(keys, e.key)) return;
      e.preventDefault();
      select(limit(keys[e.key], 0, last));
    }}>
    <div ref={surface} className="pc144-inner" aria-hidden="true">
      {!compact && <div className="inGrid">{ticks.map((v, i) => <div key={i} style={{ top: coordinate(v) + '%' }}>
        <span>{axisLabel(v)}</span></div>)}</div>}
      {!mode && <Line coords={coords} baseline={baseline} />}
      {points.map(({ day, amount }, i) => {
        const [x, y] = coords[i];
        const zero = amount === 0;
        return <span key={day} className={'pc144-slot' + (current === i ? ' pc144-on' : '') + (zero ? ' zero145' : '')}
          style={{ '--x': x + '%', '--y': y + '%', '--slot': 100 / size + '%',
            '--topValue': Math.min(y, baseline) + '%', '--bar': Math.abs(baseline - y) + '%', '--lag': i * 140 / size + 'ms' }}>
          {mode === 2 && !zero ? <span className="inShaft"><span /><i /><b /></span> : <i className="pc144-stem" />}
          <i className="pc144-point" />
          {!compact && <b className="pc144-val">{num(amount)}</b>}
          <span className="pc144-d">{day === today ? 'Hoy' : Number(day.slice(-2))}</span>
        </span>;
      })}
    </div>
  </div>;
}

function MetricPanel({ cue, figures, metric, setMetric, days, setDays, hidden, setHidden, compact, onExpand, onInspect, open }) {
  const [mode, setMode] = useState(compact ? 0 : 2);
  const [pinned, setPinned] = useState(null);
  const [hover, setHover] = useState(null);
  const sales = metric === 0, stock = metric === 1, currency = sales && !hidden;
  const series = sales && hidden ? figures.receipts : figures.series[metric];
  if (!series?.points.length) return <p role="status" className="pl-chart-empty">No hay registros disponibles.</p>;
  const { points, total, previous } = series;
  const index = (day) => points.findIndex((r) => r.day === day);
  const selected = index(pinned);
  const current = index(hover) >= 0 ? index(hover) : selected >= 0 ? selected : points.length - 1;
  const row = points[current], today = figures.today === row.day;
  const shortDate = today ? 'Hoy' : dateLabel(row.day);
  const salesCount = figures.counts.get(row.day);
  const unconfirmed = stock && points.length < days;
  const compare = currency && figures.average ? row.amount / figures.average : null;
  const format = (value) => currency ? cash(value) : sales ? plural(value, 'venta') :
    stock ? integer(value) + ' disp.' : plural(value, 'entrega');
  const inspect = () => onInspect ? onInspect(row.day, metric) : open(['/ventas', '/inventario', '/entregas'][metric]);
  const title = today ? ['Ventas de hoy', 'Inventario hoy', 'Entregas de hoy'][metric] : labels[metric] + ' · ' + shortDate;
  const modeNext = (mode + 1) % 3;
  const Type = [ChartNoAxesCombined, ChartColumn, Box][modeNext];
  const modeLabel = ['Mostrar líneas', 'Mostrar barras', 'Mostrar barras 3D'][modeNext];
  const viewMode = <button type="button" className={compact ? 'format145' : 'pc144-type'} title={modeLabel} aria-label={modeLabel}
    onClick={() => setMode(modeNext)}><Type className="i" /></button>;
  const toggle = <button type="button" className="hide145" aria-label={hidden ? 'Mostrar importes' : 'Ocultar importes'}
    aria-pressed={hidden} onClick={() => setHidden(!hidden)}>{hidden ? <EyeOff className="i" /> : <Eye className="i" />}</button>;
  const chart = <Plot cue={cue} pinned={selected < 0 ? points.length - 1 : selected} points={points} current={current} preview={(i) => setHover(i == null ? null : points[i].day)}
    select={(i) => { setPinned(points[i].day); setHover(null); }} currency={currency} mode={mode} compact={compact} stock={stock}
    today={figures.today} caption={[currency ? 'Ventas netas por día' : 'Número de ventas por día', 'Unidades disponibles al cierre', 'Entregas completadas por día'][metric]}
    format={format} />;
  const tabs = <div className="metricSwitch144" role="group" aria-label="Indicador">
    {labels.map((name, i) => {
      const Icon = symbols[i];
      return figures.series[i] && <button key={name} type="button" data-intel={'metric' + i}
        onClick={() => { setMetric(i); setHover(null); }} aria-pressed={metric === i}>
        <Icon className="i" aria-hidden="true" />{name}
      </button>;
    })}
  </div>;
  if (compact) return <div className={'panel145 m144-' + metric}>
    <div className="head145">
      <h2>{selected >= 0 && !today && hover == null ?
        <button className="return145" type="button" onClick={() => setPinned(null)} aria-label={title + ' · Volver a hoy'}>
          {title}<RotateCw className="i" /></button> : title}</h2>
      {sales && toggle}
      <label className="range145"><span aria-hidden="true">{days} d</span><ChevronDown className="i" />
        <select aria-label="Período del gráfico" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          {periods.map((v) => <option key={v} value={v}>{v} días</option>)}
        </select>
      </label>{viewMode}
      <button type="button" className="expand145" data-cue="rise" onClick={onExpand} aria-label={'Ver ' + labels[metric] + ' en Inteligencia'}><Maximize2 className="i" /></button>
    </div>
    <button type="button" className="figure145" data-long={currency && num(row.amount).length > 8}
      onClick={inspect} aria-label={'Ver ' + labels[metric] + ' · ' + shortDate + ' · ' + format(row.amount)}>
      <strong>{currency && <small>RD$</small>}{num(row.amount)}
        {!currency && <small className="unit145">{sales ? 'ventas' : stock ? 'disponibles' : 'completadas'}</small>}</strong>
      <Delta compact value={row.amount} previous={points[current - 1]?.amount} />
    </button>
    {chart}
    <div className="note145">
      <span>{sales ? plural(salesCount, 'venta') : stock ? (unconfirmed ? 'Historial parcial' : 'Stock disponible') : plural(total, 'entrega') + ' en ' + days + ' días'}</span>
      {compare != null && compare >= 0 ? <b title={'Comparado con el promedio diario del período anterior de ' + days + ' días'}>vs. prom. · {pct(compare)}</b> :
        <button type="button" className="route145" onClick={inspect}>{stock ? 'Movimientos' : 'Ver detalle'} <ChevronRight className="i" /></button>}
    </div>
    {compare != null && compare >= 0 && <div className="track145" aria-hidden="true"><i style={{ width: limit(compare * 100, 0, 100) + '%' }} /></div>}
    {tabs}
  </div>;
  return <section data-pane="revenue" className={'inPanel inRevenue m144-' + metric}>
    <div className="inHead"><h3>{labels[metric]}</h3>
      <div className="inPeriods" role="group" aria-label="Período del gráfico">
        {periods.map((n) => <button key={n} type="button" aria-pressed={days === n} onClick={() => setDays(n)}
          aria-label={'Últimos ' + n + ' días'}>{n} días</button>)}
      </div>{viewMode}</div>
    <div className="inTotal">
      {currency ? <Price amount={total} /> : <span className="inNum">{integer(total)}</span>}
      {currency && <Delta value={total} previous={previous} />}
      {currency ? previous > 0 && <span className="inHint">vs. {days} días anteriores</span> :
        <span className="measure144">{sales ? 'ventas' : stock ? 'disponibles hoy' + (unconfirmed ? ' · historial parcial' : '') : 'completadas'}</span>}
      {sales && toggle}
    </div>
    {chart}
    <div className="inDetail">
      <button type="button" onClick={() => setPinned(points[current - 1].day)} disabled={current === 0} data-cue="day" aria-label="Día anterior"><ChevronLeft className="i" /></button>
      <div className="inRead" aria-live="polite" aria-atomic="true">
        <strong>{format(row.amount)}</strong><span>{shortDate}{currency && ' · ' + plural(salesCount, 'venta')}</span>
      </div>
      <button type="button" onClick={() => setPinned(points[current + 1].day)} disabled={current >= points.length - 1} data-cue="day" aria-label="Día siguiente"><ChevronRight className="i" /></button>
      <button type="button" className="inShop" onClick={inspect}>Ver detalle <ChevronRight className="i" /></button>
    </div>
    {tabs}
  </section>;
}

export function SalesCard(props) {
  const figures = useFigures(props);
  return <section className="ice14 board14" id="sales14" data-pane="sales">
    {figures && <MetricPanel {...props} figures={figures} compact />}
  </section>;
}

const polar = (a, r) => [160 + Math.sin(a) * r, 137 - Math.cos(a) * r];
const dialArc = (r, angle) => 'M' + polar(-2.04, r) + ' A' + r + ',' + r + ' 0 ' + (angle + 2.04 > Math.PI ? 1 : 0) + ' 1 ' + polar(angle, r);

function Benchmark({ figures, days, hidden }) {
  const gradient = useId(), glow = useId();
  const today = figures.sales.points.at(-1).amount;
  // Business settings contain no sales target. Compare against a complete prior
  // period, excluding today's partial sales from the reference amount.
  const average = figures.average;
  const ratio = !hidden && average != null ? today / average : null;
  const end = limit(ratio ?? 0, 0, 1) * 4.08 - 2.04;
  const percent = hidden ? '••' : ratio == null ? '—' : integer(Math.round(ratio * 100));
  return <section data-pane="goal" className="inPanel inGoal">
    <div className="inHead"><h3>Ventas de hoy</h3><span className="inHint">vs. promedio</span></div>
    <div className="inDial">
      <svg viewBox="0 0 320 205" strokeLinecap="round" fill="none" role="img"
        aria-label={ratio == null ? (hidden ? 'Importes ocultos' : 'Sin promedio positivo para comparar') : percent + '% del promedio diario anterior'}>
        <defs>
          <linearGradient id={gradient}><stop stopColor="#3a81d7" /><stop offset=".52" stopColor="#54d9ff" /><stop offset="1" stopColor="#adfbff" /></linearGradient>
          <filter id={glow} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7" /></filter>
        </defs>
        {Array.from({ length: 61 }, (_, i) => {
          const a = i * .068 - 2.04;
          return <path key={i} d={'M' + polar(a, 123) + 'L' + polar(a, i % 5 === 0 ? 131 : 126)}
            stroke={a <= end ? 'var(--ice)' : '#7299b4'} strokeOpacity={i % 5 === 0 ? .85 : .53} />;
        })}
        <path d={dialArc(109, 2.04)} stroke="#698bab55" strokeWidth="13" />
        <path d={dialArc(109, 2.04)} stroke="#111f2f" strokeWidth="11" />
        {ratio > 0 && <>
          <path d={dialArc(109, end)} stroke="#32e1ff" strokeWidth="13" opacity=".54" filter={'url(#' + glow + ')'} />
          <path d={dialArc(109, end)} stroke={'url(#' + gradient + ')'} strokeWidth="12" />
          <path d={dialArc(113, end)} stroke="#eaffff" opacity=".56" strokeWidth="1.5" />
          <circle cx={polar(end, 109)[0]} cy={polar(end, 109)[1]} r="6" fill="#efffff" />
          <circle cx={polar(end, 109)[0]} cy={polar(end, 109)[1]} r="11" stroke="#c9ffff88" strokeWidth="1.5" />
        </>}
        <path d={dialArc(95, 2.04)} stroke="#98b7cb" strokeDasharray="1 5" strokeWidth="2" />
        <g textAnchor="middle" fill="currentColor">
          <text x="160" y="126" fontSize={Math.min(44, 225 / percent.length)}>{percent}{ratio != null && <tspan fontSize="22"> %</tspan>}</text>
          <text x="160" y="150" fontSize="13" fill="var(--mist)">{!hidden && average == null ? 'Sin base comparable' : 'del promedio anterior'}</text>
        </g>
      </svg>
    </div>
    <div className="inPair">
      <div><span className="inHint">Hoy</span><Price amount={today} hidden={hidden} /></div>
      <div title={'Promedio diario del período anterior de ' + days + ' días'}>
        <span className="inHint">Prom. anterior · {days} d</span>
        <Price amount={figures.sales.previous / days} hidden={hidden} />
      </div>
    </div>
  </section>;
}

function ringSlice(from, to) {
  const at = (a, radius) => [100 + radius * Math.sin(a), 68 - radius * .62 * Math.cos(a)];
  const flag = to - from > Math.PI ? 1 : 0;
  return 'M' + at(from, 93) + 'A93,57.66 0 ' + flag + ' 1 ' + at(to, 93) +
    'L' + at(to, 63) + 'A63,39.06 0 ' + flag + ' 0 ' + at(from, 63) + 'Z';
}

export function Ring({ segments, total, onSelect, stock = false, selectedIndex }) {
  const [hovered, setHovered] = useState(null);
  const [focused, setFocused] = useState(null);
  const active = hovered ?? focused ?? selectedIndex;
  const interaction = (index) => ({
    'aria-pressed': selectedIndex === undefined ? undefined : selectedIndex === index,
    onPointerEnter: () => setHovered(index),
    onPointerLeave: () => setHovered(null),
    onPointerCancel: () => setHovered(null),
    onFocus: () => { setHovered(null); setFocused(index); },
    onBlur: () => setFocused(null),
    onClick: () => onSelect(index),
  });
  return <div className={stock ? 'pl-level' : 'inSplit'}>
    <div className={stock ? 'pl-pie' : 'inRings'}>
      <Donut segments={segments} total={total} active={active} stock={stock} interaction={interaction} onSelect={onSelect} />
    </div>
    <div className={stock ? 'pl-legend' : 'inLegend'}>
      {!segments.length && <span className="inHint">Sin existencias disponibles</span>}
      {segments.map(({ label, color, value }, i) =>
        <button type="button" key={label} className={i === active ? 'selected' : undefined}
          aria-label={selectedIndex === undefined ? undefined : label}
          aria-description={selectedIndex === undefined ? undefined : integer(value)}
          data-cue={stock ? 'shop' : undefined} title={stock ? undefined : label} {...interaction(i)}>
          <i style={{ background: color }} />
          {stock ? <>{label}<b>{integer(value)}</b></> :
            <><span>{label}</span><strong>{integer(value)}</strong><ChevronRight className="i" /></>}
        </button>)}
    </div>
  </div>;
}

function Donut({ segments, total, active, stock, interaction, onSelect }) {
  const shine = useId(), shade = useId();
  const slices = segments.map(({ value, color, label }, i) => {
    const start = segments.slice(0, i).reduce((sum, s) => sum + s.value, 0) / (total || 1) * Math.PI * 2;
    const width = value / (total || 1) * Math.PI * 2;
    const gap = Math.min(.013, width / 8);
    return { index: i, label, value, color, path: ringSlice(start + gap, start + width - gap) };
  }).filter((slice) => slice.value > 0);
  // Tienda keeps the overall count visible. Inteligencia drills into units by category.
  const selected = stock ? null : segments[active];
  const unit = stock ? (total === 1 ? 'variante' : 'variantes') : 'uds.';
  const amount = selected?.value ?? total;
  return <div className="pl-ring">
    <svg viewBox="0 0 200 154" width="200" height="154" aria-label={'Total · ' + total + ' ' + unit}>
      <defs>
        <linearGradient id={shine} x1="0" y1="0" x2="0.8" y2="1">
          <stop stopColor="white" stopOpacity=".72" /><stop offset=".34" stopColor="white" stopOpacity=".05" />
          <stop offset=".78" stopColor="#011729" stopOpacity=".08" /><stop offset="1" stopColor="white" stopOpacity=".3" />
        </linearGradient>
        <linearGradient id={shade}>
          <stop stopColor="#010b26" stopOpacity=".68" /><stop offset=".5" stopColor="#001523" stopOpacity=".24" />
          <stop offset=".64" stopColor="#efffff" stopOpacity=".05" /><stop offset="1" stopColor="#041326" stopOpacity=".72" />
        </linearGradient>
      </defs>
      {!slices.length && <ellipse cx="100" cy="68" rx="78" ry="49" fill="none" stroke="#7eacc434" strokeWidth="17" />}
      {slices.map(({ path, index, color, label, value }) => <g key={label}
        className={'pl-wedge' + (index === active ? ' selected' : segments[active]?.value ? ' dimmed' : '')}
        fill={color} data-cue={stock ? 'panel' : undefined} tabIndex={0} role="button" aria-label={label + ' · ' + integer(value)}
        {...interaction(index)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(index); } }}>
        <title>{label + ' · ' + integer(value)}</title>
        {/* Keep the hit area stationary as the polished face lifts, including at its lower edge. */}
        <path d={path} fill="transparent" />
        <path d={path} fill="transparent" transform="translate(0 16)" />
        <g className="pl-slice">
          <g transform="translate(0 16)">
            {Array.from({ length: 9 }, (_, i) => <path key={i} d={path} transform={'translate(0 ' + (-2 * i) + ')'} />)}
            <path d={path} fill={'url(#' + shade + ')'} />
          </g>
          <path d={path} stroke="#dbfbff88" strokeWidth=".8" />
          <path d={path} fill={'url(#' + shine + ')'} />
        </g>
      </g>)}
    </svg>
    <span className="inQuantity"><strong style={{ fontSize: integer(amount).length > 4 ? '1rem' : undefined }}>{integer(amount)}</strong>
      <span>{selected?.label || unit}</span></span>
  </div>;
}

function Holdings({ data, hidden, open }) {
  const [group, setGroup] = useState(null);
  const { segments, total, value } = useMemo(() => {
    const rows = stockOverview(data);
    const categories = new Map();
    for (const row of rows) {
      const name = categoryName(row.product.category);
      const list = categories.get(name) ?? [];
      if (row.available > 0) list.push(row);
      categories.set(name, list);
    }
    const units = (list) => list.reduce((sum, r) => sum + r.available, 0);
    const groups = [...categories].filter(([, list]) => list.length)
      .map(([label, list]) => ({ label, list, value: units(list) })).sort((a, b) => b.value - a.value);
    if (groups.length > 3) {
      const list = groups.splice(2).flatMap((g) => g.list);
      groups.push({ label: 'Resto', list, value: units(list) });
    }
    const colors = ['#55e1ff', '#bb9dff', '#ffbc7b'];
    return {
      segments: groups.map((g, i) => ({ ...g, color: colors[i] })), total: units(rows),
      value: data.permissions.view_costs ? inventoryFinancialSummary(rows, data.settings.tax_rate).revenue : null,
    };
  }, [data]);
  const focused = segments.find((s) => s.label === group);
  const show = (i) => setGroup(segments[i].label);
  return <section className="inPanel inHold" data-pane="holdings">
    <div className="inHead">
      {focused && <button type="button" onClick={() => setGroup(null)} aria-label="Volver al inventario"><ChevronLeft className="i" /></button>}
      <h3>{focused ? focused.label : 'Inventario'}</h3><span className="inHint">Disponibles</span></div>
    {focused ? <div className="inLegend pl-stock-list">{focused.list.map(({ variant, product, available }) =>
      <button type="button" key={variant.id} onClick={() => open('/inventario?variante=' + encodeURIComponent(variant.id))}>
        <span>{product.brand} {product.model} · {variant.name}</span><strong>{integer(available)}</strong><ChevronRight className="i" />
      </button>)}</div> :
      <Ring total={total} segments={segments} onSelect={show} />}
    <div className="inValue">
      {focused || value == null ? <><span className="inHint">Unidades disponibles</span><strong>{integer(focused?.value ?? total)}</strong></> :
        <><span className="inHint">Valor a precio de venta</span><Price amount={value} hidden={hidden} /></>}
    </div>
  </section>;
}

function Ranking({ analytics, days, open, data }) {
  const leaders = analytics.rows.map((r) => ({ ...r, quantity: r.sold - r.returned }))
    .filter((r) => r.quantity > 0).sort((a, b) => b.quantity - a.quantity).slice(0, 4);
  return <section className="inPanel inRank" data-pane="ranking">
    <div className="inHead"><h3>Más vendidos</h3><span className="inHint">{days} días</span></div>
    <div className="inRanking">
      {!leaders.length && <p className="pl-chart-empty">Sin unidades vendidas en este período.</p>}
      {leaders.map(({ snapshot, key, quantity }) => {
        const id = key.startsWith('variant:') ? key.slice(8) : null;
        const route = id && data.variants.some((v) => v.id === id && v.active) ? '/inventario?variante=' + encodeURIComponent(id) : '/reportes';
        const name = [snapshot.brand, snapshot.model, snapshot.name].filter(Boolean).join(' ');
        const Icon = snapshot.category === 'tv' ? Tv : snapshot.category === 'phone' ? Smartphone : Package;
        return <button key={key} type="button" title={name} onClick={() => open(route)}>
          <span className="inProductIcon"><Icon className="i" /></span>
          <span className="inProduct"><span>{name}</span><i style={{ '--part': 100 * quantity / leaders[0].quantity + '%' }} /></span>
          <strong>{integer(quantity)} <small>{quantity === 1 ? 'ud.' : 'uds.'}</small></strong><ChevronRight className="i" />
        </button>;
      })}
    </div>
  </section>;
}

function Finance({ days, analytics, hidden, canViewCosts, open }) {
  const [info, setInfo] = useState(false);
  const { report, missingLines, incompleteCost, residual, trend } = analytics;
  const complete = canViewCosts && !missingLines && !incompleteCost && !residual;
  const margin = complete ? grossMargin(report.netRevenue, report.profit) : null;
  const { coordinate } = scale(trend.map((p) => p.amount), true, true);
  return <section className="inPanel inProfit" data-pane="finance">
    <div className="inHead"><h3>Finanzas</h3><span className="inHint">{days} días</span>
      <button type="button" aria-label="Cómo se calculan las cifras" aria-expanded={info} onClick={() => setInfo(!info)}><Info className="i" /></button>
    </div>
    <div className="inGross"><span className="inHint">Ingresos netos sin ITBIS</span>
      <div><Price amount={report.netRevenue} hidden={hidden} />
        {!hidden && margin != null && <span className="inMargin">{pct(margin / 100)} margen</span>}
      </div>
    </div>
    <div className="inTrendline" style={{ '--tone': '#69deff', '--end': '#1887ca' }}>
      {!hidden && <Line coords={trend.map(({ amount }, i) => [i * 100 / (trend.length - 1), coordinate(amount)])} />}
    </div>
    <div className="inFigure"><span className="inHint">Devoluciones</span><strong>{integer(report.refunds.length)}</strong></div>
    <div className="inValue"><span className="inHint">{canViewCosts ? 'Ganancia bruta' : 'Ventas con ITBIS'}</span>
      {canViewCosts && !complete ? <span className="inHint">{hidden ? '••••' : 'Pendiente'}</span> :
        <Price amount={canViewCosts ? report.profit : report.total} hidden={hidden} />}
    </div>
    {info && <div className="inAbout">
      <strong>Ventas y devoluciones</strong>
      <p>El gráfico muestra los ingresos diarios sin ITBIS, descontando las devoluciones de cada día.</p>
      {canViewCosts && <p>La ganancia bruta descuenta el costo histórico. Queda pendiente cuando faltan costos o detalles conciliados.</p>}
      <button type="button" onClick={() => open('/reportes')}>Abrir reportes <ChevronRight className="i" /></button>
    </div>}
  </section>;
}

export default function Intelligence(props) {
  const { data, days, hidden, open, order } = props;
  const figures = useFigures(props);
  const firstDay = figures?.sales.points[0]?.day;
  const today = figures?.today;
  const analytics = useMemo(() => firstDay ? reportAnalytics(data, firstDay, today) : null, [data, firstDay, today]);
  if (!figures || !analytics) return null;
  const panes = {
    revenue: <MetricPanel key="revenue" {...props} figures={figures} />,
    goal: <Benchmark key="goal" figures={figures} days={days} hidden={hidden} />,
    holdings: <Holdings key="holdings" data={data} hidden={hidden} open={open} />,
    ranking: <Ranking key="ranking" analytics={analytics} days={days} open={open} data={data} />,
    finance: <Finance key="finance" analytics={analytics} days={days} hidden={hidden} canViewCosts={data.permissions.view_costs} open={open} />,
  };
  return <div id="intel14" className="inRoot">
    <div className="inLayout">{(order ?? Object.keys(panes)).map((key) => panes[key])}</div>
  </div>;
}
