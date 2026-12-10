import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database, Json } from '@/integrations/supabase/types';
import { can, type Mutation, type MutationResult, type Permission, type TenantRole, PAIRING_TTL_SECONDS, pairingBlock, sha256, randomToken, manualCode, normalizeCode, missingFields } from './rules';

type Db = SupabaseClient<Database>;
export type Caller =
  | { kind: 'user'; userId: string; db: Db; tenantId: string; role: TenantRole }
  | { kind: 'device'; deviceId: string; tenantId: string; role: TenantRole };

export class ApiError extends Error { constructor(public status: number, public code: string, message: string) { super(message); } }

async function admin(): Promise<Db> { return (await import('@/integrations/supabase/client.server')).supabaseAdmin; }

export function userClient(token: string): Db {
  const url = process.env['SUPABASE_URL']; const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new ApiError(500, 'config', 'Server is niet geconfigureerd.');
  return createClient<Database>(url, key, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false, autoRefreshToken: false } });
}

/** Resolve the caller from a user session token or a device credential. The tenant always comes from the server. */
export async function resolveCaller(request: Request): Promise<Caller> {
  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) throw new ApiError(401, 'unauthorized', 'Authorization header ontbreekt.');
  if (token.startsWith('rtd_')) {
    const db = await admin();
    const { data } = await db.from('devices').select('id,tenant_id,status').eq('credential_hash', await sha256(token)).maybeSingle();
    if (!data || data.status !== 'active') throw new ApiError(401, 'unauthorized', 'Apparaatcredential is ongeldig of ingetrokken.');
    await db.from('devices').update({ last_seen_at: new Date().toISOString() }).eq('id', data.id);
    return { kind: 'device', deviceId: data.id, tenantId: data.tenant_id, role: 'EDITOR' };
  }
  const db = userClient(token);
  const { data: claims, error } = await db.auth.getClaims(token);
  const userId = claims?.claims.sub;
  if (error || !userId) throw new ApiError(401, 'unauthorized', 'Sessie is ongeldig.');
  return userCaller(db, userId, request.headers.get('x-tenant-id'));
}

export async function userCaller(db: Db, userId: string, requestedTenant: string | null, firstIfMany = false): Promise<Caller> {
  const { data, error } = await db.from('tenant_members').select('tenant_id,role,created_at').eq('user_id', userId).order('created_at');
  if (error) throw new ApiError(500, 'db', 'Lidmaatschap kon niet worden gelezen.');
  const rows = data ?? [];
  const match = requestedTenant ? rows.find(r => r.tenant_id === requestedTenant) : rows.length === 1 || firstIfMany ? rows[0] : undefined;
  if (requestedTenant && !match) throw new ApiError(403, 'forbidden', 'Geen toegang tot deze administratie.');
  if (!match) throw new ApiError(rows.length ? 400 : 403, rows.length ? 'tenant_required' : 'forbidden', rows.length ? 'Kies een administratie met de header X-Tenant-Id.' : 'Je hoort nog bij geen administratie.');
  return { kind: 'user', userId, db, tenantId: match.tenant_id, role: match.role };
}

export function requirePermission(caller: Caller, p: Permission) {
  if (!can(caller.role, p)) throw new ApiError(403, 'forbidden', 'Je rol staat deze actie niet toe.');
}
async function reader(caller: Caller): Promise<Db> { return caller.kind === 'user' ? caller.db : admin(); }

const tripFields = 'id,tenant_id,vehicle_id,project_id,status,start_at,end_at,start_location,end_location,start_odometer,end_odometer,distance,distance_source,classification,business_purpose,private_detour_km,notes,duration_seconds,device_id,revision,change_seq,updated_at,deleted_at,created_at';
const vehicleFields = 'id,tenant_id,name,brand,model,registration,vin,fuel,start_odometer,odometer,usage_start,usage_end,revision,change_seq,updated_at,archived_at,created_at';

