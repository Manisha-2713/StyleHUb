import { Router } from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError, badRequest, notFound, toInt } from '../utils/http.js';
import { MAX_QTY, buildCart, pruneCart } from '../utils/cart.js';

const router = Router();
router.use(requireAuth);

async function findSize(productId, size) {
  if (!mongoose.isValidObjectId(productId)) throw badRequest('Invalid product');
  const product = await Product.findOne({ _id: productId, isActive: true }).lean();
  if (!product) throw notFound('Product not found');
  const sizeEntry = product.sizes.find((s) => s.label === size);
  if (!sizeEntry) throw badRequest('Please select a valid size');
  return { product, sizeEntry };
}

async function sendCart(req, res, status = 200) {
  await pruneCart(req.user);
  res.status(status).json(await buildCart(req.user));
}

router.get('/', (req, res) => sendCart(req, res));

// Add an item (or increase its qty if the same product + size is already in the cart)
router.post('/', async (req, res) => {
  const { productId, size } = req.body || {};
  const qty = toInt(req.body?.qty, 1);
  if (qty < 1 || qty > MAX_QTY) throw badRequest(`Quantity must be between 1 and ${MAX_QTY}`);

  const { sizeEntry } = await findSize(productId, size);
  const existing = req.user.cart.find((i) => String(i.product) === String(productId) && i.size === size);
  const newQty = (existing ? existing.qty : 0) + qty;

  if (newQty > MAX_QTY) throw badRequest(`You can add at most ${MAX_QTY} of an item`);
  if (newQty > sizeEntry.stock) {
    throw new HttpError(409, sizeEntry.stock === 0 ? 'This size is out of stock' : `Only ${sizeEntry.stock} left in this size`);
  }

  if (existing) existing.qty = newQty;
  else req.user.cart.push({ product: productId, size, qty });
  await req.user.save();
  await sendCart(req, res, 201);
});

// Change qty and/or size of a line
router.patch('/:itemId', async (req, res) => {
  const item = req.user.cart.id(req.params.itemId);
  if (!item) throw notFound('Cart item not found');

  const qty = req.body?.qty !== undefined ? toInt(req.body.qty, NaN) : item.qty;
  const size = req.body?.size !== undefined ? req.body.size : item.size;
  if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) throw badRequest(`Quantity must be between 1 and ${MAX_QTY}`);

  const { sizeEntry } = await findSize(item.product, size);
  if (qty > sizeEntry.stock) {
    throw new HttpError(409, sizeEntry.stock === 0 ? 'This size is out of stock' : `Only ${sizeEntry.stock} left in this size`);
  }

  // switching to a size that's already in the cart merges the two lines
  const twin = size !== item.size && req.user.cart.find((i) => String(i.product) === String(item.product) && i.size === size);
  if (twin) {
    twin.qty = Math.min(twin.qty + qty, MAX_QTY, sizeEntry.stock);
    item.deleteOne();
  } else {
    item.qty = qty;
    item.size = size;
  }
  await req.user.save();
  await sendCart(req, res);
});

router.delete('/:itemId', async (req, res) => {
  const item = req.user.cart.id(req.params.itemId);
  if (!item) throw notFound('Cart item not found');
  item.deleteOne();
  await req.user.save();
  await sendCart(req, res);
});

router.delete('/', async (req, res) => {
  req.user.cart = [];
  await req.user.save();
  await sendCart(req, res);
});

// Merge a guest (logged-out) cart into the account after login
router.post('/merge', async (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 50) : [];
  const ids = items.map((i) => i?.productId).filter((id) => mongoose.isValidObjectId(id));
  const products = await Product.find({ _id: { $in: ids }, isActive: true }).lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));

  for (const raw of items) {
    const p = byId.get(String(raw?.productId));
    const sizeEntry = p && p.sizes.find((s) => s.label === raw.size);
    const qty = toInt(raw?.qty, 1);
    if (!sizeEntry || sizeEntry.stock === 0 || qty < 1) continue;

    const existing = req.user.cart.find((i) => String(i.product) === String(p._id) && i.size === raw.size);
    const limit = Math.min(MAX_QTY, sizeEntry.stock);
    if (existing) existing.qty = Math.min(existing.qty + qty, limit);
    else req.user.cart.push({ product: p._id, size: raw.size, qty: Math.min(qty, limit) });
  }
  await req.user.save();
  await sendCart(req, res);
});

export default router;
