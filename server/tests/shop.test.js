import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { api, loginAdmin, registerUser, setupDB, teardownDB, validAddress } from './helpers.js';
import Product from '../src/models/Product.js';
import { productSeed } from '../src/seed/products.data.js';

before(setupDB);
after(teardownDB);

const getProduct = async (slug) => (await api().get(`/api/products/${slug}`)).body.product;
const stockOf = async (slug, size) => (await Product.findOne({ slug }).lean()).sizes.find((s) => s.label === size).stock;

describe('cart', () => {
  it('requires login', async () => {
    assert.equal((await api().get('/api/cart')).status, 401);
  });

  it('adds items per size, merges same size, and computes totals on the server', async () => {
    const { auth } = await registerUser();
    const hoodie = await getProduct('mens-oversized-hoodie');

    await api().post('/api/cart').set(auth).send({ productId: hoodie.id, size: 'M' }).expect(201);
    await api().post('/api/cart').set(auth).send({ productId: hoodie.id, size: 'M', qty: 2 }).expect(201);
    const res = await api().post('/api/cart').set(auth).send({ productId: hoodie.id, size: 'L' }).expect(201);

    assert.equal(res.body.items.length, 2);
    const m = res.body.items.find((i) => i.size === 'M');
    assert.equal(m.qty, 3);
    assert.deepEqual(res.body.totals, {
      count: 4, mrp: 2499 * 4, subtotal: 1499 * 4, discount: 1000 * 4, shipping: 0, total: 1499 * 4,
    });
  });

  it('charges ₹99 shipping below ₹999 and rejects bad input', async () => {
    const { auth } = await registerUser();
    const clips = await getProduct('statement-hair-clips-set');
    const res = await api().post('/api/cart').set(auth).send({ productId: clips.id, size: 'Free Size' });
    assert.equal(res.body.totals.shipping, 99);
    assert.equal(res.body.totals.total, 299 + 99);

    assert.equal((await api().post('/api/cart').set(auth).send({ productId: clips.id, size: 'XL' })).status, 400);
    assert.equal((await api().post('/api/cart').set(auth).send({ productId: 'abc', size: 'M' })).status, 400);
    assert.equal((await api().post('/api/cart').set(auth).send({ productId: clips.id, size: 'Free Size', qty: 11 })).status, 400);
  });

  it('refuses more than the stock', async () => {
    const { auth } = await registerUser();
    const tee = await getProduct('graphic-t-shirt');
    await Product.updateOne({ _id: tee.id, 'sizes.label': 'S' }, { $set: { 'sizes.$.stock': 2 } });
    const res = await api().post('/api/cart').set(auth).send({ productId: tee.id, size: 'S', qty: 3 });
    assert.equal(res.status, 409);
    assert.match(res.body.message, /Only 2 left/);
  });

  it('updates qty, switches size (merging lines), and removes items', async () => {
    const { auth } = await registerUser();
    const jeans = await getProduct('high-waist-denim-jeans');
    await api().post('/api/cart').set(auth).send({ productId: jeans.id, size: '28' });
    let res = await api().post('/api/cart').set(auth).send({ productId: jeans.id, size: '30' });
    const line28 = res.body.items.find((i) => i.size === '28');

    res = await api().patch(`/api/cart/${line28.id}`).set(auth).send({ qty: 2 });
    assert.equal(res.body.items.find((i) => i.size === '28').qty, 2);

    res = await api().patch(`/api/cart/${line28.id}`).set(auth).send({ size: '30' });
    assert.equal(res.body.items.length, 1);
    assert.equal(res.body.items[0].qty, 3);

    res = await api().delete(`/api/cart/${res.body.items[0].id}`).set(auth);
    assert.equal(res.body.items.length, 0);
  });

  it('merges a guest cart after login, skipping invalid items', async () => {
    const { auth } = await registerUser();
    const watch = await getProduct('classic-analog-watch');
    const res = await api().post('/api/cart/merge').set(auth).send({
      items: [
        { productId: watch.id, size: 'Free Size', qty: 2 },
        { productId: watch.id, size: 'Nope', qty: 1 },
        { productId: '000000000000000000000000', size: 'M', qty: 1 },
        { productId: 'garbage', size: 'M', qty: 1 },
      ],
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.items.length, 1);
    assert.equal(res.body.items[0].qty, 2);
  });
});

describe('wishlist', () => {
  it('adds, lists without duplicates, removes and merges', async () => {
    const { auth } = await registerUser();
    const a = await getProduct('leather-wallet');
    const b = await getProduct('formal-blazer');

    await api().post('/api/wishlist').set(auth).send({ productId: a.id }).expect(201);
    await api().post('/api/wishlist').set(auth).send({ productId: a.id }).expect(201);
    let res = await api().post('/api/wishlist/merge').set(auth).send({ productIds: [b.id, 'bad'] });
    assert.deepEqual(res.body.products.map((p) => p.slug), ['formal-blazer', 'leather-wallet']);

    res = await api().delete(`/api/wishlist/${a.id}`).set(auth);
    assert.deepEqual(res.body.products.map((p) => p.slug), ['formal-blazer']);
  });
});

describe('orders (Cash on Delivery)', () => {
  it('places an order, reduces stock, empties the cart and lists it in My Orders', async () => {
    const { auth } = await registerUser();
    const dress = await getProduct('womens-floral-dress');
    const before = await stockOf('womens-floral-dress', 'M');
    await api().post('/api/cart').set(auth).send({ productId: dress.id, size: 'M', qty: 2 });

    const bad = await api().post('/api/orders').set(auth).send({ address: { ...validAddress, phone: '12345' } });
    assert.equal(bad.status, 400);

    const res = await api().post('/api/orders').set(auth).send({ address: validAddress });
    assert.equal(res.status, 201);
    const { order } = res.body;
    assert.equal(order.paymentMethod, 'COD');
    assert.equal(order.status, 'Placed');
    assert.match(order.orderNumber, /^SH\d{10}$/);
    assert.equal(order.amounts.total, 1299 * 2);
    assert.equal(order.items[0].size, 'M');

    assert.equal(await stockOf('womens-floral-dress', 'M'), before - 2);
    assert.equal((await api().get('/api/cart').set(auth)).body.items.length, 0);

    const mine = await api().get('/api/orders/mine').set(auth);
    assert.equal(mine.body.orders.length, 1);
    assert.equal((await api().get(`/api/orders/${order._id}`).set(auth)).status, 200);
  });

  it('rejects an empty cart and non-COD payment', async () => {
    const { auth } = await registerUser();
    assert.equal((await api().post('/api/orders').set(auth).send({ address: validAddress })).status, 400);
    assert.equal((await api().post('/api/orders').set(auth).send({ address: validAddress, paymentMethod: 'CARD' })).status, 400);
  });

  it('stops checkout when stock ran out after adding to cart, without touching other stock', async () => {
    const { auth } = await registerUser();
    const belt = await getProduct('leather-belt');
    const coat = await getProduct('winter-wool-coat');
    await api().post('/api/cart').set(auth).send({ productId: belt.id, size: 'Free Size' });
    await api().post('/api/cart').set(auth).send({ productId: coat.id, size: 'S' });
    const beltBefore = await stockOf('leather-belt', 'Free Size');

    await Product.updateOne({ _id: coat.id, 'sizes.label': 'S' }, { $set: { 'sizes.$.stock': 0 } });
    const res = await api().post('/api/orders').set(auth).send({ address: validAddress });
    assert.equal(res.status, 409);
    assert.match(res.body.message, /out of stock/);
    assert.equal(await stockOf('leather-belt', 'Free Size'), beltBefore);
  });

  it("hides other people's orders and lets the owner cancel once, restoring stock", async () => {
    const owner = await registerUser();
    const other = await registerUser();
    const shoes = await getProduct('running-shoes');
    const before = await stockOf('running-shoes', 'UK 9');
    await api().post('/api/cart').set(owner.auth).send({ productId: shoes.id, size: 'UK 9' });
    const { order } = (await api().post('/api/orders').set(owner.auth).send({ address: validAddress })).body;

    assert.equal((await api().get(`/api/orders/${order._id}`).set(other.auth)).status, 404);
    assert.equal((await api().patch(`/api/orders/${order._id}/cancel`).set(other.auth)).status, 404);

    const c1 = await api().patch(`/api/orders/${order._id}/cancel`).set(owner.auth);
    assert.equal(c1.body.order.status, 'Cancelled');
    assert.equal(await stockOf('running-shoes', 'UK 9'), before);
    const c2 = await api().patch(`/api/orders/${order._id}/cancel`).set(owner.auth);
    assert.equal(c2.status, 400);
    assert.equal(await stockOf('running-shoes', 'UK 9'), before);
  });
});

describe('admin', () => {
  it('creates, edits and deletes a product', async () => {
    const admin = await loginAdmin();
    const body = {
      name: 'Kids Denim Dungaree', gender: 'Kids', category: 'Bottomwear',
      images: ['https://images.unsplash.com/photo-1519238263530-99bdd11df2ea'],
      price: 899, oldPrice: 1299, sizes: [{ label: '2-3Y', stock: 5 }, { label: '4-5Y', stock: 0 }],
    };
    const created = await api().post('/api/admin/products').set(admin).send(body);
    assert.equal(created.status, 201);
    assert.equal(created.body.product.slug, 'kids-denim-dungaree');
    assert.equal(created.body.product.discountPercent, 31);

    const dup = await api().post('/api/admin/products').set(admin).send(body);
    assert.equal(dup.body.product.slug, 'kids-denim-dungaree-2');

    const id = created.body.product.id;
    const edited = await api().put(`/api/admin/products/${id}`).set(admin).send({ price: 799 });
    assert.equal(edited.body.product.price, 799);
    assert.equal(edited.body.product.oldPrice, 1299); // MRP kept when only price changes

    assert.equal((await api().put(`/api/admin/products/${id}`).set(admin).send({ price: 2000 })).body.product.oldPrice, 2000);
    assert.equal((await api().post('/api/admin/products').set(admin).send({ ...body, images: ['javascript:alert(1)'] })).status, 400);
    assert.equal((await api().post('/api/admin/products').set(admin).send({ ...body, oldPrice: 100 })).status, 400);
    assert.equal((await api().post('/api/admin/products').set(admin).send({ ...body, sizes: [] })).status, 400);

    const kids = await api().get('/api/products?gender=Kids');
    assert.equal(kids.body.total, productSeed.filter((p) => p.gender === 'Kids').length + 2);

    assert.equal((await api().delete(`/api/admin/products/${id}`).set(admin)).status, 200);
    assert.equal((await api().get('/api/products/kids-denim-dungaree')).status, 404);
  });

  it('moves orders through statuses and shows stats and users', async () => {
    const admin = await loginAdmin();
    const { auth } = await registerUser();
    const bag = await getProduct('travel-backpack');
    const before = await stockOf('travel-backpack', 'Free Size');
    await api().post('/api/cart').set(auth).send({ productId: bag.id, size: 'Free Size' });
    const { order } = (await api().post('/api/orders').set(auth).send({ address: validAddress })).body;

    assert.equal((await api().patch(`/api/admin/orders/${order._id}/status`).set(admin).send({ status: 'Delivered' })).status, 400);
    const shipped = await api().patch(`/api/admin/orders/${order._id}/status`).set(admin).send({ status: 'Shipped' });
    assert.equal(shipped.body.order.status, 'Shipped');

    // customer can't cancel once shipped
    assert.equal((await api().patch(`/api/orders/${order._id}/cancel`).set(auth)).status, 400);

    const cancelled = await api().patch(`/api/admin/orders/${order._id}/status`).set(admin).send({ status: 'Cancelled' });
    assert.equal(cancelled.body.order.status, 'Cancelled');
    assert.equal(await stockOf('travel-backpack', 'Free Size'), before);

    const stats = await api().get('/api/admin/stats').set(admin);
    assert.equal(stats.status, 200);
    assert.ok(stats.body.orders >= 1);
    assert.ok(stats.body.ordersByStatus.Cancelled >= 1);

    const orders = await api().get('/api/admin/orders?status=Cancelled').set(admin);
    assert.ok(orders.body.orders.every((o) => o.status === 'Cancelled'));
    assert.ok(orders.body.orders[0].user.email);

    const users = await api().get('/api/admin/users').set(admin);
    assert.ok(users.body.users.length >= 2);
    assert.ok(users.body.users.every((u) => u.password === undefined));
  });
});
