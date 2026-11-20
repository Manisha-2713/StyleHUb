import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { api, loginAdmin, registerUser, setupDB, teardownDB } from './helpers.js';

before(setupDB);
after(async () => {
  await teardownDB();
  fs.rmSync(process.env.UPLOAD_DIR, { recursive: true, force: true });
});

// A real 1×1 PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)]);

const upload = (auth, buf, filename, contentType) => {
  const req = api().post('/api/admin/uploads');
  if (auth) req.set(auth);
  return req.attach('image', buf, { filename, contentType });
};

describe('product image upload', () => {
  it('stores a valid image under a random name and serves it', async () => {
    const admin = await loginAdmin();
    const res = await upload(admin, PNG, 'my photo.png', 'image/png');
    assert.equal(res.status, 201);
    assert.match(res.body.url, /^\/uploads\/[a-f0-9]{32}\.png$/);
    assert.ok(!res.body.url.includes('my photo'), 'uploaded name is not used');

    const served = await api().get(res.body.url);
    assert.equal(served.status, 200);
    assert.match(served.headers['content-type'], /image\/png/);
    assert.equal(served.headers['x-content-type-options'], 'nosniff');

    const jpg = await upload(admin, JPG, 'a.jpg', 'image/jpeg');
    assert.match(jpg.body.url, /\.jpg$/);
  });

  it('rejects files that are not really images', async () => {
    const admin = await loginAdmin();
    const fake = await upload(admin, Buffer.from('<script>alert(1)</script>'), 'evil.png', 'image/png');
    assert.equal(fake.status, 400);
    assert.match(fake.body.message, /not a valid/);
    const gif = await upload(admin, Buffer.from('GIF89a....'), 'a.gif', 'image/gif');
    assert.equal(gif.status, 400);
    const svg = await upload(admin, Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), 'a.svg', 'image/svg+xml');
    assert.equal(svg.status, 400);
    // the rejected fake is not left on disk
    assert.ok(fs.readdirSync(process.env.UPLOAD_DIR).every((f) => !f.endsWith('.png') || fs.statSync(`${process.env.UPLOAD_DIR}/${f}`).size === PNG.length));
  });

  it('rejects images over 2 MB and empty requests', async () => {
    const admin = await loginAdmin();
    const big = Buffer.concat([PNG.subarray(0, 8), Buffer.alloc(2 * 1024 * 1024 + 10)]);
    const res = await upload(admin, big, 'big.png', 'image/png');
    assert.equal(res.status, 400);
    assert.match(res.body.message, /2 MB/);
    assert.equal((await api().post('/api/admin/uploads').set(admin)).status, 400);
  });

  it('is admin-only', async () => {
    const c = await registerUser();
    assert.equal((await upload(c.auth, PNG, 'a.png', 'image/png')).status, 403);
    assert.equal((await upload(null, PNG, 'a.png', 'image/png')).status, 401);
  });

  it('products accept uploaded image paths and still accept pasted URLs', async () => {
    const admin = await loginAdmin();
    const { body } = await upload(admin, PNG, 'p.png', 'image/png');
    const product = {
      name: 'Uploaded Photo Tee', gender: 'Men', category: 'Topwear', price: 499, oldPrice: 799,
      images: [body.url, 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab'], sizes: [{ label: 'M', stock: 2 }],
    };
    const ok = await api().post('/api/admin/products').set(admin).send(product);
    assert.equal(ok.status, 201);
    assert.deepEqual(ok.body.product.images, product.images);

    for (const bad of ['/uploads/../../.env', '/etc/passwd', 'javascript:alert(1)', '/uploads/abc.png']) {
      const res = await api().post('/api/admin/products').set(admin).send({ ...product, name: `Bad ${bad}`, images: [bad] });
      assert.equal(res.status, 400, bad);
    }
  });
});
