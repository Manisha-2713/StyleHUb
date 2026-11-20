import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { ensureAdmin, migrateOrders, seedCatalog, seedCategories } from './seed/seed.js';

async function start() {
  const inMemory = await connectDB();
  await seedCategories(); // products are validated against categories, so these come first
  const seeded = await seedCatalog();
  const adminCreated = await ensureAdmin();
  const migrated = await migrateOrders();

  if (inMemory) console.log('⚠  MONGO_URI is empty: using a built-in in-memory database (data resets on restart).');
  if (seeded) console.log(`✓ Added ${seeded} products to the database`);
  if (adminCreated) console.log(`✓ Admin account created: ${env.adminEmail}`);
  if (migrated) console.log(`✓ Added a payment status to ${migrated} older orders`);

  const server = createApp().listen(env.port, () => {
    console.log(`✓ styleHUb API running on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    server.close();
    await disconnectDB();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
