import {
  _resetColdStartState,
  api,
  COLD_START_DELAY_MS,
  resolveApiUrl,
  setUnauthorizedHandler,
  subscribeWaking,
  tokenStore,
} from './api';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
  setUnauthorizedHandler(null);
  _resetColdStartState();
});

describe('api client hardening', () => {
  it('resolves relative URLs by default and prefixes VITE_API_URL without double slashes', () => {
    expect(resolveApiUrl('/health', '')).toBe('/api/health');
    expect(resolveApiUrl('/health', 'https://api.example.com/')).toBe(
      'https://api.example.com/api/health',
    );
    expect(resolveApiUrl('/words', 'https://api.example.com')).toBe(
      'https://api.example.com/api/words',
    );
  });

  it('clears the token and triggers unauthorizedHandler on 401 for protected routes', async () => {
    const onUnauth = vi.fn();
    setUnauthorizedHandler(onUnauth);
    tokenStore.set('expired-token');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 401,
        json: async () => ({ error: 'Session expired' }),
      })),
    );

    await expect(api('/words')).rejects.toThrow('Session expired');
    expect(tokenStore.get()).toBeNull();
    expect(onUnauth).toHaveBeenCalledTimes(1);
  });

  it('does not trigger unauthorizedHandler on 401 from /auth/login', async () => {
    const onUnauth = vi.fn();
    setUnauthorizedHandler(onUnauth);
    tokenStore.set('existing');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 401,
        json: async () => ({ error: 'Incorrect email or password' }),
      })),
    );

    await expect(api('/auth/login', { method: 'POST', body: {} })).rejects.toThrow(
      'Incorrect email or password',
    );
    expect(onUnauth).not.toHaveBeenCalled();
  });

  it('notifies waking subscribers when the first request exceeds 3 seconds, then clears', async () => {
    vi.useFakeTimers();
    let resolveFetch!: (res: unknown) => void;
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise((r) => {
            resolveFetch = r;
          }),
      ),
    );

    const states: boolean[] = [];
    const unsubscribe = subscribeWaking((w) => states.push(w));

    const req = api('/health');
    expect(states).toEqual([false]);

    await vi.advanceTimersByTimeAsync(COLD_START_DELAY_MS + 50);
    expect(states).toEqual([false, true]);

    resolveFetch({ ok: true, status: 200, json: async () => ({ status: 'ok' }) });
    await req;
    expect(states).toEqual([false, true, false]);
    unsubscribe();
  });
});
