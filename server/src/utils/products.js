import { categoryNames } from '../models/Category.js';
import { escapeRegex, toInt, toList } from './http.js';

// 'accessories' is resolved from the Category collection (categories flagged showInAccessories)
export const SECTIONS = {
  men: { gender: 'Men' },
  women: { gender: 'Women' },
  new: { isNewArrival: true },
  sale: { isOnSale: true },
  featured: { isFeatured: true },
};

const SORTS = {
  recommended: { isFeatured: -1, rating: -1, _id: 1 },
  new: { createdAt: -1, _id: 1 },
  price_asc: { price: 1, _id: 1 },
  price_desc: { price: -1, _id: 1 },
  discount: { discountPercent: -1, _id: 1 },
  rating: { rating: -1, _id: 1 },
};

/** Section + search text: the "context" a page is browsing. Facets are built from this. */
export async function buildBaseQuery({ section, q }) {
  const query = { isActive: true };
  if (section === 'accessories') query.category = { $in: await categoryNames({ showInAccessories: true }) };
  else if (section && SECTIONS[section]) Object.assign(query, SECTIONS[section]);

  const terms = String(q || '').trim().slice(0, 80).split(/\s+/).filter(Boolean).slice(0, 6);
  if (terms.length) {
    // every word must match the name, brand, category or gender (word-start match, so "men" ≠ "women")
    query.$and = terms.map((t) => {
      const rx = new RegExp(`(^|[^a-z])${escapeRegex(t)}`, 'i');
      return { $or: [{ name: rx }, { brand: rx }, { category: rx }, { gender: rx }] };
    });
  }
  return query;
}

/** Adds the user-chosen filters (sidebar) on top of the base query. */
export function buildFilterQuery(base, params) {
  const query = { ...base };
  const genders = toList(params.gender);
  const categories = toList(params.category);
  const sizes = toList(params.size);

  // $and keeps the section restriction (e.g. Men page, Accessories page) and intersects the choice
  if (genders.length) query.$and = [...(query.$and || []), { gender: { $in: genders } }];
  if (categories.length) query.$and = [...(query.$and || []), { category: { $in: categories } }];
  if (sizes.length) query.sizes = { $elemMatch: { label: { $in: sizes }, stock: { $gt: 0 } } };

  const minPrice = toInt(params.minPrice, null);
  const maxPrice = toInt(params.maxPrice, null);
  if (minPrice != null || maxPrice != null) {
    query.price = {};
    if (minPrice != null) query.price.$gte = minPrice;
    if (maxPrice != null) query.price.$lte = maxPrice;
  }

  const discount = toInt(params.discount, 0);
  if (discount > 0) query.discountPercent = { $gte: discount };

  const rating = Number(params.rating);
  if (rating > 0) query.rating = { $gte: rating };

  return query;
}

export function getSort(key) {
  return SORTS[key] || SORTS.recommended;
}

export function serializeProduct(p) {
  const sizes = (p.sizes || []).map((s) => ({ label: s.label, stock: s.stock }));
  return {
    id: String(p._id),
    name: p.name,
    slug: p.slug,
    brand: p.brand || '',
    description: p.description,
    gender: p.gender,
    category: p.category,
    images: p.images,
    price: p.price,
    oldPrice: p.oldPrice,
    discountPercent: p.discountPercent,
    badge: p.badge,
    rating: p.rating,
    sizes,
    totalStock: sizes.reduce((n, s) => n + s.stock, 0),
    isFeatured: p.isFeatured,
    isNewArrival: p.isNewArrival,
    isOnSale: p.isOnSale,
    isActive: p.isActive,
    createdAt: p.createdAt,
  };
}
