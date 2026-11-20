import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { api, setupDB, teardownDB } from './helpers.js';
import { catalog, productSeed } from '../src/seed/products.data.js';
import { seedCatalog } from '../src/seed/seed.js';
import Product from '../src/models/Product.js';
import { DEFAULT_ACCESSORY_CATEGORIES as ACCESSORY_CATEGORIES } from '../src/models/Category.js';

const count = (fn) => productSeed.filter(fn).length;
const photosPending = productSeed.length < catalog.length || productSeed.some((p) => p.images.length < 2);
const waitingForPhotos = photosPending && 'waiting for Unsplash photos — run npm run images';

before(setupDB);
after(teardownDB);

const list = (qs = '') => api().get(`/api/products${qs}`);

describe('products', () => {
  it('every catalog product has 2–3 verified Unsplash photos, a brand and valid prices', { todo: waitingForPhotos }, () => {
    for (const p of productSeed) {
      assert.ok(p.images.length >= 2 && p.images.length <= 3, `${p.name} has ${p.images.length} images`);
      assert.ok(p.images.every((u) => u.startsWith('https://images.unsplash.com/')), `${p.name} uses only Unsplash`);
      assert.ok(p.brand, `${p.name} has a brand`);
      assert.ok(p.oldPrice >= p.price && p.price > 0);
    }
    assert.equal(productSeed.length, catalog.length, 'no catalog product is missing photos');
    const allImages = productSeed.flatMap((p) => p.images);
    // the original catalog reused one watch photo; everything else is unique
    assert.ok(new Set(allImages).size >= allImages.length - 1, 'photos are not reused between products');
  });

  it('has 25+ products in every shop category', { todo: waitingForPhotos }, () => {
    const buckets = {
      Men: count((p) => p.gender === 'Men'),
      Women: count((p) => p.gender === 'Women'),
      Kids: count((p) => p.gender === 'Kids'),
      Footwear: count((p) => p.category === 'Footwear'),
      Accessories: count((p) => ACCESSORY_CATEGORIES.includes(p.category)),
      'Winter Wear': count((p) => p.category === 'Winter Wear'),
      'Ethnic Wear': count((p) => p.category === 'Ethnic Wear'),
    };
    for (const [name, n] of Object.entries(buckets)) assert.ok(n >= 25, `${name} has ${n}`);
  });

  it('seeds the whole catalog with sizes and a computed discount', async () => {
    const res = await list('?limit=60');
    assert.equal(res.status, 200);
    assert.equal(res.body.total, productSeed.length);
    for (const p of res.body.products) {
      assert.ok(p.sizes.length > 0, `${p.name} has sizes`);
      assert.ok(p.slug);
      assert.equal(p.discountPercent, Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100));
    }
    const names = res.body.products.map((p) => p.name);
    assert.equal(new Set(names).size, names.length, 'no duplicate products');
  });

  it('section pages return the same products as the old site pages', async () => {
    const men = await list('?section=men&limit=60');
    assert.equal(men.body.total, count((p) => p.gender === 'Men'));
    assert.ok(men.body.products.every((p) => p.gender === 'Men'));

    const featured = await list('?section=featured');
    assert.deepEqual(featured.body.products.map((p) => p.name).sort(), [
      'Casual Sneakers', 'Classic Analog Watch', "Men's Oversized Hoodie", 'Travel Backpack', 'UV Protection Sunglasses', "Women's Floral Dress",
    ]);
    assert.equal((await list('?section=new')).body.total, count((p) => p.isNewArrival));
    assert.equal((await list('?section=sale')).body.total, count((p) => p.isOnSale));
    assert.equal((await list('?section=accessories')).body.total, count((p) => ACCESSORY_CATEGORIES.includes(p.category)));
    assert.equal((await list('?gender=Kids')).body.total, count((p) => p.gender === 'Kids'));
  });

  it('searches by word start, so "men" does not match women products', async () => {
    const res = await list('?q=men&limit=60');
    assert.ok(res.body.total > 0);
    assert.ok(res.body.products.every((p) => p.gender === 'Men' || /\bmen/i.test(p.name)));

    const hoodie = await list('?q=hood');
    assert.equal(hoodie.body.products[0].name, "Men's Oversized Hoodie");

    const multi = await list('?q=leather%20bag');
    assert.deepEqual(multi.body.products.map((p) => p.name).sort(), [
      ...productSeed.filter((p) => /leather/i.test(p.name) && /bag/i.test(p.name + p.category)).map((p) => p.name)].sort());

    const brand = await list('?q=tiny%20tribe&limit=60');
    assert.equal(brand.body.total, count((p) => p.brand === 'Tiny Tribe'), 'search matches brand');

    const none = await list('?q=zzzz');
    assert.equal(none.body.total, 0);

    const regexy = await list('?q=' + encodeURIComponent('.*('));
    assert.equal(regexy.status, 200); // special chars are escaped
  });

  it('filters by category, size, price, discount and rating', async () => {
    const shoes = await list('?category=Footwear&limit=60');
    assert.ok(shoes.body.products.every((p) => p.category === 'Footwear'));
    assert.equal(shoes.body.total, count((p) => p.category === 'Footwear'));

    const kidsWinter = await list('?gender=Kids&category=Winter%20Wear');
    assert.equal(kidsWinter.body.total, count((p) => p.gender === 'Kids' && p.category === 'Winter Wear'));
    const kidsSize = await list('?gender=Kids&size=4-5Y&limit=60');
    assert.equal(kidsSize.body.total, count((p) => p.gender === 'Kids' && p.sizes.some((s) => s.label === '4-5Y')));
    assert.ok(kidsSize.body.products.every((p) => p.gender === 'Kids'));

    const sizeM = await list('?size=M&limit=60');
    assert.ok(sizeM.body.products.every((p) => p.sizes.some((s) => s.label === 'M' && s.stock > 0)));

    const price = await list('?minPrice=1000&maxPrice=2000&limit=60');
    assert.ok(price.body.products.every((p) => p.price >= 1000 && p.price <= 2000));

    const disc = await list('?discount=40&limit=60');
    assert.ok(disc.body.total > 0);
    assert.ok(disc.body.products.every((p) => p.discountPercent >= 40));

    const rated = await list('?rating=4.7&limit=60');
    assert.ok(rated.body.products.every((p) => p.rating >= 4.7));

    // a filter can't escape the page's section
    const menWomen = await list('?section=men&gender=Women');
    assert.equal(menWomen.body.total, 0);
    // accessories page + category filter stays inside accessories
    const accTop = await list('?section=accessories&category=Topwear');
    assert.equal(accTop.body.total, 0);
  });

  it('sorts and paginates', async () => {
    const asc = await list('?sort=price_asc&limit=60');
    const prices = asc.body.products.map((p) => p.price);
    assert.deepEqual(prices, [...prices].sort((a, b) => a - b));

    const desc = await list('?sort=discount&limit=60');
    const d = desc.body.products.map((p) => p.discountPercent);
    assert.deepEqual(d, [...d].sort((a, b) => b - a));

    const pages = Math.ceil(productSeed.length / 10);
    const p1 = await list('?limit=10&page=1&sort=price_asc');
    const last = await list(`?limit=10&page=${pages}&sort=price_asc`);
    assert.equal(p1.body.pages, pages);
    assert.equal(last.body.products.length, productSeed.length - (pages - 1) * 10);
    // pages don't overlap
    const p2 = await list('?limit=10&page=2&sort=price_asc');
    const ids = new Set([...p1.body.products, ...p2.body.products].map((p) => p.id));
    assert.equal(ids.size, 20);
  });

  it('re-seeding adds nothing and never brings back a deleted product', async () => {
    assert.equal(await seedCatalog(), 0);
    const before = await Product.countDocuments();
    await Product.deleteOne({ slug: 'leather-wallet' });
    assert.equal(await seedCatalog(), 0);
    assert.equal(await Product.countDocuments(), before - 1);
    assert.equal((await api().get('/api/products/leather-wallet')).status, 404);
  });

  it('returns facets for the filter sidebar', async () => {
    const res = await list('?section=women&size=M');
    const { facets } = res.body;
    assert.deepEqual(facets.genders.map((g) => g.value), ['Women']);
    assert.ok(facets.categories.length > 3);
    assert.ok(facets.sizes.includes('XS') && facets.sizes.includes('UK 5'));
    assert.ok(facets.sizes.indexOf('XS') < facets.sizes.indexOf('XL'));
    assert.ok(facets.price.min > 0 && facets.price.max >= facets.price.min);
  });

  it('gets one product by slug with similar items', async () => {
    const res = await api().get('/api/products/mens-oversized-hoodie');
    assert.equal(res.status, 200);
    assert.equal(res.body.product.name, "Men's Oversized Hoodie");
    assert.ok(res.body.similar.every((p) => p.category === 'Topwear' && p.slug !== 'mens-oversized-hoodie'));
    assert.equal((await api().get('/api/products/does-not-exist')).status, 404);
  });
});
