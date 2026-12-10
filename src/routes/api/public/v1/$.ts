import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { pushSchema, mutationSchema, exportRequestSchema, tripDataSchema, vehicleDataSchema, httpStatusFor } from '@/lib/ritora/rules';
import openapi from '@/lib/ritora/openapi.json';

/** RITORA REST API v1. Every handler authenticates the caller itself (user session or device credential). */
const uuid = z.string().uuid();
const pairStart = z.object({ device_name: z.string().trim().min(1).max(120), platform: z.string().trim().min(1).max(60), install_id: z.string().trim().min(8).max(200) });
const pollSecret = z.object({ poll_secret: z.string().min(16).max(200) });
const confirmBody = pollSecret.extend({ parked: z.boolean() });
const writeBody = z.object({ idempotency_key: z.string().min(8).max(200), mutation_id: uuid.optional(), base_revision: z.number().int().positive().optional(), data: z.record(z.string(), z.unknown()).default({}), reason: z.string().trim().max(1000).optional() });

async function json(request: Request) { try { return await request.json(); } catch { return null; } }
function bad(err: z.ZodError) { return Response.json({ error: { code: 'invalid', message: err.issues.map(i => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ') } }, { status: 422 }); }

async function handle(request: Request, splat: string): Promise<Response> {
  const core = await import('@/lib/ritora/core.server');
  const method = request.method; const url = new URL(request.url); const seg = splat.split('/').filter(Boolean);
  try {
    if (seg[0] === 'openapi.json' && method === 'GET') return Response.json(openapi);
    // Unauthenticated device pairing endpoints: guarded by one-time challenge + poll secret.
    if (seg[0] === 'pairing' && seg[1] === 'challenges') {
      if (seg.length === 2 && method === 'POST') { const p = pairStart.safeParse(await json(request)); if (!p.success) return bad(p.error); return Response.json(await core.createPairingChallenge(p.data, url.origin), { status: 201 }); }
      const id = uuid.safeParse(seg[2]); if (!id.success) return Response.json({ error: { code: 'not_found', message: 'Niet gevonden.' } }, { status: 404 });
      if (seg.length === 3 && method === 'GET') { return Response.json(await core.pairingStatus(id.data, request.headers.get('x-poll-secret') ?? '')); }
      if (seg[3] === 'confirm' && method === 'POST') { const p = confirmBody.safeParse(await json(request)); if (!p.success) return bad(p.error); return Response.json(await core.confirmPairing(id.data, p.data.poll_secret, p.data.parked), { status: 201 }); }
    }
    const caller = await core.resolveCaller(request);
    const entity = seg[0] === 'vehicles' ? 'vehicle' : seg[0] === 'trips' ? 'trip' : null;
    if (entity) {
      if (seg.length === 1 && method === 'GET') {
        if (entity === 'vehicle') return Response.json({ data: await core.listVehicles(caller) });
        const limit = Math.min(500, Math.max(1, Number(url.searchParams.get('limit') ?? 100) || 100));
        return Response.json({ data: await core.listTrips(caller, { from: url.searchParams.get('from'), to: url.searchParams.get('to'), vehicleId: url.searchParams.get('vehicle_id'), limit }) });
      }
      const id = seg[1] ? uuid.safeParse(seg[1]) : null;
      if (seg.length === 2 && id?.success && method === 'GET') return Response.json({ data: await core.getRecord(caller, entity, id.data) });
      if ((seg.length === 1 && method === 'POST') || (seg.length === 2 && id?.success && (method === 'PATCH' || method === 'DELETE'))) {
        const body = writeBody.safeParse((await json(request)) ?? {}); if (!body.success) return bad(body.error);
        const dataCheck = (entity === 'trip' ? tripDataSchema : vehicleDataSchema).safeParse(body.data.data); if (!dataCheck.success) return bad(dataCheck.error);
        const m = mutationSchema.safeParse({ ...body.data, mutation_id: body.data.mutation_id ?? crypto.randomUUID(), entity, op: method === 'POST' ? 'create' : method === 'PATCH' ? 'update' : 'delete', id: method === 'POST' ? (typeof body.data.data['id'] === 'string' ? body.data.data['id'] : undefined) : id?.data });
        if (!m.success) return bad(m.error);
        const r = await core.applyMutation(caller, m.data);
        return Response.json(r, { status: httpStatusFor(r) });
      }
    }
    if (seg[0] === 'sync' && seg[1] === 'push' && method === 'POST') { const p = pushSchema.safeParse(await json(request)); if (!p.success) return bad(p.error); return Response.json(await core.pushMutations(caller, p.data.mutations)); }
    if (seg[0] === 'sync' && seg[1] === 'pull' && method === 'GET') {
      const cursor = Number(url.searchParams.get('cursor') ?? 0); const limit = Math.min(500, Math.max(1, Number(url.searchParams.get('limit') ?? 200) || 200));
      if (!Number.isSafeInteger(cursor) || cursor < 0) return Response.json({ error: { code: 'invalid', message: 'Ongeldige cursor.' } }, { status: 422 });
      return Response.json(await core.pullChanges(caller, cursor, limit));
    }
    if (seg[0] === 'devices' && seg[1] === 'me') {
      if (caller.kind !== 'device') return Response.json({ error: { code: 'forbidden', message: 'Alleen voor apparaten.' } }, { status: 403 });
      if (seg.length === 2 && method === 'DELETE') return Response.json(await core.revokeDevice(caller, caller.deviceId));
      if (seg[2] === 'rotate' && method === 'POST') return Response.json(await core.rotateDeviceCredential(caller));
    }
    if (seg[0] === 'exports') {
      if (seg.length === 1 && method === 'POST') { const p = exportRequestSchema.safeParse(await json(request)); if (!p.success) return bad(p.error); return Response.json(await core.requestExport(caller, p.data), { status: 201 }); }
      const id = uuid.safeParse(seg[1]); if (seg.length === 2 && id.success && method === 'GET') return Response.json(await core.getExport(caller, id.data));
    }
    return Response.json({ error: { code: 'not_found', message: 'Onbekend endpoint.' } }, { status: 404 });
  } catch (e) { return core.errorResponse(e); }
}

const h = ({ request, params }: { request: Request; params: { _splat?: string } }) => handle(request, params._splat ?? '');
export const Route = createFileRoute('/api/public/v1/$')({ server: { handlers: { GET: h, POST: h, PATCH: h, DELETE: h } } });
