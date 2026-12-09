import { API_BASE, getAccessToken, hasRefreshToken, refreshSession } from './session';

/** What the API said went wrong, in the shape every error leaves it: a code, a message, and which fields. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: Array<{ path: string; message: string }>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Query = Record<string, string | number | boolean | undefined | null | string[]>;

interface Options {
  body?: unknown;
  query?: Query;
  /** Sign-in and register carry no token. */
  anonymous?: boolean;
}

const queryString = (q?: Query) => {
  if (!q) return '';
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) {
    if (v === undefined || v === null || v === '') continue;
    p.set(k, Array.isArray(v) ? v.join(',') : String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : '';
};

async function send(method: string, path: string, opts: Options): Promise<Response> {
  const headers: Record<string, string> = {};
  // A file is sent as it is, with its own type; anything else as JSON.
  const file = opts.body instanceof Blob ? opts.body : null;
  if (opts.body !== undefined) headers['content-type'] = file ? file.type : 'application/json';
  const token = getAccessToken();
  if (token && !opts.anonymous) headers.authorization = `Bearer ${token}`;
  try {
    return await fetch(`${API_BASE}${path}${queryString(opts.query)}`, { method, headers, body: opts.body === undefined ? undefined : (file ?? JSON.stringify(opts.body)) });
  } catch {
    throw new ApiError(0, 'network', 'Cannot reach the server. Check the internet and try again.');
  }
}

async function request<T>(method: string, path: string, opts: Options = {}): Promise<T> {
  let res = await send(method, path, opts);
  // The access token is short-lived: renew it once and try again.
  if (res.status === 401 && !opts.anonymous && hasRefreshToken()) {
    if (await refreshSession()) res = await send(method, path, opts);
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  const json = text ? (JSON.parse(text) as unknown) : undefined;
  if (!res.ok) {
    const e = (json as { error?: { code?: string; message?: string; details?: ApiError['details'] } } | undefined)?.error;
    throw new ApiError(res.status, e?.code ?? 'error', e?.message ?? 'Something went wrong', e?.details);
  }
  return json as T;
}

export const http = {
  get: <T>(path: string, query?: Query) => request<T>('GET', path, { query }),
  post: <T>(path: string, body?: unknown, opts?: Pick<Options, 'anonymous'>) => request<T>('POST', path, { body: body ?? {}, ...opts }),
  upload: <T>(path: string, file: Blob) => request<T>('POST', path, { body: file }),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, { body }),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, { body }),
  delete: <T = void>(path: string) => request<T>('DELETE', path),
};

/** A short sentence for the person: the field that was wrong if there is one, otherwise what the server said. */
export const messageOf = (err: unknown): string => {
  if (err instanceof ApiError) return err.details?.[0] ? `${err.details[0].message}` : err.message;
  return err instanceof Error ? err.message : 'Something went wrong';
};
