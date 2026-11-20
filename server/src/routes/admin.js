import { Router } from 'express';
import mongoose from 'mongoose';
import Product, { GENDERS, slugify } from '../models/Product.js';
import Category, { categoryKey } from '../models/Category.js';
import Order, { ORDER_STATUSES, PAYMENT_STATUSES } from '../models/Order.js';
import User from '../models/User.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { HttpError, badRequest, escapeRegex, notFound, toInt } from '../utils/http.js';
import { serializeProduct } from '../utils/products.js';
import { releaseStock } from '../utils/stock.js';
import { parseRange, salesAnalytics } from '../utils/analytics.js';
import { istDateTime, sendCsv } from '../utils/csv.js';
import uploadRoutes, { UPLOADED_IMAGE } from './uploads.js';

const router = Router();
router.use(requireAuth, requireAdmin);

// POST /api/admin/uploads — product image upload (admins only, via the guard above)
router.use('/uploads', uploadRoutes);

/* ---------------- Dashboard ---------------- */
router.get('/stats', async (_req, res) => {
  const [users, products, orders, moneyAgg, byStatus, recentOrders, stockDocs] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    Product.countDocuments(),
    Order.countDocuments(),
    // revenue = money actually collected (Paid); COD pending = active orders not yet paid
    Order.aggregate([{
      $group: {
        _id: null,
        revenue: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, '$amounts.total', 0] } },
        codPending: { $sum: { $cond: [{ $and: [{ $eq: ['$paymentStatus', 'Pending'] }, { $ne: ['$status', 'Cancelled'] }] }, '$amounts.total', 0] } },
        refunded: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Refunded'] }, '$amounts.total', 0] } },
      },
    }]),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.find().sort({ createdAt: -1 }).limit(5).populate('user', 'name email').lean(),
    Product.find({ isActive: true }).select('name slug sizes images').lean(),
  ]);

  const lowStock = stockDocs
    .map((p) => ({ id: String(p._id), name: p.name, slug: p.slug, image: p.images[0], stock: p.sizes.reduce((n, s) => n + s.stock, 0), outOfStockSizes: p.sizes.filter((s) => s.stock === 0).map((s) => s.label) }))
    .filter((p) => p.stock <= 10 || p.outOfStockSizes.length)
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 8);

  res.json({
    users,
    products,
    orders,
    revenue: moneyAgg[0]?.revenue || 0,
    codPending: moneyAgg[0]?.codPending || 0,
    refunded: moneyAgg[0]?.refunded || 0,
    ordersByStatus: Object.fromEntries(ORDER_STATUSES.map((s) => [s, byStatus.find((b) => b._id === s)?.count || 0])),
    recentOrders,
    lowStock,
  });
});

/* ---------------- Analytics ---------------- */
// GET /api/admin/analytics?from=YYYY-MM-DD&to=YYYY-MM-DD  (IST days, inclusive; default last 30 days)
router.get('/analytics', async (req, res) => {
  res.json(await salesAnalytics(parseRange(req.query)));
});

/* ---------------- Products ---------------- */
// a pasted http(s) link, or an image uploaded through /api/admin/uploads
const isUrl = (s) => typeof s === 'string' && s.length <= 1000 && (/^https?:\/\/\S+$/i.test(s.trim()) || UPLOADED_IMAGE.test(s.trim()));

