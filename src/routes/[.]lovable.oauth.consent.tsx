import { useState } from 'react';
import { createFileRoute, Link, redirect, type ErrorComponentProps } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { consentRequestFn, decideConsentFn, logoutFn } from '@/features/ritora/api.functions';
import { sessionQuery } from '@/features/ritora/queries';

const IDENTITY_SCOPES: Record<string, string> = {
  openid: 'Confirm who you are',
  profile: 'Share your basic profile',
  email: 'Share your email address',
};

/**
 * Where an assistant sends the user to approve a connection to their MilesToBooks account.
 * The session is in httpOnly cookies, so the request is read and decided by server functions.
 */
export const Route = createFileRoute('/.lovable/oauth/consent')({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { authorization_id?: string } =>
    typeof search['authorization_id'] === 'string' && search['authorization_id'] !== '' ? { authorization_id: search['authorization_id'] } : {},
  loaderDeps: ({ search }) => ({ authorizationId: search.authorization_id ?? '' }),
  head: () => ({ meta: [{ title: 'Connect an assistant · MilesToBooks' }, { name: 'robots', content: 'noindex' }] }),
  loader: async ({ context, deps, location }) => {
    if (!deps.authorizationId) throw new Error('This link is incomplete. Start again from the assistant you want to connect.');
    const next = location.pathname + location.searchStr;
    const session = await context.queryClient.fetchQuery({ ...sessionQuery, staleTime: 0 });
    if (!session.signedIn) throw redirect({ to: '/auth', search: { next } });
    const request = await consentRequestFn({ data: { authorization_id: deps.authorizationId } });
    if (request.kind === 'signed_out') throw redirect({ to: '/auth', search: { next } });
    if (request.kind === 'redirect') throw redirect({ href: request.url });
    if (request.kind === 'error') throw new Error(request.message);
    return { request, authorizationId: deps.authorizationId, next };
  },
  component: Consent,
  errorComponent: ConsentError,
  notFoundComponent: () => <Frame>Not found</Frame>,
});

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <main className="workspace">
      <div className="text-center mt-8">
        <Link to="/" className="brand-word" aria-label="Back to the MilesToBooks home page">
          MilesToBooks<span>.</span>
        </Link>
      </div>
      <section className="panel auth-box">{children}</section>
    </main>
  );
}

function ConsentError({ error }: ErrorComponentProps) {
  return (
    <Frame>
      <h1>This connection could not be opened.</h1>
      <p className="subtitle" role="alert">
        {error instanceof Error ? error.message : 'Start again from the assistant you want to connect.'}
      </p>
    </Frame>
  );
}

function Consent() {
  const { request, authorizationId, next } = Route.useLoaderData();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const decide = useServerFn(decideConsentFn);
  const logout = useServerFn(logoutFn);
  const [busy, setBusy] = useState<'approve' | 'deny' | 'switch' | null>(null);
  const [error, setError] = useState('');

  async function answer(approve: boolean) {
    setBusy(approve ? 'approve' : 'deny');
    setError('');
    try {
      const result = await decide({ data: { authorization_id: authorizationId, approve } });
      if (result.ok) {
        window.location.href = result.url;
        return;
      }
      if (result.signedOut) {
        queryClient.clear();
        await navigate({ to: '/auth', search: { next } });
        return;
      }
      setError(result.message);
    } catch {
      setError('Something went wrong. Try again.');
    }
    setBusy(null);
  }

  async function switchAccount() {
    setBusy('switch');
    try {
      await logout();
    } finally {
      queryClient.clear();
      await navigate({ to: '/auth', search: { next } });
    }
  }

  const client = request.clientName;
  return (
    <Frame>
      <div className="text-primary mb-6">
        <ShieldCheck className="size-8" />
      </div>
      <h1>Connect {client} to MilesToBooks</h1>
      <p className="subtitle mb-6">This lets {client} use MilesToBooks as you.</p>

      <dl className="flex flex-col gap-4 text-sm mb-6">
        <div>
          <dt className="text-xs text-muted-foreground">Signed in as</dt>
          <dd className="break-all">
            {request.email || 'Your MilesToBooks account'}{' '}
            <Button variant="link" size="sm" disabled={busy !== null} onClick={switchAccount}>
              Use another account
            </Button>
          </dd>
        </div>
        {request.redirectUri && (
          <div>
            <dt className="text-xs text-muted-foreground">Returns to</dt>
            <dd className="break-all">{request.redirectUri}</dd>
          </div>
        )}
        <div>
          <dt className="text-xs text-muted-foreground">What {client} can do</dt>
          <dd>
            <ul className="list-disc pl-5 flex flex-col gap-1 mt-1">
              <li>Read your trips, vehicles and mileage reports through MilesToBooks&apos;s assistant tools</li>
              {request.scopes.map((scope) => (
                <li key={scope}>{IDENTITY_SCOPES[scope] ?? `Additional permission requested: ${scope}`}</li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>
      <p className="text-xs text-muted-foreground mb-6">
        The connection acts with your account and stays within MilesToBooks&apos;s own access rules: it never reaches another user&apos;s data.
      </p>

      {error && (
        <p className="form-error mb-4" role="alert">
          {error}
        </p>
      )}
      <div className="flex flex-col gap-3">
        <Button className="h-11" disabled={busy !== null} onClick={() => answer(true)}>
          {busy === 'approve' ? 'One moment…' : 'Approve connection'}
        </Button>
        <Button className="h-11" variant="outline" disabled={busy !== null} onClick={() => answer(false)}>
          {busy === 'deny' ? 'One moment…' : 'Cancel connection'}
        </Button>
      </div>
    </Frame>
  );
}
