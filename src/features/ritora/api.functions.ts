import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { apiCall, checkConnection, clearTokens, storeTokens, storedTokens } from '@/lib/ritora/api.server';
import { asArray, asObject, asTripList, tripQuery } from '@/lib/ritora/contract';
import type {
  ApiCall,
  Connection,
  Customer,
  JsonValue,
  MonthlyReport,
  Project,
  Session,
  Trip,
  TripList,
  Vehicle,
  YearlyReport,
} from '@/lib/ritora/types';

const credentials = z.object({
  email: z.string().trim().email('Vul een geldig e-mailadres in.'),
  password: z.string().min(8, 'Het wachtwoord moet minstens 8 tekens hebben.'),
});

export const tripInputSchema = z
  .object({
    id: z.string().uuid().optional(),
    vehicle_id: z.string().uuid(),
    customer_id: z.string().uuid().nullable().optional(),
    project_id: z.string().uuid().nullable().optional(),
    classification: z.enum(['unclassified', 'business', 'private', 'mixed']),
    business_purpose: z.string().trim().max(500).default(''),
    start_at: z.string().min(1),
    end_at: z.string().min(1).nullable().optional(),
    start_location: z.string().trim().max(500).default(''),
    end_location: z.string().trim().max(500).default(''),
    gps_distance_km: z.number().nonnegative().default(0),
    corrected_distance_km: z.number().nonnegative().nullable().optional(),
    start_odometer: z.number().nonnegative().nullable().optional(),
    end_odometer: z.number().nonnegative().nullable().optional(),
    notes: z.string().trim().max(2000).default(''),
    expected_version: z.number().int().positive().optional(),
  })
  .refine((value) => !value.end_at || Date.parse(value.end_at) > Date.parse(value.start_at), {
    message: 'De eindtijd moet na de starttijd liggen.',
  })
  .refine((value) => {
    const start = value.start_odometer;
    const end = value.end_odometer;
    if (start === undefined || start === null || end === undefined || end === null) return true;
    return end >= start;
  }, { message: 'De eindstand mag niet lager zijn dan de beginstand.' });

export const vehicleInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, 'Geef het voertuig een naam.'),
  brand: z.string().trim().max(100).default(''),
  model: z.string().trim().max(100).default(''),
  registration: z.string().trim().max(20).default(''),
  fuel: z.string().trim().max(40).default('Elektrisch'),
  odometer: z.number().nonnegative().default(0),
  expected_version: z.number().int().positive().optional(),
});

export const customerInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, 'Geef de klant een naam.'),
  email: z.string().trim().max(200).default(''),
  phone: z.string().trim().max(40).default(''),
  expected_version: z.number().int().positive().optional(),
});

export const projectInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, 'Geef het project een naam.'),
  customer_id: z.string().uuid().nullable().optional(),
  number: z.string().trim().max(60).default(''),
  location: z.string().trim().max(200).default(''),
  notes: z.string().trim().max(2000).default(''),
  expected_version: z.number().int().positive().optional(),
});

const tripFilterSchema = z.object({
  from: z.string().default(''),
  to: z.string().default(''),
  vehicle_id: z.string().default(''),
  classification: z.string().default(''),
  limit: z.number().int().min(1).max(200).default(25),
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

export const sessionFn = createServerFn({ method: 'GET' }).handler(async (): Promise<Session> => {
  const { access, email } = storedTokens();
  return { signedIn: Boolean(access), email: email ?? '' };
});

export const connectionFn = createServerFn({ method: 'GET' }).handler(async (): Promise<Connection> => checkConnection());

export const loginFn = createServerFn({ method: 'POST' })
  .inputValidator(credentials)
  .handler(async ({ data }) => {
    const result = await apiCall<JsonValue>('/auth/login', { method: 'POST', body: data, auth: false });
    if (!result.ok) return { ok: false as const, message: result.message };
    const access = stringField(result.data, 'access_token');
    if (!access) return { ok: false as const, message: 'De API gaf geen geldige sessie terug.' };
    storeTokens({ access, refresh: stringField(result.data, 'refresh_token'), email: stringField(result.data, 'email') ?? data.email });
    return { ok: true as const, email: stringField(result.data, 'email') ?? data.email };
  });

export const registerFn = createServerFn({ method: 'POST' })
  .inputValidator(credentials)
  .handler(async ({ data }) => {
    const result = await apiCall<JsonValue>('/auth/register', { method: 'POST', body: data, auth: false });
    if (!result.ok) return { ok: false as const, message: result.message };
    const access = stringField(result.data, 'access_token');
    if (!access) return { ok: true as const, email: data.email, needsVerification: true };
    storeTokens({ access, refresh: stringField(result.data, 'refresh_token'), email: stringField(result.data, 'email') ?? data.email });
    return { ok: true as const, email: stringField(result.data, 'email') ?? data.email, needsVerification: false };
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

export const tripsFn = createServerFn({ method: 'GET' })
  .inputValidator(tripFilterSchema)
  .handler(async ({ data }): Promise<TripList> =>
    asTripList(await unwrap(await apiCall<JsonValue>('/trips', { query: tripQuery(data) })), data.limit, data.offset),
  );

export const tripFn = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data }) => asObject<Trip>(await unwrap(await apiCall<JsonValue>(`/trips/${data.id}`))));

export const monthlyFn = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ year: z.number().int().min(2000).max(2100), month: z.number().int().min(1).max(12) }))
  .handler(async ({ data }) =>
    asObject<MonthlyReport>(await unwrap(await apiCall<JsonValue>('/reports/monthly', { query: { year: data.year, month: data.month } }))),
  );

