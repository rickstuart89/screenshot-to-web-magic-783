/**
 * Request shapes of the RITORA API, taken field by field from docs/ritora-openapi.json.
 * Pure and browser-safe so the rules can be tested without a database.
 */
import { z } from 'zod';

const id = z.string().min(1).max(100);
const refId = id.nullable().optional();
const text = (max: number) => z.string().max(max);
const amount = z.number().min(0).nullable().optional();
const coordinate = z.number().nullable().optional();
const moment = z.string().refine((value) => !Number.isNaN(Date.parse(value)), { message: 'Not a valid date and time.' });

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(320),
  full_name: z.string().trim().min(1).max(200),
  password: z.string().min(12).max(256),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(320),
  password: z.string().min(1).max(256),
});

export const refreshSchema = z.object({ refresh_token: z.string().min(1).max(4000) });
export const passwordResetRequestSchema = z.object({ email: z.string().trim().email().max(320) });
export const passwordResetConfirmSchema = z.object({ token: z.string().min(1).max(4000), new_password: z.string().min(12).max(256) });
export const deleteAccountSchema = z.object({ password: z.string().min(1).max(256) });
export const displaySettingsSchema = z.object({ distance_unit: z.enum(['km', 'mi']) });

export const integrationKeySchema = z.object({ name: z.string().trim().min(1).max(100) });

/** Integration keys are told apart from session tokens by their prefix. */
export const INTEGRATION_KEY_PATTERN = /^rit_[0-9a-f]{40}$/;
export const isIntegrationKey = (token: string): boolean => token.startsWith('rit_');

const KEY_AREAS = new Set(['vehicles', 'customers', 'projects', 'trips', 'reports']);

/** An integration key only reads trips, their vehicles, customers and projects, and the reports. */
export function integrationKeyAllows(method: string, area: string | undefined): boolean {
  return method === 'GET' && area !== undefined && KEY_AREAS.has(area);
}

/**
 * What a connection approved for an AI assistant may do on the API: read trips, one trip,
 * vehicles and the two reports. Nothing else, and never a write or a location visit.
 */
export function assistantAllows(method: string, parts: readonly string[]): boolean {
  if (method !== 'GET') return false;
  const [area, second] = parts;
  if (area === 'vehicles') return parts.length === 1;
  if (area === 'trips') return parts.length === 1 || (parts.length === 2 && second !== 'deletions');
  if (area === 'reports') return parts.length === 2 && (second === 'monthly' || second === 'yearly');
  return false;
}

export type AccessNeed = 'sync' | 'export';

/**
 * What a call needs beyond a session. Adding or changing trips, their location visits and odometer
 * corrections needs `can_sync`; the two reports need `can_export`. Everything else stays open without
 * access: sign-in, status, purchase and restore, pairing, vehicles and settings, reading and deleting
 * existing records, the account export and account deletion.
 */
export function accessNeed(method: string, parts: readonly string[]): AccessNeed | null {
  const [area, second, third] = parts;
  if (area === 'reports') return method === 'GET' && parts.length === 2 && (second === 'monthly' || second === 'yearly') ? 'export' : null;
  if (area === 'trips') {
    if (parts.length === 1) return method === 'POST' ? 'sync' : null;
    if (parts.length === 2) return method === 'PUT' && second !== 'deletions' ? 'sync' : null;
    if (parts.length === 3) return method === 'POST' && third === 'classify' ? 'sync' : null;
    if (parts.length === 4) return method === 'PUT' && third === 'location-stays' ? 'sync' : null;
    return null;
  }
  if (area === 'vehicles') return parts.length === 4 && third === 'odometer-corrections' && method === 'PUT' ? 'sync' : null;
  return null;
}

/** The refusal for a call the account has no access for, or null when it may go ahead. Answered with 402. */
export function accessRefusal(need: AccessNeed | null, access: { can_sync: boolean; can_export: boolean }): string | null {
  if (need === 'sync' && !access.can_sync) {
    return 'An active MilesToBooks subscription is needed to add or change trips, location visits and odometer corrections. Your existing data stays available.';
  }
  if (need === 'export' && !access.can_export) {
    return 'An active MilesToBooks subscription is needed for reports. Your trips stay available to view, and you can still download your account data.';
  }
  return null;
}

/** The path below /v1 as decoded parts; shared by the router and the caller check. */
export function apiPathParts(pathname: string): string[] {
  const match = /\/v1(?:\/(.*))?$/.exec(pathname);
  return (match?.[1] ?? '')
    .split('/')
    .filter((part) => part !== '')
    .map((part) => decodeURIComponent(part));
}

