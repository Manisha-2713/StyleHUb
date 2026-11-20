import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { api, loginAdmin, registerUser, setupDB, teardownDB, validAddress } from './helpers.js';
import Order from '../src/models/Order.js';
import { migrateOrders } from '../src/seed/seed.js';

before(setupDB);
after(teardownDB);

const product = async (slug) => (await api().get(`/api/products/${slug}`)).body.product;

/** Places a COD order for a fresh customer and returns { order, auth }. */
async function placeOrder(slug = 'graphic-t-shirt', size = 'M', qty = 1) {
  const customer = await registerUser();
  const p = await product(slug);
  await api().post('/api/cart').set(customer.auth).send({ productId: p.id, size, qty }).expect(201);
  const res = await api().post('/api/orders').set(customer.auth).send({ address: validAddress }).expect(201);
  return { order: res.body.order, ...customer };
}

const setStatus = (admin, id, status) => api().patch(`/api/admin/orders/${id}/status`).set(admin).send({ status });
const setPayment = (admin, id, paymentStatus) => api().patch(`/api/admin/orders/${id}/payment`).set(admin).send({ paymentStatus });

describe('payment status', () => {
  it('new COD orders start as Pending and the customer can see it', async () => {
    const { order, auth } = await placeOrder();
    assert.equal(order.paymentStatus, 'Pending');
    const mine = await api().get(`/api/orders/${order._id}`).set(auth);
    assert.equal(mine.body.order.paymentStatus, 'Pending');
  });

  it('becomes Paid automatically when the order is delivered', async () => {
    const admin = await loginAdmin();
    const { order } = await placeOrder();
    await setStatus(admin, order._id, 'Shipped').expect(200);
    const res = await setStatus(admin, order._id, 'Delivered').expect(200);
    assert.equal(res.body.order.paymentStatus, 'Paid');
    assert.ok(res.body.order.paidAt);
  });

  it('enforces the allowed payment changes', async () => {
    const admin = await loginAdmin();

    const a = (await placeOrder()).order;
    assert.equal((await setPayment(admin, a._id, 'Paid')).body.order.paymentStatus, 'Paid');
    assert.equal((await setPayment(admin, a._id, 'Paid')).status, 400, 'no-op change rejected');
    assert.equal((await setPayment(admin, a._id, 'Pending')).body.order.paymentStatus, 'Pending', 'mistake can be undone');
    await setPayment(admin, a._id, 'Paid').expect(200);
    const refunded = await setPayment(admin, a._id, 'Refunded');
    assert.equal(refunded.body.order.paymentStatus, 'Refunded');
    assert.ok(refunded.body.order.refundedAt);
    assert.equal((await setPayment(admin, a._id, 'Paid')).status, 400, 'refunded is final');

    const b = (await placeOrder()).order;
    assert.equal((await setPayment(admin, b._id, 'Refunded')).status, 400, 'only paid orders can be refunded');
    await setStatus(admin, b._id, 'Cancelled').expect(200);
    assert.equal((await setPayment(admin, b._id, 'Paid')).status, 400, 'cancelled orders cannot be paid');

    const c = (await placeOrder()).order;
    await setStatus(admin, c._id, 'Shipped');
    await setStatus(admin, c._id, 'Delivered');
    assert.equal((await setPayment(admin, c._id, 'Pending')).status, 400, 'delivered orders stay paid');

    assert.equal((await setPayment(admin, c._id, 'Bogus')).status, 400);
    assert.equal((await setPayment(admin, new mongoose.Types.ObjectId(), 'Paid')).status, 404);
  });

  it('only admins can change payment status', async () => {
    const { order, auth } = await placeOrder();
    assert.equal((await setPayment(auth, order._id, 'Paid')).status, 403);
  });

  it('revenue counts only Paid orders; COD pending is shown separately', async () => {
    const admin = await loginAdmin();
    const before = (await api().get('/api/admin/stats').set(admin)).body;

    const paid = (await placeOrder('graphic-t-shirt', 'L', 2)).order; // 599 × 2 = 1198
    await setStatus(admin, paid._id, 'Shipped');
    await setStatus(admin, paid._id, 'Delivered');
    const pending = (await placeOrder('leather-belt', 'Free Size')).order; // 699 + 99 shipping
    const cancelled = (await placeOrder('cotton-formal-shirt', 'M')).order;
    await setStatus(admin, cancelled._id, 'Cancelled');

    const after = (await api().get('/api/admin/stats').set(admin)).body;
    assert.equal(after.revenue - before.revenue, paid.amounts.total);
    assert.equal(after.codPending - before.codPending, pending.amounts.total, 'cancelled orders are not pending money');

    const users = (await api().get('/api/admin/users').set(admin)).body.users;
    assert.ok(users.every((u) => typeof u.spent === 'number'));
  });

  it('gives older orders a payment status on start-up', async () => {
    const { order } = await placeOrder();
    // simulate orders saved before payment tracking existed
    await Order.collection.updateOne({ _id: new mongoose.Types.ObjectId(order._id) }, { $unset: { paymentStatus: '' }, $set: { status: 'Delivered' } });
    const other = (await placeOrder()).order;
    await Order.collection.updateOne({ _id: new mongoose.Types.ObjectId(other._id) }, { $unset: { paymentStatus: '' } });

    assert.ok((await migrateOrders()) >= 2);
    assert.equal((await Order.findById(order._id)).paymentStatus, 'Paid');
    assert.equal((await Order.findById(other._id)).paymentStatus, 'Pending');
    assert.equal(await migrateOrders(), 0, 'running again changes nothing');
  });
});
