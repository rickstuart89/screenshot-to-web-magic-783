import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { exportRows } from './records.server';
import { exportStays } from './stays.server';
import { anonClient, fail, requireCaller } from './supabase.server';

type Credentials = { email: string; password: string };

function tokenBody(session: { access_token: string; refresh_token: string; expires_in: number }) {
  return { access_token: session.access_token, refresh_token: session.refresh_token, token_type: 'bearer', expires_in: session.expires_in };
}

/** The contract has no verification step, so a new account can sign in straight away. */
export async function register(input: Credentials & { full_name: string }) {
  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    user_metadata: { full_name: input.full_name },
  });
  if (error || !data.user) {
    if (error?.code === 'email_exists' || error?.code === 'user_already_exists') throw fail(409, 'Dit e-mailadres is al in gebruik.');
    if (error?.code === 'weak_password') throw fail(422, 'Dit wachtwoord is te zwak of komt voor in een bekend datalek. Kies een ander wachtwoord.');
    console.error('[ritora] register failed', error?.code, error?.message);
    throw fail(500, 'Het account kon niet worden aangemaakt.');
  }
  return { id: data.user.id, email: data.user.email ?? input.email, full_name: input.full_name };
}

export async function login(input: Credentials) {
  const { data, error } = await anonClient().auth.signInWithPassword(input);
  if (error || !data.session) throw fail(401, 'E-mailadres of wachtwoord is onjuist.');
  return tokenBody(data.session);
}

export async function refresh(refreshToken: string) {
  const { data, error } = await anonClient().auth.refreshSession({ refresh_token: refreshToken });
  if (error || !data.session) throw fail(401, 'De sessie is verlopen. Log opnieuw in.');
  return tokenBody(data.session);
}

/** Ends the session the refresh token belongs to. Always succeeds from the caller's view. */
export async function logout(refreshToken: string): Promise<void> {
  const client = anonClient();
  const { data, error } = await client.auth.refreshSession({ refresh_token: refreshToken });
  if (error || !data.session) return;
  await client.auth.signOut({ scope: 'local' });
}

export async function exportAccount(request: Request) {
  const caller = await requireCaller(request);
  return {
    exported_at: new Date().toISOString(),
    user: { id: caller.userId, email: caller.email, full_name: caller.fullName },
    ...(await exportRows(caller)),
    location_stays: await exportStays(caller),
  };
}

/** Removes every record of the caller and then the account itself; needs the account password. */
export async function deleteAccount(request: Request, password: string): Promise<void> {
  const caller = await requireCaller(request);
  if (!caller.email) throw fail(401, 'Sessie is ongeldig of verlopen.');
  const check = await anonClient().auth.signInWithPassword({ email: caller.email, password });
  if (check.error || !check.data.user || check.data.user.id !== caller.userId) throw fail(401, 'Het wachtwoord is niet correct.');

  // From here on nothing can be stored for this account any more, so a sync that is
  // still running cannot leave records behind.
  const marked = await supabaseAdmin.from('ritora_deleted_accounts').upsert({ user_id: caller.userId }, { onConflict: 'user_id' });
  if (marked.error) throw new Error(`mark account deleted: ${marked.error.message}`);

  await removeRecords(caller.userId);
  const { error } = await supabaseAdmin.auth.admin.deleteUser(caller.userId);
  if (error) throw new Error(`delete user: ${error.message}`);
  await removeRecords(caller.userId);
}

async function removeRecords(userId: string): Promise<void> {
  for (const table of ['ritora_app_store_subscriptions', 'ritora_integration_keys', 'ritora_iphone_links', 'ritora_location_stays', 'ritora_trips', 'ritora_trip_deletions', 'ritora_location_stay_deletions', 'ritora_projects', 'ritora_customers', 'ritora_vehicles'] as const) {
    const { error } = await supabaseAdmin.from(table).delete().eq('user_id', userId);
    if (error) throw new Error(`delete ${table}: ${error.message}`);
  }
}