function cleanProductInput(body = {}, { partial = false } = {}) {
  const out = {};
  const has = (k) => body[k] !== undefined;
  const need = (k) => !partial || has(k);

  if (need('name')) {
    if (typeof body.name !== 'string' || !body.name.trim() || body.name.length > 120) throw badRequest('Product name is required');
    out.name = body.name.trim();
  }
  if (has('brand')) out.brand = String(body.brand).trim().slice(0, 60);
  if (has('description')) out.description = String(body.description).slice(0, 2000);
  if (need('gender')) {
    if (!GENDERS.includes(body.gender)) throw badRequest(`Gender must be one of: ${GENDERS.join(', ')}`);
    out.gender = body.gender;
  }
  if (need('category')) {
    // checked against the Category collection by the Product model
    if (typeof body.category !== 'string' || !body.category.trim()) throw badRequest('Please choose a category');
    out.category = body.category.trim();
  }
  if (need('images')) {
    const imgs = (Array.isArray(body.images) ? body.images : [body.images]).filter(Boolean).map((s) => String(s).trim());
    if (!imgs.length || !imgs.every(isUrl)) throw badRequest('Add at least one image URL starting with http:// or https://');
    out.images = imgs.slice(0, 8);
  }
  if (need('price')) {
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 1) throw badRequest('Price must be a positive number');
    out.price = Math.round(price);
  }
  if (need('oldPrice')) {
    const oldPrice = Number(body.oldPrice ?? body.price);
    if (!Number.isFinite(oldPrice) || oldPrice < 1) throw badRequest('MRP must be a positive number');
    out.oldPrice = Math.round(oldPrice);
  }
  if (out.price && out.oldPrice && out.oldPrice < out.price) throw badRequest('MRP cannot be lower than the selling price');
  if (has('badge')) {
    if (!['', 'New', 'Best Seller', 'Sale'].includes(body.badge)) throw badRequest('Invalid badge');
    out.badge = body.badge;
  }
  if (has('rating')) {
    const r = Number(body.rating);
    if (!Number.isFinite(r) || r < 0 || r > 5) throw badRequest('Rating must be between 0 and 5');
    out.rating = Math.round(r * 10) / 10;
  }
  if (need('sizes')) {
    if (!Array.isArray(body.sizes) || !body.sizes.length) throw badRequest('Add at least one size');
    const seen = new Set();
    out.sizes = body.sizes.map((s) => {
      const label = String(s?.label || '').trim();
      const stock = toInt(s?.stock, -1);
      if (!label || label.length > 20) throw badRequest('Every size needs a label');
      if (stock < 0 || stock > 100000) throw badRequest(`Stock for size ${label} must be 0 or more`);
      if (seen.has(label)) throw badRequest(`Size ${label} is listed twice`);
      seen.add(label);
      return { label, stock };
    });
  }
  ['isFeatured', 'isNewArrival', 'isOnSale', 'isActive'].forEach((k) => {
    if (has(k)) out[k] = Boolean(body[k]);
  });
  return out;
}

async function uniqueSlug(name, excludeId) {
  const base = slugify(name) || 'product';
  let slug = base;
  for (let n = 2; await Product.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) }); n += 1) {
    slug = `${base}-${n}`;
  }
  return slug;
}

/** Admin product list filters (?q= name/brand, ?category=), shared by the list and the CSV export. */
function productListFilter(query) {
  const filter = {};
  const q = String(query.q || '').trim().slice(0, 80);
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { brand: rx }];
  }
  if (query.category) filter.category = String(query.category);
  return filter;
}

router.get('/products', async (req, res) => {
  const filter = productListFilter(req.query);
  const limit = Math.min(Math.max(toInt(req.query.limit, 20), 1), 100);
  const page = Math.max(toInt(req.query.page, 1), 1);

  const [items, total] = await Promise.all([
    Product.find(filter).sort({ createdAt: -1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);
  res.json({ products: items.map(serializeProduct), total, page, pages: Math.max(Math.ceil(total / limit), 1) });
});

router.get('/products/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound('Product not found');
  const p = await Product.findById(req.params.id).lean();
  if (!p) throw notFound('Product not found');
  res.json({ product: serializeProduct(p) });
});

router.post('/products', async (req, res) => {
  const data = cleanProductInput(req.body);
  data.slug = await uniqueSlug(data.name);
  const p = await Product.create(data);
  res.status(201).json({ product: serializeProduct(p) });
});

router.put('/products/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound('Product not found');
  const p = await Product.findById(req.params.id);
  if (!p) throw notFound('Product not found');

  const data = cleanProductInput(req.body, { partial: true });
  if (data.price && !data.oldPrice) data.oldPrice = Math.max(p.oldPrice, data.price);
  if (data.oldPrice && !data.price && data.oldPrice < p.price) throw badRequest('MRP cannot be lower than the selling price');
  if (data.name && data.name !== p.name) data.slug = await uniqueSlug(data.name, p._id);
  p.set(data);
  await p.save();
  res.json({ product: serializeProduct(p) });
});

router.delete('/products/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound('Product not found');
  const p = await Product.findByIdAndDelete(req.params.id);
  if (!p) throw notFound('Product not found');
  // past orders keep their own copy of name/price/image, so they stay intact
  res.json({ ok: true });
});

/* ---------------- Categories ---------------- */
function cleanCategoryInput(body = {}, { partial = false } = {}) {
  const out = {};
  if (!partial || body.name !== undefined) {
    const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
    if (!name || name.length > 40) throw badRequest('Category name is required (up to 40 characters)');
    out.name = name;
  }
  if (body.description !== undefined) out.description = String(body.description).trim().slice(0, 300);
  if (body.sortOrder !== undefined) {
    const n = Number(body.sortOrder);
    if (!Number.isFinite(n)) throw badRequest('Sort order must be a number');
    out.sortOrder = Math.round(n);
  }
  if (body.showInAccessories !== undefined) out.showInAccessories = Boolean(body.showInAccessories);
  return out;
}

