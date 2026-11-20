// Must run before the app modules load, so they see the test environment.
import os from 'node:os';
import path from 'node:path';

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = '';
process.env.ADMIN_EMAIL = 'admin@stylehub.com';
process.env.ADMIN_PASSWORD = 'Admin@123';
// uploads go to a throwaway folder, never the real server/uploads
process.env.UPLOAD_DIR = path.join(os.tmpdir(), `stylehub-test-uploads-${process.pid}`);

const { default: request } = await import('supertest');
const { createApp } = await import('../src/app.js');
const { connectDB, disconnectDB } = await import('../src/config/db.js');
const { seedCatalog, seedCategories, ensureAdmin, migrateOrders } = await import('../src/seed/seed.js');

export const app = createApp();
export const api = () => request(app);

export async function setupDB() {
  await connectDB('');
  await seedCategories();
  await seedCatalog();
  await ensureAdmin();
  await migrateOrders();
}

export const teardownDB = disconnectDB;

let n = 0;
export async function registerUser(overrides = {}) {
  n += 1;
  const body = { name: 'Test User', email: `user${n}_${Date.now()}@test.com`, password: 'secret123', ...overrides };
  const res = await api().post('/api/auth/register').send(body);
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${res.body.message}`);
  return { token: res.body.token, user: res.body.user, auth: { Authorization: `Bearer ${res.body.token}` } };
}

export async function loginAdmin() {
  const res = await api().post('/api/auth/login').send({ email: 'admin@stylehub.com', password: 'Admin@123' });
  return { Authorization: `Bearer ${res.body.token}` };
}

export const validAddress = {
  fullName: 'Asha Verma',
  phone: '9876543210',
  pincode: '110001',
  addressLine: '12 MG Road, Connaught Place',
  city: 'New Delhi',
  state: 'Delhi',
};
