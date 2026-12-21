import type { z } from 'zod';
import * as auth from './auth.server';
import * as records from './records.server';
import * as iphone from './iphone.server';
import * as keys from './keys.server';
import * as subscription from './subscription.server';
import * as stays from './stays.server';
import * as preferences from './preferences.server';
import * as corrections from './corrections.server';
import { accessNeed, apiPathParts, appStoreNotificationSchema, appStoreSubmitSchema, displaySettingsSchema, iphoneConfirmSchema, integrationKeyAllows, integrationKeySchema } from './schemas';
import {
  customerSchema,
  deleteAccountSchema,
  locationStayListQuerySchema,
  locationStaySchema,
  loginSchema,
  monthlyQuerySchema,
  odometerCorrectionDeletionQuerySchema,
  odometerCorrectionListQuerySchema,
  odometerCorrectionSchema,
  passwordResetConfirmSchema,
  passwordResetRequestSchema,
  projectSchema,
  refreshSchema,
  registerSchema,
  tripClassificationSchema,
  tripCreateSchema,
  tripDeletionListQuerySchema,
  tripListQuerySchema,
  tripUpdateSchema,
  validationBody,
  vehicleSchema,
  yearlyQuerySchema,
} from './schemas';
import { ApiError, fail, requireCaller, type Caller } from './supabase.server';

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const empty = (): Response => new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });

async function body<S extends z.ZodType>(request: Request, schema: S): Promise<z.infer<S>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw fail(422, 'The request does not contain valid JSON.');
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new ApiError(422, validationBody(parsed.error, 'body'));
  return parsed.data;
}

function query<S extends z.ZodType>(url: URL, schema: S): z.infer<S> {
  const parsed = schema.safeParse(Object.fromEntries(url.searchParams));
  if (!parsed.success) throw new ApiError(422, validationBody(parsed.error, 'query'));
  return parsed.data;
}

const COLLECTIONS = {
  vehicles: { table: 'ritora_vehicles', schema: vehicleSchema },
  customers: { table: 'ritora_customers', schema: customerSchema },
  projects: { table: 'ritora_projects', schema: projectSchema },
} as const;

