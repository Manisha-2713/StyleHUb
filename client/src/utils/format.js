export const rupee = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

export const stars = (rating) => {
  const full = Math.max(0, Math.min(5, Math.round(rating || 0)));
  return '★'.repeat(full) + '☆'.repeat(5 - full);
};

export const formatDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const formatDateTime = (d) =>
  new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

// Same rules as the server (shown before login, the server recalculates after)
export function cartTotals(items) {
  const count = items.reduce((n, i) => n + i.qty, 0);
  const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);
  const mrp = items.reduce((n, i) => n + i.oldPrice * i.qty, 0);
  const shipping = count === 0 || subtotal >= 999 ? 0 : 99;
  return { count, mrp, subtotal, discount: mrp - subtotal, shipping, total: subtotal + shipping };
}

export const FREE_SHIPPING_ABOVE = 999;