export const vehicleSchema = z.object({
  id,
  manufacturer: text(200).optional(),
  model_name: text(200).optional(),
  registration_number: text(50).optional(),
  vehicle_type: text(100).optional(),
  fuel_type: text(100).optional(),
  initial_odometer: amount,
  current_odometer: amount,
  bluetooth_identifier: text(200).nullable().optional(),
  is_default: z.boolean().optional(),
});

export const customerSchema = z.object({
  id,
  name: z.string().min(1).max(200),
  company_name: text(200).optional(),
  address: text(1000).optional(),
  contact_information: text(1000).optional(),
  notes: text(5000).optional(),
});

export const projectSchema = z.object({
  id,
  name: z.string().min(1).max(200),
  project_number: text(100).optional(),
  customer_id: refId,
  address: text(1000).optional(),
});

const gpsPoint = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  recorded_at: moment,
  accuracy_meters: z.number().min(0),
  speed_meters_per_second: z.number().min(0),
});

const auditEntries = z.array(z.record(z.string(), z.unknown())).max(2000).optional();

const tripBase = {
  id,
  vehicle_id: id,
  started_at: moment,
  ended_at: moment.nullable().optional(),
  origin_address: text(1000).optional(),
  destination_address: text(1000).optional(),
  start_latitude: coordinate,
  start_longitude: coordinate,
  start_accuracy_meters: coordinate,
  end_latitude: coordinate,
  end_longitude: coordinate,
  end_accuracy_meters: coordinate,
  gps_distance_kilometers: amount,
  corrected_distance_kilometers: amount,
  odometer_start: amount,
  odometer_end: amount,
  classification: z.enum(['pending', 'business', 'private', 'mixed']).optional(),
  customer_id: refId,
  project_id: refId,
  business_purpose: text(2000).nullable().optional(),
  business_distance_kilometers: amount,
  private_distance_kilometers: amount,
  detour_reason: text(2000).nullable().optional(),
  detection_method: text(100).optional(),
  route_points: z.array(gpsPoint).max(20000).optional(),
  client_updated_at: moment.nullable().optional(),
};

/** "deletions" is the fixed word in GET /trips/deletions, so a trip with that id could never be read back. */
const newTripId = id.refine((value) => value !== 'deletions', { message: 'This id is reserved.' });
export const tripCreateSchema = z.object({ ...tripBase, id: newTripId, audit_entries: auditEntries });
export const tripUpdateSchema = z.object({ ...tripBase, expected_version: z.number().int().min(1), audit_entries: auditEntries });

export const tripClassificationSchema = z.object({
  classification: z.enum(['business', 'private', 'mixed']),
  expected_version: z.number().int().min(1),
  customer_id: refId,
  project_id: refId,
  business_purpose: text(2000).nullable().optional(),
  business_distance_kilometers: amount,
  private_distance_kilometers: amount,
  detour_reason: text(2000).nullable().optional(),
});

export const tripListQuerySchema = z.object({
  vehicle_id: id.optional(),
  classification: z.enum(['pending', 'business', 'private', 'mixed']).optional(),
  started_after: moment.optional(),
  started_before: moment.optional(),
  limit: z.coerce.number().int().min(1).max(500).default(100),
  offset: z.coerce.number().int().min(0).default(0),
});

export const tripDeletionListQuerySchema = z.object({
  deleted_after: moment.optional(),
  limit: z.coerce.number().int().min(1).max(500).default(100),
  offset: z.coerce.number().int().min(0).default(0),
});
export type TripDeletionListQuery = z.infer<typeof tripDeletionListQuerySchema>;

/** Empty text means "not known", stored as null. */
const optionalLabel = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .optional()
    .transform((value) => (value ? value : null));

/**
 * One visit to a location during a trip, as the iPhone records it. A stay may be sent while it
 * is still open (no departure yet) and sent again later; every send carries the whole stay.
 */
export const locationStaySchema = z
  .object({
    id,
    arrived_at: moment,
    departed_at: moment.nullable().optional(),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    address: optionalLabel(1000),
    detection_method: optionalLabel(100),
    client_updated_at: moment,
  })
  .refine((stay) => !stay.departed_at || Date.parse(stay.departed_at) >= Date.parse(stay.arrived_at), {
    path: ['departed_at'],
    message: 'The departure cannot be before the arrival.',
  });
export type LocationStayInput = z.infer<typeof locationStaySchema>;

export const locationStayListQuerySchema = z.object({
  arrived_after: moment.optional(),
  arrived_before: moment.optional(),
  limit: z.coerce.number().int().min(1).max(500).default(100),
  offset: z.coerce.number().int().min(0).default(0),
});
export type LocationStayListQuery = z.infer<typeof locationStayListQuerySchema>;

