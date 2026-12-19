import {
  odometerCorrectionResponse,
  odometerCorrectionValues,
  staleCorrectionBody,
  type OdometerCorrectionDeletionQuery,
  type OdometerCorrectionInput,
  type OdometerCorrectionListQuery,
} from './schemas';
import { ApiError, fail, type Caller } from './supabase.server';

type Row = Record<string, unknown>;
type DbError = { message: string; code?: string } | null;

const TABLE = 'ritora_odometer_corrections';
const OTHER_VEHICLE = 'This odometer correction belongs to another vehicle.';

function rows<T>(result: { data: T; error: DbError }, what: string): T {
  if (result.error) {
    if (result.error.message.includes('account is deleted')) throw fail(401, 'This account no longer exists.');
    throw new Error(`${what}: ${result.error.message}`);
  }
  return result.data;
}

async function requireVehicle(caller: Caller, vehicleId: string): Promise<void> {
  const vehicle = rows(await caller.db.from('ritora_vehicles').select('id').eq('user_id', caller.userId).eq('id', vehicleId).maybeSingle(), 'read vehicle');
  if (!vehicle) throw fail(404, 'Vehicle not found.');
}

async function findCorrection(caller: Caller, id: string): Promise<Row | null> {
  return rows(await caller.db.from(TABLE).select('*').eq('user_id', caller.userId).eq('id', id).maybeSingle(), 'read odometer correction') as Row | null;
}

/** The caller's corrections, oldest first; a bare page like GET /trips. */
export async function listCorrections(caller: Caller, query: OdometerCorrectionListQuery): Promise<Row[]> {
  let request = caller.db.from(TABLE).select('*').eq('user_id', caller.userId);
  if (query.vehicle_id) request = request.eq('vehicle_id', query.vehicle_id);
  if (query.recorded_after) request = request.gte('recorded_at', new Date(query.recorded_after).toISOString());
  if (query.recorded_before) request = request.lt('recorded_at', new Date(query.recorded_before).toISOString());
  const found = rows(
    await request.order('recorded_at', { ascending: true }).order('id', { ascending: true }).range(query.offset, query.offset + query.limit - 1),
    'list odometer corrections',
  ) as Row[];
  return found.map(odometerCorrectionResponse);
}

export async function listVehicleCorrections(caller: Caller, vehicleId: string, query: OdometerCorrectionListQuery): Promise<Row[]> {
  await requireVehicle(caller, vehicleId);
  return listCorrections(caller, { ...query, vehicle_id: vehicleId });
}

/**
 * Stores the correction as sent. Repeating the call changes nothing. A copy older than the stored
 * one (by client_updated_at) is refused by the database itself and answered with 409, a removed
 * correction with 410. The vehicle's current reading and its trips are never touched here.
 */
export async function putCorrection(caller: Caller, vehicleId: string, correctionId: string, input: OdometerCorrectionInput): Promise<{ row: Row; created: boolean }> {
  if (input.id !== correctionId || input.vehicle_id !== vehicleId) throw fail(422, 'The ids in the address and in the data do not match.');
  await requireVehicle(caller, vehicleId);
  const existing = await findCorrection(caller, correctionId);
  if (existing && existing['vehicle_id'] !== vehicleId) throw fail(409, OTHER_VEHICLE);

  const result = await caller.db
    .from(TABLE)
    .upsert({ ...odometerCorrectionValues(input), user_id: caller.userId }, { onConflict: 'user_id,id' })
    .select('*')
    .maybeSingle();
  if (result.error?.message.includes('belongs to another vehicle')) throw fail(409, OTHER_VEHICLE);
  // The vehicle went away between the check above and this write.
  if (result.error?.code === '23503') throw fail(404, 'Vehicle not found.');
  const written = rows(result, 'store odometer correction') as Row | null;
  if (written) return { row: odometerCorrectionResponse(written), created: !existing };

  // The database wrote nothing: the correction was removed earlier, or it already holds a newer copy.
  const kept = await findCorrection(caller, correctionId);
  if (!kept) throw fail(410, 'This odometer correction has been deleted and will not be stored again.');
  throw new ApiError(409, staleCorrectionBody(String(kept['client_updated_at'])));
}

/** Removing a correction that is already gone, or that never arrived, succeeds too and is remembered. */
export async function deleteCorrection(caller: Caller, vehicleId: string, correctionId: string): Promise<void> {
  // No correction or vehicle can have a longer id, so there is nothing to remove or remember.
  if (correctionId.length > 100 || vehicleId.length > 100) return;
  const result = await caller.db.rpc('ritora_delete_odometer_correction', { p_vehicle_id: vehicleId, p_id: correctionId });
  if (result.error?.message.includes('belongs to another vehicle')) throw fail(409, OTHER_VEHICLE);
  rows(result, 'delete odometer correction');
}

/** The ids of removed corrections, oldest removal first, so a client can catch up from where it stopped. */
export async function listCorrectionDeletions(caller: Caller, query: OdometerCorrectionDeletionQuery): Promise<Row[]> {
  let request = caller.db.from('ritora_odometer_correction_deletions').select('id, vehicle_id, deleted_at').eq('user_id', caller.userId);
  if (query.deleted_after) request = request.gte('deleted_at', new Date(query.deleted_after).toISOString());
  return rows(
    await request.order('deleted_at', { ascending: true }).order('id', { ascending: true }).range(query.offset, query.offset + query.limit - 1),
    'list odometer correction deletions',
  ) as Row[];
}

/** Every correction of the caller, for the account export. */
export async function exportCorrections(caller: Caller): Promise<Row[]> {
  const out: Row[] = [];
  for (;;) {
    const found = await listCorrections(caller, { limit: 500, offset: out.length });
    out.push(...found);
    if (found.length < 500) return out;
  }
}