export async function listVehicles(caller: Caller) {
  requirePermission(caller, 'read');
  const { data, error } = await (await reader(caller)).from('vehicles').select(vehicleFields).eq('tenant_id', caller.tenantId).order('created_at').limit(500);
  if (error) throw new ApiError(500, 'db', error.message); return data ?? [];
}
export async function getRecord(caller: Caller, entity: 'trip' | 'vehicle', id: string) {
  requirePermission(caller, 'read');
  const db = await reader(caller);
  const r = entity === 'trip' ? await db.from('trips').select(tripFields).eq('tenant_id', caller.tenantId).eq('id', id).maybeSingle() : await db.from('vehicles').select(vehicleFields).eq('tenant_id', caller.tenantId).eq('id', id).maybeSingle();
  if (r.error) throw new ApiError(500, 'db', r.error.message);
  if (!r.data) throw new ApiError(404, 'not_found', 'Niet gevonden.');
  return r.data;
}
export async function listTrips(caller: Caller, opts: { from?: string | null; to?: string | null; vehicleId?: string | null; limit: number }) {
  requirePermission(caller, 'read');
  let q = (await reader(caller)).from('trips').select(tripFields).eq('tenant_id', caller.tenantId).is('deleted_at', null).order('start_at', { ascending: false }).limit(opts.limit);
  if (opts.from) q = q.gte('start_at', opts.from);
  if (opts.to) q = q.lt('start_at', opts.to);
  if (opts.vehicleId) q = q.eq('vehicle_id', opts.vehicleId);
  const { data, error } = await q; if (error) throw new ApiError(500, 'db', error.message); return data ?? [];
}

/** Changes since a cursor: vehicles and trips share one sequence, so the cursor is the last change_seq returned. */
export async function pullChanges(caller: Caller, cursor: number, limit: number) {
  requirePermission(caller, 'read');
  const db = await reader(caller);
  const [v, t] = await Promise.all([
    db.from('vehicles').select(vehicleFields).eq('tenant_id', caller.tenantId).gt('change_seq', cursor).order('change_seq').limit(limit),
    db.from('trips').select(tripFields).eq('tenant_id', caller.tenantId).gt('change_seq', cursor).order('change_seq').limit(limit),
  ]);
  if (v.error || t.error) throw new ApiError(500, 'db', 'Wijzigingen konden niet worden gelezen.');
  const merged = [...(v.data ?? []).map(r => ({ entity: 'vehicle' as const, record: r })), ...(t.data ?? []).map(r => ({ entity: 'trip' as const, record: r }))]
    .sort((a, b) => a.record.change_seq - b.record.change_seq).slice(0, limit);
  const last = merged[merged.length - 1];
  return { changes: merged, next_cursor: String(last ? last.record.change_seq : cursor), has_more: merged.length === limit };
}

/** Apply one mutation through the shared database engine (idempotency, revisions, audit). */
export async function applyMutation(caller: Caller, m: Mutation): Promise<MutationResult> {
  requirePermission(caller, 'write');
  const args = { p_key: m.idempotency_key, p_mutation_id: m.mutation_id, p_entity: m.entity, p_op: m.op, p_id: m.id ?? (null as unknown as string), p_base_revision: m.base_revision ?? (null as unknown as number), p_data: m.data as Json, p_reason: m.reason ?? (null as unknown as string) };
  const r = caller.kind === 'user'
    ? await caller.db.rpc('apply_mutation', { ...args, p_tenant: caller.tenantId })
    : await (await admin()).rpc('apply_device_mutation', { ...args, p_device: caller.deviceId });
  if (r.error) throw new ApiError(r.error.code === '42501' ? 403 : 422, r.error.code === '42501' ? 'forbidden' : 'invalid', r.error.message);
  return r.data as unknown as MutationResult;
}
export async function pushMutations(caller: Caller, mutations: Mutation[]) {
  const results: Array<MutationResult | { status: 'rejected'; mutation_id: string; error: string }> = [];
  for (const m of mutations) {
    try { results.push(await applyMutation(caller, m)); }
    catch (e) { if (e instanceof ApiError && e.status === 403) throw e; results.push({ status: 'rejected', mutation_id: m.mutation_id, error: e instanceof Error ? e.message : 'Onbekende fout' }); }
  }
  return { results };
}

