/**
 * Browser-safe summary of the API contract (docs/ritora-openapi.json).
 * The integrations page lists routes from the contract itself, so the page cannot drift from it.
 */
export type ApiMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface ApiRoute {
  method: ApiMethod;
  /** Path below the API base address, e.g. /trips/{trip_id}. */
  path: string;
  summary: string;
  /** False only when the contract says the route needs no bearer token. */
  requiresSignIn: boolean;
  /** True when the contract lets a read-only integration key call the route. */
  acceptsKey: boolean;
  group: string;
}

export interface ApiGuide {
  title: string;
  version: string;
  /** The published host named in the contract, without a trailing slash. */
  publicHost: string;
  routes: ApiRoute[];
}

type Json = Record<string, unknown>;
const record = (value: unknown): Json | null => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Json) : null);
const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const METHODS = ['get', 'post', 'put', 'delete'] as const;

/** A route asks for sign-in unless its own (or else the contract-wide) security list is empty. */
function securityOf(operation: Json, root: Json): unknown[] {
  const security = 'security' in operation ? operation['security'] : root['security'];
  return Array.isArray(security) ? security : [];
}

export function describeContract(doc: unknown): ApiGuide {
  const root = record(doc) ?? {};
  const info = record(root['info']) ?? {};
  const servers: unknown[] = Array.isArray(root['servers']) ? root['servers'] : [];
  const routes: ApiRoute[] = [];
  for (const [rawPath, value] of Object.entries(record(root['paths']) ?? {})) {
    const operations = record(value);
    if (!operations) continue;
    for (const method of METHODS) {
      const operation = record(operations[method]);
      if (!operation) continue;
      const tags: unknown[] = Array.isArray(operation['tags']) ? operation['tags'] : [];
      routes.push({
        method: method.toUpperCase() as ApiMethod,
        path: rawPath.replace(/^\/api(?:\/public)?\/v1/, '') || '/',
        summary: text(operation['summary']),
        requiresSignIn: securityOf(operation, root).length > 0,
        acceptsKey: securityOf(operation, root).some((entry) => record(entry) !== null && 'integrationKey' in (record(entry) ?? {})),
        group: text(tags[0]),
      });
    }
  }
  return {
    title: text(info['title']),
    version: text(info['version']),
    publicHost: text(record(servers[0])?.['url']).replace(/\/+$/, ''),
    routes,
  };
}

/** Where the contract can be downloaded from this website. */
export const CONTRACT_URL = '/api/public/ritora-openapi.json';
