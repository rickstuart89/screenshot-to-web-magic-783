import { z } from 'zod';

/** Shared RITORA rules: used by the web app, the /v1 API and the tests. Browser-safe. */
export type TenantRole = 'OWNER' | 'EDITOR' | 'VIEWER';
export type Permission = 'read' | 'write' | 'export' | 'manage';

const matrix: Record<TenantRole, Permission[]> = {
  OWNER: ['read', 'write', 'export', 'manage'],
  EDITOR: ['read', 'write', 'export'],
  VIEWER: ['read', 'export'],
};
export function can(role: TenantRole | null | undefined, permission: Permission): boolean {
  return role ? matrix[role].includes(permission) : false;
}
export const roleLabel: Record<TenantRole, string> = { OWNER: 'Eigenaar', EDITOR: 'Bewerker', VIEWER: 'Lezer' };

export const PAIRING_TTL_SECONDS = 300;
export const PAIRING_MAX_ATTEMPTS = 5;
export type PairingState = { status: 'pending' | 'approved' | 'confirmed' | 'rejected'; expires_at: string; failed_attempts: number };
/** Why a challenge cannot be used right now, or null when it is usable. */
export function pairingBlock(c: PairingState, now = Date.now()): 'expired' | 'used' | 'locked' | 'rejected' | null {
  if (c.status === 'confirmed') return 'used';
  if (c.status === 'rejected') return 'rejected';
  if (c.failed_attempts >= PAIRING_MAX_ATTEMPTS) return 'locked';
  if (Date.parse(c.expires_at) <= now) return 'expired';
  return null;
}

const text = z.string().trim().max(2000);
const dateTime = z.string().datetime({ offset: true });
const num = z.number().finite().nonnegative();
export const classificationSchema = z.enum(['unclassified', 'business', 'private', 'mixed']);
export const distanceSourceSchema = z.enum(['manual', 'odometer', 'gps', 'vehicle']);

export const tripDataSchema = z.object({
  vehicle_id: z.string().uuid(),
  start_at: dateTime,
  end_at: dateTime.nullable(),
  start_location: text,
  end_location: text,
  start_odometer: num.nullable(),
  end_odometer: num.nullable(),
  distance: num,
  distance_source: distanceSourceSchema,
  classification: classificationSchema,
  business_purpose: text,
  private_detour_km: num,
  notes: text,
  project_id: z.string().uuid().nullable(),
}).partial().strict();

export const vehicleDataSchema = z.object({
  name: text.min(1),
  brand: text,
  model: text,
  registration: text,
  vin: text,
  fuel: text,
  start_odometer: num,
  odometer: num,
  usage_start: z.string().date().nullable(),
  usage_end: z.string().date().nullable(),
}).partial().strict();

export const mutationSchema = z.object({
  mutation_id: z.string().uuid(),
  idempotency_key: z.string().min(8).max(200),
  entity: z.enum(['trip', 'vehicle']),
  op: z.enum(['create', 'update', 'delete']),
  id: z.string().uuid().optional(),
  base_revision: z.number().int().positive().optional(),
  data: z.record(z.string(), z.unknown()).default({}),
  reason: z.string().trim().max(1000).optional(),
}).superRefine((m, ctx) => {
  const parsed = (m.entity === 'trip' ? tripDataSchema : vehicleDataSchema).safeParse(m.data);
  if (!parsed.success) ctx.addIssue({ code: 'custom', path: ['data'], message: parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; ') });
  if (m.op !== 'create' && (!m.id || m.base_revision === undefined)) ctx.addIssue({ code: 'custom', message: 'id en base_revision zijn verplicht bij update en delete.' });
  if (m.op === 'create' && m.entity === 'trip') {
    const d = m.data;
    if (typeof d['vehicle_id'] !== 'string' || typeof d['start_at'] !== 'string') ctx.addIssue({ code: 'custom', message: 'vehicle_id en start_at zijn verplicht.' });
  }
  if (m.op === 'delete' && !m.reason) ctx.addIssue({ code: 'custom', message: 'Geef een reden op.' });
  const d = m.data;
  if (typeof d['start_at'] === 'string' && typeof d['end_at'] === 'string' && Date.parse(d['end_at']) <= Date.parse(d['start_at'])) ctx.addIssue({ code: 'custom', message: 'Eindtijd moet na de starttijd liggen.' });
  if (typeof d['start_odometer'] === 'number' && typeof d['end_odometer'] === 'number' && d['end_odometer'] < d['start_odometer']) ctx.addIssue({ code: 'custom', message: 'De eindstand mag niet lager zijn dan de beginstand.' });
});
export type Mutation = z.infer<typeof mutationSchema>;
export const pushSchema = z.object({ mutations: z.array(mutationSchema).min(1).max(100) });

export const exportRequestSchema = z.object({
  format: z.enum(['pdf', 'csv']),
  period_from: z.string().date(),
  period_to: z.string().date(),
  vehicle_ids: z.array(z.string().uuid()).min(1).max(50),
  recipient_email: z.string().trim().email().max(320),
}).refine(v => v.period_to >= v.period_from, { message: 'Einddatum moet na de begindatum liggen.' });

/** Outcome of a mutation as stored by the database engine. */
export type MutationResult = { status: 'applied' | 'conflict' | 'not_found'; mutation_id: string; entity: string; id: string; revision: number | null; record: Record<string, unknown> | null; replayed?: boolean };
export function httpStatusFor(r: MutationResult): number { return r.status === 'conflict' ? 409 : r.status === 'not_found' ? 404 : r.replayed ? 200 : 201; }

/** Which report rows miss information the report must disclose. */
export function missingFields(t: { start_location: string; end_location: string; start_odometer: number | null; end_odometer: number | null; classification: string; business_purpose: string; end_at: string | null }): string[] {
  const out: string[] = [];
  if (!t.end_at) out.push('eindtijd');
  if (!t.start_location.trim()) out.push('vertrekadres');
  if (!t.end_location.trim()) out.push('bestemming');
  if (t.start_odometer === null || t.end_odometer === null) out.push('tellerstand');
  if (t.classification === 'unclassified') out.push('classificatie');
  if ((t.classification === 'business' || t.classification === 'mixed') && !t.business_purpose.trim()) out.push('zakelijk doel');
  return out;
}

export function toHex(bytes: ArrayBuffer | Uint8Array) { return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join(''); }
export async function sha256(value: string) { return toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))); }
export function randomToken(bytes = 32) { const a = new Uint8Array(bytes); crypto.getRandomValues(a); return toHex(a); }
const codeAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function manualCode() { const a = new Uint8Array(8); crypto.getRandomValues(a); const s = [...a].map(b => codeAlphabet[b % codeAlphabet.length]).join(''); return `${s.slice(0, 4)}-${s.slice(4)}`; }
export const normalizeCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '');
