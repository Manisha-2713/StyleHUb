import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { api, registerUser, setupDB, teardownDB } from './helpers.js';
import User from '../src/models/User.js';

before(setupDB);
after(teardownDB);

describe('auth', () => {
  it('registers a user, hashes the password and never returns it', async () => {
    const res = await api().post('/api/auth/register').send({ name: 'Riya', email: 'Riya@Example.com', password: 'secret123' });
    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.user.email, 'riya@example.com');
    assert.equal(res.body.user.role, 'user');
    assert.equal(res.body.user.password, undefined);

    const stored = await User.findOne({ email: 'riya@example.com' }).select('+password');
    assert.notEqual(stored.password, 'secret123');
    assert.match(stored.password, /^\$2[aby]\$/); // bcrypt hash
  });

  it('ignores a role sent by the client', async () => {
    const res = await api().post('/api/auth/register').send({ name: 'Hacker', email: 'h@x.com', password: 'secret123', role: 'admin' });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'user');
  });

  it('rejects duplicate email, bad email and short password', async () => {
    assert.equal((await api().post('/api/auth/register').send({ name: 'R', email: 'riya@example.com', password: 'secret123' })).status, 409);
    assert.equal((await api().post('/api/auth/register').send({ name: 'R', email: 'nope', password: 'secret123' })).status, 400);
    assert.equal((await api().post('/api/auth/register').send({ name: 'R', email: 'a@b.com', password: '123' })).status, 400);
    assert.equal((await api().post('/api/auth/register').send({ email: 'a@b.com', password: 'secret123' })).status, 400);
  });

  it('logs in with correct password only', async () => {
    const ok = await api().post('/api/auth/login').send({ email: 'RIYA@example.com', password: 'secret123' });
    assert.equal(ok.status, 200);
    assert.ok(ok.body.token);

    const bad = await api().post('/api/auth/login').send({ email: 'riya@example.com', password: 'wrongpass' });
    assert.equal(bad.status, 401);
    const missing = await api().post('/api/auth/login').send({ email: 'ghost@example.com', password: 'secret123' });
    assert.equal(missing.status, 401);
    assert.equal(bad.body.message, missing.body.message); // don't reveal which emails exist
  });

  it('protects /me with the token', async () => {
    assert.equal((await api().get('/api/auth/me')).status, 401);
    assert.equal((await api().get('/api/auth/me').set('Authorization', 'Bearer garbage')).status, 401);

    const { auth, user } = await registerUser();
    const me = await api().get('/api/auth/me').set(auth);
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, user.email);
  });

  it('updates name and changes password with the current password', async () => {
    const { auth, user } = await registerUser();
    const renamed = await api().put('/api/auth/me').set(auth).send({ name: 'New Name' });
    assert.equal(renamed.body.user.name, 'New Name');

    const wrong = await api().put('/api/auth/me').set(auth).send({ currentPassword: 'nope', newPassword: 'newpass123' });
    assert.equal(wrong.status, 400);
    const changed = await api().put('/api/auth/me').set(auth).send({ currentPassword: 'secret123', newPassword: 'newpass123' });
    assert.equal(changed.status, 200);

    const login = await api().post('/api/auth/login').send({ email: user.email, password: 'newpass123' });
    assert.equal(login.status, 200);
  });

  it('blocks admin routes for normal users', async () => {
    const { auth } = await registerUser();
    assert.equal((await api().get('/api/admin/stats').set(auth)).status, 403);
    assert.equal((await api().get('/api/admin/stats')).status, 401);
  });
});
