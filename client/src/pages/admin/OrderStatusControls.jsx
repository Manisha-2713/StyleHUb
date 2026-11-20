import { useState } from 'react';
import { api } from '../../api.js';
import { useUI } from '../../context/UIContext.jsx';

// Keep in sync with server/src/routes/admin.js
export const NEXT_STATUS = { Placed: ['Shipped', 'Cancelled'], Shipped: ['Delivered', 'Cancelled'], Delivered: [], Cancelled: [] };

export function PaymentBadge({ status = 'Pending' }) {
  return <span className={`status-badge pay-${status.toLowerCase()}`}>{status}</span>;
}

/** Payment buttons an admin may use for this order (mirrors the server rules). */
function paymentActions(order) {
  const p = order.paymentStatus || 'Pending';
  const out = [];
  if (p === 'Pending' && order.status !== 'Cancelled') out.push({ to: 'Paid', label: 'Mark Paid' });
  if (p === 'Paid' && order.status !== 'Delivered') out.push({ to: 'Pending', label: 'Mark Unpaid' });
  if (p === 'Paid') out.push({ to: 'Refunded', label: 'Refund', danger: true });
  return out;
}

/**
 * Admin controls for one order: move it to the next status, cancel it, and change payment status.
 * Used in the admin Orders table and on the order detail page.
 */
export default function OrderStatusControls({ order, onUpdated, layout = 'inline' }) {
  const { toast } = useUI();
  const [busy, setBusy] = useState(false);

  const run = async (path, body, message, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    try {
      const d = await api(`/admin/orders/${order._id}/${path}`, { method: 'PATCH', body });
      onUpdated(d.order);
      toast(message);
    } catch (e) {
      toast(e.message);
    } finally {
      setBusy(false);
    }
  };

  const statusButtons = NEXT_STATUS[order.status].map((n) => (
    <button
      key={n}
      type="button"
      className={n === 'Cancelled' ? 'text-danger' : 'btn btn-dark small'}
      disabled={busy}
      onClick={() => run('status', { status: n }, `Order #${order.orderNumber} marked ${n}`,
        n === 'Cancelled' ? `Cancel order #${order.orderNumber}? Stock will be returned.` : '')}
    >
      {n === 'Cancelled' ? 'Cancel order' : `Mark ${n}`}
    </button>
  ));
  const payButtons = paymentActions(order).map((a) => (
    <button
      key={a.to}
      type="button"
      className={a.danger ? 'text-danger' : 'btn btn-outline small'}
      disabled={busy}
      onClick={() => run('payment', { paymentStatus: a.to }, `Payment marked ${a.to}`,
        a.to === 'Refunded' ? `Mark order #${order.orderNumber} as refunded? This can't be undone.` : '')}
    >
      {a.label}
    </button>
  ));

  if (layout === 'panel') {
    return (
      <div className="admin-order-panel">
        <div className="bill-row"><span>Order status</span><strong>{order.status}</strong></div>
        <div className="panel-actions">{statusButtons.length ? statusButtons : <span className="muted-text">No further status changes</span>}</div>
        <div className="bill-row"><span>Payment</span><PaymentBadge status={order.paymentStatus} /></div>
        {payButtons.length > 0 && <div className="panel-actions">{payButtons}</div>}
      </div>
    );
  }
  return (
    <div className="row-actions stacked">
      <div>{statusButtons.length ? statusButtons : <span className="muted-text">—</span>}</div>
      {payButtons.length > 0 && <div>{payButtons}</div>}
    </div>
  );
}
