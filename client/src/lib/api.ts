const TOKEN_KEY = 'token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function resolveApiUrl(
  path: string,
  base: string = (import.meta.env.VITE_API_URL as string | undefined) ?? '',
): string {
  const trimmed = base.trim().replace(/\/+$/, '');
  return `${trimmed}/api${path}`;
}

let unauthorizedHandler: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) {
  unauthorizedHandler = fn;
}

// Cold-start detector: if the very first request takes >3s, notify UI subscribers.
export const COLD_START_DELAY_MS = 3000;
let serverAwake = false;
let waking = false;
let inFlight = 0;
let wakeTimer: ReturnType<typeof setTimeout> | null = null;
const wakeListeners = new Set<(isWaking: boolean) => void>();

function setWaking(next: boolean) {
  if (waking === next) return;
  waking = next;
  wakeListeners.forEach((fn) => fn(next));
}

export function subscribeWaking(fn: (isWaking: boolean) => void) {
  wakeListeners.add(fn);
  fn(waking);
  return () => {
    wakeListeners.delete(fn);
  };
}

/** Reset cold-start state (used in unit tests). */
export function _resetColdStartState() {
  serverAwake = false;
  inFlight = 0;
  if (wakeTimer) {
    clearTimeout(wakeTimer);
    wakeTimer = null;
  }
  setWaking(false);
}

export async function api<T = unknown>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  inFlight += 1;
  if (!serverAwake && !wakeTimer) {
    wakeTimer = setTimeout(() => {
      wakeTimer = null;
      if (!serverAwake && inFlight > 0) setWaking(true);
    }, COLD_START_DELAY_MS);
  }

  let res: Response;
  try {
    res = await fetch(resolveApiUrl(path), {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection.');
  } finally {
    inFlight = Math.max(0, inFlight - 1);
    if (inFlight === 0 && wakeTimer) {
      clearTimeout(wakeTimer);
      wakeTimer = null;
    }
  }

  serverAwake = true;
  if (wakeTimer) {
    clearTimeout(wakeTimer);
    wakeTimer = null;
  }
  setWaking(false);

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.status === 401 && token && !path.startsWith('/auth/')) {
    tokenStore.clear();
    unauthorizedHandler?.();
  }
  if (!res.ok) throw new ApiError(res.status, data?.error ?? 'Request failed');
  return data as T;
}