async function assertNameFree(name, exceptId) {
  const clash = await Category.findOne({ key: categoryKey(name), ...(exceptId ? { _id: { $ne: exceptId } } : {}) }).lean();
  if (clash) throw new HttpError(409, `A category called "${clash.name}" already exists`);
}

router.get('/categories', async (_req, res) => {
  const [cats, counts] = await Promise.all([
    Category.find().sort({ sortOrder: 1, name: 1 }).lean(),
    Product.aggregate([{ $group: { _id: '$category', n: { $sum: 1 } } }]),
  ]);
  const byName = new Map(counts.map((c) => [c._id, c.n]));
  res.json({ categories: cats.map((c) => ({ ...c, id: String(c._id), productCount: byName.get(c.name) || 0 })) });
});

router.post('/categories', async (req, res) => {
  const data = cleanCategoryInput(req.body);
  await assertNameFree(data.name);
  if (data.sortOrder === undefined) {
    const last = await Category.findOne().sort({ sortOrder: -1 }).lean();
    data.sortOrder = (last?.sortOrder || 0) + 10;
  }
  const cat = await Category.create(data);
  res.status(201).json({ category: { ...cat.toObject(), id: String(cat._id), productCount: 0 } });
});

/** Edit a category. Renaming also renames it on every product, so nothing is orphaned. */
router.put('/categories/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound('Category not found');
  const cat = await Category.findById(req.params.id);
  if (!cat) throw notFound('Category not found');
  const data = cleanCategoryInput(req.body, { partial: true });
  const oldName = cat.name;
  if (data.name && data.name !== oldName) await assertNameFree(data.name, cat._id);

  cat.set(data);
  await cat.save();
  let moved = 0;
  if (cat.name !== oldName) {
    // updateMany skips the per-document validator; the new name was just saved, so it's valid
    moved = (await Product.updateMany({ category: oldName }, { $set: { category: cat.name } })).modifiedCount;
  }
  const productCount = await Product.countDocuments({ category: cat.name });
  res.json({ category: { ...cat.toObject(), id: String(cat._id), productCount }, productsRenamed: moved });
});

router.delete('/categories/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound('Category not found');
  const cat = await Category.findById(req.params.id);
  if (!cat) throw notFound('Category not found');
  const inUse = await Product.countDocuments({ category: cat.name });
  if (inUse) {
    throw new HttpError(409, `"${cat.name}" still has ${inUse} product${inUse === 1 ? '' : 's'}. Move or delete them first.`);
  }
  await cat.deleteOne();
  res.json({ ok: true });
});

/* ---------------- Orders ---------------- */
const NEXT_STATUS = {
  Placed: ['Shipped', 'Cancelled'],
  Shipped: ['Delivered', 'Cancelled'],
  Delivered: [],
  Cancelled: [],
};

/**
 * Admin order filters, shared by the list and the CSV export:
 * ?status=  and  ?q= order number, delivery name, or the customer's account name / email.
 */
async function orderListFilter(query) {
  const filter = {};
  if (ORDER_STATUSES.includes(query.status)) filter.status = query.status;
  const q = String(query.q || '').trim().slice(0, 80);
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    const customers = await User.find({ $or: [{ name: rx }, { email: rx }] }).select('_id').limit(500).lean();
    filter.$or = [
      { orderNumber: rx },
      { 'address.fullName': rx },
      ...(customers.length ? [{ user: { $in: customers.map((c) => c._id) } }] : []),
    ];
  }
  return filter;
}

router.get('/orders', async (req, res) => {
  const filter = await orderListFilter(req.query);
  const limit = Math.min(Math.max(toInt(req.query.limit, 20), 1), 100);
  const page = Math.max(toInt(req.query.page, 1), 1);

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('user', 'name email').lean(),
    Order.countDocuments(filter),
  ]);
  res.json({ orders, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
});

/* ---------------- CSV exports (same filters as the lists) ---------------- */
const EXPORT_LIMIT = 20000;
const today = () => istDateTime(new Date()).slice(0, 10);

