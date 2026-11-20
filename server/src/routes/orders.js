import { Router } from 'express';
import { randomInt } from 'node:crypto';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError, badRequest, isNonEmptyString, notFound } from '../utils/http.js';
import { buildCart } from '../utils/cart.js';
import { releaseStock, reserveStock } from '../utils/stock.js';

const router = Router();
router.use(requireAuth);

function validateAddress(a = {}) {
  const clean = {
    fullName: String(a.fullName || '').trim(),
    phone: String(a.phone || '').replace(/\D/g, ''),
    pincode: String(a.pincode || '').replace(/\D/g, ''),
    addressLine: String(a.addressLine || '').trim(),
    city: String(a.city || '').trim(),
    state: String(a.state || '').trim(),
  };
  if (!isNonEmptyString(clean.fullName, 60)) throw badRequest('Please enter your full name');
  if (!/^[6-9]\d{9}$/.test(clean.phone)) throw badRequest('Enter a valid 10 digit mobile number');
  if (!/^[1-9]\d{5}$/.test(clean.pincode)) throw badRequest('Enter a valid 6 digit pincode');
  if (clean.addressLine.length < 10 || clean.addressLine.length > 300) throw badRequest('Please enter your full address (house no, street, area)');
  if (!isNonEmptyString(clean.city, 60)) throw badRequest('Please enter your city');
  if (!isNonEmptyString(clean.state, 60)) throw badRequest('Please enter your state');
  return clean;
}

const makeOrderNumber = () => `SH${Date.now().toString().slice(-8)}${randomInt(10, 99)}`;

export async function loadOrderFor(user, id) {
  if (!mongoose.isValidObjectId(id)) throw notFound('Order not found');
  const order = await Order.findById(id);
  if (!order) throw notFound('Order not found');
  if (String(order.user) !== String(user._id) && user.role !== 'admin') throw notFound('Order not found');
  return order;
}

// Place a Cash on Delivery order from the server-side cart
router.post('/', async (req, res) => {
  if (req.body?.paymentMethod && req.body.paymentMethod !== 'COD') throw badRequest('Only Cash on Delivery is available');
  const address = validateAddress(req.body?.address);

  const { items, totals } = await buildCart(req.user);
  if (items.length === 0) throw badRequest('Your cart is empty');
  const short = items.find((i) => !i.inStock);
  if (short) {
    throw new HttpError(409, short.stock === 0
      ? `${short.name} (${short.size}) is out of stock. Please remove it from your cart.`
      : `Only ${short.stock} left of ${short.name} (${short.size}). Please update your cart.`);
  }

  await reserveStock(items);

  let order;
  try {
    order = await Order.create({
      orderNumber: makeOrderNumber(),
      user: req.user._id,
      items: items.map((i) => ({
        product: i.productId, name: i.name, slug: i.slug, category: i.category, image: i.image,
        size: i.size, qty: i.qty, price: i.price, oldPrice: i.oldPrice,
      })),
      address,
      paymentMethod: 'COD',
      amounts: { mrp: totals.mrp, subtotal: totals.subtotal, discount: totals.discount, shipping: totals.shipping, total: totals.total },
      status: 'Placed',
      statusHistory: [{ status: 'Placed' }],
    });
  } catch (err) {
    await releaseStock(items);
    throw err;
  }

  req.user.cart = [];
  await req.user.save();
  res.status(201).json({ order });
});

router.get('/mine', async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100).lean();
  res.json({ orders });
});

router.get('/:id', async (req, res) => {
  const order = await loadOrderFor(req.user, req.params.id);
  res.json({ order });
});

// Customers can cancel until the order ships
router.patch('/:id/cancel', async (req, res) => {
  const order = await loadOrderFor(req.user, req.params.id);
  if (String(order.user) !== String(req.user._id)) throw notFound('Order not found');

  // atomic status check so a double click can't release stock twice
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: 'Placed' },
    { $set: { status: 'Cancelled' }, $push: { statusHistory: { status: 'Cancelled' } } },
    { new: true }
  );
  if (!updated) throw badRequest(`This order is already ${order.status.toLowerCase()} and can't be cancelled`);

  await releaseStock(updated.items);
  res.json({ order: updated });
});

export default router;
