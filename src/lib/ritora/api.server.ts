import { deleteCookie, getCookie, setCookie } from '@tanstack/react-start/server';
import { API_BASE_URL, USES_BUILT_IN_API } from './config';
import type { ApiCall, Connection } from './types';

const ACCESS_COOKIE = 'ritora_access';
const REFRESH_COOKIE = 'ritora_refresh';
const EMAIL_COOKIE = 'ritora_email';
const ACCESS_MAX_AGE = 60 * 60;
const REFRESH_MAX_AGE = 60 * 60 * 24 * 30;
const TIMEOUT_MS = 10_000;

type CookieOptions = {
  httpOnly: boolean;
  sameSite: 'lax';
  secure: boolean;
  path: string;
  maxAge: number;
};

function cookieOptions(maxAge: number, httpOnly: boolean): CookieOptions {
  return {
    httpOnly,
    sameSite: 'lax',
    secure: process.env['NODE_ENV'] === 'production',
    path: '/',
    maxAge,
  };
}

export type Tokens = { access: string | null; refresh: string | null; email: string | null };

export function storedTokens(): Tokens {
  return {
    access: getCookie(ACCESS_COOKIE) ?? null,
    refresh: getCookie(REFRESH_COOKIE) ?? null,
    email: getCookie(EMAIL_COOKIE) ?? null,
  };
}

/** Tokens go into httpOnly cookies: browser scripts cannot read them back. */
export function storeTokens(tokens: { access: string; refresh: string | null; email: string | null }): void {
  setCookie(ACCESS_COOKIE, tokens.access, cookieOptions(ACCESS_MAX_AGE, true));
  if (tokens.refresh) setCookie(REFRESH_COOKIE, tokens.refresh, cookieOptions(REFRESH_MAX_AGE, true));
  if (tokens.email) setCookie(EMAIL_COOKIE, tokens.email, cookieOptions(REFRESH_MAX_AGE, false));
}

export function clearTokens(): void {
  deleteCookie(ACCESS_COOKIE, { path: '/' });
  deleteCookie(REFRESH_COOKIE, { path: '/' });
  deleteCookie(EMAIL_COOKIE, { path: '/' });
}

type CallOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined | null>;
  /** Set to false for endpoints that authenticate with their own payload (login, refresh). */
  auth?: boolean;
};

type RawResult = { status: number; body: unknown };

async function rawRequest(path: string, options: CallOptions, token: string | null): Promise<RawResult> {
  // The built-in API is called in-process through the same handler outside callers reach over HTTP.
  const url = new URL(USES_BUILT_IN_API ? `http://ritora.internal/api/v1${path}` : API_BASE_URL + path);
  if (options.query) {
    for (const [key, value] of Object.entries(options.query)) {
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
    }
  }
  const headers: Record<string, string> = { accept: 'application/json' };
  if (options.body !== undefined) headers['content-type'] = 'application/json';
  if (token) headers['authorization'] = `Bearer ${token}`;

  const init: RequestInit = { method: options.method ?? 'GET', headers };
  if (options.body !== undefined) init.body = JSON.stringify(options.body);

  let response: Response;
  if (USES_BUILT_IN_API) {
    const { handleRitoraApi } = await import('./backend/router.server');
    response = await handleRitoraApi(new Request(url, init));
  } else {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  }

  const text = await response.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  return { status: response.status, body };
}

/** Network failures become status 0 so callers can show a connection status instead of crashing. */
async function safeRequest(path: string, options: CallOptions, token: string | null): Promise<RawResult> {
  try {
    return await rawRequest(path, options, token);
  } catch {
    return { status: 0, body: null };
  }
}

function codeFor(status: number): string {
  if (status === 0) return 'unreachable';
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not_found';
  if (status === 409) return 'version_conflict';
  if (status === 422) return 'invalid';
  if (status >= 500) return 'server_error';
  return 'error';
}

/**
 * The API reports every problem in `detail`: a plain string, an object with a
 * `message`, or a list of field errors from the validation layer.
 */
