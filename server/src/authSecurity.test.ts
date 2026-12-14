import jwt from 'jsonwebtoken';
import request from 'supertest';
import { config } from './config';
import { app, clearDb, startTestDb, stopTestDb } from './testUtils';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearDb);

describe('auth hardening', () => {
  it('rejects passwords shorter than 8 characters', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'a@example.com', password: '1234567' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/at least 8/);
  });

  it('issues tokens that expire in 7 days', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'a@example.com', password: '12345678' });
    const p = jwt.verify(res.body.token, config.jwtSecret) as jwt.JwtPayload;
    expect(p.exp! - p.iat!).toBe(7 * 24 * 60 * 60);
  });
});
