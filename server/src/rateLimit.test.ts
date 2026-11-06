import request from 'supertest';
import { createApp } from './app';
import { clearDb, startTestDb, stopTestDb } from './testUtils';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearDb);

const login = (app: ReturnType<typeof createApp>) =>
  request(app)
    .post('/api/auth/login')
    .send({ email: 'nobody@example.com', password: 'whatever12' });

describe('rate limits', () => {
  it('blocks the 11th auth request from one IP within 15 minutes', async () => {
    const app = createApp({ rateLimits: true });
    for (let i = 0; i < 10; i++) expect((await login(app)).status).toBe(401);
    const blocked = await login(app);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toMatch(/too many attempts/i);
    expect(blocked.headers['ratelimit']).toBeDefined();
  });

  it('counts register and login together', async () => {
    const app = createApp({ rateLimits: true });
    for (let i = 0; i < 10; i++)
      await request(app)
        .post('/api/auth/register')
        .send({ name: 'x', email: 'bad', password: '1' });
    expect((await login(app)).status).toBe(429);
  });

  it('limits translation lookups to 60 per minute per user, not per IP', async () => {
    const app = createApp({ rateLimits: true });
    // Registering counts toward the auth limit, so use a separate app for the two users' tokens.
    const open = createApp({ rateLimits: false });
    const t1 = (
      await request(open)
        .post('/api/auth/register')
        .send({ name: 'A', email: 'a@example.com', password: 'password123' })
    ).body.token;
    const t2 = (
      await request(open)
        .post('/api/auth/register')
        .send({ name: 'B', email: 'b@example.com', password: 'password123' })
    ).body.token;
    const look = (t: string) =>
      request(app).get('/api/dictionary/lookup?word=apple').set('Authorization', `Bearer ${t}`);
    for (let i = 0; i < 60; i++) expect((await look(t1)).status).toBe(200);
    const blocked = await look(t1);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toMatch(/too fast/i);
    expect((await look(t2)).status).toBe(200); // another user is not affected
  });

  it('is off by default in tests', async () => {
    const app = createApp();
    for (let i = 0; i < 12; i++) expect((await login(app)).status).toBe(401);
  });
});
