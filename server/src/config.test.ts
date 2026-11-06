import { EnvError, parseEnv } from './config';

const valid = {
  MONGODB_URI: 'mongodb://127.0.0.1:27017/x',
  JWT_SECRET: 'a'.repeat(32),
  CLIENT_ORIGIN: 'http://localhost:5173',
  ADMIN_EMAIL: 'admin@example.com',
  ADMIN_PASSWORD: 'password123',
};

describe('env validation', () => {
  it('accepts a complete environment and applies defaults', () => {
    const c = parseEnv(valid);
    expect(c).toMatchObject({ port: 4000, nodeEnv: 'development', translateKey: '' });
    expect(c.jwtExpiresIn).toBe('7d');
  });

  it('lists every missing required variable in one message', () => {
    expect.assertions(5);
    try {
      parseEnv({});
    } catch (e) {
      expect(e).toBeInstanceOf(EnvError);
      const msg = (e as Error).message;
      for (const v of ['MONGODB_URI', 'JWT_SECRET', 'CLIENT_ORIGIN', 'ADMIN_EMAIL'])
        expect(msg).toContain(v);
    }
  });

  it('rejects a JWT_SECRET shorter than 32 characters', () => {
    expect(() => parseEnv({ ...valid, JWT_SECRET: 'short' })).toThrow(/JWT_SECRET.*32/);
  });

  it('rejects a bad MongoDB URI, port and origin', () => {
    expect(() => parseEnv({ ...valid, MONGODB_URI: 'http://x' })).toThrow(/MONGODB_URI/);
    expect(() => parseEnv({ ...valid, PORT: '99999' })).toThrow(/PORT/);
    expect(() => parseEnv({ ...valid, CLIENT_ORIGIN: 'not a url' })).toThrow(/CLIENT_ORIGIN/);
  });

  it('parses a comma separated CLIENT_ORIGIN list and drops trailing slashes', () => {
    const c = parseEnv({ ...valid, CLIENT_ORIGIN: 'https://a.app/, http://localhost:5173' });
    expect(c.clientOrigins).toEqual(['https://a.app', 'http://localhost:5173']);
  });

  it('treats the Google key as optional', () => {
    expect(parseEnv({ ...valid, GOOGLE_TRANSLATE_API_KEY: ' k ' }).translateKey).toBe('k');
  });
});
