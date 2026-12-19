import { sessionTokens } from './api.server';
import { anonClient } from './backend/supabase.server';

/** What the consent page may know about a connection request; never a token. */
export type ConsentRequest =
  | { kind: 'signed_out' }
  | { kind: 'redirect'; url: string }
  | { kind: 'consent'; clientName: string; redirectUri: string; scopes: string[]; email: string }
  | { kind: 'error'; message: string };

export type ConsentDecision = { ok: true; url: string } | { ok: false; signedOut: boolean; message: string };

/**
 * The website session lives in httpOnly cookies, so the account service is asked
 * here on the server, as the signed-in user, and only the outcome goes to the browser.
 */
async function consentApi() {
  const tokens = await sessionTokens();
  if (!tokens) return null;
  const client = anonClient();
  const { error } = await client.auth.setSession({ access_token: tokens.access, refresh_token: tokens.refresh });
  if (error) return null;
  return client.auth.oauth;
}

export async function consentRequest(authorizationId: string): Promise<ConsentRequest> {
  const oauth = await consentApi();
  if (!oauth) return { kind: 'signed_out' };
  const { data, error } = await oauth.getAuthorizationDetails(authorizationId);
  if (error || !data) {
    console.error('[ritora] consent details failed', error?.message);
    return { kind: 'error', message: 'This connection request is invalid or has expired. Start again from the assistant you want to connect.' };
  }
  if (!('authorization_id' in data)) return { kind: 'redirect', url: data.redirect_url };
  return {
    kind: 'consent',
    clientName: data.client?.name || 'An application',
    redirectUri: data.redirect_uri ?? '',
    scopes: (data.scope ?? '').split(/\s+/).filter((scope) => scope !== ''),
    email: data.user?.email ?? '',
  };
}

export async function decideConsent(authorizationId: string, approve: boolean): Promise<ConsentDecision> {
  const oauth = await consentApi();
  if (!oauth) return { ok: false, signedOut: true, message: 'Your session has expired. Sign in again.' };
  const { data, error } = approve
    ? await oauth.approveAuthorization(authorizationId, { skipBrowserRedirect: true })
    : await oauth.denyAuthorization(authorizationId, { skipBrowserRedirect: true });
  if (error || !data?.redirect_url) {
    console.error('[ritora] consent decision failed', error?.message);
    return { ok: false, signedOut: false, message: approve ? 'The connection could not be approved. Try again.' : 'The connection could not be cancelled. Try again.' };
  }
  return { ok: true, url: data.redirect_url };
}
