import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { api, setupDB, teardownDB } from './helpers.js';
import { productSeed } from '../src/seed/products.data.js';

before(setupDB);
after(teardownDB);

const list = (qs = '') => api().get(`/api/products${qs}`);

describe('products', () => {
  it('seeds all 32 products with sizes and a computed discount', async () => {
    const res = await list('?limit=60');
    assert.equal(res.status, 200);
    assert.equal(res.body.total, productSeed.length);
    assert.equal(productSeed.length, 32);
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
    assert.equal(men.body.total, 13); // 12 from men.js + Leather Wallet
    assert.ok(men.body.products.every((p) => p.gender === 'Men'));

    const featured = await list('?section=featured');
    assert.deepEqual(featured.body.products.map((p) => p.name).sort(), [
      'Casual Sneakers', 'Classic Analog Watch', "Men's Oversized Hoodie", 'Travel Backpack', 'UV Protection Sunglasses', "Women's Floral Dress",
    ]);
    assert.equal((await list('?section=new')).body.total, 8);
    assert.equal((await list('?section=sale')).body.total, 8);
  });

  it('searches by word start, so "men" does not match women products', async () => {
    const res = await list('?q=men&limit=60');
    assert.ok(res.body.total > 0);
    assert.ok(res.body.products.every((p) => p.gender === 'Men' || /\bmen/i.test(p.name)));

    const hoodie = await list('?q=hood');
    assert.equal(hoodie.body.products[0].name, "Men's Oversized Hoodie");

    const multi = await list('?q=leather%20bag');
    assert.deepEqual(multi.body.products.map((p) => p.name).sort(), ['Leather Crossbody Sling Bag', 'Leather Tote Handbag']);

    const none = await list('?q=zzzz');
    assert.equal(none.body.total, 0);

    const regexy = await list('?q=' + encodeURIComponent('.*('));
    assert.equal(regexy.status, 200); // special chars are escaped
  });

  it('filters by category, size, price, discount and rating', async () => {
    const shoes = await list('?category=Footwear&limit=60');
    assert.ok(shoes.body.products.every((p) => p.category === 'Footwear'));
    assert.equal(shoes.body.total, 4);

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

    const p1 = await list('?limit=10&page=1&sort=price_asc');
    const p4 = await list('?limit=10&page=4&sort=price_asc');
    assert.equal(p1.body.pages, 4);
    assert.equal(p4.body.products.length, 2);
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
