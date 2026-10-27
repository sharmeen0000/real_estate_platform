export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
export const API_ORIGIN = API_URL.replace(/\/api\/v1\/?$/, '');

export interface ApiMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: ApiMeta;
  error?: { code: string; details?: Record<string, string[]> };
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string,
    public details?: Record<string, string[]>
  ) {
    super(message);
  }
}

// Access token lives in memory only (never localStorage/sessionStorage)
let accessToken: string | null = null;
let refreshInFlight: Promise<string | null> | null = null;
let onSessionExpired: (() => void) | null = null;

export const setAccessToken = (token: string | null): void => {
  accessToken = token;
};
export const registerSessionExpiredHandler = (fn: (() => void) | null): void => {
  onSessionExpired = fn;
};

const parse = async <T>(res: Response): Promise<ApiEnvelope<T>> => {
  let body: ApiEnvelope<T> | null = null;
  try {
    body = (await res.json()) as ApiEnvelope<T>;
  } catch {
    /* non-JSON response */
  }
  if (!res.ok || !body?.success) {
    throw new ApiError(body?.message || `Request failed (${res.status})`, res.status, body?.error?.code || 'REQUEST_FAILED', body?.error?.details);
  }
  return body;
};

/** Single-flight refresh: concurrent 401s share one rotation request so the token family is never reused. */
export const refreshAccessToken = (): Promise<string | null> => {
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${API_URL}/auth/refresh`, { method: 'POST', credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) return null;
        const body = (await res.json()) as ApiEnvelope<{ accessToken: string }>;
        accessToken = body.data.accessToken;
        return accessToken;
      })
      .catch(() => null)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
};

interface RequestOptions {
  method?: string;
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  auth?: boolean;
  formData?: FormData;
}

export async function apiRequest<T>(path: string, opts: RequestOptions = {}): Promise<ApiEnvelope<T>> {
  const url = new URL(`${API_URL}${path}`);
  Object.entries(opts.query ?? {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  });

  const send = (): Promise<Response> => {
    const headers: Record<string, string> = {};
    if (!opts.formData) headers['Content-Type'] = 'application/json';
    if (opts.auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;
    return fetch(url.toString(), {
      method: opts.method || 'GET',
      headers,
      credentials: 'include',
      body: opts.formData ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
    });
  };

  let res: Response;
  try {
    res = await send();
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0, 'NETWORK_ERROR');
  }

  if (res.status === 401 && opts.auth) {
    const token = await refreshAccessToken();
    if (!token) {
      accessToken = null;
      onSessionExpired?.();
      throw new ApiError('Your session has expired. Please sign in again.', 401, 'SESSION_EXPIRED');
    }
    try {
      res = await send();
    } catch {
      throw new ApiError('Cannot reach the server. Check your connection and try again.', 0, 'NETWORK_ERROR');
    }
  }
  return parse<T>(res);
}

export const api = {
  get: <T>(path: string, query?: RequestOptions['query'], auth = false) => apiRequest<T>(path, { query, auth }),
  // Admin endpoints always carry the access token; public/auth endpoints never do unless asked
  post: <T>(path: string, body?: unknown, auth: boolean = path.startsWith('/admin')) => apiRequest<T>(path, { method: 'POST', body, auth }),
  put: <T>(path: string, body?: unknown) => apiRequest<T>(path, { method: 'PUT', body, auth: true }),
  patch: <T>(path: string, body?: unknown) => apiRequest<T>(path, { method: 'PATCH', body, auth: true }),
  del: <T>(path: string) => apiRequest<T>(path, { method: 'DELETE', auth: true }),
  upload: <T>(path: string, formData: FormData) => apiRequest<T>(path, { method: 'POST', formData, auth: true }),
};

/** Server-side fetch for public pages (no cookies, short revalidation so admin changes appear quickly). */
/**
 * `fresh` bypasses Next's data cache. Detail pages MUST use it: Next only caches 200 responses, so once a
 * listing is archived/unpublished (API returns 404) a cached 200 would otherwise be served indefinitely.
 */
export async function serverGet<T>(path: string, query?: Record<string, string | undefined>, opts: { fresh?: boolean } = {}): Promise<ApiEnvelope<T> | null> {
  // On the server, call the API over the internal address (e.g. http://127.0.0.1:5000/api/v1) when configured
  const url = new URL(`${process.env.API_INTERNAL_URL || API_URL}${path}`);
  Object.entries(query ?? {}).forEach(([k, v]) => v && url.searchParams.set(k, v));
  try {
    const res = await fetch(url.toString(), opts.fresh ? { cache: 'no-store' } : { next: { revalidate: 30 } });
    if (!res.ok) return null;
    return (await res.json()) as ApiEnvelope<T>;
  } catch {
    return null;
  }
}

export const mediaUrl = (path: string | null | undefined): string | null => {
  if (!path) return null;
  return path.startsWith('http') ? path : `${API_ORIGIN}${path}`;
};
