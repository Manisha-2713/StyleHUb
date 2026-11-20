import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { PageLoader } from '../../components/RequireAuth.jsx';
import { usePageTitle } from '../../components/Layout.jsx';
import { StatusBadge } from '../Orders.jsx';
import { PaymentBadge } from './OrderStatusControls.jsx';
import { formatDate, formatDateTime, rupee } from '../../utils/format.js';

/** Admin view of one customer: profile, totals, all orders, role and block controls. */
export default function AdminCustomer() {
  const { id } = useParams();
  const { user: me } = useAuth();
  const { toast } = useUI();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  usePageTitle(data ? `Admin · ${data.user.name}` : 'Admin · Customer');

  useEffect(() => {
    api(`/admin/users/${encodeURIComponent(id)}`).then(setData).catch((e) => setError(e.message));
  }, [id]);

  if (error) {
    return (
      <>
        <p className="breadcrumb"><Link to="/admin/users">Users</Link></p>
        <p className="form-error banner">{error}</p>
      </>
    );
  }
  if (!data) return <PageLoader />;

  const { user, stats, orders } = data;
  const isSelf = me?.id === user.id;

  const update = async (body, confirmText, message) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    try {
      const d = await api(`/admin/users/${user.id}`, { method: 'PATCH', body });
      setData((cur) => ({ ...cur, user: d.user }));
      toast(message);
    } catch (e) {
      toast(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <p className="breadcrumb"><Link to="/admin/users">Users</Link> <span>/</span> {user.name}</p>
      <div className="admin-head">
        <h1 className="admin-title">{user.name} {isSelf && <span className="title-count">(you)</span>}</h1>
        <div className="admin-head-actions">
          {user.role === 'admin' ? (
            <button type="button" className="btn btn-outline small" disabled={busy}
              onClick={() => update({ role: 'user' }, `Remove admin access from ${user.name}?`, `${user.name} is now a customer`)}>
              Remove admin
            </button>
          ) : (
            <button type="button" className="btn btn-outline small" disabled={busy}
              onClick={() => update({ role: 'admin' }, `Give ${user.name} full admin access?`, `${user.name} is now an admin`)}>
              Make admin
            </button>
          )}
          {!isSelf && (user.isBlocked ? (
            <button type="button" className="btn btn-dark small" disabled={busy}
              onClick={() => update({ isBlocked: false }, '', `${user.name} has been unblocked`)}>
              Unblock
            </button>
          ) : (
            <button type="button" className="btn btn-outline danger small" disabled={busy}
              onClick={() => update({ isBlocked: true }, `Block ${user.name}? They will be logged out and can't log in until unblocked.`, `${user.name} has been blocked`)}>
              Block user
            </button>
          ))}
        </div>
      </div>

      <div className="two-col admin-two">
        <section className="card customer-card">
          <div className="customer-head">
            <div className="auth-avatar">{user.name.charAt(0).toUpperCase()}</div>
            <div>
              <p className="profile-email">{user.email}</p>
              <p className="order-date">Joined {formatDate(user.createdAt)}</p>
              <p className="customer-tags">
                <span className={`role-tag${user.role === 'admin' ? ' admin' : ''}`}>{user.role}</span>
                {user.isBlocked
                  ? <span className="status-badge status-cancelled">Blocked{user.blockedAt ? ` · ${formatDate(user.blockedAt)}` : ''}</span>
                  : <span className="status-badge status-delivered">Active</span>}
              </p>
            </div>
          </div>
        </section>
        <section className="customer-stats">
          <div className="card stat-tile"><p className="stat-label">Total spent</p><p className="stat-value">{rupee(stats.spent)}</p><p className="stat-note">paid orders</p></div>
          <div className="card stat-tile"><p className="stat-label">Orders</p><p className="stat-value">{stats.orders}</p><p className="stat-note">{stats.lastOrderAt ? `last on ${formatDate(stats.lastOrderAt)}` : 'none yet'}</p></div>
          <div className="card stat-tile"><p className="stat-label">COD pending</p><p className="stat-value">{rupee(stats.codPending)}</p></div>
        </section>
      </div>

      <section className="card table-wrap">
        <div className="card-head table-card-head"><h2 className="card-title">Orders</h2></div>
        <table className="table">
          <thead><tr><th>Order</th><th>Items</th><th>Total</th><th>Status</th><th>Payment</th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o._id}>
                <td><Link to={`/orders/${o._id}`}>#{o.orderNumber}</Link><br /><span className="muted-text">{formatDateTime(o.createdAt)}</span></td>
                <td>{o.items.reduce((n, i) => n + i.qty, 0)}<br /><span className="muted-text">{o.items[0]?.name}{o.items.length > 1 ? ` +${o.items.length - 1}` : ''}</span></td>
                <td>{rupee(o.amounts.total)}</td>
                <td><StatusBadge status={o.status} /></td>
                <td><PaymentBadge status={o.paymentStatus} /></td>
              </tr>
            ))}
            {orders.length === 0 && <tr><td colSpan={5} className="muted-text">No orders yet.</td></tr>}
          </tbody>
        </table>
      </section>
    </>
  );
}
