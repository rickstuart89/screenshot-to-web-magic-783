import type { DistanceUnit, LocationStay, OdometerCorrection, Trip, TripFilters, TripList, Vehicle } from './types';

/** The four classifications the API accepts. `pending` is the starting state. */
export const CLASSIFICATIONS = ['pending', 'business', 'private', 'mixed'] as const;

export function classificationLabel(value: string): string {
  if (value === 'business') return 'Business';
  if (value === 'private') return 'Private';
  if (value === 'mixed') return 'Mixed';
  return 'Unclassified';
}

/** Older API rows used Dutch detection labels; keep the stored value but show English. */
export function detectionMethodLabel(value: string): string {
  if (value === 'Handmatig') return 'Manual';
  if (value === 'Automatisch') return 'Automatic';
  return value;
}

/** Translate legacy vehicle defaults while leaving user-entered values untouched. */
export function vehicleMetadataLabel(value: string): string {
  if (value === 'Personenauto') return 'Car';
  if (value === 'Bestelwagen') return 'Van';
  if (value === 'Motorfiets') return 'Motorcycle';
  if (value === 'Elektrisch') return 'Electric';
  if (value === 'Benzine') return 'Petrol';
  if (value === 'Hybride') return 'Hybrid';
  return value;
}

/** Starting point for the trips filter state, used by links that jump to the list. */
export const defaultTripSearch = { started_after: '', started_before: '', vehicle_id: '', classification: '', page: 1 };

/**
 * Query string for GET /trips. `started_before` is an exclusive upper bound,
 * so the interface sends the day after the one the user picked.
 */
export function tripQuery(filters: Partial<TripFilters>): Record<string, string | number> {
  const query: Record<string, string | number> = {
    limit: filters.limit ?? 25,
    offset: filters.offset ?? 0,
  };
  if (filters.started_after) query['started_after'] = filters.started_after;
  if (filters.started_before) query['started_before'] = filters.started_before;
  if (filters.vehicle_id) query['vehicle_id'] = filters.vehicle_id;
  if (filters.classification) query['classification'] = filters.classification;
  return query;
}

/**
 * The API's upper bound is exclusive, so the day a user picks is sent as the
 * day after it; otherwise trips started on that day would drop out of the list.
 */
export function exclusiveUpperBound(date: string): string {
  if (!date) return '';
  const parsed = Date.parse(date);
  if (Number.isNaN(parsed)) return '';
  return new Date(parsed + 86_400_000).toISOString().slice(0, 10);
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

/**
 * Report endpoints answer with a totals object keyed by `period`, not a record
 * keyed by `id`, so they cannot go through asObject.
 */
export function asReport<T>(body: unknown): T | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const record = body as Record<string, unknown>;
  const nested = record['data'];
  const source = nested && typeof nested === 'object' && !Array.isArray(nested) ? (nested as Record<string, unknown>) : record;
  return typeof source['period'] === 'string' ? (source as unknown as T) : null;
}

/**
 * The trips endpoint returns a plain list with no total, so the caller asks for
 * one row more than it shows. If that extra row came back, a next page exists.
 */
export function asTripList(body: unknown, limit: number, offset: number): TripList {
  const items = asArray<Trip>(body);
  const hasMore = items.length > limit;
  return { items: hasMore ? items.slice(0, limit) : items, corrections: [], hasMore, limit, offset };
}

/**
 * The period of odometer corrections that belongs on one page of trips. Trips run newest first,
 * so a page covers from its oldest trip (when older trips follow) up to the oldest trip of the
 * page before it; that way every correction shows on exactly one page. Null means: show none.
 */