router.get('/export/products.csv', async (req, res) => {
  const products = await Product.find(productListFilter(req.query)).sort({ category: 1, name: 1 }).limit(EXPORT_LIMIT).lean();
  const header = ['ID', 'Name', 'Brand', 'Slug', 'Gender', 'Category', 'Price (INR)', 'MRP (INR)', 'Discount %', 'Rating',
    'Total stock', 'Stock by size', 'Badge', 'Featured', 'New arrival', 'On sale', 'Visible', 'Images', 'Created'];
  const yes = (b) => (b ? 'Yes' : 'No');
  const rows = products.map((p) => [
    String(p._id), p.name, p.brand || '', p.slug, p.gender, p.category, p.price, p.oldPrice, p.discountPercent, p.rating,
    p.sizes.reduce((n, s) => n + s.stock, 0), p.sizes.map((s) => `${s.label}: ${s.stock}`).join('; '), p.badge || '',
    yes(p.isFeatured), yes(p.isNewArrival), yes(p.isOnSale), yes(p.isActive), p.images.join(' '), istDateTime(p.createdAt),
  ]);
  sendCsv(res, `stylehub-products-${today()}.csv`, header, rows);
});

router.get('/export/orders.csv', async (req, res) => {
  const orders = await Order.find(await orderListFilter(req.query))
    .sort({ createdAt: -1 }).limit(EXPORT_LIMIT).populate('user', 'name email').lean();
  const header = ['Order number', 'Placed (IST)', 'Customer', 'Customer email', 'Deliver to', 'Phone', 'Address', 'City', 'State',
    'Pincode', 'Items', 'Units', 'MRP (INR)', 'Discount (INR)', 'Shipping (INR)', 'Total (INR)', 'Status', 'Payment method', 'Payment status'];
  const rows = orders.map((o) => [
    o.orderNumber, istDateTime(o.createdAt), o.user?.name || 'Deleted user', o.user?.email || '', o.address.fullName,
    o.address.phone, o.address.addressLine, o.address.city, o.address.state, o.address.pincode,
    o.items.map((i) => `${i.name} (${i.size}) x${i.qty}`).join('; '), o.items.reduce((n, i) => n + i.qty, 0),
    o.amounts.mrp, o.amounts.discount, o.amounts.shipping, o.amounts.total, o.status, o.paymentMethod, o.paymentStatus || 'Pending',
  ]);
  sendCsv(res, `stylehub-orders-${today()}.csv`, header, rows);
});

router.patch('/orders/:id/status', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound('Order not found');
  const { status } = req.body || {};
  if (!ORDER_STATUSES.includes(status)) throw badRequest('Invalid status');

  const order = await Order.findById(req.params.id);
  if (!order) throw notFound('Order not found');
  if (!NEXT_STATUS[order.status].includes(status)) {
    throw badRequest(`Can't change an order from ${order.status} to ${status}`);
  }

  const set = { status };
  // Cash on Delivery is collected on delivery
  if (status === 'Delivered' && order.paymentStatus === 'Pending') Object.assign(set, { paymentStatus: 'Paid', paidAt: new Date() });

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: order.status },
    { $set: set, $push: { statusHistory: { status } } },
    { new: true }
  ).populate('user', 'name email');
  if (!updated) throw badRequest('The order was just updated by someone else. Please refresh.');
  if (status === 'Cancelled') await releaseStock(updated.items);
  res.json({ order: updated });
});

/**
 * Payment status changes the admin may make:
 *   Pending → Paid      (not for cancelled orders)
 *   Paid → Pending      (correcting a mistake; not once delivered)
 *   Paid → Refunded     (final)
 */
export function canChangePayment(order, next) {
  const from = order.paymentStatus || 'Pending';
  if (from === next) return 'Payment is already ' + next;
  if (from === 'Refunded') return 'Refunded orders cannot be changed';
  if (next === 'Paid') return order.status === 'Cancelled' ? 'A cancelled order cannot be marked Paid' : '';
  if (next === 'Pending') return order.status === 'Delivered' ? 'A delivered order has already been paid' : from === 'Paid' ? '' : 'Invalid change';
  if (next === 'Refunded') return from === 'Paid' ? '' : 'Only paid orders can be refunded';
  return 'Invalid payment status';
}

router.patch('/orders/:id/payment', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound('Order not found');
  const { paymentStatus } = req.body || {};
  if (!PAYMENT_STATUSES.includes(paymentStatus)) throw badRequest('Invalid payment status');

  const order = await Order.findById(req.params.id);
  if (!order) throw notFound('Order not found');
  const problem = canChangePayment(order, paymentStatus);
  if (problem) throw badRequest(problem);

  const set = { paymentStatus };
  if (paymentStatus === 'Paid') set.paidAt = new Date();
  if (paymentStatus === 'Refunded') set.refundedAt = new Date();
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, paymentStatus: order.paymentStatus },
    { $set: set },
    { new: true }
  ).populate('user', 'name email');
  if (!updated) throw badRequest('The order was just updated by someone else. Please refresh.');
  res.json({ order: updated });
});

