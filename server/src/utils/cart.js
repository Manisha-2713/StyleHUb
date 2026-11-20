import Product from '../models/Product.js';

export const FREE_SHIPPING_ABOVE = 999;
export const SHIPPING_FEE = 99;
export const MAX_QTY = 10;

export function computeTotals(lines) {
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const subtotal = lines.reduce((n, l) => n + l.price * l.qty, 0);
  const mrp = lines.reduce((n, l) => n + l.oldPrice * l.qty, 0);
  const shipping = count === 0 || subtotal >= FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FEE;
  return { count, mrp, subtotal, discount: mrp - subtotal, shipping, total: subtotal + shipping };
}

/**
 * Turns user.cart (product ids + size + qty) into priced lines using live product data.
 * Items whose product was deleted/deactivated or whose size no longer exists are dropped.
 */
export async function buildCart(user) {
  const ids = user.cart.map((i) => i.product);
  const products = await Product.find({ _id: { $in: ids }, isActive: true }).lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const lines = [];
  for (const item of user.cart) {
    const p = byId.get(String(item.product));
    const size = p && p.sizes.find((s) => s.label === item.size);
    if (!p || !size) continue;
    lines.push({
      id: String(item._id),
      productId: String(p._id),
      slug: p.slug,
      category: p.category,
      name: p.name,
      image: p.images[0],
      size: item.size,
      sizes: p.sizes.map((s) => ({ label: s.label, stock: s.stock })),
      qty: item.qty,
      price: p.price,
      oldPrice: p.oldPrice,
      stock: size.stock,
      inStock: size.stock >= item.qty,
    });
  }
  return { items: lines, totals: computeTotals(lines) };
}

/** Removes cart entries that point to missing products (keeps the stored cart tidy). */
export async function pruneCart(user) {
  const ids = user.cart.map((i) => i.product);
  const existing = await Product.find({ _id: { $in: ids }, isActive: true }).select('_id sizes').lean();
  const byId = new Map(existing.map((p) => [String(p._id), p]));
  const before = user.cart.length;
  user.cart = user.cart.filter((i) => {
    const p = byId.get(String(i.product));
    return p && p.sizes.some((s) => s.label === i.size);
  });
  if (user.cart.length !== before) await user.save();
}
