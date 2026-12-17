import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseAdmin } from '@/integrations/supabase/client.server';
import type { IntegrationKey, NewIntegrationKey } from '../integrations';
import { INTEGRATION_KEY_PATTERN, isIntegrationKey } from './schemas';
import { bearerToken, fail, requireCaller, type Caller } from './supabase.server';

const COLUMNS = 'id,name,key_prefix,created_at,last_used_at,revoked_at';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function check(error: { message: string } | null): void {
  if (!error) return;
  if (error.message.includes('account is deleted')) throw fail(401, 'Dit account bestaat niet meer.');
  if (error.message.includes('key limit reached')) throw fail(409, 'Je hebt al 10 actieve sleutels. Trek eerst een sleutel in.');
  throw new Error(`integration keys: ${error.message}`);
}

const hex = (bytes: Uint8Array): string => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

async function hash(key: string): Promise<string> {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key))));
}

export async function listKeys(caller: Caller): Promise<IntegrationKey[]> {
  const { data, error } = await caller.db
    .from('ritora_integration_keys')
    .select(COLUMNS)
    .eq('user_id', caller.userId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: true })
    .limit(200);
  check(error);
  return (data ?? []) as IntegrationKey[];
}

/** The key leaves the server once, in this answer; only its hash is stored. */
export async function createKey(caller: Caller, input: { name: string }): Promise<NewIntegrationKey> {
  const key = `rit_${hex(crypto.getRandomValues(new Uint8Array(20)))}`;
  const { data, error } = await caller.db.rpc('ritora_create_integration_key', {
    p_name: input.name,
    p_key_prefix: key.slice(0, 12),
    p_key_hash: await hash(key),
  });
  check(error);
  if (!data) throw new Error('integration keys: no row returned');
  return { ...(data as IntegrationKey), key };
}

export async function revokeKey(caller: Caller, id: string): Promise<void> {
  if (!UUID.test(id)) throw fail(404, 'Sleutel niet gevonden.');
  const { data, error } = await caller.db.rpc('ritora_revoke_integration_key', { p_id: id });
  check(error);
  if (data !== true) throw fail(404, 'Sleutel niet gevonden.');
}

/**
 * A caller for read-only routes: a signed-in session, or an integration key that is not revoked.
 * A key has no user session, so its reads run with the server's own access; every read
 * filters on the account the key belongs to.
 */
export async function requireReader(request: Request): Promise<Caller> {
  const token = bearerToken(request);
  if (!isIntegrationKey(token)) return requireCaller(request);
  if (!INTEGRATION_KEY_PATTERN.test(token)) throw fail(401, 'Deze sleutel is ongeldig of ingetrokken.');

  const { data, error } = await supabaseAdmin
    .from('ritora_integration_keys')
    .update({ last_used_at: new Date().toISOString() })
    .eq('key_hash', await hash(token))
    .is('revoked_at', null)
    .select('user_id')
    .maybeSingle();
  if (error && !error.message.includes('account is deleted')) throw new Error(`integration key lookup: ${error.message}`);
  if (!data) throw fail(401, 'Deze sleutel is ongeldig of ingetrokken.');
  return { db: supabaseAdmin as unknown as SupabaseClient, userId: data.user_id, email: '', fullName: '' };
}
