import {
  mergeAuditEntries,
  provided,
  tripInsertValues,
  versionConflictBody,
  type TripCreateInput,
  type TripDeletionListQuery,
  type TripUpdateInput,
} from './schemas';
import { ApiError, fail, type Caller } from './supabase.server';

type Row = Record<string, unknown>;
type Table = 'ritora_vehicles' | 'ritora_customers' | 'ritora_projects' | 'ritora_trips';

const NOT_FOUND: Record<Table, string> = {
  ritora_vehicles: 'Voertuig niet gevonden.',
  ritora_customers: 'Klant niet gevonden.',
  ritora_projects: 'Project niet gevonden.',
  ritora_trips: 'Rit niet gevonden.',
};

/** Rows leave the API without the owner column and other storage-only fields. */
function publicRow(row: Row): Row {
  const { user_id: _owner, client_updated_at: _client, ...rest } = row;
  return rest;
}

function check<T>(result: { data: T; error: { message: string } | null }, what: string): T {
  if (result.error) {
    // The database refuses writes for an account that is being removed; its token may still be valid for a while.
    if (result.error.message.includes('account is deleted')) throw fail(401, 'Dit account bestaat niet meer.');
    throw new Error(`${what}: ${result.error.message}`);
  }
  return result.data;
}

async function findRow(caller: Caller, table: Table, id: string): Promise<Row | null> {
  return check(await caller.db.from(table).select('*').eq('user_id', caller.userId).eq('id', id).maybeSingle(), `read ${table}`) as Row | null;
}

const TRIP_GONE = 'Deze rit is verwijderd en wordt niet opnieuw opgeslagen.';

/** True when the caller removed this trip earlier; removing is final. */
export async function tripIsDeleted(caller: Caller, id: string): Promise<boolean> {
  const row = check(await caller.db.from('ritora_trip_deletions').select('id').eq('user_id', caller.userId).eq('id', id).maybeSingle(), 'read trip deletion');
  return row !== null;
}

async function refuseDeletedTrip(caller: Caller, id: string): Promise<void> {
  if (await tripIsDeleted(caller, id)) throw fail(410, TRIP_GONE);
}

export async function listRows(caller: Caller, table: Exclude<Table, 'ritora_trips'>, filter: Row = {}): Promise<Row[]> {
  let query = caller.db.from(table).select('*').eq('user_id', caller.userId);
  for (const [key, value] of Object.entries(filter)) query = query.eq(key, value);
  const rows = check(await query.order('created_at', { ascending: true }).order('id', { ascending: true }).limit(1000), `list ${table}`) as Row[];
  return rows.map(publicRow);
}

/** Only one vehicle can be the default one. */
async function clearOtherDefaults(caller: Caller, keepId: string): Promise<void> {
  check(
    await caller.db.from('ritora_vehicles').update({ is_default: false }).eq('user_id', caller.userId).eq('is_default', true).neq('id', keepId),
    'clear default vehicle',
  );
}

/** POST: creates the record; a repeated POST with the same id updates it, so a retried sync is harmless. */
export async function createRow(caller: Caller, table: Exclude<Table, 'ritora_trips'>, input: Row): Promise<Row> {
  const values = { ...provided(input), user_id: caller.userId };
  const row = check(await caller.db.from(table).upsert(values, { onConflict: 'user_id,id' }).select('*').single(), `create ${table}`) as Row;
  if (table === 'ritora_vehicles' && row['is_default'] === true) await clearOtherDefaults(caller, String(row['id']));
  return publicRow(row);
}

export async function updateRow(caller: Caller, table: Exclude<Table, 'ritora_trips'>, id: string, input: Row): Promise<Row> {
  if (input['id'] !== id) throw fail(422, 'Het id in het adres en in de gegevens komen niet overeen.');
  const row = check(
    await caller.db.from(table).update(provided(input, ['id'])).eq('user_id', caller.userId).eq('id', id).select('*').maybeSingle(),
    `update ${table}`,
  ) as Row | null;
  if (!row) throw fail(404, NOT_FOUND[table]);
  if (table === 'ritora_vehicles' && row['is_default'] === true) await clearOtherDefaults(caller, id);
  return publicRow(row);
}

