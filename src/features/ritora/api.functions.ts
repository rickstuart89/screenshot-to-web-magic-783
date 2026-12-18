import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { apiCall, checkConnection, clearTokens, storeTokens, storedTokens } from '@/lib/ritora/api.server';
import { asArray, asObject, asReport, asTripList, monthBounds, tripQuery } from '@/lib/ritora/contract';
import type {
  ApiCall,
  Connection,
  Customer,
  JsonValue,
  LocationStay,
  LocationStayMonth,
  MileageReport,
  Project,
  Session,
  Trip,
  TripList,
  Vehicle,
} from '@/lib/ritora/types';
import type { IphoneLink, IphonePairingCode } from '@/lib/ritora/iphone';
import { contractGuide } from '@/lib/ritora/openapi.server';
import type { ApiGuide } from '@/lib/ritora/openapi';
import type { IntegrationKey, NewIntegrationKey } from '@/lib/ritora/integrations';
import type { Subscription } from '@/lib/ritora/subscription';

export const subscriptionFn = createServerFn({ method: 'GET' }).handler(async (): Promise<Subscription> => {
  const result = await apiCall<Subscription>('/subscription');
  if (!result.ok) throw new Error(result.message);
  return result.data;
});

export const integrationKeysFn = createServerFn({ method: 'GET' }).handler(async (): Promise<IntegrationKey[]> => {
  const result = await apiCall<IntegrationKey[]>('/integrations/keys');
  if (!result.ok) throw new Error(result.message);
  return result.data;
});

export const createIntegrationKeyFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ name: z.string().trim().min(1, 'Geef de koppeling een naam.').max(100) }))
  .handler(async ({ data }) => apiCall<NewIntegrationKey>('/integrations/keys', { method: 'POST', body: data }));

export const revokeIntegrationKeyFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data }) => apiCall<JsonValue>(`/integrations/keys/${encodeURIComponent(data.id)}`, { method: 'DELETE' }));

/** The contract is public documentation, so this needs no session. */
export const apiGuideFn = createServerFn({ method: 'GET' }).handler(async (): Promise<ApiGuide> => contractGuide());

export const iphoneFn = createServerFn({ method: 'GET' }).handler(async (): Promise<IphoneLink> => {
  const result = await apiCall<IphoneLink>('/devices/iphone');
  if (!result.ok) throw new Error(result.message);
  return result.data;
});

export const createIphoneCodeFn = createServerFn({ method: 'POST' }).handler(async () =>
  apiCall<IphonePairingCode>('/devices/iphone/pairing', { method: 'POST' }),
);

export const unlinkIphoneFn = createServerFn({ method: 'POST' }).handler(async () =>
  apiCall<JsonValue>('/devices/iphone', { method: 'DELETE' }),
);

export type AuthResult = { ok: true; email: string; signedIn: boolean } | { ok: false; message: string };

const loginCredentials = z.object({
  email: z.string().trim().email('Vul een geldig e-mailadres in.'),
  password: z.string().min(1, 'Vul je wachtwoord in.'),
});

/** The API asks for a name at registration and a password of at least 12 characters. */
const registerCredentials = z.object({
  email: z.string().trim().email('Vul een geldig e-mailadres in.'),
  full_name: z.string().trim().min(1, 'Vul je naam in.').max(200),
  password: z.string().min(12, 'Het wachtwoord moet minstens 12 tekens hebben.'),
});

export const tripInputSchema = z
  .object({
    id: z.string().min(1).max(100).optional(),
    vehicle_id: z.string().min(1).max(100),
    started_at: z.string().min(1),
    ended_at: z.string().min(1).nullable().optional(),
    origin_address: z.string().trim().max(500).default(''),
    destination_address: z.string().trim().max(500).default(''),
    gps_distance_kilometers: z.number().nonnegative().nullable().optional(),
    corrected_distance_kilometers: z.number().nonnegative().nullable().optional(),
    odometer_start: z.number().nonnegative().nullable().optional(),
    odometer_end: z.number().nonnegative().nullable().optional(),
    classification: z.enum(['pending', 'business', 'private', 'mixed']).default('pending'),
    customer_id: z.string().min(1).max(100).nullable().optional(),
    project_id: z.string().min(1).max(100).nullable().optional(),
    business_purpose: z.string().trim().max(500).nullable().optional(),
    business_distance_kilometers: z.number().nonnegative().nullable().optional(),
    private_distance_kilometers: z.number().nonnegative().nullable().optional(),
    detour_reason: z.string().trim().max(500).nullable().optional(),
    expected_version: z.number().int().positive().optional(),
  })
  .refine((value) => !value.ended_at || Date.parse(value.ended_at) > Date.parse(value.started_at), {
    message: 'De eindtijd moet na de starttijd liggen.',
  })
  .refine(
    (value) => {
      const start = value.odometer_start;
      const end = value.odometer_end;
      if (start === undefined || start === null || end === undefined || end === null) return true;
      return end >= start;
    },
    { message: 'De eindstand mag niet lager zijn dan de beginstand.' },
  );

