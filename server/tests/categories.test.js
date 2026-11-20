import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { api, loginAdmin, registerUser, setupDB, teardownDB } from './helpers.js';
import Category, { DEFAULT_CATEGORIES } from '../src/models/Category.js';
import Product from '../src/models/Product.js';
import { seedCategories } from '../src/seed/seed.js';

before(setupDB);
after(teardownDB);

const productBody = (category, name = `Test Item ${Date.now()}`) => ({
  name, gender: 'Women', category, images: ['https://images.unsplash.com/photo-1583391733956-6c78276477e2'],
  price: 999, oldPrice: 1499, sizes: [{ label: 'Free Size', stock: 3 }],
});

describe('categories', () => {
  it('creates the default categories once, in order', async () => {
    const res = await api().get('/api/categories');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.categories.map((c) => c.name), DEFAULT_CATEGORIES.map((c) => c.name));
    assert.ok(res.body.categories.find((c) => c.name === 'Footwear').productCount > 0);
    assert.equal(await seedCategories(), 0, 'running again adds nothing');
  });

  it('admins add, edit and delete categories; customers cannot', async () => {
    const admin = await loginAdmin();
    const customer = await registerUser();
    assert.equal((await api().post('/api/admin/categories').set(customer.auth).send({ name: 'Sarees' })).status, 403);

    const created = await api().post('/api/admin/categories').set(admin).send({ name: '  Kids   Party  Dresses ', description: 'Festive wear' });
    assert.equal(created.status, 201);
    assert.equal(created.body.category.name, 'Kids Party Dresses', 'spaces tidied, letters kept');
    assert.equal(created.body.category.slug, 'kids-party-dresses');
    assert.ok(created.body.category.sortOrder > 120, 'added at the end');

    assert.equal((await api().post('/api/admin/categories').set(admin).send({ name: 'kids party dresses' })).status, 409, 'case-insensitive duplicate');
    assert.equal((await api().post('/api/admin/categories').set(admin).send({ name: '' })).status, 400);
    assert.equal((await api().post('/api/admin/categories').set(admin).send({ name: 'x'.repeat(41) })).status, 400);

    const id = created.body.category.id;
    const edited = await api().put(`/api/admin/categories/${id}`).set(admin).send({ description: 'Party wear for kids', sortOrder: 5 });
    assert.equal(edited.body.category.description, 'Party wear for kids');
    const list = await api().get('/api/categories');
    assert.equal(list.body.categories[0].name, 'Kids Party Dresses', 'sort order respected');

    assert.equal((await api().put(`/api/admin/categories/${id}`).set(admin).send({ name: 'FOOTWEAR' })).status, 409);
    assert.equal((await api().delete(`/api/admin/categories/${id}`).set(admin)).status, 200);
    assert.equal(await Category.exists({ _id: id }), null);
    assert.equal((await api().delete(`/api/admin/categories/${id}`).set(admin)).status, 404);
  });

  it('products must use a category that exists', async () => {
    const admin = await loginAdmin();
    const bad = await api().post('/api/admin/products').set(admin).send(productBody('Sarees'));
    assert.equal(bad.status, 400);
    assert.match(bad.body.message, /Unknown category/);

    await api().post('/api/admin/categories').set(admin).send({ name: 'Sarees' }).expect(201);
    const ok = await api().post('/api/admin/products').set(admin).send(productBody('Sarees', 'Cotton Saree'));
    assert.equal(ok.status, 201);
    const shop = await api().get('/api/products?category=Sarees');
    assert.equal(shop.body.total, 1);
  });

  it('will not delete a category that still has products', async () => {
    const admin = await loginAdmin();
    const footwear = await Category.findOne({ name: 'Footwear' });
    const res = await api().delete(`/api/admin/categories/${footwear._id}`).set(admin);
    assert.equal(res.status, 409);
    assert.match(res.body.message, /still has \d+ products/);
    assert.ok(await Category.exists({ name: 'Footwear' }));
  });

  it('renaming a category renames it on every product and in the shop filters', async () => {
    const admin = await loginAdmin();
    const before = await Product.countDocuments({ category: 'Eyewear' });
    assert.ok(before > 0);
    const eyewear = await Category.findOne({ name: 'Eyewear' });

    const res = await api().put(`/api/admin/categories/${eyewear._id}`).set(admin).send({ name: 'Sunglasses' });
    assert.equal(res.body.productsRenamed, before);
    assert.equal(await Product.countDocuments({ category: 'Eyewear' }), 0);

    const shop = await api().get('/api/products?category=Sunglasses');
    assert.equal(shop.body.total, before);
    const facets = (await api().get('/api/products?section=accessories')).body.facets.categories.map((c) => c.value);
    assert.ok(facets.includes('Sunglasses') && !facets.includes('Eyewear'));

    // editing an existing product keeps working with the renamed category
    const p = await Product.findOne({ category: 'Sunglasses' });
    assert.equal((await api().put(`/api/admin/products/${p._id}`).set(admin).send({ price: p.price })).status, 200);
  });

  it('the Accessories page follows the "show in Accessories" flag', async () => {
    const admin = await loginAdmin();
    const count = async () => (await api().get('/api/products?section=accessories')).body.total;
    const before = await count();
    const bags = await Category.findOne({ name: 'Bags' });
    const bagCount = await Product.countDocuments({ category: 'Bags', isActive: true });

    await api().put(`/api/admin/categories/${bags._id}`).set(admin).send({ showInAccessories: false }).expect(200);
    assert.equal(await count(), before - bagCount);
    const footwear = await Category.findOne({ name: 'Footwear' });
    await api().put(`/api/admin/categories/${footwear._id}`).set(admin).send({ showInAccessories: true }).expect(200);
    assert.equal(await count(), before - bagCount + (await Product.countDocuments({ category: 'Footwear', isActive: true })));
  });

  it('shop filters list database categories in sort order, only where products exist', async () => {
    const admin = await loginAdmin();
    await api().post('/api/admin/categories').set(admin).send({ name: 'Empty Category' }).expect(201);
    const facets = (await api().get('/api/products')).body.facets.categories.map((c) => c.value);
    assert.ok(!facets.includes('Empty Category'));
    const order = (await api().get('/api/categories')).body.categories.map((c) => c.name);
    assert.deepEqual(facets, order.filter((n) => facets.includes(n)));
  });

  it('creates a category for any name older products use', async () => {
    await Product.collection.updateOne({ slug: 'leather-belt' }, { $set: { category: 'Belts' } });
    assert.equal(await seedCategories(), 1);
    assert.ok(await Category.exists({ name: 'Belts' }));
  });
});