// ---------- Pairing ----------
export async function createPairingChallenge(input: { device_name: string; platform: string; install_id: string }, origin: string) {
  const db = await admin();
  const challenge = randomToken(32); const code = manualCode(); const pollSecret = randomToken(32);
  const expires = new Date(Date.now() + PAIRING_TTL_SECONDS * 1000).toISOString();
  const { data, error } = await db.from('pairing_challenges').insert({ challenge_hash: await sha256(challenge), manual_code_hash: await sha256(normalizeCode(code)), poll_secret_hash: await sha256(pollSecret), device_name: input.device_name, platform: input.platform, install_id: input.install_id, expires_at: expires }).select('id').single();
  if (error) throw new ApiError(500, 'db', 'Koppelcode kon niet worden gemaakt.');
  return { challenge_id: data.id, qr_payload: `${origin}/koppelen?c=${challenge}`, manual_code: code, poll_secret: pollSecret, expires_at: expires };
}
async function challengeByToken(token: string) {
  const db = await admin();
  const raw = token.trim();
  const byQr = await db.from('pairing_challenges').select('*').eq('challenge_hash', await sha256(raw)).maybeSingle();
  if (byQr.data) return byQr.data;
  const byCode = await db.from('pairing_challenges').select('*').eq('manual_code_hash', await sha256(normalizeCode(raw))).maybeSingle();
  return byCode.data;
}
const blockMessage = { expired: 'Deze koppelcode is verlopen. Vraag een nieuwe code aan in de auto.', used: 'Deze koppelcode is al gebruikt.', locked: 'Deze koppelcode is geblokkeerd na te veel pogingen.', rejected: 'Deze koppeling is geweigerd.' } as const;

export async function lookupPairing(caller: Caller, token: string) {
  requirePermission(caller, 'manage');
  const c = await challengeByToken(token);
  if (!c) throw new ApiError(404, 'not_found', 'Koppelcode niet gevonden.');
  const block = pairingBlock(c); if (block) throw new ApiError(410, block, blockMessage[block]);
  if (c.status !== 'pending') throw new ApiError(409, 'used', 'Deze koppeling is al goedgekeurd.');
  return { challenge_id: c.id, device_name: c.device_name, platform: c.platform, install_id_suffix: c.install_id.slice(-6), expires_at: c.expires_at };
}
export async function decidePairing(caller: Caller, token: string, decision: { approve: boolean; vehicle_id: string | null }) {
  requirePermission(caller, 'manage');
  const c = await challengeByToken(token);
  if (!c) throw new ApiError(404, 'not_found', 'Koppelcode niet gevonden.');
  const block = pairingBlock(c); if (block) throw new ApiError(410, block, blockMessage[block]);
  if (decision.vehicle_id) await getRecord(caller, 'vehicle', decision.vehicle_id);
  const db = await admin();
  const patch = decision.approve
    ? { status: 'approved', tenant_id: caller.tenantId, vehicle_id: decision.vehicle_id, approved_by: caller.kind === 'user' ? caller.userId : null, approved_at: new Date().toISOString() }
    : { status: 'rejected' };
  const { data } = await db.from('pairing_challenges').update(patch).eq('id', c.id).eq('status', 'pending').select('id').maybeSingle();
  if (!data) throw new ApiError(409, 'used', 'Deze koppeling is al afgehandeld.');
  return { ok: true };
}
async function challengeForDevice(id: string, pollSecret: string) {
  const db = await admin();
  const { data: c } = await db.from('pairing_challenges').select('*').eq('id', id).maybeSingle();
  if (!c) throw new ApiError(404, 'not_found', 'Koppeling niet gevonden.');
  if (c.poll_secret_hash !== await sha256(pollSecret)) {
    await db.from('pairing_challenges').update({ failed_attempts: c.failed_attempts + 1 }).eq('id', id);
    throw new ApiError(401, 'unauthorized', 'Ongeldig poll-geheim.');
  }
  return c;
}
export async function pairingStatus(id: string, pollSecret: string) {
  const c = await challengeForDevice(id, pollSecret);
  const block = pairingBlock(c);
  const db = await admin();
  const tenant = c.tenant_id ? (await db.from('tenants').select('name').eq('id', c.tenant_id).maybeSingle()).data : null;
  const vehicle = c.vehicle_id ? (await db.from('vehicles').select('name,registration').eq('id', c.vehicle_id).maybeSingle()).data : null;
  return { status: block ?? c.status, expires_at: c.expires_at, tenant_name: tenant?.name ?? null, vehicle: vehicle ?? null };
}
function newCredential() { const prefix = randomToken(4); return { prefix, token: `rtd_${prefix}_${randomToken(32)}` }; }
export async function confirmPairing(id: string, pollSecret: string, parked: boolean) {
  if (!parked) throw new ApiError(422, 'not_parked', 'Bevestig de koppeling alleen als het voertuig geparkeerd staat.');
  const c = await challengeForDevice(id, pollSecret);
  const block = pairingBlock(c); if (block) throw new ApiError(410, block, blockMessage[block]);
  if (c.status !== 'approved' || !c.tenant_id) throw new ApiError(409, 'not_approved', 'De koppeling is nog niet goedgekeurd in de webomgeving.');
  const db = await admin();
  const claimed = await db.from('pairing_challenges').update({ status: 'confirmed', confirmed_at: new Date().toISOString() }).eq('id', id).eq('status', 'approved').select('id').maybeSingle();
  if (!claimed.data) throw new ApiError(409, 'used', 'Deze koppelcode is al gebruikt.');
  const cred = newCredential();
  const { data: device, error } = await db.from('devices').insert({ tenant_id: c.tenant_id, vehicle_id: c.vehicle_id, name: c.device_name, platform: c.platform, install_id: c.install_id, credential_hash: await sha256(cred.token), credential_prefix: cred.prefix, approved_by: c.approved_by }).select('id,tenant_id,vehicle_id').single();
  if (error) throw new ApiError(500, 'db', 'Apparaat kon niet worden geregistreerd.');
  await db.from('pairing_challenges').update({ device_id: device.id }).eq('id', id);
  return { device_id: device.id, tenant_id: device.tenant_id, vehicle_id: device.vehicle_id, credential: cred.token };
}
export async function rotateDeviceCredential(caller: Caller) {
  if (caller.kind !== 'device') throw new ApiError(403, 'forbidden', 'Alleen een apparaat kan zijn credential roteren.');
  const cred = newCredential();
  const { error } = await (await admin()).from('devices').update({ credential_hash: await sha256(cred.token), credential_prefix: cred.prefix, rotated_at: new Date().toISOString() }).eq('id', caller.deviceId).eq('status', 'active');
  if (error) throw new ApiError(500, 'db', 'Roteren mislukt.');
  return { credential: cred.token };
}
export async function revokeDevice(caller: Caller, deviceId: string) {
  if (caller.kind === 'device' ? caller.deviceId !== deviceId : !can(caller.role, 'manage')) throw new ApiError(403, 'forbidden', 'Je mag dit apparaat niet ontkoppelen.');
  const { data } = await (await admin()).from('devices').update({ status: 'revoked', revoked_at: new Date().toISOString(), revoked_by: caller.kind === 'user' ? caller.userId : null }).eq('id', deviceId).eq('tenant_id', caller.tenantId).select('id').maybeSingle();
  if (!data) throw new ApiError(404, 'not_found', 'Apparaat niet gevonden.');
  return { ok: true };
}

