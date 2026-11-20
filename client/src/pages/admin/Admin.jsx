import { Suspense, lazy, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api, toQuery } from '../../api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { PageLoader } from '../../components/RequireAuth.jsx';
import { usePageTitle } from '../../components/Layout.jsx';
import { StatusBadge } from '../Orders.jsx';
import { formatDate, rupee } from '../../utils/format.js';

// Recharts is only downloaded when the dashboard opens
const AdminCharts = lazy(() => import('./AdminCharts.jsx'));

export function AdminLayout() {
  const link = ({ isActive }) => `admin-nav-link${isActive ? ' active' : ''}`;
  const { logout } = useAuth();
  const { toast } = useUI();
  const navigate = useNavigate();
  const onLogout = () => {
    navigate('/');
    logout();
    toast('You have been logged out');
  };
  return (
    <div className="admin">
      <aside className="admin-nav" aria-label="Admin">
        <p className="admin-nav-title">Admin Panel</p>
        <NavLink to="/admin" end className={link}>Dashboard</NavLink>
        <NavLink to="/admin/products" className={link}>Products</NavLink>
        <NavLink to="/admin/categories" className={link}>Categories</NavLink>
        <NavLink to="/admin/orders" className={link}>Orders</NavLink>
        <NavLink to="/admin/users" className={link}>Users</NavLink>
        <NavLink to="/admin/profile" className={link}>Profile</NavLink>
        <button type="button" className="admin-nav-link logout" onClick={onLogout}>Logout</button>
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
    { label: 'Total revenue', value: rupee(stats.revenue), note: 'all time · paid orders' },
    { label: 'COD pending', value: rupee(stats.codPending), note: 'all time · to collect on delivery' },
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

      <Suspense fallback={<div className="chart-loading skeleton" aria-busy="true" aria-label="Loading charts" />}>
        <AdminCharts />
      </Suspense>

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
  const [data, setData] = useState(null);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      api(`/admin/users${toQuery({ q, role, status, page, limit: 20 })}`, { signal: ctrl.signal })
        .then(setData)
        .catch((e) => { if (e.name !== 'AbortError') setError(e.message); });
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q, role, status, page]);

  const filter = (setter) => (e) => { setter(e.target.value); setPage(1); };

  return (
    <>
      <div className="admin-head">
        <h1 className="admin-title">Users {data && <span className="title-count">({data.total})</span>}</h1>
        <div className="admin-head-actions">
          <input className="admin-search" type="search" placeholder="Search name or email" value={q} onChange={filter(setQ)} />
          <select className="admin-select" aria-label="Filter by role" value={role} onChange={filter(setRole)}>
            <option value="">All roles</option><option value="user">Customers</option><option value="admin">Admins</option>
          </select>
          <select className="admin-select" aria-label="Filter by status" value={status} onChange={filter(setStatus)}>
            <option value="">Any status</option><option value="active">Active</option><option value="blocked">Blocked</option>
          </select>
        </div>
      </div>
      {error && <p className="form-error">{error}</p>}
      {!data ? <PageLoader /> : (
        <>
          <div className="card table-wrap">
            <table className="table">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Joined</th><th>Orders</th><th>Spent</th></tr></thead>
              <tbody>
                {data.users.map((u) => (
                  <tr key={u.id} className={u.isBlocked ? 'row-muted' : ''}>
                    <td><Link to={`/admin/users/${u.id}`}>{u.name}</Link></td>
                    <td>{u.email}</td>
                    <td><span className={`role-tag${u.role === 'admin' ? ' admin' : ''}`}>{u.role}</span></td>
                    <td>{u.isBlocked ? <span className="status-badge status-cancelled">Blocked</span> : <span className="muted-text">Active</span>}</td>
                    <td>{formatDate(u.createdAt)}</td>
                    <td>{u.orders}</td>
                    <td>{rupee(u.spent)}</td>
                  </tr>
                ))}
                {data.users.length === 0 && <tr><td colSpan={7} className="muted-text">No users found.</td></tr>}
              </tbody>
            </table>
          </div>
          {data.pages > 1 && (
            <nav className="pagination" aria-label="Pages">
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
