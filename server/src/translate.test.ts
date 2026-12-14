import { jest } from '@jest/globals';
import { clearDb, startTestDb, stopTestDb } from './testUtils';
import { config } from './config';
import { DictionaryEntry } from './models/DictionaryEntry';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(() => {
  config.translateKey = 'test-key';
  return clearDb();
});
afterEach(() => jest.restoreAllMocks());

describe('translation fallback', () => {
  it('calls the API for a word missing from the dictionary, then serves it from the cache', async () => {
    const { lookupWord } = await import('./services/dictionary.js');
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ data: { translations: [{ translatedText: 'දුරකථන ගුවන් විදුලිය' }] } }),
    } as Response);

    const first = await lookupWord('Walkie-talkie');
    expect(first).toMatchObject({
      found: true,
      source: 'google',
      sinhala: 'දුරකථන ගුවන් විදුලිය',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('translation.googleapis.com');
    expect(JSON.parse(init.body as string)).toMatchObject({ q: 'walkie-talkie', target: 'si' });

    const cached = await DictionaryEntry.findOne({ english: 'walkie-talkie' }).lean();
    expect(cached?.source).toBe('google');

    const second = await lookupWord('walkie-talkie');
    expect(second).toMatchObject({ found: true, source: 'dictionary' });
    expect(fetchMock).toHaveBeenCalledTimes(1); // cached, no second API call
  });

  it('returns reason no-key when GOOGLE_TRANSLATE_API_KEY is empty', async () => {
    config.translateKey = '';
    const { lookupWord } = await import('./services/dictionary.js');
    const fetchMock = jest.spyOn(globalThis, 'fetch');
    expect(await lookupWord('qwertyuiop')).toEqual({ found: false, reason: 'no-key' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns reason quota on HTTP 429', async () => {
    const { lookupWord } = await import('./services/dictionary.js');
    jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 429,
      text: async () => 'Daily Limit Exceeded',
    } as Response);
    expect(await lookupWord('qwertyuiop')).toEqual({ found: false, reason: 'quota' });
  });

  it('returns reason timeout when the request aborts', async () => {
    const { lookupWord } = await import('./services/dictionary.js');
    const abortErr = new Error('The operation was aborted');
    abortErr.name = 'AbortError';
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(abortErr);
    expect(await lookupWord('qwertyuiop')).toEqual({ found: false, reason: 'timeout' });
  });

  it('returns reason network when fetch rejects', async () => {
    const { lookupWord } = await import('./services/dictionary.js');
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('ECONNREFUSED'));
    expect(await lookupWord('qwertyuiop')).toEqual({ found: false, reason: 'network' });
  });
});