async function route(request: Request, method: string, parts: string[], url: URL): Promise<Response> {
  const [area, second, third] = parts;
  const at = (...expected: string[]): boolean => parts.length === expected.length && expected.every((part, index) => parts[index] === part);

  /** Read-only routes also accept an integration key; everything else needs a signed-in session. */
  const signedIn = () => (integrationKeyAllows(method, area) ? keys.requireReader(request) : requireCaller(request));
  /** After the caller is known: writes of trip data and the reports need access (402 otherwise). */
  const withAccess = async (caller: Caller): Promise<Caller> => {
    await subscription.requireAccess(caller.userId, accessNeed(method, parts));
    return caller;
  };

  if (area === 'integrations') {
    const caller = await requireCaller(request);
    if (at('integrations', 'keys') && method === 'GET') return json(await keys.listKeys(caller));
    if (at('integrations', 'keys') && method === 'POST') return json(await keys.createKey(caller, await body(request, integrationKeySchema)), 201);
    if (parts.length === 3 && second === 'keys' && third && method === 'DELETE') {
      await keys.revokeKey(caller, third);
      return empty();
    }
    throw fail(404, 'Not Found');
  }

  if (area === 'subscription') {
    const caller = await requireCaller(request);
    if (at('subscription') && method === 'GET') return json(await subscription.getSubscription(caller));
    if (at('subscription', 'app-store') && method === 'POST') return json(await subscription.submitTransaction(caller, await body(request, appStoreSubmitSchema)));
    throw fail(404, 'Not Found');
  }

  // Called by Apple, not by a signed-in user: the proof is Apple's signature inside the body.
  if (at('app-store', 'notifications') && method === 'POST') {
    await subscription.receiveNotification((await body(request, appStoreNotificationSchema)).signedPayload);
    return json({ received: true });
  }

  if (area === 'devices') {
    const caller = await requireCaller(request);
    if (at('devices', 'iphone') && method === 'GET') return json(await iphone.getIphone(caller));
    if (at('devices', 'iphone') && method === 'DELETE') {
      await iphone.unlinkIphone(caller);
      return empty();
    }
    if (at('devices', 'iphone', 'pairing') && method === 'POST') return json(await iphone.createIphoneCode(caller), 201);
    if (at('devices', 'iphone', 'confirm') && method === 'POST') return json(await iphone.confirmIphone(caller, await body(request, iphoneConfirmSchema)));
    throw fail(404, 'Not Found');
  }

  if (area === 'settings') {
    const caller = await requireCaller(request);
    if (at('settings') && method === 'GET') return json(await preferences.getDisplaySettings(caller));
    if (at('settings') && method === 'PUT') return json(await preferences.saveDisplaySettings(caller, await body(request, displaySettingsSchema)));
    throw fail(parts.length === 1 ? 405 : 404, parts.length === 1 ? 'Method Not Allowed' : 'Not Found');
  }

  if (area === 'auth') {
    if (method === 'POST' && at('auth', 'register')) return json(await auth.register(await body(request, registerSchema)), 201);
    if (method === 'POST' && at('auth', 'login')) return json(await auth.login(await body(request, loginSchema)));
    if (method === 'POST' && at('auth', 'refresh')) return json(await auth.refresh((await body(request, refreshSchema)).refresh_token));
    if (method === 'POST' && at('auth', 'logout')) {
      await auth.logout((await body(request, refreshSchema)).refresh_token);
      return empty();
    }
    if (method === 'POST' && at('auth', 'password-reset', 'request')) {
      // No reset mail can be sent yet, so no token is ever issued. The answer is the same for every address.
      await body(request, passwordResetRequestSchema);
      return json({ message: 'Password reset by email is not available yet.' }, 202);
    }
    if (method === 'POST' && at('auth', 'password-reset', 'confirm')) {
      await body(request, passwordResetConfirmSchema);
      throw fail(400, 'This reset code is invalid or expired.');
    }
    if (method === 'GET' && at('auth', 'export')) return json(await auth.exportAccount(request));
    if (method === 'POST' && at('auth', 'account', 'delete')) {
      await auth.deleteAccount(request, (await body(request, deleteAccountSchema)).password);
      return empty();
    }
    throw fail(404, 'Not Found');
  }

  // Odometer corrections are administration lines of a vehicle: a signed-in session only.
  if (area === 'odometer-corrections') {
    const caller = await requireCaller(request);
    if (at('odometer-corrections') && method === 'GET') return json(await corrections.listCorrections(caller, query(url, odometerCorrectionListQuerySchema)));
    if (at('odometer-corrections', 'deletions') && method === 'GET') return json(await corrections.listCorrectionDeletions(caller, query(url, odometerCorrectionDeletionQuerySchema)));
    throw fail(parts.length === 1 ? 405 : 404, parts.length === 1 ? 'Method Not Allowed' : 'Not Found');
  }

  if (area === 'vehicles' && third === 'odometer-corrections' && second) {
    const caller = await withAccess(await requireCaller(request));
    const correctionId = parts[3];
    if (parts.length === 3 && method === 'GET') return json(await corrections.listVehicleCorrections(caller, second, query(url, odometerCorrectionListQuerySchema)));
    if (parts.length === 4 && correctionId) {
      if (method === 'PUT') {
        const result = await corrections.putCorrection(caller, second, correctionId, await body(request, odometerCorrectionSchema));
        return json(result.row, result.created ? 201 : 200);
      }
      if (method === 'DELETE') {
        await corrections.deleteCorrection(caller, second, correctionId);
        return empty();
      }
    }
    throw fail(parts.length <= 4 ? 405 : 404, parts.length <= 4 ? 'Method Not Allowed' : 'Not Found');
  }

  if (area === 'vehicles' || area === 'customers' || area === 'projects') {
    const { table, schema } = COLLECTIONS[area];
    const caller = await signedIn();
    if (parts.length === 1) {
      if (method === 'GET') {
        const customerId = area === 'projects' ? url.searchParams.get('customer_id') : null;
        return json(await records.listRows(caller, table, customerId ? { customer_id: customerId } : {}));
      }
      if (method === 'POST') return json(await records.createRow(caller, table, await body(request, schema)), 201);
    }
    if (parts.length === 2 && second) {
      if (method === 'PUT') return json(await records.updateRow(caller, table, second, await body(request, schema)));
      if (method === 'DELETE' && area === 'vehicles') {
        await records.deleteVehicle(caller, second);
        return empty();
      }
    }
    throw fail(parts.length <= 2 ? 405 : 404, parts.length <= 2 ? 'Method Not Allowed' : 'Not Found');
  }

  // Location stays are private location data: a signed-in session only, never an integration key.
  if (area === 'location-stays') {
    const caller = await requireCaller(request);
    if (at('location-stays') && method === 'GET') return json(await stays.listStays(caller, query(url, locationStayListQuerySchema)));
    throw fail(parts.length === 1 ? 405 : 404, parts.length === 1 ? 'Method Not Allowed' : 'Not Found');
  }

  if (area === 'trips' && third === 'location-stays' && second) {
    const caller = await withAccess(await requireCaller(request));
    const stayId = parts[3];
    if (parts.length === 3 && method === 'GET') return json(await stays.listTripStays(caller, second));
    if (parts.length === 4 && stayId) {
      if (method === 'PUT') {
        const result = await stays.putStay(caller, second, stayId, await body(request, locationStaySchema));
        return json(result.row, result.created ? 201 : 200);
      }
      if (method === 'DELETE') {
        await stays.deleteStay(caller, second, stayId);
        return empty();
      }
    }
    throw fail(parts.length <= 4 ? 405 : 404, parts.length <= 4 ? 'Method Not Allowed' : 'Not Found');
  }

  if (area === 'trips') {
    const caller = await withAccess(await signedIn());
    if (parts.length === 1) {
      if (method === 'GET') return json(await records.listTrips(caller, query(url, tripListQuerySchema)));
      if (method === 'POST') {
        const result = await records.createTrip(caller, await body(request, tripCreateSchema));
        return json(result.row, result.created ? 201 : 200);
      }
    }
    // Trip ids come from the client as UUIDs, so the fixed word below never collides with one.
    if (at('trips', 'deletions') && method === 'GET') return json(await records.listTripDeletions(caller, query(url, tripDeletionListQuerySchema)));
    if (parts.length === 2 && second) {
      if (method === 'DELETE') {
        await records.deleteTrip(caller, second);
        return empty();
      }
      if (method === 'GET') return json(await records.getTrip(caller, second));
      if (method === 'PUT') return json(await records.updateTrip(caller, second, await body(request, tripUpdateSchema)));
    }
    if (parts.length === 3 && second && third === 'classify' && method === 'POST') {
      return json(await records.classifyTrip(caller, second, await body(request, tripClassificationSchema)));
    }
    throw fail(parts.length <= 2 ? 405 : 404, parts.length <= 2 ? 'Method Not Allowed' : 'Not Found');
  }

  if (area === 'reports' && method === 'GET') {
    const caller = await withAccess(await signedIn());
    if (at('reports', 'monthly')) {
      const { year, month } = query(url, monthlyQuerySchema);
      return json(await records.mileageReport(caller, year, month));
    }
    if (at('reports', 'yearly')) return json(await records.mileageReport(caller, query(url, yearlyQuerySchema).year, null));
  }

  throw fail(404, 'Not Found');
}

/** The RITORA API as described in docs/ritora-openapi.json. Serves any address ending in /v1/<path>. */
export async function handleRitoraApi(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const parts = apiPathParts(url.pathname);
    return await route(request, request.method.toUpperCase(), parts, url);
  } catch (error) {
    if (error instanceof ApiError) return json(error.body, error.status);
    console.error('[ritora] api error', error);
    return json({ detail: 'Internal server error.' }, 500);
  }
}
