import { config } from '../config.js';

export type TranslateFailureReason = 'no-key' | 'timeout' | 'quota' | 'network' | 'error';

export type TranslateResult =
  | { ok: true; text: string }
  | { ok: false; reason: TranslateFailureReason; detail?: string };

export const TRANSLATE_TIMEOUT_MS = 5000;

/**
 * Translate an English word to Sinhala via Google Cloud Translation (v2 REST).
 * Never throws; returns a structured failure reason so callers can fall back gracefully.
 */
export async function translateToSinhalaDetailed(
  word: string,
  timeoutMs = TRANSLATE_TIMEOUT_MS,
): Promise<TranslateResult> {
  if (!config.translateKey) return { ok: false, reason: 'no-key' };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(
      `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(config.translateKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q: word, source: 'en', target: 'si', format: 'text' }),
        signal: controller.signal,
      },
    );
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      const isQuota =
        res.status === 429 ||
        (res.status === 403 && /quota|limit|rate/i.test(detail));
      return {
        ok: false,
        reason: isQuota ? 'quota' : 'error',
        detail: `HTTP ${res.status}${detail ? `: ${detail.slice(0, 200)}` : ''}`,
      };
    }
    const data = (await res.json()) as {
      data?: { translations?: { translatedText?: string }[] };
    };
    const text = data.data?.translations?.[0]?.translatedText?.trim();
    if (!text) return { ok: false, reason: 'error', detail: 'Empty translation response' };
    return { ok: true, text };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return { ok: false, reason: 'timeout', detail: `Timed out after ${timeoutMs}ms` };
    }
    return {
      ok: false,
      reason: 'network',
      detail: err instanceof Error ? err.message : 'Network error',
    };
  } finally {
    clearTimeout(timer);
  }
}

/** Convenience wrapper returning the translated Sinhala text or null. */
export async function translateToSinhala(word: string): Promise<string | null> {
  const result = await translateToSinhalaDetailed(word);
  return result.ok ? result.text : null;
}
