import { Router } from 'express';
import Category from '../models/Category.js';
import Product from '../models/Product.js';

const router = Router();

/** GET /api/categories — every category in display order, with how many visible products it has. */
router.get('/', async (_req, res) => {
  const [cats, counts] = await Promise.all([
    Category.find().sort({ sortOrder: 1, name: 1 }).lean(),
    Product.aggregate([{ $match: { isActive: true } }, { $group: { _id: '$category', n: { $sum: 1 } } }]),
  ]);
  const byName = new Map(counts.map((c) => [c._id, c.n]));
  res.json({
    categories: cats.map((c) => ({
      id: String(c._id), name: c.name, slug: c.slug, description: c.description,
      showInAccessories: c.showInAccessories, productCount: byName.get(c.name) || 0,
    })),
  });
});

export default router;