/** A vehicle that still has trips stays, so the trip administration keeps pointing at something real. */
export async function deleteVehicle(caller: Caller, id: string): Promise<void> {
  if (!(await findRow(caller, 'ritora_vehicles', id))) throw fail(404, NOT_FOUND.ritora_vehicles);
  const { count, error } = await caller.db
    .from('ritora_trips')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', caller.userId)
    .eq('vehicle_id', id);
  if (error) throw new Error(`count trips: ${error.message}`);
  if ((count ?? 0) > 0) throw fail(409, 'Dit voertuig heeft nog ritten en kan daarom niet worden verwijderd.');
  check(await caller.db.from('ritora_vehicles').delete().eq('user_id', caller.userId).eq('id', id), 'delete vehicle');
}

export type TripListQuery = {
  vehicle_id?: string | undefined;
  classification?: string | undefined;
  started_after?: string | undefined;
  started_before?: string | undefined;
  limit: number;
  offset: number;
};

export async function listTrips(caller: Caller, query: TripListQuery): Promise<Row[]> {
  let request = caller.db.from('ritora_trips').select('*').eq('user_id', caller.userId);
  if (query.vehicle_id) request = request.eq('vehicle_id', query.vehicle_id);
  if (query.classification) request = request.eq('classification', query.classification);
  if (query.started_after) request = request.gte('started_at', new Date(query.started_after).toISOString());
  if (query.started_before) request = request.lt('started_at', new Date(query.started_before).toISOString());
  const rows = check(
    await request
      .order('started_at', { ascending: false })
      .order('id', { ascending: true })
      .range(query.offset, query.offset + query.limit - 1),
    'list trips',
  ) as Row[];
  return rows.map(publicRow);
}

export async function getTrip(caller: Caller, id: string): Promise<Row> {
  const row = await findRow(caller, 'ritora_trips', id);
  if (!row) throw fail(404, NOT_FOUND.ritora_trips);
  return publicRow(row);
}

async function requireVehicle(caller: Caller, vehicleId: string): Promise<void> {
  if (!(await findRow(caller, 'ritora_vehicles', vehicleId))) throw fail(404, NOT_FOUND.ritora_vehicles);
}

/** Returns the stored trip unchanged when the client id already exists, so a retried upload never duplicates or overwrites. */
export async function createTrip(caller: Caller, input: TripCreateInput): Promise<{ row: Row; created: boolean }> {
  const existing = await findRow(caller, 'ritora_trips', input.id);
  if (existing) return { row: publicRow(existing), created: false };
  await refuseDeletedTrip(caller, input.id);
  await requireVehicle(caller, input.vehicle_id);

  const result = await caller.db
    .from('ritora_trips')
    .insert({ ...tripInsertValues(input), user_id: caller.userId })
    .select('*')
    .single();
  // The database itself refuses a removed trip, also when the removal lands between the check above and this insert.
  if (result.error?.message.includes('trip is deleted')) throw fail(410, TRIP_GONE);
  if (result.error?.code === '23505') {
    const raced = await findRow(caller, 'ritora_trips', input.id);
    if (raced) return { row: publicRow(raced), created: false };
  }
  return { row: publicRow(check(result, 'create trip') as Row), created: true };
}

/**
 * Writes only when the caller holds the current revision. The version test is
 * part of the UPDATE itself, so two writers can never both win.
 */
