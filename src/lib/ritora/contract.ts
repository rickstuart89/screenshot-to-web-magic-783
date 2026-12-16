import type { Trip, TripFilters, TripList } from './types';

export const CLASSIFICATIONS = ['unclassified', 'business', 'private', 'mixed'] as const;

export function classificationLabel(value: string): string {
  if (value === 'business') return 'Zakelijk';
  if (value === 'private') return 'Privé';
  if (value === 'mixed') return 'Gemengd';
  return 'Niet geclassificeerd';
}

/** Starting point for the ritten filter state, used by links that jump to the list. */
export const defaultTripSearch = { from: '', to: '', vehicle_id: '', classification: '', page: 1 };

/** Query string for GET /trips. Filters beyond limit/offset are still missing from the published contract. */
export function tripQuery(filters: Partial<TripFilters>): Record<string, string | number> {
  const query: Record<string, string | number> = {
    limit: filters.limit ?? 25,
    offset: filters.offset ?? 0,
  };
  if (filters.from) query['from'] = filters.from;
  if (filters.to) query['to'] = filters.to;
  if (filters.vehicle_id) query['vehicle_id'] = filters.vehicle_id;
  if (filters.classification) query['classification'] = filters.classification;
  return query;
}

/** The API may return a bare array or an object wrapper; normalise both. */
export function asArray<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[];
  if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>;
    for (const key of ['data', 'items', 'results']) {
      const value = record[key];
      if (Array.isArray(value)) return value as T[];
    }
  }
  return [];
}

/** Unwrap a single record: the API may return it bare or inside a `data` key. */
export function asObject<T>(body: unknown): T | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const record = body as Record<string, unknown>;
  if ('id' in record) return body as T;
  const nested = record['data'];
  if (nested && typeof nested === 'object' && !Array.isArray(nested)) return nested as T;
  return null;
}

export function asTripList(body: unknown, limit: number, offset: number): TripList {
  const items = asArray<Trip>(body);
  const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : null;
  const total = record && typeof record['total'] === 'number' ? record['total'] : offset + items.length;
  return { items, total, limit, offset };
}

/** The distance that counts for the administration: a manual correction wins over the GPS measurement. */
export function tripDistance(trip: Trip): number {
  return trip.corrected_distance_km ?? trip.gps_distance_km ?? 0;
}

export function formatKm(value: number | null | undefined): string {
  return new Intl.NumberFormat('nl-NL', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value ?? 0);
}

export function formatDate(value: string | null): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Amsterdam' }).format(new Date(value));
}

export function formatTime(value: string | null): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('nl-NL', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' }).format(new Date(value));
}

export function formatDateTime(value: string | null): string {
  if (!value) return '—';
  return `${formatDate(value)} · ${formatTime(value)}`;
}

export function monthLabel(year: number, month: number): string {
  return new Intl.DateTimeFormat('nl-NL', { month: 'long', year: 'numeric' }).format(new Date(Date.UTC(year, month - 1, 1)));
}

export function isVersionConflict(result: { ok: boolean; status: number }): boolean {
  return !result.ok && result.status === 409;
}

export function pageWindow(offset: number, limit: number, total: number): { first: number; last: number; pages: number } {
  const first = total === 0 ? 0 : offset + 1;
  const last = Math.min(total, offset + limit);
  return { first, last, pages: Math.max(1, Math.ceil(total / limit)) };
}