/** Whole seconds between arrival and departure; null while the departure is unknown. */
export function staySeconds(arrivedAt: string, departedAt: string | null | undefined): number | null {
  if (!departedAt) return null;
  const seconds = Math.round((Date.parse(departedAt) - Date.parse(arrivedAt)) / 1000);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : null;
}

/** A stored stay as the API returns it: without the owner, with the duration worked out. */
export function stayResponse(row: Record<string, unknown>): Record<string, unknown> {
  const { user_id: _owner, ...rest } = row;
  const departed = typeof rest['departed_at'] === 'string' ? rest['departed_at'] : null;
  return { ...rest, duration_seconds: staySeconds(String(rest['arrived_at']), departed) };
}

export const monthlyQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2200),
  month: z.coerce.number().int().min(1).max(12),
});
export const yearlyQuerySchema = z.object({ year: z.coerce.number().int().min(2000).max(2200) });

export const iphoneConfirmSchema = z.object({
  code: z.string().trim().transform((value) => value.replace(/[\s-]/g, '').toUpperCase()).pipe(z.string().regex(/^[A-F0-9]{12}$/, 'Enter the complete pairing code.')),
  device_id: z.string().trim().min(1).max(100),
  device_name: z.string().trim().min(1).max(100),
});

export const appStoreSubmitSchema = z.object({
  signed_transaction: z.string().min(20).max(20000),
  signed_renewal_info: z.string().min(20).max(20000).optional(),
});

export const appStoreNotificationSchema = z.object({ signedPayload: z.string().min(20).max(200000) });

const millis = z.number().int().positive();
const appStoreTransactionSchema = z.object({
  transactionId: z.string().min(1).max(100),
  originalTransactionId: z.string().min(1).max(100),
  bundleId: z.string().min(1),
  productId: z.string().min(1).max(200),
  type: z.literal('Auto-Renewable Subscription'),
  environment: z.enum(['Production', 'Sandbox']),
  purchaseDate: millis,
  expiresDate: millis,
  signedDate: millis,
  revocationDate: millis.nullish(),
  isUpgraded: z.boolean().nullish(),
  appAccountToken: z.string().nullish(),
  inAppOwnershipType: z.string().nullish(),
});

export interface AppStoreTransaction {
  transactionId: string;
  originalTransactionId: string;
  bundleId: string;
  productId: string;
  environment: 'Production' | 'Sandbox';
  purchaseDate: number;
  expiresDate: number;
  signedDate: number;
  revocationDate: number | null;
  isUpgraded: boolean;
  appAccountToken: string | null;
}

/**
 * The fields of an Apple transaction that decide access. Null for anything that is not a bought
 * auto-renewing subscription from the App Store or its sandbox: local Xcode test purchases and
 * purchases shared through Family Sharing do not count.
 */
export function appStoreTransaction(payload: unknown): AppStoreTransaction | null {
  const parsed = appStoreTransactionSchema.safeParse(payload);
  if (!parsed.success) return null;
  const tx = parsed.data;
  if (tx.inAppOwnershipType && tx.inAppOwnershipType !== 'PURCHASED') return null;
  return {
    transactionId: tx.transactionId,
    originalTransactionId: tx.originalTransactionId,
    bundleId: tx.bundleId,
    productId: tx.productId,
    environment: tx.environment,
    purchaseDate: tx.purchaseDate,
    expiresDate: tx.expiresDate,
    signedDate: tx.signedDate,
    revocationDate: tx.revocationDate ?? null,
    isUpgraded: tx.isUpgraded === true,
    appAccountToken: tx.appAccountToken ?? null,
  };
}

const appStoreRenewalSchema = z.object({
  originalTransactionId: z.string(),
  autoRenewStatus: z.number().int(),
  signedDate: millis,
  gracePeriodExpiresDate: millis.nullish(),
});

/** Renewal details only count when they belong to the same subscription. */
export function appStoreRenewal(payload: unknown, originalTransactionId: string): { willRenew: boolean; gracePeriodExpiresDate: number | null; signedDate: number } | null {
  const parsed = appStoreRenewalSchema.safeParse(payload);
  if (!parsed.success || parsed.data.originalTransactionId !== originalTransactionId) return null;
  return { willRenew: parsed.data.autoRenewStatus === 1, gracePeriodExpiresDate: parsed.data.gracePeriodExpiresDate ?? null, signedDate: parsed.data.signedDate };
}

