import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { apiPathParts, assistantAllows, isIntegrationKey } from './schemas';

/** Thrown anywhere in the API to answer with a status and a `detail` body. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    super(typeof body === 'string' ? body : 'API error');
  }
}

export const fail = (status: number, detail: string): ApiError => new ApiError(status, { detail });

function settings(): { url: string; key: string } {
  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error('Backend configuration is missing.');
  return { url, key };
}

function keyedFetch(key: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(init?.headers);
    // Publishable keys are opaque, not JWTs: send them as apikey only.
    if (headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
    headers.set('apikey', key);
    return fetch(input, { ...init, headers });
  };
}

const noSession = { storage: undefined, persistSession: false, autoRefreshToken: false } as const;

/** Client without a user: only for sign-in and token refresh. */
export function anonClient(): SupabaseClient {
  const { url, key } = settings();
  return createClient(url, key, { auth: noSession, global: { fetch: keyedFetch(key) } });
}

export type Caller = { db: SupabaseClient; userId: string; email: string; fullName: string };

export function bearerToken(request: Request): string {
  const header = request.headers.get('authorization') ?? '';
  return header.startsWith('Bearer ') ? header.slice(7).trim() : '';
}

const assistantRequests = new WeakSet<Request>();

/** Marks a request as made by the assistant tools in src/lib/mcp; nothing arriving over HTTP is ever marked. */
export function asAssistantRequest(request: Request): Request {
  assistantRequests.add(request);
  return request;
}

/**
 * Verify the bearer token and return a client that reads and writes as that user only.
 * Integration keys are refused here; read-only routes accept them through requireReader.
 */
export async function requireCaller(request: Request): Promise<Caller> {
  const token = bearerToken(request);
  if (isIntegrationKey(token)) throw fail(403, 'A key for external systems may only read trips, vehicles, customers, projects and reports.');
  if (!token || token.split('.').length !== 3) throw fail(401, 'Not signed in.');

  const { url, key } = settings();
  const db = createClient(url, key, {
    auth: noSession,
    global: { fetch: keyedFetch(key), headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await db.auth.getClaims(token);
  const claims = data?.claims;
  if (error || !claims || typeof claims.sub !== 'string' || claims.sub === '') throw fail(401, 'Session is invalid or expired.');

  // A token issued to an approved assistant carries its client id. It is only good for the
  // assistant tools' own reads, never for the API at large.
  const assistant = [claims['client_id'], claims['azp']].some((value) => typeof value === 'string' && value !== '');
  if (assistant && !(assistantRequests.has(request) && assistantAllows(request.method.toUpperCase(), apiPathParts(new URL(request.url).pathname)))) {
    throw fail(403, 'An assistant connection may only read trips, vehicles and reports through the MilesToBooks assistant tools.');
  }

  const metadata = (claims['user_metadata'] ?? {}) as Record<string, unknown>;
  return {
    db,
    userId: claims.sub,
    email: typeof claims['email'] === 'string' ? claims['email'] : '',
    fullName: typeof metadata['full_name'] === 'string' ? metadata['full_name'] : '',
  };
}

/** True when the account service behind the API answers. */
export async function backendReachable(): Promise<boolean> {
  try {
    const { url, key } = settings();
    const response = await fetch(`${url}/auth/v1/health`, { headers: { apikey: key }, signal: AbortSignal.timeout(5000) });
    return response.ok;
  } catch {
    return false;
  }
}