async function writeTripAtVersion(caller: Caller, id: string, expectedVersion: number, changes: Row, incomingAudit?: Row[]): Promise<Row> {
  const current = await findRow(caller, 'ritora_trips', id);
  if (!current) {
    await refuseDeletedTrip(caller, id);
    throw fail(404, NOT_FOUND.ritora_trips);
  }
  const serverVersion = Number(current['version']);
  if (serverVersion !== expectedVersion) throw new ApiError(409, versionConflictBody(serverVersion));

  const row = check(
    await caller.db
      .from('ritora_trips')
      .update({
        ...changes,
        audit_entries: mergeAuditEntries(current['audit_entries'], incomingAudit),
        version: expectedVersion + 1,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', caller.userId)
      .eq('id', id)
      .eq('version', expectedVersion)
      .select('*')
      .maybeSingle(),
    'update trip',
  ) as Row | null;
  if (row) return publicRow(row);

  const latest = await findRow(caller, 'ritora_trips', id);
  if (!latest) {
    await refuseDeletedTrip(caller, id);
    throw fail(404, NOT_FOUND.ritora_trips);
  }
  throw new ApiError(409, versionConflictBody(Number(latest['version'])));
}

export async function updateTrip(caller: Caller, id: string, input: TripUpdateInput): Promise<Row> {
  if (input.id !== id) throw fail(422, 'Het id in het adres en in de gegevens komen niet overeen.');
  await refuseDeletedTrip(caller, id);
  await requireVehicle(caller, input.vehicle_id);
  return writeTripAtVersion(caller, id, input.expected_version, provided(input, ['id', 'expected_version', 'audit_entries']), input.audit_entries);
}

/**
 * Removes the caller's trip with its route points and location stays, and remembers the id so
 * no later upload can bring it back. Removing a trip that is already gone, or that never
 * reached the server, succeeds too: the answer never tells whether the id existed.
 */
export async function deleteTrip(caller: Caller, id: string): Promise<void> {
  // No trip can have a longer id, so there is nothing to remove or remember.
  if (id.length > 100) return;
  check(await caller.db.rpc('ritora_delete_trip', { p_trip_id: id }), 'delete trip');
}

/** The ids of removed trips, oldest removal first, so a client can catch up from where it stopped. */
export async function listTripDeletions(caller: Caller, query: TripDeletionListQuery): Promise<Row[]> {
  let request = caller.db.from('ritora_trip_deletions').select('id, deleted_at').eq('user_id', caller.userId);
  if (query.deleted_after) request = request.gte('deleted_at', new Date(query.deleted_after).toISOString());
  return check(
    await request.order('deleted_at', { ascending: true }).order('id', { ascending: true }).range(query.offset, query.offset + query.limit - 1),
    'list trip deletions',
  ) as Row[];
}

export type ClassifyInput = {
  classification: 'business' | 'private' | 'mixed';
  expected_version: number;
  customer_id?: string | null | undefined;
  project_id?: string | null | undefined;
  business_purpose?: string | null | undefined;
  business_distance_kilometers?: number | null | undefined;
  private_distance_kilometers?: number | null | undefined;
  detour_reason?: string | null | undefined;
};

/** A classification replaces the previous one as a whole, so details of the old choice do not linger. */
export async function classifyTrip(caller: Caller, id: string, input: ClassifyInput): Promise<Row> {
  return writeTripAtVersion(caller, id, input.expected_version, {
    classification: input.classification,
    customer_id: input.customer_id ?? null,
    project_id: input.project_id ?? null,
    business_purpose: input.business_purpose ?? null,
    business_distance_kilometers: input.business_distance_kilometers ?? null,
    private_distance_kilometers: input.private_distance_kilometers ?? null,
    detour_reason: input.detour_reason ?? null,
  });
}

export async function mileageReport(caller: Caller, year: number, month: number | null): Promise<Row> {
  const args = month === null ? { p_user: caller.userId, p_year: year } : { p_user: caller.userId, p_year: year, p_month: month };
  const rows = check(await caller.db.rpc('ritora_mileage_report_for', args), 'mileage report') as Row[] | null;
  const totals = rows?.[0] ?? {};
  return {
    period: month === null ? String(year) : `${year}-${String(month).padStart(2, '0')}`,
    trip_count: Number(totals['trip_count'] ?? 0),
    total_kilometers: Number(totals['total_kilometers'] ?? 0),
    business_kilometers: Number(totals['business_kilometers'] ?? 0),
    private_kilometers: Number(totals['private_kilometers'] ?? 0),
    pending_count: Number(totals['pending_count'] ?? 0),
    missing_data_count: Number(totals['missing_data_count'] ?? 0),
  };
}

/** Everything the caller owns, read in pages so a long history is exported completely. */
export async function exportRows(caller: Caller): Promise<{ vehicles: Row[]; customers: Row[]; projects: Row[]; trips: Row[] }> {
  const all = async (table: Table): Promise<Row[]> => {
    const out: Row[] = [];
    for (;;) {
      const page = check(
        await caller.db
          .from(table)
          .select('*')
          .eq('user_id', caller.userId)
          .order('created_at', { ascending: true })
          .order('id', { ascending: true })
          .range(out.length, out.length + 499),
        `export ${table}`,
      ) as Row[];
      out.push(...page.map(publicRow));
      if (page.length < 500) return out;
    }
  };
  const [vehicles, customers, projects, trips] = await Promise.all([
    all('ritora_vehicles'),
    all('ritora_customers'),
    all('ritora_projects'),
    all('ritora_trips'),
  ]);
  return { vehicles, customers, projects, trips };
}
