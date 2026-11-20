import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { api, loginAdmin, registerUser, setupDB, teardownDB, validAddress } from './helpers.js';
import Order from '../src/models/Order.js';
import { todayIST } from '../src/utils/analytics.js';

before(setupDB);
after(teardownDB);

const analytics = (auth, qs = '') => api().get(`/api/admin/analytics${qs}`).set(auth);

async function order(customer, items) {
  for (const [slug, size, qty = 1] of items) {
    const p = (await api().get(`/api/products/${slug}`)).body.product;
    await api().post('/api/cart').set(customer.auth).send({ productId: p.id, size, qty }).expect(201);
  }
  return (await api().post('/api/orders').set(customer.auth).send({ address: validAddress }).expect(201)).body.order;
}
const setStatus = (admin, id, status) => api().patch(`/api/admin/orders/${id}/status`).set(admin).send({ status }).expect(200);
const moveTo = (id, iso) => Order.collection.updateOne({ _id: new mongoose.Types.ObjectId(id) }, { $set: { createdAt: new Date(iso) } });

describe('sales analytics', () => {
  it('defaults to the last 30 days with every day present', async () => {
    const admin = await loginAdmin();
    const res = await analytics(admin);
    assert.equal(res.status, 200);
    assert.equal(res.body.range.days, 30);
    assert.equal(res.body.range.to, todayIST());
    assert.equal(res.body.salesByDay.length, 30);
    assert.equal(res.body.salesByDay.at(-1).date, todayIST());
    assert.ok(res.body.salesByDay.every((d) => d.orders === 0 && d.sales === 0 && d.revenue === 0));
  });

  it('counts sales by day, with revenue from Paid orders only and cancelled orders excluded', async () => {
    const admin = await loginAdmin();
    const c = await registerUser();
    const delivered = await order(c, [['graphic-t-shirt', 'M', 2]]); // 1198
    await setStatus(admin, delivered._id, 'Shipped');
    await setStatus(admin, delivered._id, 'Delivered');
    const pending = await order(c, [['leather-belt', 'Free Size', 1]]); // 699 + 99 shipping
    const cancelled = await order(c, [['formal-blazer', 'M', 1]]);
    await setStatus(admin, cancelled._id, 'Cancelled');

    const today = todayIST();
    const res = await analytics(admin, `?from=${today}&to=${today}`);
    assert.equal(res.body.salesByDay.length, 1);
    const day = res.body.salesByDay[0];
    assert.equal(day.orders, 2);
    assert.equal(day.sales, delivered.amounts.total + pending.amounts.total);
    assert.equal(day.revenue, delivered.amounts.total, 'only the paid order is revenue');
    assert.equal(res.body.totals.revenue, delivered.amounts.total);
    assert.equal(res.body.totals.units, 3);
    assert.equal(res.body.totals.averageOrderValue, Math.round(day.sales / 2));
  });

  it('buckets orders by Indian date (midnight IST, not UTC)', async () => {
    const admin = await loginAdmin();
    const c = await registerUser();
    const late = await order(c, [['wool-beanie-cap', 'Free Size', 1]]);
    // 19:00 UTC on 10 March = 00:30 IST on 11 March
    await moveTo(late._id, '2026-03-10T19:00:00Z');
    const res = await analytics(admin, '?from=2026-03-10&to=2026-03-11');
    const [mar10, mar11] = res.body.salesByDay;
    assert.equal(mar10.date, '2026-03-10');
    assert.equal(mar10.orders, 0);
    assert.equal(mar11.orders, 1);
  });

  it('lists the top products by units and sales by category', async () => {
    const admin = await loginAdmin();
    const c = await registerUser();
    const o = await order(c, [['casual-sneakers', 'UK 8', 3], ['running-shoes', 'UK 9', 1], ['gold-hoop-earrings', 'Free Size', 2]]);
    await moveTo(o._id, '2026-04-02T06:00:00Z');
    const res = await analytics(admin, '?from=2026-04-01&to=2026-04-30');

    assert.deepEqual(res.body.topProducts.map((p) => [p.name, p.units]), [
      ['Casual Sneakers', 3], ['Gold Hoop Earrings', 2], ['Running Shoes', 1],
    ]);
    assert.equal(res.body.topProducts[0].sales, 1999 * 3);

    const cats = Object.fromEntries(res.body.salesByCategory.map((x) => [x.category, x]));
    assert.equal(cats.Footwear.sales, 1999 * 3 + 2299);
    assert.equal(cats.Jewellery.sales, 499 * 2);
    assert.equal(res.body.salesByCategory[0].category, 'Footwear', 'sorted by sales');
    const shares = res.body.salesByCategory.reduce((n, x) => n + x.share, 0);
    assert.ok(Math.abs(shares - 100) < 0.5);
  });

  it('works for older orders whose items have no stored category', async () => {
    const admin = await loginAdmin();
    const c = await registerUser();
    const o = await order(c, [['pleated-midi-skirt', 'S', 1]]);
    await Order.collection.updateOne({ _id: new mongoose.Types.ObjectId(o._id) }, { $unset: { 'items.$[].category': '' }, $set: { createdAt: new Date('2026-05-05T06:00:00Z') } });
    const res = await analytics(admin, '?from=2026-05-05&to=2026-05-05');
    assert.deepEqual(res.body.salesByCategory.map((x) => x.category), ['Bottomwear']);
  });

  it('only shows top 5 products', async () => {
    const admin = await loginAdmin();
    const c = await registerUser();
    const o = await order(c, [
      ['cotton-formal-shirt', 'M'], ['slim-chino-trousers', '32'], ['leather-wallet', 'Free Size'],
      ['travel-backpack', 'Free Size'], ['formal-blazer', 'S'], ['satin-night-gown', 'M'],
    ]);
    await moveTo(o._id, '2026-06-01T06:00:00Z');
    const res = await analytics(admin, '?from=2026-06-01&to=2026-06-01');
    assert.equal(res.body.topProducts.length, 5);
  });

  it('validates the date range and is admin-only', async () => {
    const admin = await loginAdmin();
    assert.equal((await analytics(admin, '?from=2026-13-40&to=2026-01-01')).status, 400);
    assert.equal((await analytics(admin, '?from=yesterday')).status, 400);
    assert.equal((await analytics(admin, '?from=2026-05-10&to=2026-05-01')).status, 400);
    assert.equal((await analytics(admin, '?from=2024-01-01&to=2026-01-01')).status, 400, 'over a year');
    const c = await registerUser();
    assert.equal((await analytics(c.auth)).status, 403);
  });
});
