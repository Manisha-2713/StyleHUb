import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useUI } from '../context/UIContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import OrderStatusControls, { PaymentBadge } from './admin/OrderStatusControls.jsx';
import { PageLoader } from '../components/RequireAuth.jsx';
import { usePageTitle } from '../components/Layout.jsx';
import { formatDate, formatDateTime, rupee } from '../utils/format.js';

export const STATUS_STEPS = ['Placed', 'Shipped', 'Delivered'];

export function StatusBadge({ status }) {
  return <span className={`status-badge status-${status.toLowerCase()}`}>{status}</span>;
}

export function OrdersList() {
  usePageTitle('My Orders');
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const ctrl = new AbortController();
    api('/orders/mine', { signal: ctrl.signal })
      .then((d) => setOrders(d.orders))
      .catch((err) => { if (err.name !== 'AbortError') setError(err.message); });
    return () => ctrl.abort();
  }, []);

  if (error) return <div className="page-wrap"><p className="form-error">{error}</p></div>;
  if (!orders) return <PageLoader />;

  if (!orders.length) {
    return (
      <div className="empty-state">
        <h1 className="empty-title">No orders yet</h1>
        <p className="empty-sub">When you place an order, it will show up here.</p>
        <Link to="/shop" className="btn btn-dark">Start Shopping <span className="arrow">&#8594;</span></Link>
      </div>
    );
  }

  return (
    <div className="page-wrap">
      <h1 className="page-title">My Orders</h1>
      <div className="orders-list">
        {orders.map((o) => (
          <Link to={`/orders/${o._id}`} className="card order-card" key={o._id}>
            <div className="order-card-head">
              <div>
                <p className="order-number">Order #{o.orderNumber}</p>
                <p className="order-date">Placed on {formatDate(o.createdAt)}</p>
              </div>
              <StatusBadge status={o.status} />
            </div>
            <div className="order-card-items">
              {o.items.slice(0, 4).map((i) => <img key={`${i.product}-${i.size}`} src={i.image} alt={i.name} />)}
              {o.items.length > 4 && <span className="order-more">+{o.items.length - 4}</span>}
              <div className="order-card-summary">
                <p>{o.items.length === 1 ? o.items[0].name : `${o.items[0].name} and ${o.items.length - 1} more`}</p>
                <p className="order-total">{rupee(o.amounts.total)} • Cash on Delivery</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function OrderDetail() {
  const { id } = useParams();
  const { toast } = useUI();
  const { isAdmin } = useAuth();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  usePageTitle(order ? `Order #${order.orderNumber}` : 'Order');

  useEffect(() => {
    const ctrl = new AbortController();
    api(`/orders/${encodeURIComponent(id)}`, { signal: ctrl.signal })
      .then((d) => setOrder(d.order))
      .catch((err) => { if (err.name !== 'AbortError') setError(err.message); });
    return () => ctrl.abort();
  }, [id]);

  const cancel = async () => {
    if (!window.confirm('Cancel this order?')) return;
    setBusy(true);
    try {
      const d = await api(`/orders/${order._id}/cancel`, { method: 'PATCH' });
      setOrder(d.order);
      toast('Your order has been cancelled');
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (error) {
    return (
      <div className="empty-state">
        <h1 className="empty-title">Order not found</h1>
        <p className="empty-sub">{error}</p>
        <Link to="/orders" className="btn btn-dark">My Orders</Link>
      </div>
    );
  }
  if (!order) return <PageLoader />;

  const cancelled = order.status === 'Cancelled';
  const stepIndex = STATUS_STEPS.indexOf(order.status);
  const when = (s) => order.statusHistory?.find((h) => h.status === s)?.at;
  const a = order.address;

  return (
    <div className="page-wrap">
      <p className="breadcrumb"><Link to="/orders">My Orders</Link> <span>/</span> #{order.orderNumber}</p>
      <div className="order-detail-head">
        <div>
          <h1 className="page-title">Order #{order.orderNumber}</h1>
          <p className="order-date">Placed on {formatDateTime(order.createdAt)}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="card">
        {cancelled ? (
          <p className="order-cancelled">This order was cancelled{when('Cancelled') ? ` on ${formatDateTime(when('Cancelled'))}` : ''}.</p>
        ) : (
          <ol className="order-steps">
            {STATUS_STEPS.map((s, i) => (
              <li key={s} className={i <= stepIndex ? 'done' : ''}>
                <span className="step-dot" aria-hidden="true">{i <= stepIndex ? '✓' : i + 1}</span>
                <span className="step-label">{s}</span>
                {when(s) && <span className="step-date">{formatDate(when(s))}</span>}
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="two-col">
        <section className="card">
          <h2 className="card-title">Items</h2>
          {order.items.map((i) => (
            <div className="summary-item" key={`${i.product}-${i.size}`}>
              <Link to={`/product/${i.slug}`}><img src={i.image} alt="" /></Link>
              <div className="summary-item-body">
                <Link to={`/product/${i.slug}`} className="summary-name">{i.name}</Link>
                <p>Size: {i.size} • Qty: {i.qty}</p>
              </div>
              <p className="summary-price">{rupee(i.price * i.qty)}</p>
            </div>
          ))}
        </section>

        <aside>
          <div className="card">
            <h2 className="card-title">Delivery Address</h2>
            <p className="address-block">
              <strong>{a.fullName}</strong><br />
              {a.addressLine}<br />
              {a.city}, {a.state} – {a.pincode}<br />
              Phone: {a.phone}
            </p>
          </div>
          <div className="card">
            <h2 className="card-title">Payment</h2>
            <div className="bill-row"><span>Price (MRP)</span><span>{rupee(order.amounts.mrp)}</span></div>
            <div className="bill-row bill-discount"><span>Discount</span><span>− {rupee(order.amounts.discount)}</span></div>
            <div className="bill-row"><span>Shipping</span><span>{order.amounts.shipping ? rupee(order.amounts.shipping) : 'FREE'}</span></div>
            <div className="bill-row bill-total"><span>Total</span><span>{rupee(order.amounts.total)}</span></div>
            <div className="bill-row payment-row"><span>Cash on Delivery</span><PaymentBadge status={order.paymentStatus} /></div>
            {order.paymentStatus === 'Pending' && !cancelled && <p className="method-note">Pay when your order arrives.</p>}
            {/* Admins get the admin controls below instead of the customer's cancel button */}
            {!isAdmin && order.status === 'Placed' && (
              <button type="button" className="btn btn-outline danger drawer-btn" onClick={cancel} disabled={busy}>
                {busy ? 'Cancelling…' : 'Cancel Order'}
              </button>
            )}
          </div>
          {isAdmin && (
            <div className="card">
              <h2 className="card-title">Admin actions</h2>
              <OrderStatusControls order={order} onUpdated={setOrder} layout="panel" />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
