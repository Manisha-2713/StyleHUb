import { Router } from 'express';
import Product from '../models/Product.js';
import { categoryNames } from '../models/Category.js';
import { notFound, toInt } from '../utils/http.js';
import { buildBaseQuery, buildFilterQuery, getSort, serializeProduct } from '../utils/products.js';

const router = Router();

const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
function sortSizes(a, b) {
  const ia = SIZE_ORDER.indexOf(a);
  const ib = SIZE_ORDER.indexOf(b);
  if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  const na = Number(a.replace(/\D/g, ''));
  const nb = Number(b.replace(/\D/g, ''));
  if (a.replace(/[\d\s]/g, '') !== b.replace(/[\d\s]/g, '')) return a.localeCompare(b);
  return na - nb;
}

/**
 * GET /api/products
 * ?section=men|women|accessories|new|sale|featured  &q=search text
 * &gender=Men,Women &category=Topwear &size=M,L &minPrice &maxPrice
 * &discount=30 (min %) &rating=4 (min) &sort=recommended|new|price_asc|price_desc|discount|rating
 * &page=1 &limit=24
 */
router.get('/', async (req, res) => {
  const base = await buildBaseQuery(req.query);
  const query = buildFilterQuery(base, req.query);
  const limit = Math.min(Math.max(toInt(req.query.limit, 24), 1), 60);
  const page = Math.max(toInt(req.query.page, 1), 1);

  const [items, total, facetDocs, categoryOrder] = await Promise.all([
    Product.find(query).sort(getSort(req.query.sort)).skip((page - 1) * limit).limit(limit).lean(),
    Product.countDocuments(query),
    // facets come from the base context so the sidebar options don't vanish when you tick one
    Product.find(base).select('gender category sizes price').lean(),
    categoryNames(),
  ]);

  const count = (key) => {
    const map = new Map();
    facetDocs.forEach((d) => map.set(d[key], (map.get(d[key]) || 0) + 1));
    return [...map].map(([value, n]) => ({ value, count: n })).sort((a, b) => b.count - a.count);
  };
  const sizeSet = new Set();
  facetDocs.forEach((d) => d.sizes.forEach((s) => sizeSet.add(s.label)));
  const prices = facetDocs.map((d) => d.price);

  res.json({
    products: items.map(serializeProduct),
    total,
    page,
    pages: Math.max(Math.ceil(total / limit), 1),
    facets: {
      genders: count('gender'),
      // categories from the database, in the admin's sort order, that have products here
      categories: categoryOrder
        .map((name) => ({ value: name, count: facetDocs.filter((d) => d.category === name).length }))
        .filter((c) => c.count > 0),
      sizes: [...sizeSet].sort(sortSizes),
      price: { min: prices.length ? Math.min(...prices) : 0, max: prices.length ? Math.max(...prices) : 0 },
    },
  });
});

router.get('/:slug', async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug, isActive: true }).lean();
  if (!product) throw notFound('Product not found');

  const similar = await Product.find({
    _id: { $ne: product._id },
    isActive: true,
    category: product.category,
  })
    .sort({ rating: -1 })
    .limit(6)
    .lean();

  res.json({ product: serializeProduct(product), similar: similar.map(serializeProduct) });
});

export default router;