// ---------- Exports ----------
type ExportInput = { format: 'pdf' | 'csv'; period_from: string; period_to: string; vehicle_ids: string[]; recipient_email: string };
const csvCell = (value: unknown) => { const s = String(value ?? ''); return '"' + (/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replaceAll('"', '""') + '"'; };
const classLabel: Record<string, string> = { unclassified: 'Niet geclassificeerd', business: 'Zakelijk', private: 'Prive', mixed: 'Gemengd' };
const sourceLabel: Record<string, string> = { manual: 'Handmatig', odometer: 'Tellerstand', gps: 'GPS', vehicle: 'Voertuig' };
const day = (s: string) => new Intl.DateTimeFormat('nl-NL', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Amsterdam' }).format(new Date(s));

export async function requestExport(caller: Caller, input: ExportInput) {
  requirePermission(caller, 'export');
  const db = await admin();
  const vehicles = (await db.from('vehicles').select('id,name,registration').eq('tenant_id', caller.tenantId).in('id', input.vehicle_ids)).data ?? [];
  if (vehicles.length !== new Set(input.vehicle_ids).size) throw new ApiError(403, 'forbidden', 'Een of meer voertuigen horen niet bij deze administratie.');
  const { data: job, error } = await db.from('export_jobs').insert({ tenant_id: caller.tenantId, requested_by: caller.kind === 'user' ? caller.userId : null, requested_by_device: caller.kind === 'device' ? caller.deviceId : null, format: input.format, period_from: input.period_from, period_to: input.period_to, vehicle_ids: input.vehicle_ids, recipient_email: input.recipient_email, status: 'processing' }).select('*').single();
  if (error) throw new ApiError(500, 'db', 'Export kon niet worden aangemaakt.');
  try {
    const end = new Date(Date.parse(input.period_to + 'T00:00:00Z') + 86400000).toISOString();
    const { data: trips } = await db.from('trips').select(tripFields).eq('tenant_id', caller.tenantId).in('vehicle_id', input.vehicle_ids).is('deleted_at', null).gte('start_at', input.period_from + 'T00:00:00Z').lt('start_at', end).order('start_at').limit(5000);
    const rows = (trips ?? []).map(t => ({ ...t, vehicle: vehicles.find(v => v.id === t.vehicle_id), missing: missingFields(t) }));
    const summary = { trips: rows.length, km_total: rows.reduce((s, r) => s + Number(r.distance), 0), km_business: rows.filter(r => r.classification === 'business').reduce((s, r) => s + Number(r.distance), 0), km_private: rows.filter(r => r.classification === 'private').reduce((s, r) => s + Number(r.distance), 0) + rows.reduce((s, r) => s + Number(r.private_detour_km), 0), incomplete: rows.filter(r => r.missing.length).length, sources: Object.fromEntries(Object.keys(sourceLabel).map(k => [k, rows.filter(r => r.distance_source === k).length])) };
    const header = ['Datum/tijd start', 'Datum/tijd eind', 'Voertuig', 'Kenteken', 'Vertrek', 'Bestemming', 'Begintellerstand', 'Eindtellerstand', 'Afstand km', 'Afstandsbron', 'Classificatie', 'Zakelijk doel', 'Prive omrij km', 'Toelichting', 'Ontbrekend'];
    const lines = rows.map(r => [day(r.start_at), r.end_at ? day(r.end_at) : '', r.vehicle?.name, r.vehicle?.registration, r.start_location, r.end_location, r.start_odometer ?? '', r.end_odometer ?? '', r.distance, sourceLabel[r.distance_source] ?? r.distance_source, classLabel[r.classification] ?? r.classification, r.business_purpose, r.private_detour_km, r.notes, r.missing.join(', ')]);
    const notice = 'Dit overzicht is gegenereerd uit de geregistreerde gegevens en garandeert geen fiscale compliance.';
    let body: Uint8Array | string; let type: string;
    if (input.format === 'csv') { body = [header, ...lines].map(l => l.map(csvCell).join(';')).join('\r\n') + `\r\n${csvCell(notice)}\r\n`; type = 'text/csv'; }
    else { body = await renderPdf({ title: `Rittenoverzicht ${input.period_from} t/m ${input.period_to}`, rows, summary, notice }); type = 'application/pdf'; }
    const path = `${caller.tenantId}/${job.id}.${input.format}`;
    const up = await db.storage.from('exports').upload(path, body, { contentType: type, upsert: false });
    if (up.error) throw new Error(up.error.message);
    const done = await db.from('export_jobs').update({ status: 'ready', file_path: path, summary: summary as unknown as Json, completed_at: new Date().toISOString(), email_status: 'sending' }).eq('id', job.id).select('*').single();
    const emailStatus = await sendExportEmail(job.id, input, path, summary);
    const final = await db.from('export_jobs').update({ email_status: emailStatus }).eq('id', job.id).select('*').single();
    return publicJob(final.data ?? done.data ?? job);
  } catch (e) {
    console.error('export failed', e);
    await db.from('export_jobs').update({ status: 'failed', error: 'Genereren mislukt.' }).eq('id', job.id);
    throw new ApiError(500, 'export_failed', 'Export kon niet worden gegenereerd.');
  }
}
async function sendExportEmail(jobId: string, input: ExportInput, path: string, summary: { trips: number; km_total: number }): Promise<string> {
  try {
    const db = await admin();
    const url = (await db.storage.from('exports').createSignedUrl(path, 86400)).data?.signedUrl;
    if (!url) return 'failed';
    const { sendTemplateEmail } = await import('@/lib/email-templates/send-email');
    const result = await sendTemplateEmail('export-ready', input.recipient_email, {
      templateData: { period: `${input.period_from} t/m ${input.period_to}`, format: input.format, trips: summary.trips, km: new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1 }).format(summary.km_total), url },
      idempotencyKey: `export-ready-${jobId}`,
    });
    return result.sent ? 'sent' : (result as { reason?: string }).reason === 'recipient_suppressed' ? 'suppressed' : 'failed';
  } catch (e) {
    console.error('export email failed', e);
    return 'failed';
  }
}
type JobRow = Database['public']['Tables']['export_jobs']['Row'];
function publicJob(j: JobRow) { const { file_path: _f, ...rest } = j; return rest; }
export async function getExport(caller: Caller, id: string) {
  requirePermission(caller, 'export');
  const db = await admin();
  const { data } = await db.from('export_jobs').select('*').eq('id', id).eq('tenant_id', caller.tenantId).maybeSingle();
  if (!data) throw new ApiError(404, 'not_found', 'Export niet gevonden.');
  let download_url: string | null = null;
  if (data.status === 'ready' && data.file_path) download_url = (await db.storage.from('exports').createSignedUrl(data.file_path, 900)).data?.signedUrl ?? null;
  return { ...publicJob(data), download_url, download_expires_in: download_url ? 900 : null };
}

