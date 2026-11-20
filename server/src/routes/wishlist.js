import { Router } from 'express';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { requireAuth } from '../middleware/auth.js';
import { badRequest, notFound } from '../utils/http.js';
import { serializeProduct } from '../utils/products.js';

const router = Router();
router.use(requireAuth);

async function sendWishlist(req, res, status = 200) {
  const products = await Product.find({ _id: { $in: req.user.wishlist }, isActive: true }).lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));
  // keep the order the user added them (newest first)
  const ordered = [...req.user.wishlist].reverse().map((id) => byId.get(String(id))).filter(Boolean);
  res.status(status).json({ products: ordered.map(serializeProduct) });
}

router.get('/', (req, res) => sendWishlist(req, res));

router.post('/', async (req, res) => {
  const { productId } = req.body || {};
  if (!mongoose.isValidObjectId(productId)) throw badRequest('Invalid product');
  if (!(await Product.exists({ _id: productId, isActive: true }))) throw notFound('Product not found');
  if (!req.user.wishlist.some((id) => String(id) === productId)) {
    req.user.wishlist.push(productId);
    await req.user.save();
  }
  await sendWishlist(req, res, 201);
});

router.delete('/:productId', async (req, res) => {
  req.user.wishlist = req.user.wishlist.filter((id) => String(id) !== req.params.productId);
  await req.user.save();
  await sendWishlist(req, res);
});

router.post('/merge', async (req, res) => {
  const ids = (Array.isArray(req.body?.productIds) ? req.body.productIds : [])
    .slice(0, 100)
    .filter((id) => mongoose.isValidObjectId(id));
  const valid = await Product.find({ _id: { $in: ids }, isActive: true }).select('_id').lean();
  const have = new Set(req.user.wishlist.map(String));
  valid.forEach((p) => {
    if (!have.has(String(p._id))) req.user.wishlist.push(p._id);
  });
  await req.user.save();
  await sendWishlist(req, res);
});

export default router;
