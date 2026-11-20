import { fileURLToPath } from 'node:url';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { productSeed } from './products.data.js';
import { env } from '../config/env.js';

/** Inserts products only if the collection is empty. */
export async function seedProductsIfEmpty() {
  const count = await Product.countDocuments();
  if (count > 0) return 0;
  // create() (not insertMany) so the slug/discount hooks run
  await Product.create(productSeed);
  return productSeed.length;
}

/** Creates the admin account if it does not exist yet. */
export async function ensureAdmin() {
  const existing = await User.findOne({ email: env.adminEmail });
  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      await existing.save();
    }
    return false;
  }
  await User.create({ name: 'Admin', email: env.adminEmail, password: env.adminPassword, role: 'admin' });
  return true;
}

/** Wipes products and re-inserts the catalog (used by `npm run seed`). */
export async function reseedProducts() {
  await Product.deleteMany({});
  await Product.create(productSeed);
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