export const vehicleInputSchema = z
  .object({
    id: z.string().min(1).max(100).optional(),
    manufacturer: z.string().trim().max(100).default(''),
    model_name: z.string().trim().max(100).default(''),
    registration_number: z.string().trim().max(20).default(''),
    vehicle_type: z.string().trim().max(60).default('Personenauto'),
    fuel_type: z.string().trim().max(40).default('Elektrisch'),
    initial_odometer: z.number().nonnegative().nullable().optional(),
    current_odometer: z.number().nonnegative().nullable().optional(),
    bluetooth_identifier: z.string().trim().max(100).nullable().optional(),
    is_default: z.boolean().default(false),
  })
  .refine((value) => value.manufacturer !== '' || value.model_name !== '', {
    message: 'Geef minstens het merk of het model op.',
  });

export const customerInputSchema = z.object({
  id: z.string().min(1).max(100).optional(),
  name: z.string().trim().min(1, 'Geef de klant een naam.').max(200),
  company_name: z.string().trim().max(200).default(''),
  address: z.string().trim().max(500).default(''),
  contact_information: z.string().trim().max(500).default(''),
  notes: z.string().trim().max(2000).default(''),
});

export const projectInputSchema = z.object({
  id: z.string().min(1).max(100).optional(),
  name: z.string().trim().min(1, 'Geef het project een naam.').max(200),
  project_number: z.string().trim().max(60).default(''),
  customer_id: z.string().min(1).max(100).nullable().optional(),
  address: z.string().trim().max(500).default(''),
});

const tripFilterSchema = z.object({
  started_after: z.string().default(''),
  started_before: z.string().default(''),
  vehicle_id: z.string().default(''),
  classification: z.string().default(''),
  limit: z.number().int().min(1).max(500).default(25),
  offset: z.number().int().min(0).default(0),
});

async function unwrap(result: ApiCall<JsonValue>): Promise<JsonValue> {
  if (!result.ok) throw new Error(result.message);
  return result.data;
}

/** Read one string out of a JSON object response. */
function stringField(value: JsonValue, key: string): string | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const field = value[key];
    if (typeof field === 'string') return field;
  }
  return null;
}

/** Registering returns no tokens, so the session comes from a follow-up login. */
async function openSession(email: string, password: string): Promise<boolean> {
  const result = await apiCall<JsonValue>('/auth/login', { method: 'POST', body: { email, password }, auth: false });
  if (!result.ok) return false;
  const access = stringField(result.data, 'access_token');
  if (!access) return false;
  storeTokens({ access, refresh: stringField(result.data, 'refresh_token'), email });
  return true;
}

export const sessionFn = createServerFn({ method: 'GET' }).handler(async (): Promise<Session> => {
  const { access, email } = storedTokens();
  return { signedIn: Boolean(access), email: email ?? '' };
});

export const connectionFn = createServerFn({ method: 'GET' }).handler(async (): Promise<Connection> => checkConnection());

export const loginFn = createServerFn({ method: 'POST' })
  .inputValidator(loginCredentials)
  .handler(async ({ data }): Promise<AuthResult> => {
    const result = await apiCall<JsonValue>('/auth/login', { method: 'POST', body: data, auth: false });
    if (!result.ok) {
      return { ok: false, message: result.status === 401 ? 'E-mailadres of wachtwoord is onjuist.' : result.message };
    }
    const access = stringField(result.data, 'access_token');
    if (!access) return { ok: false, message: 'De API gaf geen geldige sessie terug.' };
    storeTokens({ access, refresh: stringField(result.data, 'refresh_token'), email: data.email });
    return { ok: true, email: data.email, signedIn: true };
  });