export const yearlyFn = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ year: z.number().int().min(2000).max(2100) }))
  .handler(async ({ data }) => asObject<YearlyReport>(await unwrap(await apiCall<JsonValue>('/reports/yearly', { query: { year: data.year } }))));

export const saveTripFn = createServerFn({ method: 'POST' })
  .inputValidator(tripInputSchema)
  .handler(async ({ data }): Promise<ApiCall<Trip>> => {
    const { id, expected_version, ...values } = data;
    if (id) return apiCall<Trip>(`/trips/${id}`, { method: 'PUT', body: { ...values, expected_version } });
    return apiCall<Trip>('/trips', { method: 'POST', body: { ...values, id: crypto.randomUUID() } });
  });

export const classifyTripFn = createServerFn({ method: 'POST' })
  .inputValidator(
    z.object({
      id: z.string().uuid(),
      classification: z.enum(['business', 'private', 'mixed']),
      business_purpose: z.string().trim().max(500).default(''),
      expected_version: z.number().int().positive().optional(),
    }),
  )
  .handler(async ({ data }): Promise<ApiCall<Trip>> => {
    const { id, ...body } = data;
    return apiCall<Trip>(`/trips/${id}/classify`, { method: 'POST', body });
  });

export const saveVehicleFn = createServerFn({ method: 'POST' })
  .inputValidator(vehicleInputSchema)
  .handler(async ({ data }): Promise<ApiCall<Vehicle>> => {
    const { id, expected_version, ...values } = data;
    if (id) return apiCall<Vehicle>(`/vehicles/${id}`, { method: 'PUT', body: { ...values, expected_version } });
    return apiCall<Vehicle>('/vehicles', { method: 'POST', body: values });
  });

export const deleteVehicleFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data }): Promise<ApiCall<JsonValue>> => apiCall<JsonValue>(`/vehicles/${data.id}`, { method: 'DELETE' }));

export const saveCustomerFn = createServerFn({ method: 'POST' })
  .inputValidator(customerInputSchema)
  .handler(async ({ data }): Promise<ApiCall<Customer>> => {
    const { id, expected_version, ...values } = data;
    if (id) return apiCall<Customer>(`/customers/${id}`, { method: 'PUT', body: { ...values, expected_version } });
    return apiCall<Customer>('/customers', { method: 'POST', body: values });
  });

export const saveProjectFn = createServerFn({ method: 'POST' })
  .inputValidator(projectInputSchema)
  .handler(async ({ data }): Promise<ApiCall<Project>> => {
    const { id, expected_version, ...values } = data;
    if (id) return apiCall<Project>(`/projects/${id}`, { method: 'PUT', body: { ...values, expected_version } });
    return apiCall<Project>('/projects', { method: 'POST', body: values });
  });

export const exportAccountFn = createServerFn({ method: 'GET' }).handler(async () => {
  const result = await apiCall<JsonValue>('/auth/export');
  if (!result.ok) throw new Error(result.message);
  return JSON.stringify(result.data, null, 2);
});

export const deleteAccountFn = createServerFn({ method: 'POST' }).handler(async (): Promise<ApiCall<JsonValue>> => {
  const result = await apiCall<JsonValue>('/auth/account/delete', { method: 'POST' });
  if (result.ok) clearTokens();
  return result;
});
