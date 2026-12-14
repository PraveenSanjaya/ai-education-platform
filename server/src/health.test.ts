import request from 'supertest';
import { createApp } from './app';
import { startTestDb, stopTestDb } from './testUtils';

describe('GET /api/health', () => {
  it('returns 503 with db down when MongoDB is not connected', async () => {
    const res = await request(createApp()).get('/api/health');
    expect(res.status).toBe(503);
    expect(res.body).toMatchObject({ status: 'degraded', db: 'down' });
    expect(typeof res.body.version).toBe('string');
  });

  it('returns 200 with db up when MongoDB is connected', async () => {
    await startTestDb();
    try {
      const res = await request(createApp()).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ status: 'ok', db: 'up' });
      expect(typeof res.body.version).toBe('string');
    } finally {
      await stopTestDb();
    }
  });
});