type PdfRow = { start_at: string; end_at: string | null; start_location: string; end_location: string; distance: number; distance_source: string; classification: string; business_purpose: string; vehicle?: { name: string; registration: string } | undefined; missing: string[] };
async function renderPdf(input: { title: string; rows: PdfRow[]; summary: { trips: number; km_total: number; km_business: number; km_private: number; incomplete: number; sources: Record<string, number> }; notice: string }) {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const pdf = await PDFDocument.create(); const font = await pdf.embedFont(StandardFonts.Helvetica); const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const safe = (s: string) => s.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, '?');
  let page = pdf.addPage([842, 595]); let y = 555;
  const line = (t: string, x: number, size = 8, f = font) => page.drawText(safe(t).slice(0, 120), { x, y, size, font: f, color: rgb(0.1, 0.1, 0.1) });
  line('RITORA', 40, 16, bold); y -= 22; line(input.title, 40, 11, bold); y -= 16;
  const s = input.summary;
  line(`Ritten: ${s.trips}   Totaal: ${s.km_total.toFixed(1)} km   Zakelijk: ${s.km_business.toFixed(1)} km   Prive (incl. omrij): ${s.km_private.toFixed(1)} km   Onvolledig: ${s.incomplete}`, 40, 9); y -= 13;
  line(`Bronnen: ${Object.entries(s.sources).map(([k, n]) => `${sourceLabel[k] ?? k} ${n}`).join(', ')}`, 40, 9); y -= 20;
  const cols = [40, 130, 220, 330, 450, 510, 570, 640];
  const head = ['Start', 'Eind', 'Voertuig', 'Vertrek', 'Bestemming', 'Km', 'Bron', 'Classificatie / ontbrekend'];
  const drawHead = () => { head.forEach((h, i) => { const x = cols[i]; if (x !== undefined) line(h, x, 8, bold); }); y -= 12; };
  drawHead();
  for (const r of input.rows) {
    if (y < 50) { page = pdf.addPage([842, 595]); y = 555; drawHead(); }
    const cells = [day(r.start_at), r.end_at ? day(r.end_at) : '-', `${r.vehicle?.name ?? ''} ${r.vehicle?.registration ?? ''}`.slice(0, 20), r.start_location.slice(0, 24), r.end_location.slice(0, 12), Number(r.distance).toFixed(1), sourceLabel[r.distance_source] ?? r.distance_source, `${classLabel[r.classification] ?? r.classification}${r.missing.length ? ' - mist: ' + r.missing.join(', ') : ''}`.slice(0, 45)];
    cells.forEach((c, i) => { const x = cols[i]; if (x !== undefined) line(c, x); }); y -= 11;
  }
  y = 30; page.drawText(safe(input.notice), { x: 40, y, size: 7, font, color: rgb(0.35, 0.35, 0.35) });
  return pdf.save();
}

export function errorResponse(e: unknown) {
  if (e instanceof ApiError) return Response.json({ error: { code: e.code, message: e.message } }, { status: e.status });
  console.error(e);
  return Response.json({ error: { code: 'internal', message: 'Er ging iets mis.' } }, { status: 500 });
}
