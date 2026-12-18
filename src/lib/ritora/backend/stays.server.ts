import { allowsLocationStays, stayResponse, type LocationStayInput, type LocationStayListQuery } from './schemas';
import { tripIsDeleted } from './records.server';
import { fail, type Caller } from './supabase.server';

type Row = Record<string, unknown>;
type DbError = { message: string; code?: string } | null;

const TABLE = 'ritora_location_stays';

function rows<T>(result: { data: T; error: DbError }, what: string): T {
  if (result.error) {
    if (result.error.message.includes('account is deleted')) throw fail(401, 'This account no longer exists.');
    throw new Error(`${what}: ${result.error.message}`);
  }
  return result.data;
}

/** For a write, a removed trip answers 410 so the sender stops retrying; a read just finds nothing. */
async function requireTrip(caller: Caller, tripId: string, writing = false): Promise<boolean> {
  const trip = rows(await caller.db.from('ritora_trips').select('id, classification').eq('user_id', caller.userId).eq('id', tripId).maybeSingle(), 'read trip');
  if (trip) {
    const allowed = allowsLocationStays(trip.classification);
    if (writing && !allowed) throw fail(403, 'Location visits are only available for business trips.');
    return allowed;
  }
  if (writing && (await tripIsDeleted(caller, tripId))) throw fail(410, 'The trip of this location visit has been deleted; the visit is not stored.');
  throw fail(404, 'Trip not found.');
}

async function findStay(caller: Caller, id: string): Promise<Row | null> {
  return rows(await caller.db.from(TABLE).select('*').eq('user_id', caller.userId).eq('id', id).maybeSingle(), 'read location stay') as Row | null;
}

/** The stays of one trip, in the order the driver arrived. */
export async function listTripStays(caller: Caller, tripId: string): Promise<Row[]> {
  if (!(await requireTrip(caller, tripId))) return [];
  const found = rows(
    await caller.db.from(TABLE).select('*').eq('user_id', caller.userId).eq('trip_id', tripId).order('arrived_at', { ascending: true }).order('id', { ascending: true }).limit(1000),
    'list trip location stays',
  ) as Row[];
  return found.map(stayResponse);
}

/** All stays of the caller, newest arrival first; a bare page like GET /trips. */
export async function listStays(caller: Caller, query: LocationStayListQuery): Promise<Row[]> {
  let request = caller.db.from(TABLE).select('*, ritora_trips!inner(classification)').eq('user_id', caller.userId).eq('ritora_trips.classification', 'business');
  if (query.arrived_after) request = request.gte('arrived_at', new Date(query.arrived_after).toISOString());
  if (query.arrived_before) request = request.lt('arrived_at', new Date(query.arrived_before).toISOString());
  const found = rows(
    await request.order('arrived_at', { ascending: false }).order('id', { ascending: true }).range(query.offset, query.offset + query.limit - 1),
    'list location stays',
  ) as Row[];
  return found.map(({ ritora_trips: _trip, ...row }) => stayResponse(row));
}

/**
 * Stores the stay as sent. Repeating the call changes nothing, and a copy that is older than
 * the stored one (by client_updated_at) is ignored by the database itself, so a late retry of
 * "arrived" cannot wipe a departure that is already known. A removed stay is answered with 410.
 */
export async function putStay(caller: Caller, tripId: string, stayId: string, input: LocationStayInput): Promise<{ row: Row; created: boolean }> {
  if (input.id !== stayId) throw fail(422, 'The id in the address and in the data do not match.');
  await requireTrip(caller, tripId, true);
  const otherTrip = fail(409, 'This location visit belongs to another trip.');
  const existing = await findStay(caller, stayId);
  if (existing && existing['trip_id'] !== tripId) throw otherTrip;

  const result = await caller.db
    .from(TABLE)
    .upsert(
      {
        user_id: caller.userId,
        id: stayId,
        trip_id: tripId,
        arrived_at: new Date(input.arrived_at).toISOString(),
        departed_at: input.departed_at ? new Date(input.departed_at).toISOString() : null,
        latitude: input.latitude,
        longitude: input.longitude,
        address: input.address,
        detection_method: input.detection_method,
        client_updated_at: new Date(input.client_updated_at).toISOString(),
      },
      { onConflict: 'user_id,id' },
    )
    .select('*')
    .maybeSingle();
  if (result.error?.message.includes('only available for business trips') || result.error?.code === '42501') throw fail(403, 'Location visits are only available for business trips.');
  if (result.error?.message.includes('belongs to another trip')) throw otherTrip;
  // The trip went away between the check above and this write: say 410 when it was removed, so the sender stops.
  if (result.error?.code === '23503') {
    await requireTrip(caller, tripId, true);
    throw fail(404, 'Trip not found.');
  }
  const written = rows(result, 'store location stay') as Row | null;
  if (written) return { row: stayResponse(written), created: !existing };

  // The database kept the newer copy it already had, or the stay was removed earlier and stays removed.
  const kept = await findStay(caller, stayId);
  if (!kept) throw fail(410, 'This location visit has been deleted and will not be stored again.');
  return { row: stayResponse(kept), created: false };
}

/** Removing a stay that is already gone is fine, so a retried removal never fails. */
export async function deleteStay(caller: Caller, tripId: string, stayId: string): Promise<void> {
  rows(await caller.db.from(TABLE).delete().eq('user_id', caller.userId).eq('trip_id', tripId).eq('id', stayId), 'delete location stay');
}

/** Every stay of the caller, for the account export. */
export async function exportStays(caller: Caller): Promise<Row[]> {
  const out: Row[] = [];
  for (;;) {
    const page = rows(
      await caller.db.from(TABLE).select('*, ritora_trips!inner(classification)').eq('user_id', caller.userId).eq('ritora_trips.classification', 'business').order('arrived_at', { ascending: true }).order('id', { ascending: true }).range(out.length, out.length + 499),
      'export location stays',
    ) as Row[];
    out.push(...page.map(({ ritora_trips: _trip, ...row }) => stayResponse(row)));
    if (page.length < 500) return out;
  }
}
