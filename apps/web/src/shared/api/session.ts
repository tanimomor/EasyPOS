import type { AuthResponseDto } from '@easypos/shared';

/**
 * The signed-in session's tokens. The access token lives only in memory (short-lived). The refresh token is kept in the
 * browser so a reload does not sign the person out; each refresh token works once, so a refresh is never run twice at once.
 */
const KEY = 'easypos.refresh';

const readRefresh = (): string | null => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
const writeRefresh = (token: string | null) => {
  try {
    if (token) localStorage.setItem(KEY, token);
    else localStorage.removeItem(KEY);
  } catch {
    /* blocked storage: the session lasts until the tab closes */
  }
};

let access: string | null = null;
let refresh: string | null = readRefresh();
let pending: Promise<AuthResponseDto | null> | null = null;
const endListeners = new Set<() => void>();
const refreshListeners = new Set<(r: AuthResponseDto) => void>();

export const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

export const getAccessToken = () => access;
export const hasRefreshToken = () => refresh !== null;
export const getRefreshToken = () => refresh;

export function setTokens(a: string, r: string) {
  access = a;
  refresh = r;
  writeRefresh(r);
}

/** Forget the tokens and tell whoever wants to empty their own data. */
export function endSession() {
  access = null;
  refresh = null;
  writeRefresh(null);
  endListeners.forEach((fn) => fn());
}

export const onSessionEnd = (fn: () => void) => {
  endListeners.add(fn);
  return () => endListeners.delete(fn);
};
export const onSessionRefreshed = (fn: (r: AuthResponseDto) => void) => {
  refreshListeners.add(fn);
  return () => refreshListeners.delete(fn);
};

/** Trades the refresh token for new tokens. Parallel callers share one request. Null when the session is over. */
export function refreshSession(): Promise<AuthResponseDto | null> {
  if (!refresh) return Promise.resolve(null);
  pending ??= (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ refreshToken: refresh }) });
      if (!res.ok) {
        // Only a refusal ends the session; a dropped connection may be tried again.
        if (res.status === 400 || res.status === 401) endSession();
        return null;
      }
      const data = (await res.json()) as AuthResponseDto;
      setTokens(data.accessToken, data.refreshToken);
      refreshListeners.forEach((fn) => fn(data));
      return data;
    } catch {
      return null;
    } finally {
      pending = null;
    }
  })();
  return pending;
}
