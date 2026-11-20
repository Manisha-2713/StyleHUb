import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { api, loginAdmin, registerUser, setupDB, teardownDB, validAddress } from './helpers.js';
import User from '../src/models/User.js';
import { ensureAdmin } from '../src/seed/seed.js';

before(setupDB);
after(teardownDB);

const patchUser = (auth, id, body) => api().patch(`/api/admin/users/${id}`).set(auth).send(body);
const login = (email, password = 'secret123') => api().post('/api/auth/login').send({ email, password });
const adminId = async () => String((await User.findOne({ email: 'admin@stylehub.com' }))._id);

describe('customer management', () => {
  it('lists users with pagination and filters', async () => {
    const admin = await loginAdmin();
    for (let i = 0; i < 5; i += 1) await registerUser({ name: `Paged Shopper ${i}` });

    const p1 = await api().get('/api/admin/users?limit=2&page=1').set(admin);
    const p2 = await api().get('/api/admin/users?limit=2&page=2').set(admin);
    assert.equal(p1.body.users.length, 2);
    assert.ok(p1.body.pages >= 3);
    assert.equal(p1.body.total, await User.countDocuments());
    const ids = new Set([...p1.body.users, ...p2.body.users].map((u) => u.id));
    assert.equal(ids.size, 4, 'pages do not overlap');

    const search = await api().get('/api/admin/users?q=Paged%20Shopper').set(admin);
    assert.equal(search.body.total, 5);
    const admins = await api().get('/api/admin/users?role=admin').set(admin);
    assert.ok(admins.body.users.every((u) => u.role === 'admin'));
  });

  it('shows a customer with all their orders and total spent (Paid only)', async () => {
    const admin = await loginAdmin();
    const c = await registerUser({ name: 'Detail Customer' });
    const tee = (await api().get('/api/products/graphic-t-shirt')).body.product;
    for (const size of ['S', 'M']) {
      await api().post('/api/cart').set(c.auth).send({ productId: tee.id, size });
      await api().post('/api/orders').set(c.auth).send({ address: validAddress }).expect(201);
    }
    const orders = (await api().get('/api/orders/mine').set(c.auth)).body.orders;
    await api().patch(`/api/admin/orders/${orders[0]._id}/status`).set(admin).send({ status: 'Shipped' });
    await api().patch(`/api/admin/orders/${orders[0]._id}/status`).set(admin).send({ status: 'Delivered' });

    const res = await api().get(`/api/admin/users/${c.user.id}`).set(admin);
    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, c.user.email);
    assert.equal(res.body.user.password, undefined);
    assert.equal(res.body.orders.length, 2);
    assert.equal(res.body.stats.orders, 2);
    assert.equal(res.body.stats.spent, orders[0].amounts.total, 'only the delivered (paid) order counts');
    assert.equal(res.body.stats.codPending, orders[1].amounts.total);

    assert.equal((await api().get('/api/admin/users/000000000000000000000000').set(admin)).status, 404);
    assert.equal((await api().get(`/api/admin/users/${c.user.id}`).set(c.auth)).status, 403);
  });

  it('blocks a user: they are logged out at once and cannot log in until unblocked', async () => {
    const admin = await loginAdmin();
    const c = await registerUser();
    assert.equal((await api().get('/api/cart').set(c.auth)).status, 200);

    const blocked = await patchUser(admin, c.user.id, { isBlocked: true });
    assert.equal(blocked.body.user.isBlocked, true);
    assert.ok(blocked.body.user.blockedAt);

    const existing = await api().get('/api/cart').set(c.auth);
    assert.equal(existing.status, 401, 'old token stops working');
    assert.match(existing.body.message, /blocked/);
    const relogin = await login(c.user.email);
    assert.equal(relogin.status, 403);
    assert.match(relogin.body.message, /blocked/);
    assert.equal((await login(c.user.email, 'wrong-pass')).status, 401, 'wrong password does not reveal the block');

    await patchUser(admin, c.user.id, { isBlocked: false }).expect(200);
    assert.equal((await login(c.user.email)).status, 200);
  });

  it('changes roles, and never removes or blocks the last admin', async () => {
    const admin = await loginAdmin();
    const me = await adminId();

    assert.equal((await patchUser(admin, me, { role: 'user' })).status, 400, 'cannot demote the only admin');
    assert.equal((await patchUser(admin, me, { isBlocked: true })).status, 400, 'cannot block yourself');

    const second = await registerUser({ name: 'Second Admin' });
    const promoted = await patchUser(admin, second.user.id, { role: 'admin' });
    assert.equal(promoted.body.user.role, 'admin');
    assert.equal((await api().get('/api/admin/stats').set(second.auth)).status, 200, 'new admin can use admin routes');

    // blocking the other admin is fine while one active admin remains
    await patchUser(admin, second.user.id, { isBlocked: true }).expect(200);
    assert.equal((await patchUser(admin, me, { role: 'user' })).status, 400, 'blocked admins do not count');
    await patchUser(admin, second.user.id, { isBlocked: false }).expect(200);

    // with two active admins the first may step down
    const secondLogin = (await login(second.user.email)).body.token;
    const secondAuth = { Authorization: `Bearer ${secondLogin}` };
    const stepDown = await patchUser(admin, me, { role: 'user' });
    assert.equal(stepDown.body.user.role, 'user');
    assert.equal((await api().get('/api/admin/stats').set(admin)).status, 403, 'demoted admin loses access at once');

    // and the remaining admin is now the last one
    assert.equal((await patchUser(secondAuth, second.user.id, { role: 'user' })).status, 400);
    await patchUser(secondAuth, me, { role: 'admin' }).expect(200); // restore for other tests

    assert.equal((await patchUser(secondAuth, me, { role: 'owner' })).status, 400);
    assert.equal((await patchUser(secondAuth, me, {})).status, 400);
  });
});