export const registerFn = createServerFn({ method: 'POST' })
  .inputValidator(registerCredentials)
  .handler(async ({ data }): Promise<AuthResult> => {
    const created = await apiCall<JsonValue>('/auth/register', { method: 'POST', body: data, auth: false });
    if (!created.ok) {
      return { ok: false, message: created.status === 409 ? 'Dit e-mailadres is al in gebruik.' : created.message };
    }
    return { ok: true, email: data.email, signedIn: await openSession(data.email, data.password) };
  });

export const logoutFn = createServerFn({ method: 'POST' }).handler(async () => {
  const { refresh } = storedTokens();
  if (refresh) await apiCall<JsonValue>('/auth/logout', { method: 'POST', body: { refresh_token: refresh }, auth: false });
  clearTokens();
  return { ok: true as const };
});

export const overviewFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [vehicles, trips, customers, projects] = await Promise.all([
    apiCall<JsonValue>('/vehicles'),
    apiCall<JsonValue>('/trips', { query: { limit: 200, offset: 0 } }),
    apiCall<JsonValue>('/customers'),
    apiCall<JsonValue>('/projects'),
  ]);
  if (!vehicles.ok) throw new Error(vehicles.message);
  if (!trips.ok) throw new Error(trips.message);
  if (!customers.ok) throw new Error(customers.message);
  if (!projects.ok) throw new Error(projects.message);
  return {
    vehicles: asArray<Vehicle>(vehicles.data),
    trips: asTripList(trips.data, 200, 0),
    customers: asArray<Customer>(customers.data),
    projects: asArray<Project>(projects.data),
  };
});

export const vehiclesFn = createServerFn({ method: 'GET' }).handler(async () => asArray<Vehicle>(await unwrap(await apiCall<JsonValue>('/vehicles'))));

export const customersFn = createServerFn({ method: 'GET' }).handler(async () => asArray<Customer>(await unwrap(await apiCall<JsonValue>('/customers'))));

export const projectsFn = createServerFn({ method: 'GET' }).handler(async () => asArray<Project>(await unwrap(await apiCall<JsonValue>('/projects'))));

/**
 * The trips endpoint has no total, so one row extra is requested. When it comes
 * back, a next page exists; the extra row is dropped by asTripList.
 */
export const tripsFn = createServerFn({ method: 'GET' })
  .inputValidator(tripFilterSchema)
  .handler(async ({ data }): Promise<TripList> => {
    const { limit, ...filters } = data;
    const query = tripQuery({ ...filters, limit: Math.min(500, limit + 1) });
    return asTripList(await unwrap(await apiCall<JsonValue>('/trips', { query })), limit, data.offset);
  });

export const tripFn = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ id: z.string().min(1).max(100) }))
  .handler(async ({ data }) => asObject<Trip>(await unwrap(await apiCall<JsonValue>(`/trips/${encodeURIComponent(data.id)}`))));

export const tripStaysFn = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ tripId: z.string().min(1).max(100) }))
  .handler(async ({ data }) =>
    asArray<LocationStay>(await unwrap(await apiCall<JsonValue>(`/trips/${encodeURIComponent(data.tripId)}/location-stays`))),
  );

/** The endpoint answers in pages without a total, so the month is read page by page until a short page comes back. */
export const monthStaysFn = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ year: z.number().int().min(2000).max(2100), month: z.number().int().min(1).max(12) }))
  .handler(async ({ data }): Promise<LocationStayMonth> => {
    const { after, before } = monthBounds(data.year, data.month);
    const items: LocationStay[] = [];
    for (let page = 0; page < 20; page += 1) {
      const result = await apiCall<JsonValue>('/location-stays', { query: { arrived_after: after, arrived_before: before, limit: 500, offset: items.length } });
      const rows = asArray<LocationStay>(await unwrap(result));
      items.push(...rows);
      if (rows.length < 500) return { items, complete: true };
    }
    return { items, complete: false };
  });

export const monthlyFn = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ year: z.number().int().min(2000).max(2100), month: z.number().int().min(1).max(12) }))
  .handler(async ({ data }) =>
    asReport<MileageReport>(await unwrap(await apiCall<JsonValue>('/reports/monthly', { query: { year: data.year, month: data.month } }))),
  );

export const yearlyFn = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ year: z.number().int().min(2000).max(2100) }))
  .handler(async ({ data }) => asReport<MileageReport>(await unwrap(await apiCall<JsonValue>('/reports/yearly', { query: { year: data.year } }))));