export type TripCreateInput = z.infer<typeof tripCreateSchema>;
export type TripUpdateInput = z.infer<typeof tripUpdateSchema>;

type Row = Record<string, unknown>;

/** Drop keys the caller left out, so a write only touches what it actually sent. */
export function provided(input: Row, skip: readonly string[] = []): Row {
  const out: Row = {};
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined && !skip.includes(key)) out[key] = value;
  }
  return out;
}

/** A new trip starts unclassified: it only becomes business when the caller says so. */
export function tripInsertValues(input: TripCreateInput): Row {
  return { classification: 'pending', detection_method: 'Manual', ...provided(input, ['audit_entries']), audit_entries: input.audit_entries ?? [] };
}

/**
 * History is only ever added to. A client may resend its whole list or only the
 * new entries, so anything the server already holds is skipped, by `id` when
 * the entry has one and by content otherwise.
 */
export function mergeAuditEntries(existing: unknown, incoming: readonly Row[] | undefined): Row[] {
  const kept: Row[] = Array.isArray(existing) ? (existing as Row[]) : [];
  if (!incoming || incoming.length === 0) return kept;
  const keyOf = (entry: Row): string => (typeof entry['id'] === 'string' ? `id:${entry['id']}` : `json:${JSON.stringify(entry)}`);
  const seen = new Set(kept.map(keyOf));
  const merged = [...kept];
  for (const entry of incoming) {
    const key = keyOf(entry);
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(entry);
    }
  }
  return merged;
}

export function versionConflictBody(serverVersion: number) {
  return {
    detail: {
      code: 'version_conflict' as const,
      server_version: serverVersion,
      message: 'This trip was changed elsewhere in the meantime. Fetch the latest version; nothing was overwritten.',
    },
  };
}

/** Validation problems in the same list form the contract describes for 422. */
export function validationBody(error: z.ZodError, where: 'body' | 'query') {
  return {
    detail: error.issues.map((issue) => ({
      loc: [where, ...issue.path.map((part) => (typeof part === 'number' ? part : String(part)))],
      msg: issue.message,
      type: issue.code,
    })),
  };
}

/** Location stays are work-only; mixed trips cannot identify which stop was private. */
export function allowsLocationStays(classification: unknown): boolean {
  return classification === 'business';
}

/**
 * One correction of a vehicle's odometer reading, as the iPhone records it. It is an
 * administration line, never a trip: it adds no distance to business or private totals.
 */
export const odometerCorrectionSchema = z.object({
  id,
  vehicle_id: id,
  recorded_at: moment,
  previous_reading_kilometers: amount,
  reading_kilometers: z.number().min(0),
  source: z.string().trim().max(100).optional(),
  note: text(2000).optional(),
  client_updated_at: moment,
});
export type OdometerCorrectionInput = z.infer<typeof odometerCorrectionSchema>;

const page = {
  limit: z.coerce.number().int().min(1).max(500).default(100),
  offset: z.coerce.number().int().min(0).default(0),
};

export const odometerCorrectionListQuerySchema = z.object({
  vehicle_id: id.optional(),
  recorded_after: moment.optional(),
  recorded_before: moment.optional(),
  ...page,
});
export type OdometerCorrectionListQuery = z.infer<typeof odometerCorrectionListQuerySchema>;

export const odometerCorrectionDeletionQuerySchema = z.object({ deleted_after: moment.optional(), ...page });
export type OdometerCorrectionDeletionQuery = z.infer<typeof odometerCorrectionDeletionQuerySchema>;

/** What is stored for a correction; text the sender left out gets its default. */
export function odometerCorrectionValues(input: OdometerCorrectionInput): Row {
  return {
    id: input.id,
    vehicle_id: input.vehicle_id,
    recorded_at: new Date(input.recorded_at).toISOString(),
    previous_reading_kilometers: input.previous_reading_kilometers ?? null,
    reading_kilometers: input.reading_kilometers,
    source: input.source ? input.source : 'Manual correction',
    note: input.note ?? '',
    client_updated_at: new Date(input.client_updated_at).toISOString(),
  };
}

/** A stored correction as the API returns it: without the owner. */
export function odometerCorrectionResponse(row: Row): Row {
  const { user_id: _owner, ...rest } = row;
  return rest;
}

/** Answer to a copy that is older than the stored one: nothing was overwritten, and the sender is told. */
export function staleCorrectionBody(serverClientUpdatedAt: string) {
  return {
    detail: {
      code: 'newer_copy_stored' as const,
      server_client_updated_at: serverClientUpdatedAt,
      message: 'A newer copy of this odometer correction is already stored. Fetch it; nothing was overwritten.',
    },
  };
}
