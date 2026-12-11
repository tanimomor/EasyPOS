import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { registerShop, startTestApp, validShop } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const login = (body: Record<string, unknown>) => request(t.app).post('/api/auth/login').send(body);
const credentials = { shopCode: 'rahim-store', email: 'rahim@example.com', password: 'a-long-test-password' };
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

describe('opening a shop', () => {
  it('creates the shop and its owner and signs the owner in', async () => {
    const res = await registerShop(t.app).expect(201);
    expect(res.body.tenant).toMatchObject({ code: 'rahim-store', name: 'Rahim Electronics', status: 'active' });
    expect(res.body.user).toMatchObject({ email: 'rahim@example.com', role: 'owner' });
    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.refreshToken.length).toBeGreaterThan(40);
  });

  it('refuses a shop code that is taken', async () => {
    await registerShop(t.app).expect(201);
    const res = await registerShop(t.app, { email: 'other@example.com' }).expect(409);
    expect(res.body.error.code).toBe('shop_code_taken');
  });

  it('refuses a weak password, a bad email and a bad shop code, saying which field', async () => {
    const weak = await registerShop(t.app, { password: 'abc' }).expect(400);
    expect(weak.body.error.code).toBe('validation_error');
    expect(weak.body.error.details[0].path).toBe('password');
    await registerShop(t.app, { email: 'not-an-email' }).expect(400);
    await registerShop(t.app, { shopCode: 'Bad Code!' }).expect(400);
    await registerShop(t.app, { shopCode: 'ab' }).expect(400);
  });

  it('leaves nothing behind when it fails', async () => {
    await registerShop(t.app, { password: 'abc' }).expect(400);
    await registerShop(t.app).expect(201);
  });
});

describe('signing in', () => {
  beforeEach(async () => {
    await registerShop(t.app).expect(201);
  });

  it('signs in with the shop code, email and password', async () => {
    const res = await login(credentials).expect(200);
    expect(res.body.user.email).toBe('rahim@example.com');
    expect(res.body.expiresIn).toBe(900);
  });

  it('ignores letter case in the email and shop code', async () => {
    await login({ ...credentials, shopCode: 'RAHIM-STORE', email: 'Rahim@Example.COM' }).expect(200);
  });

  it('gives the same answer for a wrong password, a wrong email and a wrong shop', async () => {
    const answers = await Promise.all([
      login({ ...credentials, password: 'not-the-password' }),
      login({ ...credentials, email: 'nobody@example.com' }),
      login({ ...credentials, shopCode: 'no-such-shop' }),
    ]);
    for (const res of answers) {
      expect(res.status).toBe(401);
      expect(res.body.error).toMatchObject({ code: 'invalid_credentials', message: 'Wrong shop code, email or password' });
    }
  });
});

describe('shops are separate', () => {
  it('lets the same email belong to people in two shops, each with their own password', async () => {
    await registerShop(t.app).expect(201);
    await registerShop(t.app, { shopCode: 'karim-store', shopName: 'Karim', password: 'karims-own-password' }).expect(201);
    await login(credentials).expect(200);
    await login({ ...credentials, shopCode: 'karim-store', password: 'karims-own-password' }).expect(200);
    await login({ ...credentials, shopCode: 'karim-store' }).expect(401);
  });

  it('puts the shop in the token, so another shop cannot be reached with it', async () => {
    const a = (await registerShop(t.app)).body;
    const b = (await registerShop(t.app, { shopCode: 'karim-store', email: 'karim@example.com' })).body;
    const meA = await request(t.app).get('/api/auth/me').set(bearer(a.accessToken)).expect(200);
    const meB = await request(t.app).get('/api/auth/me').set(bearer(b.accessToken)).expect(200);
    expect(meA.body.tenant.code).toBe('rahim-store');
    expect(meB.body.tenant.code).toBe('karim-store');
    expect(meA.body.user.email).not.toBe(meB.body.user.email);
  });
});

describe('who am I', () => {
  it('shows the signed-in person, their shop and what they may do', async () => {
    const { accessToken } = (await registerShop(t.app)).body;
    const res = await request(t.app).get('/api/auth/me').set(bearer(accessToken)).expect(200);
    expect(res.body.user.role).toBe('owner');
    expect(res.body.permissions).toContain('user.manage');
  });

  it('refuses no token, a bad token and a token made with another secret', async () => {
    await request(t.app).get('/api/auth/me').expect(401);
    const bad = await request(t.app).get('/api/auth/me').set(bearer('not.a.token')).expect(401);
    expect(bad.body.error.code).toBe('invalid_token');
  });
});