export const saveTripFn = createServerFn({ method: 'POST' })
  .inputValidator(tripInputSchema)
  .handler(async ({ data }): Promise<ApiCall<Trip>> => {
    const { id, expected_version, ...values } = data;
    if (id) {
      if (expected_version === undefined) {
        return { ok: false, status: 422, code: 'invalid', message: 'De versie van deze rit ontbreekt. Vernieuw de pagina en probeer opnieuw.' };
      }
      return apiCall<Trip>(`/trips/${encodeURIComponent(id)}`, { method: 'PUT', body: { ...values, id, expected_version } });
    }
    return apiCall<Trip>('/trips', { method: 'POST', body: { ...values, id: crypto.randomUUID() } });
  });

/** Classifying needs the revision the server holds; the API rejects the write without it. */
export const classifyTripFn = createServerFn({ method: 'POST' })
  .inputValidator(
    z.object({
      id: z.string().min(1).max(100),
      classification: z.enum(['business', 'private', 'mixed']),
      expected_version: z.number().int().positive(),
      customer_id: z.string().min(1).max(100).nullable().optional(),
      project_id: z.string().min(1).max(100).nullable().optional(),
      business_purpose: z.string().trim().max(500).nullable().optional(),
      business_distance_kilometers: z.number().nonnegative().nullable().optional(),
      private_distance_kilometers: z.number().nonnegative().nullable().optional(),
      detour_reason: z.string().trim().max(500).nullable().optional(),
    }),
  )
  .handler(async ({ data }): Promise<ApiCall<Trip>> => {
    const { id, ...body } = data;
    return apiCall<Trip>(`/trips/${encodeURIComponent(id)}/classify`, { method: 'POST', body });
  });

export const saveVehicleFn = createServerFn({ method: 'POST' })
  .inputValidator(vehicleInputSchema)
  .handler(async ({ data }): Promise<ApiCall<Vehicle>> => {
    const { id, ...values } = data;
    if (id) return apiCall<Vehicle>(`/vehicles/${encodeURIComponent(id)}`, { method: 'PUT', body: { ...values, id } });
    return apiCall<Vehicle>('/vehicles', { method: 'POST', body: { ...values, id: crypto.randomUUID() } });
  });

/** Removing a trip is final on the server: its route points and location stays go with it. */
export const deleteTripFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.string().min(1).max(100) }))
  .handler(async ({ data }): Promise<ApiCall<JsonValue>> => apiCall<JsonValue>(`/trips/${encodeURIComponent(data.id)}`, { method: 'DELETE' }));

export const deleteVehicleFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.string().min(1).max(100) }))
  .handler(async ({ data }): Promise<ApiCall<JsonValue>> => apiCall<JsonValue>(`/vehicles/${encodeURIComponent(data.id)}`, { method: 'DELETE' }));

export const saveCustomerFn = createServerFn({ method: 'POST' })
  .inputValidator(customerInputSchema)
  .handler(async ({ data }): Promise<ApiCall<Customer>> => {
    const { id, ...values } = data;
    if (id) return apiCall<Customer>(`/customers/${encodeURIComponent(id)}`, { method: 'PUT', body: { ...values, id } });
    return apiCall<Customer>('/customers', { method: 'POST', body: { ...values, id: crypto.randomUUID() } });
  });

export const saveProjectFn = createServerFn({ method: 'POST' })
  .inputValidator(projectInputSchema)
  .handler(async ({ data }): Promise<ApiCall<Project>> => {
    const { id, ...values } = data;
    if (id) return apiCall<Project>(`/projects/${encodeURIComponent(id)}`, { method: 'PUT', body: { ...values, id } });
    return apiCall<Project>('/projects', { method: 'POST', body: { ...values, id: crypto.randomUUID() } });
  });

export const exportAccountFn = createServerFn({ method: 'GET' }).handler(async () => {
  const result = await apiCall<JsonValue>('/auth/export');
  if (!result.ok) throw new Error(result.message);
  return JSON.stringify(result.data, null, 2);
});

/** Deleting the account only works with the account password; a wrong one keeps the session. */
export const deleteAccountFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ password: z.string().min(1, 'Vul je wachtwoord in.') }))
  .handler(async ({ data }): Promise<ApiCall<JsonValue>> => {
    const result = await apiCall<JsonValue>('/auth/account/delete', { method: 'POST', body: { password: data.password } });
    if (result.ok) clearTokens();
    if (result.ok) return result;
    return { ok: false, status: result.status, code: result.code, message: result.status === 401 ? 'Het wachtwoord is niet correct.' : result.message };
  });
