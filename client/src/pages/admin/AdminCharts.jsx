import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar, BarChart, CartesianGrid, LabelList, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { api, toQuery } from '../../api.js';
import { rupee } from '../../utils/format.js';

/* Chart colours — validated with the dataviz palette checker against the white surface:
   blue + the brand terracotta pass CVD separation and contrast; near-black failed (reads gray). */
const SERIES = { sales: '#2a78d6', revenue: '#c1502e' };
const BAR = '#c1502e';
const INK = { primary: '#111111', secondary: '#6b6b6b', grid: '#ece9e4' };

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const todayIST = () => new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 10);
const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const PRESETS = [{ days: 7, label: '7 days' }, { days: 30, label: '30 days' }, { days: 90, label: '90 days' }];

const compactRupee = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', notation: 'compact', maximumFractionDigits: 1 });
const shortDate = (day) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const longDate = (day) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

function ChartTooltip({ active, payload, label, kind }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="chart-tooltip">
      {kind === 'day' && <p className="chart-tooltip-title">{longDate(label)}</p>}
      {kind === 'day' && payload.map((p) => (
        <p key={p.dataKey}><span className="chart-swatch" style={{ background: p.color }} />{p.name}<strong>{rupee(p.value)}</strong></p>
      ))}
      {kind === 'day' && <p className="muted-text">{row.orders} order{row.orders === 1 ? '' : 's'}</p>}
      {kind === 'product' && (
        <>
          <p className="chart-tooltip-title">{row.name}</p>
          <p>Units sold<strong>{row.units}</strong></p>
          <p>Sales<strong>{rupee(row.sales)}</strong></p>
        </>
      )}
      {kind === 'category' && (
        <>
          <p className="chart-tooltip-title">{row.category}</p>
          <p>Sales<strong>{rupee(row.sales)}</strong></p>
          <p>Share<strong>{row.share}%</strong></p>
          <p>Units<strong>{row.units}</strong></p>
        </>
      )}
    </div>
  );
}

/** Direct label at the last point of each line, so identity isn't carried by colour alone. */
const endLabel = (name, color, lastIndex, below = false) => function EndLabel({ x, y, index }) {
  if (index !== lastIndex) return null;
  return <text x={x - 6} y={below ? y + 18 : y - 10} textAnchor="end" fontSize={12} fontWeight={600} fill={INK.primary}><tspan fill={color}>● </tspan>{name}</text>;
};

function TableView({ caption, head, rows }) {
  return (
    <details className="chart-table">
      <summary>View as table</summary>
      <div className="table-wrap">
        <table className="table">
          <caption className="sr-only">{caption}</caption>
          <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </details>
  );
}

