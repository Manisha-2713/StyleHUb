import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, apiDownload, toQuery } from '../../api.js';
import { useUI } from '../../context/UIContext.jsx';
import { PageLoader } from '../../components/RequireAuth.jsx';
import { usePageTitle } from '../../components/Layout.jsx';
import { StatusBadge } from '../Orders.jsx';
import { formatDateTime, rupee } from '../../utils/format.js';
import OrderStatusControls, { PaymentBadge } from './OrderStatusControls.jsx';

const STATUSES = ['Placed', 'Shipped', 'Delivered', 'Cancelled'];

export default function OrdersAdmin() {
  usePageTitle('Admin · Orders');
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const { toast } = useUI();

  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      api(`/admin/orders${toQuery({ status, q, page, limit: 20 })}`, { signal: ctrl.signal })
        .then(setData)
        .catch((e) => { if (e.name !== 'AbortError') setError(e.message); });
    }, 200);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [status, q, page]);

  const replaceOrder = (updated) =>
    setData((cur) => ({ ...cur, orders: cur.orders.map((o) => (o._id === updated._id ? updated : o)) }));

  const exportCsv = async () => {
    setExporting(true);
    try {
      const name = await apiDownload(`/admin/export/orders.csv${toQuery({ status, q })}`, 'stylehub-orders.csv');
      toast(`Downloaded ${name}`);
    } catch (e) {
      toast(e.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <div className="admin-head">
        <h1 className="admin-title">Orders {data && <span className="title-count">({data.total})</span>}</h1>
        <div className="admin-head-actions">
          <input className="admin-search wide" type="search" placeholder="Order no., customer name or email" aria-label="Search orders"
            value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          <button type="button" className="btn btn-outline" onClick={exportCsv} disabled={exporting}>{exporting ? 'Exporting…' : 'Export CSV'}</button>
        </div>
      </div>

      <div className="tabs" role="tablist">
        {['', ...STATUSES].map((s) => (
          <button
            key={s || 'all'}
            type="button"
            role="tab"
            aria-selected={status === s}
            className={`tab${status === s ? ' active' : ''}`}
            onClick={() => { setParams(s ? { status: s } : {}); setPage(1); }}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {error && <p className="form-error">{error}</p>}
      {!data ? <PageLoader /> : (
        <>
          <div className="card table-wrap">
            <table className="table">
              <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Payment</th><th>Update</th></tr></thead>
              <tbody>
                {data.orders.map((o) => (
                  <tr key={o._id}>
                    <td><Link to={`/orders/${o._id}`}>#{o.orderNumber}</Link><br /><span className="muted-text">{formatDateTime(o.createdAt)}</span></td>
                    <td>{o.address.fullName}<br /><span className="muted-text">{o.user?.email || 'Deleted user'} · {o.address.city}</span></td>
                    <td>{o.items.reduce((n, i) => n + i.qty, 0)}</td>
                    <td>{rupee(o.amounts.total)}<br /><span className="muted-text">COD</span></td>
                    <td><StatusBadge status={o.status} /></td>
                    <td><PaymentBadge status={o.paymentStatus} /></td>
                    <td><OrderStatusControls order={o} onUpdated={replaceOrder} /></td>
                  </tr>
                ))}
                {data.orders.length === 0 && <tr><td colSpan={7} className="muted-text">No orders found.</td></tr>}
              </tbody>
            </table>
          </div>
          {data.pages > 1 && (
            <nav className="pagination">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>&larr; Prev</button>
              <span>Page {page} of {data.pages}</span>
              <button type="button" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next &rarr;</button>
            </nav>
          )}
        </>
      )}
    </>
  );
}
