import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { api, loginAdmin, registerUser, setupDB, teardownDB, validAddress } from './helpers.js';
import Product from '../src/models/Product.js';
import { csvCell } from '../src/utils/csv.js';

before(setupDB);
after(teardownDB);

/** Minimal CSV parser for the tests (handles quotes, commas and newlines in cells). */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const s = text.replace(/^﻿/, '');
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"' && s[i + 1] === '"') { cell += '"'; i += 1; } else if (ch === '"') quoted = false; else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; } else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (ch !== '\r') cell += ch;
  }
  return rows;
}

const download = (auth, path) => api().get(path).set(auth).buffer(true).parse((res, cb) => {
  let data = '';
  res.setEncoding('utf8');
  res.on('data', (c) => { data += c; });
  res.on('end', () => cb(null, data));
});

describe('CSV helpers', () => {
  it('quotes commas, quotes and newlines, and neutralises formulas', () => {
    assert.equal(csvCell('plain'), 'plain');
    assert.equal(csvCell('a,b'), '"a,b"');
    assert.equal(csvCell('say "hi"'), '"say ""hi"""');
    assert.equal(csvCell('line\nbreak'), '"line\nbreak"');
    assert.equal(csvCell('=HYPERLINK("http://x")'), '"\'=HYPERLINK(""http://x"")"');
    assert.equal(csvCell('+91 98765'), "'+91 98765");
    assert.equal(csvCell('@cmd'), "'@cmd");
    assert.equal(csvCell(-5), '-5', 'real negative numbers are left alone');
    assert.equal(csvCell(null), '');
  });
});

describe('admin CSV exports', () => {
  it('exports all products with stock by size', async () => {
    const admin = await loginAdmin();
    const res = await download(admin, '/api/admin/export/products.csv');
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /text\/csv/);
    assert.match(res.headers['content-disposition'], /attachment; filename="stylehub-products-\d{4}-\d{2}-\d{2}\.csv"/);
    assert.ok(res.body.startsWith('﻿'), 'BOM so Excel shows ₹ correctly');

    const rows = parseCsv(res.body);
    assert.equal(rows[0][0], 'ID');
    assert.equal(rows.length - 1, await Product.countDocuments());
    const hoodie = rows.find((r) => r[1] === "Men's Oversized Hoodie");
    assert.equal(hoodie[5], 'Topwear');
    assert.match(hoodie[11], /^S: \d+; M: \d+/);
  });

  it('applies the list filters (category, search)', async () => {
    const admin = await loginAdmin();
    const rows = parseCsv((await download(admin, '/api/admin/export/products.csv?category=Footwear')).body);
    assert.ok(rows.length > 1);
    assert.ok(rows.slice(1).every((r) => r[5] === 'Footwear'));
    const list = await api().get('/api/admin/products?category=Footwear&limit=100').set(admin);
    assert.equal(rows.length - 1, list.body.total, 'same filter as the on-screen list');
  });

  it('neutralises formulas typed into product names', async () => {
    const admin = await loginAdmin();
    await api().post('/api/admin/products').set(admin).send({
      name: '=cmd|"/C calc"!A0', gender: 'Men', category: 'Topwear', price: 100, oldPrice: 100,
      images: ['https://images.unsplash.com/photo-1521572163474-6864f9cf17ab'], sizes: [{ label: 'M', stock: 1 }],
    }).expect(201);
    const body = (await download(admin, '/api/admin/export/products.csv')).body;
    const row = parseCsv(body).find((r) => r[1].includes('cmd'));
    assert.ok(row[1].startsWith("'="), 'starts with an apostrophe, so it is shown as text');
  });

  it('exports orders and searches orders by customer name or email', async () => {
    const admin = await loginAdmin();
    const c = await registerUser({ name: 'Ananya Iyer', email: `ananya${Date.now()}@example.com` });
    const p = (await api().get('/api/products/graphic-t-shirt')).body.product;
    await api().post('/api/cart').set(c.auth).send({ productId: p.id, size: 'M', qty: 2 });
    const order = (await api().post('/api/orders').set(c.auth).send({ address: { ...validAddress, fullName: 'Ananya I.' } })).body.order;

    for (const q of ['Ananya Iyer', c.user.email.slice(0, 12), 'ANANYA I.', order.orderNumber]) {
      const res = await api().get(`/api/admin/orders?q=${encodeURIComponent(q)}`).set(admin);
      assert.ok(res.body.orders.some((o) => o._id === order._id), `found by "${q}"`);
    }
    const none = await api().get('/api/admin/orders?q=nobody-by-this-name').set(admin);
    assert.equal(none.body.total, 0);

    const rows = parseCsv((await download(admin, `/api/admin/export/orders.csv?q=${encodeURIComponent('Ananya Iyer')}`)).body);
    assert.equal(rows[0][0], 'Order number');
    assert.equal(rows.length, 2);
    const [row] = rows.slice(1);
    assert.equal(row[0], order.orderNumber);
    assert.equal(row[2], 'Ananya Iyer');
    assert.equal(row[3], c.user.email);
    assert.equal(row[10], 'Graphic T-Shirt (M) x2');
    assert.equal(row[15], String(order.amounts.total));
    assert.equal(row[18], 'Pending');
  });

  it('is admin-only', async () => {
    const c = await registerUser();
    assert.equal((await api().get('/api/admin/export/orders.csv').set(c.auth)).status, 403);
    assert.equal((await api().get('/api/admin/export/products.csv')).status, 401);
  });
});