const truncate = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export default function AdminCharts() {
  const [preset, setPreset] = useState(30);
  const [custom, setCustom] = useState(() => ({ from: addDays(todayIST(), -29), to: todayIST() }));
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const range = useMemo(() => {
    if (preset === 'custom') return custom;
    const to = todayIST();
    return { from: addDays(to, -(preset - 1)), to };
  }, [preset, custom]);

  useEffect(() => {
    if (!range.from || !range.to || range.from > range.to) return undefined;
    const ctrl = new AbortController();
    setLoading(true);
    setError('');
    api(`/admin/analytics${toQuery(range)}`, { signal: ctrl.signal })
      .then(setData)
      .catch((e) => { if (e.name !== 'AbortError') setError(e.message); })
      .finally(() => { if (!ctrl.signal.aborted) setLoading(false); });
    return () => ctrl.abort();
  }, [range]);

  const customInvalid = preset === 'custom' && custom.from > custom.to;
  const days = data?.salesByDay || [];
  const hasSales = days.some((d) => d.orders > 0);

  return (
    <section className="analytics" aria-labelledby="analyticsTitle">
      <div className="analytics-head">
        <h2 className="card-title" id="analyticsTitle">Sales analytics</h2>
        <div className="range-picker" role="group" aria-label="Date range">
          {PRESETS.map((p) => (
            <button key={p.days} type="button" className={`tab${preset === p.days ? ' active' : ''}`} aria-pressed={preset === p.days} onClick={() => setPreset(p.days)}>
              {p.label}
            </button>
          ))}
          <button type="button" className={`tab${preset === 'custom' ? ' active' : ''}`} aria-pressed={preset === 'custom'} onClick={() => setPreset('custom')}>Custom</button>
          {preset === 'custom' && (
            <span className="range-dates">
              <label><span className="sr-only">From</span><input type="date" value={custom.from} max={todayIST()} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} /></label>
              <span aria-hidden="true">–</span>
              <label><span className="sr-only">To</span><input type="date" value={custom.to} max={todayIST()} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} /></label>
            </span>
          )}
        </div>
      </div>
      {customInvalid && <p className="form-error">The start date must be on or before the end date.</p>}
      {error && <p className="form-error">{error}</p>}
      {data && <p className="muted-text analytics-range">{longDate(data.range.from)} – {longDate(data.range.to)} (India time). Cancelled orders are excluded.</p>}

      {data && (
        <div className={`analytics-body${loading ? ' is-loading' : ''}`}>
          <div className="stat-grid analytics-totals">
            <div className="card stat-tile"><p className="stat-label">Revenue</p><p className="stat-value">{rupee(data.totals.revenue)}</p><p className="stat-note">paid orders</p></div>
            <div className="card stat-tile"><p className="stat-label">Sales</p><p className="stat-value">{rupee(data.totals.sales)}</p><p className="stat-note">all active orders</p></div>
            <div className="card stat-tile"><p className="stat-label">Orders</p><p className="stat-value">{data.totals.orders}</p><p className="stat-note">{data.totals.units} items</p></div>
            <div className="card stat-tile"><p className="stat-label">Avg. order</p><p className="stat-value">{rupee(data.totals.averageOrderValue)}</p></div>
          </div>

          <div className="card chart-card">
            <h3 className="chart-title">Sales by day</h3>
            <p className="chart-sub">Order value of all active orders, and revenue from paid orders</p>
            {hasSales ? (
              <div className="chart-box tall">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={days} margin={{ top: 24, right: 12, bottom: 0, left: 0 }}>
                    <CartesianGrid stroke={INK.grid} vertical={false} />
                    {/* Recharts drops dates that would overlap, so narrow screens show fewer */}
                    <XAxis dataKey="date" tickFormatter={shortDate} interval="preserveStartEnd" minTickGap={24} tick={{ fill: INK.secondary, fontSize: 12 }} axisLine={{ stroke: INK.grid }} tickLine={false} />
                    <YAxis tickFormatter={(v) => compactRupee.format(v)} tick={{ fill: INK.secondary, fontSize: 12 }} axisLine={false} tickLine={false} width={56} allowDecimals={false} />
                    <Tooltip content={<ChartTooltip kind="day" />} cursor={{ stroke: INK.secondary, strokeDasharray: '3 3' }} />
                    <Legend verticalAlign="top" align="left" height={28} iconType="plainline" wrapperStyle={{ fontSize: 13, color: INK.primary }} />
                    <Line type="monotone" dataKey="sales" name="Sales" stroke={SERIES.sales} strokeWidth={2} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
                      label={endLabel('Sales', SERIES.sales, days.length - 1)} />
                    <Line type="monotone" dataKey="revenue" name="Revenue (paid)" stroke={SERIES.revenue} strokeWidth={2} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
                      label={endLabel('Revenue', SERIES.revenue, days.length - 1, true)} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : <p className="chart-empty">No orders in this period.</p>}
            <TableView caption="Sales by day" head={['Date', 'Orders', 'Sales', 'Revenue (paid)']}
              rows={days.filter((d) => d.orders > 0).map((d) => [longDate(d.date), d.orders, rupee(d.sales), rupee(d.revenue)])} />
          </div>

          <div className="two-col admin-two chart-pair">
            <div className="card chart-card">
              <h3 className="chart-title">Top products</h3>
              <p className="chart-sub">By units sold</p>
              {data.topProducts.length ? (
                <div className="chart-box" style={{ height: 52 + data.topProducts.length * 40 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.topProducts} layout="vertical" margin={{ top: 4, right: 36, bottom: 4, left: 0 }} barCategoryGap={10}>
                      <XAxis type="number" allowDecimals={false} hide />
                      <YAxis type="category" dataKey="name" width={150} tickFormatter={(v) => truncate(v, 22)} tick={{ fill: INK.primary, fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip content={<ChartTooltip kind="product" />} cursor={{ fill: '#f6f3ef' }} />
                      <Bar dataKey="units" name="Units sold" fill={BAR} radius={[0, 4, 4, 0]} maxBarSize={22}>
                        <LabelList dataKey="units" position="right" fill={INK.primary} fontSize={12} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : <p className="chart-empty">No sales yet.</p>}
              <TableView caption="Top products" head={['Product', 'Units', 'Sales']}
                rows={data.topProducts.map((p) => [<Link key={p.slug} to={`/product/${p.slug}`}>{p.name}</Link>, p.units, rupee(p.sales)])} />
            </div>

            <div className="card chart-card">
              <h3 className="chart-title">Sales by category</h3>
              <p className="chart-sub">Item value, excluding shipping</p>
              {data.salesByCategory.length ? (
                <div className="chart-box" style={{ height: 52 + Math.min(data.salesByCategory.length, 12) * 36 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.salesByCategory.slice(0, 12)} layout="vertical" margin={{ top: 4, right: 48, bottom: 4, left: 0 }} barCategoryGap={8}>
                      <XAxis type="number" hide />
                      <YAxis type="category" dataKey="category" width={100} tickFormatter={(v) => truncate(v, 14)} tick={{ fill: INK.primary, fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip content={<ChartTooltip kind="category" />} cursor={{ fill: '#f6f3ef' }} />
                      <Bar dataKey="sales" name="Sales" fill={BAR} radius={[0, 4, 4, 0]} maxBarSize={20}>
                        <LabelList dataKey="share" position="right" formatter={(v) => `${v}%`} fill={INK.primary} fontSize={12} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : <p className="chart-empty">No sales yet.</p>}
              <TableView caption="Sales by category" head={['Category', 'Sales', 'Share', 'Units']}
                rows={data.salesByCategory.map((c) => [c.category, rupee(c.sales), `${c.share}%`, c.units])} />
            </div>
          </div>
        </div>
      )}
      {!data && !error && <div className="chart-loading skeleton" aria-busy="true" aria-label="Loading charts" />}
    </section>
  );
}
