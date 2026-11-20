import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { api } from '../../api.js';
import { PageLoader } from '../../components/RequireAuth.jsx';
import { usePageTitle } from '../../components/Layout.jsx';
import { StatusBadge } from '../Orders.jsx';
import { formatDate, rupee } from '../../utils/format.js';

export function AdminLayout() {
  const link = ({ isActive }) => `admin-nav-link${isActive ? ' active' : ''}`;
  return (
    <div className="admin">
      <aside className="admin-nav" aria-label="Admin">
        <p className="admin-nav-title">Admin Panel</p>
        <NavLink to="/admin" end className={link}>Dashboard</NavLink>
        <NavLink to="/admin/products" className={link}>Products</NavLink>
        <NavLink to="/admin/orders" className={link}>Orders</NavLink>
        <NavLink to="/admin/users" className={link}>Users</NavLink>
        <Link to="/" className="admin-nav-link muted">← Back to store</Link>
      </aside>
      <div className="admin-main"><Outlet /></div>
    </div>
  );
}

export function Dashboard() {
  usePageTitle('Admin Dashboard');
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/admin/stats').then(setStats).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="form-error">{error}</p>;
  if (!stats) return <PageLoader />;

  const tiles = [
    { label: 'Revenue', value: rupee(stats.revenue), note: 'paid orders only' },
    { label: 'COD pending', value: rupee(stats.codPending), note: 'to be collected on delivery' },
    { label: 'Orders', value: stats.orders, note: `${stats.ordersByStatus.Placed} waiting to ship` },
    { label: 'Products', value: stats.products },
    { label: 'Customers', value: stats.users },
  ];

  return (
    <>
      <h1 className="admin-title">Dashboard</h1>
      <div className="stat-grid">
        {tiles.map((t) => (
          <div className="card stat-tile" key={t.label}>
            <p className="stat-label">{t.label}</p>
            <p className="stat-value">{t.value}</p>
            {t.note && <p className="stat-note">{t.note}</p>}
          </div>
        ))}
      </div>

      <div className="status-strip">
        {Object.entries(stats.ordersByStatus).map(([s, n]) => (
          <Link key={s} to={`/admin/orders?status=${s}`} className="card status-tile">
            <StatusBadge status={s} /><strong>{n}</strong>
          </Link>
        ))}
      </div>

      <div className="two-col admin-two">
        <section className="card">
          <div className="card-head"><h2 className="card-title">Recent orders</h2><Link to="/admin/orders" className="view-all">All orders →</Link></div>
          {stats.recentOrders.length === 0 && <p className="muted-text">No orders yet.</p>}
          <div className="table-wrap">
            <table className="table">
              <tbody>
                {stats.recentOrders.map((o) => (
                  <tr key={o._id}>
                    <td><Link to={`/orders/${o._id}`}>#{o.orderNumber}</Link><br /><span className="muted-text">{o.user?.name || 'Deleted user'}</span></td>
                    <td>{formatDate(o.createdAt)}</td>
                    <td>{rupee(o.amounts.total)}</td>
                    <td><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="card">
          <h2 className="card-title">Low stock</h2>
          {stats.lowStock.length === 0 && <p className="muted-text">All products are well stocked.</p>}
          {stats.lowStock.map((p) => (
            <Link to={`/admin/products/${p.id}`} className="low-stock-row" key={p.id}>
              <img src={p.image} alt="" />
              <span>
                {p.name}
                {p.outOfStockSizes.length > 0 && <small className="muted-text"> — sold out: {p.outOfStockSizes.join(', ')}</small>}
              </span>
              <strong>{p.stock}</strong>
            </Link>
          ))}
        </section>
      </div>
    </>
  );
}

export function Users() {
  usePageTitle('Admin · Users');
  const [users, setUsers] = useState(null);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      api(`/admin/users${q ? `?q=${encodeURIComponent(q)}` : ''}`, { signal: ctrl.signal })
        .then((d) => setUsers(d.users))
        .catch((e) => { if (e.name !== 'AbortError') setError(e.message); });
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q]);

  return (
    <>
      <div className="admin-head">
        <h1 className="admin-title">Users</h1>
        <input className="admin-search" type="search" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {error && <p className="form-error">{error}</p>}
      {!users ? <PageLoader /> : (
        <div className="card table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Orders</th><th>Spent</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td><span className={`role-tag${u.role === 'admin' ? ' admin' : ''}`}>{u.role}</span></td>
                  <td>{formatDate(u.createdAt)}</td>
                  <td>{u.orders}</td>
                  <td>{rupee(u.spent)}</td>
                </tr>
              ))}
              {users.length === 0 && <tr><td colSpan={6} className="muted-text">No users found.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
