import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Order from '../models/Order.js';
import Category, { DEFAULT_CATEGORIES } from '../models/Category.js';
import { productSeed } from './products.data.js';
import { env } from '../config/env.js';

// Remembers which catalog slugs were ever seeded, so a restart never re-adds
// a product an admin deleted, and new catalog products still get added.
const SeedState = mongoose.models.SeedState || mongoose.model(
  'SeedState',
  new mongoose.Schema({ _id: String, slugs: [String] }, { versionKey: false }),
  'seedstate'
);

/**
 * Creates the default categories on first start, and a category for any name products
 * already use (so older databases keep working). Never touches existing categories.
 */
export async function seedCategories() {
  let created = 0;
  if ((await Category.estimatedDocumentCount()) === 0) {
    await Category.create(DEFAULT_CATEGORIES);
    created += DEFAULT_CATEGORIES.length;
  }
  const used = await Product.distinct('category');
  const known = new Set((await Category.find().select('name').lean()).map((c) => c.name));
  for (const name of used.filter((n) => n && !known.has(n))) {
    await Category.create({ name, sortOrder: 1000 });
    created += 1;
  }
  return created;
}

/**
 * Adds catalog products that have never been seeded before. Safe to run on every start:
 * existing products (and admin edits to them) are never touched, and nothing is duplicated.
 */
export async function seedCatalog() {
  const [state, existing] = await Promise.all([
    SeedState.findById('catalog').lean(),
    Product.find().select('slug').lean(),
  ]);
  const existingSlugs = new Set(existing.map((p) => p.slug));
  // Databases seeded by the older version have no state yet: their products count as seeded.
  const seeded = new Set(state ? state.slugs : existingSlugs);

  const toAdd = productSeed.filter((p) => !seeded.has(p.slug) && !existingSlugs.has(p.slug));
  // create() (not insertMany) so the slug/discount hooks run
  if (toAdd.length) await Product.create(toAdd);

  await SeedState.updateOne(
    { _id: 'catalog' },
    { $addToSet: { slugs: { $each: [...existingSlugs, ...productSeed.map((p) => p.slug)] } } },
    { upsert: true }
  );
  return toAdd.length;
}

/**
 * Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD, but only when the store has no
 * active admin at all. (Before, it re-created ADMIN_EMAIL on every start, which would add a
 * second admin with the default password after the real admin changed their email.)
 */
export async function ensureAdmin() {
  if (await User.exists({ role: 'admin', isBlocked: { $ne: true } })) return false;
  const existing = await User.findOne({ email: env.adminEmail });
  if (existing) {
    existing.role = 'admin';
    existing.isBlocked = false;
    await existing.save();
    return true;
  }
  await User.create({ name: 'Admin', email: env.adminEmail, password: env.adminPassword, role: 'admin' });
  return true;
}

/** Wipes products and re-inserts the catalog (used by `npm run seed`). */
export async function reseedProducts() {
  await Product.deleteMany({});
  await Product.create(productSeed);
  await SeedState.updateOne({ _id: 'catalog' }, { $set: { slugs: productSeed.map((p) => p.slug) } }, { upsert: true });
  return productSeed.length;
}

// CLI: `npm run seed` (needs MONGO_URI — an in-memory DB would vanish immediately)
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { connectDB, disconnectDB } = await import('../config/db.js');
  if (!env.mongoUri) {
    console.log('MONGO_URI is empty: the built-in database seeds itself automatically when the server starts.');
    process.exit(0);
  }
  try {
    await connectDB();
    await seedCategories();
    const n = await reseedProducts();
    const created = await ensureAdmin();
    console.log(`Seeded ${n} products.${created ? ` Admin created: ${env.adminEmail}` : ''}`);
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

/** Gives orders created before payment tracking a paymentStatus (Delivered → Paid, others → Pending). */
export async function migrateOrders() {
  const paid = await Order.updateMany(
    { paymentStatus: { $exists: false }, status: 'Delivered' },
    [{ $set: { paymentStatus: 'Paid', paidAt: '$updatedAt' } }]
  );
  const pending = await Order.updateMany({ paymentStatus: { $exists: false } }, { $set: { paymentStatus: 'Pending' } });
  return paid.modifiedCount + pending.modifiedCount;
}
