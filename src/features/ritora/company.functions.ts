import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { exportRequestSchema } from '@/lib/ritora/rules';

async function core() { return import('@/lib/ritora/core.server'); }
function message(e: unknown) { return e instanceof Error ? e.message : 'Er ging iets mis.'; }

export const getCompany = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const c = await core(); const caller = await c.userCaller(context.supabase, context.userId, null, true);
  const db = context.supabase;
  const [tenant, members, devices, exports, vehicles] = await Promise.all([
    db.from('tenants').select('id,name').eq('id', caller.tenantId).single(),
    db.from('tenant_members').select('id,user_id,role,created_at').eq('tenant_id', caller.tenantId).order('created_at'),
    db.from('devices').select('id,name,platform,status,vehicle_id,created_at,last_seen_at,revoked_at,credential_prefix').eq('tenant_id', caller.tenantId).order('created_at', { ascending: false }),
    db.from('export_jobs').select('id,format,period_from,period_to,vehicle_ids,recipient_email,status,email_status,summary,created_at,requested_by,requested_by_device').eq('tenant_id', caller.tenantId).order('created_at', { ascending: false }).limit(50),
    db.from('vehicles').select('id,name,registration').eq('tenant_id', caller.tenantId).is('archived_at', null).order('created_at'),
  ]);
  for (const r of [tenant, members, devices, exports, vehicles]) if (r.error) throw new Error(r.error.message);
  if (!tenant.data) throw new Error('Administratie niet gevonden.');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const emails = new Map<string, string>();
  for (const m of members.data ?? []) { const u = await supabaseAdmin.auth.admin.getUserById(m.user_id); emails.set(m.user_id, u.data.user?.email ?? 'Onbekend'); }
  return { tenant: tenant.data, role: caller.role, userId: context.userId, members: (members.data ?? []).map(m => ({ ...m, email: emails.get(m.user_id) ?? '' })), devices: devices.data ?? [], exports: exports.data ?? [], vehicles: vehicles.data ?? [] };
});

async function owner(context: { supabase: Parameters<Awaited<ReturnType<typeof core>>['userCaller']>[0]; userId: string }) {
  const c = await core(); const caller = await c.userCaller(context.supabase, context.userId, null, true); c.requirePermission(caller, 'manage'); return caller;
}

export const renameTenant = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).validator(z.object({ name: z.string().trim().min(1).max(200) })).handler(async ({ data, context }) => {
  try { const caller = await owner(context); const r = await context.supabase.from('tenants').update({ name: data.name }).eq('id', caller.tenantId); if (r.error) throw new Error(r.error.message); return { ok: true }; } catch (e) { throw new Error(message(e)); }
});

export const addMember = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).validator(z.object({ email: z.string().trim().email().max(320), role: z.enum(['OWNER', 'EDITOR', 'VIEWER']) })).handler(async ({ data, context }) => {
  try {
    const caller = await owner(context);
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    let found: string | null = null;
    for (let page = 1; page <= 20 && !found; page++) {
      const r = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
      found = r.data.users.find(u => u.email?.toLowerCase() === data.email.toLowerCase())?.id ?? null;
      if (r.data.users.length < 200) break;
    }
    if (!found) throw new Error('Deze persoon heeft nog geen account. Vraag om eerst een account aan te maken.');
    const ins = await supabaseAdmin.from('tenant_members').insert({ tenant_id: caller.tenantId, user_id: found, role: data.role });
    if (ins.error) throw new Error(ins.error.code === '23505' ? 'Deze persoon is al lid.' : ins.error.message);
    return { ok: true };
  } catch (e) { throw new Error(message(e)); }
});

export const setMemberRole = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).validator(z.object({ member_id: z.string().uuid(), role: z.enum(['OWNER', 'EDITOR', 'VIEWER']).nullable() })).handler(async ({ data, context }) => {
  try {
    const caller = await owner(context);
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const q = data.role ? supabaseAdmin.from('tenant_members').update({ role: data.role }) : supabaseAdmin.from('tenant_members').delete();
    const r = await q.eq('id', data.member_id).eq('tenant_id', caller.tenantId).select('id');
    if (r.error) throw new Error(r.error.message); if (!r.data?.length) throw new Error('Lid niet gevonden.');
    return { ok: true };
  } catch (e) { throw new Error(message(e)); }
});

export const lookupPairingCode = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).validator(z.object({ code: z.string().trim().min(6).max(200) })).handler(async ({ data, context }) => {
  try { const caller = await owner(context); return await (await core()).lookupPairing(caller, data.code); } catch (e) { throw new Error(message(e)); }
});
export const decidePairingCode = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).validator(z.object({ code: z.string().trim().min(6).max(200), approve: z.boolean(), vehicle_id: z.string().uuid().nullable() })).handler(async ({ data, context }) => {
  try { const caller = await owner(context); return await (await core()).decidePairing(caller, data.code, { approve: data.approve, vehicle_id: data.vehicle_id }); } catch (e) { throw new Error(message(e)); }
});
export const revokeDeviceFn = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).validator(z.object({ device_id: z.string().uuid() })).handler(async ({ data, context }) => {
  try { const c = await core(); const caller = await c.userCaller(context.supabase, context.userId, null, true); return await c.revokeDevice(caller, data.device_id); } catch (e) { throw new Error(message(e)); }
});
export const requestExportFn = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).validator(exportRequestSchema).handler(async ({ data, context }) => {
  try { const c = await core(); const caller = await c.userCaller(context.supabase, context.userId, null, true); return await c.requestExport(caller, data); } catch (e) { throw new Error(message(e)); }
});
export const exportLinkFn = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).validator(z.object({ id: z.string().uuid() })).handler(async ({ data, context }) => {
  try { const c = await core(); const caller = await c.userCaller(context.supabase, context.userId, null, true); const j = await c.getExport(caller, data.id); return { url: j.download_url }; } catch (e) { throw new Error(message(e)); }
});