export function correctionWindow(
  page: { items: readonly Pick<Trip, 'started_at'>[]; hasMore: boolean; offset: number },
  previous: Pick<Trip, 'started_at'> | null,
  filters: Pick<TripFilters, 'started_after' | 'started_before' | 'classification'>,
): { recorded_after?: string; recorded_before?: string } | null {
  // A correction has no classification, so it never matches a classification filter.
  if (filters.classification) return null;
  if (page.offset > 0 && !previous) return null;
  const moments = (values: (string | undefined)[]) => values.filter((value): value is string => Boolean(value) && !Number.isNaN(Date.parse(value ?? '')));
  const last = page.items[page.items.length - 1];
  const lower = moments([filters.started_after, page.hasMore ? last?.started_at : undefined]).sort((a, b) => Date.parse(b) - Date.parse(a))[0];
  const upper = moments([filters.started_before, previous?.started_at]).sort((a, b) => Date.parse(a) - Date.parse(b))[0];
  if (lower && upper && Date.parse(lower) >= Date.parse(upper)) return null;
  return { ...(lower ? { recorded_after: new Date(lower).toISOString() } : {}), ...(upper ? { recorded_before: new Date(upper).toISOString() } : {}) };
}

export type TimelineEntry = { kind: 'trip'; at: string; trip: Trip } | { kind: 'correction'; at: string; correction: OdometerCorrection };

/** Trips and odometer corrections in one list, newest first; a correction with a trip's exact time follows that trip. */
export function tripTimeline(trips: readonly Trip[], corrections: readonly OdometerCorrection[]): TimelineEntry[] {
  const entries: TimelineEntry[] = [
    ...trips.map((trip): TimelineEntry => ({ kind: 'trip', at: trip.started_at, trip })),
    ...corrections.map((correction): TimelineEntry => ({ kind: 'correction', at: correction.recorded_at, correction })),
  ];
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => Date.parse(b.entry.at) - Date.parse(a.entry.at) || a.index - b.index)
    .map(({ entry }) => entry);
}

/** The distance that counts for the administration: a manual correction wins over the GPS measurement. */
export function tripDistance(trip: Trip): number {
  return trip.corrected_distance_kilometers ?? trip.gps_distance_kilometers ?? 0;
}

/**
 * The business and private share of a trip, counted the way the reports count them:
 * a business or private trip counts in full, a mixed trip by the split the user entered,
 * and an unclassified trip counts for neither.
 */
export function tripSplit(trip: Trip): { business: number | null; private: number | null } {
  const distance = trip.corrected_distance_kilometers ?? trip.gps_distance_kilometers;
  if (trip.classification === 'business') return { business: distance, private: distance === null ? null : 0 };
  if (trip.classification === 'private') return { business: distance === null ? null : 0, private: distance };
  if (trip.classification === 'mixed') return { business: trip.business_distance_kilometers, private: trip.private_distance_kilometers };
  return { business: null, private: null };
}

/** An odometer can only go up, so a current reading below the opening one means one of the two is wrong. */
export function odometerRunsBackwards(vehicle: Vehicle): boolean {
  return vehicle.initial_odometer !== null && vehicle.current_odometer !== null && vehicle.current_odometer < vehicle.initial_odometer;
}

/** A vehicle has no name field; lists show "make model · registration". */
export function vehicleLabel(vehicle: Vehicle): string {
  const name = [vehicle.manufacturer, vehicle.model_name].filter(Boolean).join(' ');
  if (name && vehicle.registration_number) return `${name} · ${vehicle.registration_number}`;
  return name || vehicle.registration_number || 'Vehicle';
}

/** The odometer to show: the latest reading, falling back to the opening one. */
export function vehicleOdometer(vehicle: Vehicle): number | null {
  return vehicle.current_odometer ?? vehicle.initial_odometer;
}

export function formatKm(value: number | null | undefined): string {
  return new Intl.NumberFormat('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value ?? 0);
}

/** An odometer is read in whole kilometres, so it never shows decimals like "310,000.0". */
export function formatWholeKm(value: number | null | undefined): string {
  return new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 }).format(value ?? 0);
}