function detailText(body: unknown): string {
  const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : null;
  const detail = record ? record['detail'] : null;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item) => (item && typeof item === 'object' ? (item as Record<string, unknown>)['msg'] : null))
      .filter((msg): msg is string => typeof msg === 'string')
      .join(' ');
  }
  if (detail && typeof detail === 'object') {
    const message = (detail as Record<string, unknown>)['message'];
    return typeof message === 'string' ? message : '';
  }
  return '';
}

function messageFor(status: number, body: unknown): string {
  const detail = detailText(body);

  if (status === 0) return 'The MilesToBooks API is unreachable. Check whether the server is online.';
  if (status === 401) return detail || 'Your session has expired. Sign in again.';
  if (status === 403) return detail || 'You do not have access to this data.';
  if (status === 404) return detail || 'This item no longer exists.';
  if (status === 409) return detail || 'This record was changed elsewhere in the meantime. The newer data is now in place; nothing was overwritten.';
  if (status === 422) return detail || 'The input is not correct. Check the fields.';
  if (status >= 500) return 'The MilesToBooks API returned a server error. Try again later.';
  return detail || 'The API gave an unexpected answer.';
}

async function refreshTokens(refreshToken: string): Promise<{ access: string; refresh: string | null } | null> {
  const result = await safeRequest('/auth/refresh', { method: 'POST', body: { refresh_token: refreshToken }, auth: false }, null);
  if (result.status < 200 || result.status >= 300) return null;
  const body = result.body && typeof result.body === 'object' ? (result.body as Record<string, unknown>) : null;
  const access = body && typeof body['access_token'] === 'string' ? body['access_token'] : null;
  if (!access) return null;
  const nextRefresh = body && typeof body['refresh_token'] === 'string' ? body['refresh_token'] : storedTokens().refresh;
  storeTokens({ access, refresh: nextRefresh, email: storedTokens().email });
  return { access, refresh: nextRefresh };
}

function expiresSoon(token: string): boolean {
  try {
    const payload = JSON.parse(atob((token.split('.')[1] ?? '').replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: unknown };
    return typeof payload.exp !== 'number' || payload.exp * 1000 < Date.now() + 60_000;
  } catch {
    return true;
  }
}

/**
 * The signed-in session with an access token that is still valid, refreshed first when needed.
 * For server code that must act as the user towards the account service; never return it to the browser.
 */
export async function sessionTokens(): Promise<{ access: string; refresh: string } | null> {
  const tokens = storedTokens();
  if (!tokens.refresh) return null;
  if (tokens.access && !expiresSoon(tokens.access)) return { access: tokens.access, refresh: tokens.refresh };
  const refreshed = await refreshTokens(tokens.refresh);
  return refreshed && refreshed.refresh ? { access: refreshed.access, refresh: refreshed.refresh } : null;
}

/**
 * The single place where the browser talks to the MilesToBooks API.
 * The access token is attached server-side; on a 401 the refresh token is used once.
 */
export async function apiCall<T>(path: string, options: CallOptions = {}): Promise<ApiCall<T>> {
  const tokens = storedTokens();
  const useAuth = options.auth !== false;
  let access = useAuth ? tokens.access : null;

  let result = await safeRequest(path, options, access);

  if (result.status === 401 && useAuth && tokens.refresh) {
    const refreshed = await refreshTokens(tokens.refresh);
    if (refreshed) {
      access = refreshed.access;
      result = await safeRequest(path, options, access);
    } else {
      clearTokens();
    }
  }

  if (result.status >= 200 && result.status < 300) {
    return { ok: true, data: result.body as T, status: result.status };
  }
  return { ok: false, status: result.status, code: codeFor(result.status), message: messageFor(result.status, result.body) };
}

/** A remote API is up when it gives any HTTP answer; the built-in one when its account service answers. */
export async function checkConnection(): Promise<Connection> {
  if (USES_BUILT_IN_API) {
    const { backendReachable } = await import('./backend/supabase.server');
    const reachable = await backendReachable();
    return { reachable, base: API_BASE_URL, status: reachable ? 200 : 0 };
  }
  const result = await safeRequest('/vehicles', { auth: false }, null);
  return { reachable: result.status !== 0, base: API_BASE_URL, status: result.status };
}
