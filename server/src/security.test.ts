import request from 'supertest';
import { createApp } from './app';

const app = createApp();

describe('security headers and CORS', () => {
  it('sends helmet headers', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toBeDefined();
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('allows the configured origin only', async () => {
    const ok = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');
    expect(ok.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    const bad = await request(app).get('/api/health').set('Origin', 'https://evil.example');
    expect(bad.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('answers a preflight from an allowed origin and not from another', async () => {
    const pre = (origin: string) =>
      request(app)
        .options('/api/words')
        .set('Origin', origin)
        .set('Access-Control-Request-Method', 'POST');
    expect((await pre('http://localhost:5173')).headers['access-control-allow-origin']).toBe(
      'http://localhost:5173',
    );
    expect((await pre('https://evil.example')).headers['access-control-allow-origin']).toBe(
      undefined,
    );
  });

  it('rejects a JSON body over 100kb with 413', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'a@b.co', password: 'x'.repeat(150_000) });
    expect(res.status).toBe(413);
  });

  it('answers malformed JSON with 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{not json');
    expect(res.status).toBe(400);
  });
});