describe('admin profile', () => {
  it('changes email only with the current password', async () => {
    const c = await registerUser();
    const taken = await registerUser();
    const put = (body) => api().put('/api/auth/me').set(c.auth).send(body);

    assert.equal((await put({ email: 'new@stylehub.com' })).status, 400, 'password required');
    assert.equal((await put({ email: 'new@stylehub.com', currentPassword: 'nope' })).status, 400);
    assert.equal((await put({ email: 'not-an-email', currentPassword: 'secret123' })).status, 400);
    assert.equal((await put({ email: taken.user.email, currentPassword: 'secret123' })).status, 409);

    const ok = await put({ email: 'New.Address@StyleHub.com', currentPassword: 'secret123' });
    assert.equal(ok.body.user.email, 'new.address@stylehub.com');
    assert.equal((await login('new.address@stylehub.com')).status, 200);
    assert.equal((await login(c.user.email)).status, 401);
  });

  it('start-up does not create a second admin after the admin changes email', async () => {
    const admin = await loginAdmin();
    const adminsBefore = await User.countDocuments({ role: 'admin' });
    await api().put('/api/auth/me').set(admin).send({ email: 'owner@stylehub.com', currentPassword: 'Admin@123' }).expect(200);
    assert.equal(await ensureAdmin(), false);
    assert.equal(await User.countDocuments({ role: 'admin' }), adminsBefore, 'no extra admin created');
    assert.equal(await User.exists({ email: 'admin@stylehub.com' }), null, 'old email not re-created with the default password');
    // put it back so other tests can log in
    const owner = (await login('owner@stylehub.com', 'Admin@123')).body.token;
    await api().put('/api/auth/me').set({ Authorization: `Bearer ${owner}` }).send({ email: 'admin@stylehub.com', currentPassword: 'Admin@123' }).expect(200);
  });

  it('start-up creates the first admin when none exists', async () => {
    await User.updateMany({ role: 'admin' }, { $set: { role: 'user' } });
    assert.equal(await ensureAdmin(), true);
    assert.equal(await User.countDocuments({ role: 'admin' }), 1);
  });
});