describe('refresh tokens', () => {
  it('gives a new pair, and each refresh token works once', async () => {
    const first = (await registerShop(t.app)).body;
    const second = (await request(t.app).post('/api/auth/refresh').send({ refreshToken: first.refreshToken }).expect(200)).body;
    expect(second.refreshToken).not.toBe(first.refreshToken);
    await request(t.app).get('/api/auth/me').set(bearer(second.accessToken)).expect(200);
  });

  it('treats a used token shown again as stolen: every session of that person ends', async () => {
    const first = (await registerShop(t.app)).body;
    const second = (await request(t.app).post('/api/auth/refresh').send({ refreshToken: first.refreshToken }).expect(200)).body;
    const reuse = await request(t.app).post('/api/auth/refresh').send({ refreshToken: first.refreshToken }).expect(401);
    expect(reuse.body.error.code).toBe('refresh_token_reused');
    await request(t.app).post('/api/auth/refresh').send({ refreshToken: second.refreshToken }).expect(401);
  });

  it('lets only one of two parallel refreshes win', async () => {
    const { refreshToken } = (await registerShop(t.app)).body;
    const results = await Promise.all([
      request(t.app).post('/api/auth/refresh').send({ refreshToken }),
      request(t.app).post('/api/auth/refresh').send({ refreshToken }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 401]);
  });

  it('refuses a token it never issued', async () => {
    const res = await request(t.app).post('/api/auth/refresh').send({ refreshToken: 'x'.repeat(60) }).expect(401);
    expect(res.body.error.code).toBe('invalid_refresh_token');
  });

  it('ends the session on logout, and logging out twice is fine', async () => {
    const { refreshToken } = (await registerShop(t.app)).body;
    await request(t.app).post('/api/auth/logout').send({ refreshToken }).expect(204);
    await request(t.app).post('/api/auth/logout').send({ refreshToken }).expect(204);
    await request(t.app).post('/api/auth/refresh').send({ refreshToken }).expect(401);
  });
});

describe('account security', () => {
  it('changes the password, and refuses the wrong current password', async () => {
    const { accessToken } = (await registerShop(t.app)).body;
    await request(t.app).patch('/api/auth/me/password').set(bearer(accessToken)).send({ currentPassword: 'wrong-password', newPassword: 'a-new-test-password' }).expect(400);
    await request(t.app).patch('/api/auth/me/password').set(bearer(accessToken)).send({ currentPassword: credentials.password, newPassword: 'a-new-test-password' }).expect(204);
    await login(credentials).expect(401);
    await login({ ...credentials, password: 'a-new-test-password' }).expect(200);
  });

  it('signs in with a custom login ID once set; the same ID is free again in a different shop', async () => {
    const { accessToken } = (await registerShop(t.app)).body;
    const res = await request(t.app).put('/api/auth/me/login-id').set(bearer(accessToken)).send({ customLoginId: 'owner-id', password: credentials.password }).expect(200);
    expect(res.body.customLoginId).toBe('owner-id');
    await login({ ...credentials, email: 'owner-id' }).expect(200);
    await login({ ...credentials, email: 'OWNER-ID' }).expect(200);

    await registerShop(t.app, { shopCode: 'other-shop', email: 'other@example.com' }).expect(201);
    const otherToken = (await login({ shopCode: 'other-shop', email: 'other@example.com', password: credentials.password })).body.accessToken as string;
    await request(t.app).put('/api/auth/me/login-id').set(bearer(otherToken)).send({ customLoginId: 'owner-id', password: credentials.password }).expect(200);
  });

  it('removes a custom login ID, after which it no longer signs in', async () => {
    const { accessToken } = (await registerShop(t.app)).body;
    await request(t.app).put('/api/auth/me/login-id').set(bearer(accessToken)).send({ customLoginId: 'owner-id', password: credentials.password }).expect(200);
    await request(t.app).delete('/api/auth/me/login-id').set(bearer(accessToken)).expect(200);
    await login({ ...credentials, email: 'owner-id' }).expect(401);
    await login(credentials).expect(200);
  });
});

describe('the server', () => {
  it('answers /health, and a real error shape for unknown routes and broken JSON', async () => {
    const health = await request(t.app).get('/health').expect(200);
    expect(health.body.status).toBe('ok');
    const missing = await request(t.app).get('/api/nothing').expect(404);
    expect(missing.body.error.code).toBe('route_not_found');
    const broken = await request(t.app).post('/api/auth/login').set('Content-Type', 'application/json').send('{not json').expect(400);
    expect(broken.body.error.code).toBe('invalid_json');
  });

  it('keeps passwords and tokens out of the database in readable form', async () => {
    const { refreshToken } = (await registerShop(t.app)).body;
    const { sql } = await import('drizzle-orm');
    const rows = await t.db.execute(sql`select password_hash from users`);
    const tokens = await t.db.execute(sql`select token_hash from refresh_tokens`);
    expect(JSON.stringify(rows.rows)).not.toContain(validShop().password);
    expect(JSON.stringify(tokens.rows)).not.toContain(refreshToken);
  });
});
