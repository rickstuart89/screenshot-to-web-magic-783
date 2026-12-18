import { iphoneLink, type IphoneLink, type IphonePairingCode } from '../iphone';
import type { iphoneConfirmSchema } from './schemas';
import type { z } from 'zod';
import { fail, type Caller } from './supabase.server';

function check(error: { message: string } | null): void {
  if (!error) return;
  if (error.message.includes('account is deleted')) throw fail(401, 'This account no longer exists.');
  throw new Error(`iPhone pairing: ${error.message}`);
}

async function hash(code: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function getIphone(caller: Caller) {
  const { data, error } = await caller.db.from('ritora_iphone_links')
    .select('device_id,device_name,paired_at').eq('user_id', caller.userId).maybeSingle();
  check(error);
  return iphoneLink(data);
}

/** Rotating a code leaves an already linked phone unchanged until confirmation. */
export async function createIphoneCode(caller: Caller): Promise<IphonePairingCode> {
  const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), (byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
  const { data: expires_at, error } = await caller.db.rpc('ritora_issue_iphone_code', { p_code_hash: await hash(code) });
  check(error);
  if (typeof expires_at !== 'string') throw new Error('Missing pairing expiry.');
  return { code, expires_at };
}

/** The account must already be signed in on the phone. A code is not a login credential. */
export async function confirmIphone(caller: Caller, input: z.infer<typeof iphoneConfirmSchema>) {
  const { data, error } = await caller.db.rpc('ritora_confirm_iphone', {
    p_code_hash: await hash(input.code), p_device_id: input.device_id, p_device_name: input.device_name,
  });
  check(error);
  if (!data) throw fail(400, 'This pairing code is invalid, expired or already used. Sign in on your iPhone with the same account and create a new code if needed.');
  return data as IphoneLink;
}

export async function unlinkIphone(caller: Caller): Promise<void> {
  const { error } = await caller.db.rpc('ritora_unlink_iphone');
  check(error);
}