/* ---------------- Users / customers ---------------- */
const publicUser = (u) => ({
  id: String(u._id), name: u.name, email: u.email, role: u.role,
  isBlocked: Boolean(u.isBlocked), blockedAt: u.blockedAt, createdAt: u.createdAt,
});

/** Orders, money spent (Paid only) and COD pending per user. */
async function orderTotals(userIds) {
  const rows = await Order.aggregate([
    { $match: { user: { $in: userIds } } },
    {
      $group: {
        _id: '$user',
        orders: { $sum: 1 },
        spent: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, '$amounts.total', 0] } },
        codPending: { $sum: { $cond: [{ $and: [{ $eq: ['$paymentStatus', 'Pending'] }, { $ne: ['$status', 'Cancelled'] }] }, '$amounts.total', 0] } },
        lastOrderAt: { $max: '$createdAt' },
      },
    },
  ]);
  return new Map(rows.map((r) => [String(r._id), r]));
}

router.get('/users', async (req, res) => {
  const filter = {};
  const q = String(req.query.q || '').trim().slice(0, 80);
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  if (req.query.role === 'admin' || req.query.role === 'user') filter.role = req.query.role;
  if (req.query.status === 'blocked') filter.isBlocked = true;
  if (req.query.status === 'active') filter.isBlocked = { $ne: true };
  const limit = Math.min(Math.max(toInt(req.query.limit, 20), 1), 100);
  const page = Math.max(toInt(req.query.page, 1), 1);

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  const totals = await orderTotals(users.map((u) => u._id));
  res.json({
    users: users.map((u) => {
      const t = totals.get(String(u._id));
      return { ...publicUser(u), orders: t?.orders || 0, spent: t?.spent || 0 };
    }),
    total,
    page,
    pages: Math.max(Math.ceil(total / limit), 1),
  });
});

router.get('/users/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound('User not found');
  const user = await User.findById(req.params.id).lean();
  if (!user) throw notFound('User not found');
  const [orders, totals] = await Promise.all([
    Order.find({ user: user._id }).sort({ createdAt: -1 }).lean(),
    orderTotals([user._id]),
  ]);
  const t = totals.get(String(user._id));
  res.json({
    user: publicUser(user),
    stats: { orders: t?.orders || 0, spent: t?.spent || 0, codPending: t?.codPending || 0, lastOrderAt: t?.lastOrderAt || null },
    orders,
  });
});

const activeAdminCount = () => User.countDocuments({ role: 'admin', isBlocked: { $ne: true } });

/** Change a user's role and/or block them. The last active admin can never be demoted or blocked. */
router.patch('/users/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound('User not found');
  const { role, isBlocked } = req.body || {};
  if (role !== undefined && !['user', 'admin'].includes(role)) throw badRequest('Role must be user or admin');
  if (isBlocked !== undefined && typeof isBlocked !== 'boolean') throw badRequest('isBlocked must be true or false');
  if (role === undefined && isBlocked === undefined) throw badRequest('Nothing to change');

  const user = await User.findById(req.params.id);
  if (!user) throw notFound('User not found');
  const isSelf = String(user._id) === String(req.user._id);
  if (isSelf && isBlocked === true) throw badRequest("You can't block your own account");

  const wasActiveAdmin = user.role === 'admin' && !user.isBlocked;
  const willBeActiveAdmin = (role ?? user.role) === 'admin' && !(isBlocked ?? user.isBlocked);
  if (wasActiveAdmin && !willBeActiveAdmin && (await activeAdminCount()) <= 1) {
    throw badRequest(role === 'user' ? "You can't remove the last admin" : "You can't block the last admin");
  }

  const before = { role: user.role, isBlocked: user.isBlocked, blockedAt: user.blockedAt };
  if (role !== undefined) user.role = role;
  if (isBlocked !== undefined && isBlocked !== user.isBlocked) {
    user.isBlocked = isBlocked;
    user.blockedAt = isBlocked ? new Date() : undefined;
  }
  await user.save();

  // Two admins demoting each other at the same moment could both pass the check above;
  // re-check after saving and undo if that left the store without an admin.
  if (wasActiveAdmin && !willBeActiveAdmin && (await activeAdminCount()) === 0) {
    Object.assign(user, before);
    await user.save();
    throw badRequest("You can't remove the last admin");
  }
  res.json({ user: publicUser(user) });
});

export default router;