/** The international mile conversion is exact; only the presentation is rounded. */
export function distanceFromKilometres(value: number, unit: DistanceUnit): number {
  return unit === 'mi' ? value / 1.609344 : value;
}

export function distanceToKilometres(value: number, unit: DistanceUnit): number {
  return unit === 'mi' ? value * 1.609344 : value;
}

export function formatDistance(value: number | null | undefined, unit: DistanceUnit): string {
  return formatKm(distanceFromKilometres(value ?? 0, unit));
}

export function formatWholeDistance(value: number | null | undefined, unit: DistanceUnit): string {
  return formatWholeKm(distanceFromKilometres(value ?? 0, unit));
}

/** Existing kilometre values become editable values in the selected unit. */
export function distanceInputValue(value: number | null | undefined, unit: DistanceUnit): string {
  if (value === null || value === undefined) return '';
  return String(Number(distanceFromKilometres(value, unit).toFixed(unit === 'mi' ? 3 : 1)));
}

export function formatDate(value: string | null): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Amsterdam' }).format(new Date(value));
}

export function formatTime(value: string | null): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' }).format(new Date(value));
}

export function formatDateTime(value: string | null): string {
  if (!value) return '—';
  return `${formatDate(value)} · ${formatTime(value)}`;
}

export function monthLabel(year: number, month: number): string {
  return new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(new Date(Date.UTC(year, month - 1, 1)));
}

export function isVersionConflict(result: { ok: boolean; status: number }): boolean {
  return !result.ok && result.status === 409;
}

/**
 * A free-form audit entry from the API. The contract does not fix its shape, so
 * the interface shows whatever plain values it carries instead of guessing keys.
 */
export function auditSummary(entry: unknown): string {
  if (entry === null || typeof entry !== 'object') return String(entry ?? 'Change');
  if (Array.isArray(entry)) return entry.map((item) => auditSummary(item)).join(' · ');
  const parts = Object.entries(entry as Record<string, unknown>)
    .filter(([, value]) => typeof value === 'string' || typeof value === 'number')
    .map(([key, value]) => `${key}: ${String(value)}`);
  return parts.join(' · ') || 'Change';
}

/** "2 h 05 min", "45 min" or "under 1 min": time on location is shown in hours and minutes. */
export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  if (minutes < 1) return 'under 1 min';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours === 0 ? `${rest} min` : `${hours} h ${String(rest).padStart(2, '0')} min`;
}

/**
 * Time on location only counts stays with a known departure. Open stays are counted
 * separately and never add time, so a missing departure is not read as zero or as "still there".
 */
export function stayTotals(stays: readonly LocationStay[]): { seconds: number; closed: number; open: number } {
  let seconds = 0;
  let closed = 0;
  let open = 0;
  for (const stay of stays) {
    if (stay.duration_seconds === null) open += 1;
    else {
      closed += 1;
      seconds += stay.duration_seconds;
    }
  }
  return { seconds, closed, open };
}

const amsterdamHour = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', hour: '2-digit', hourCycle: 'h23' });

/** The moment a calendar day starts in the Netherlands, where the clock is one or two hours ahead of UTC. */
function dutchMidnight(year: number, month: number): Date {
  const utc = Date.UTC(year, month - 1, 1);
  const summer = new Date(utc - 2 * 3_600_000);
  return amsterdamHour.format(summer) === '00' ? summer : new Date(utc - 3_600_000);
}

/** A Dutch calendar month as the bounds GET /location-stays expects; the upper bound is exclusive. */
export function monthBounds(year: number, month: number): { after: string; before: string } {
  const next = month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
  return { after: dutchMidnight(year, month).toISOString(), before: dutchMidnight(next.year, next.month).toISOString() };
}

/** The month before or after, for the month switcher. */
export function shiftMonth(year: number, month: number, by: -1 | 1): { year: number; month: number } {
  const index = year * 12 + (month - 1) + by;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}
