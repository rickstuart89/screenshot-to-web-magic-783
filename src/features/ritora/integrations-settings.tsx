import { useQuery } from '@tanstack/react-query';
import { FileJson, KeyRound, Lock, LockOpen, Plug } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { API_BASE_URL, USES_BUILT_IN_API } from '@/lib/ritora/config';
import { CONTRACT_URL, type ApiRoute } from '@/lib/ritora/openapi';
import { IntegrationKeys } from './integration-keys';
import { apiGuideQuery, connectionQuery } from './queries';
import { ConnectionGuide } from './connection-guide';

const GROUPS: { tag: string; title: string }[] = [
  { tag: 'authentication', title: 'Account and signing in' },
  { tag: 'settings', title: 'Display preferences' },
  { tag: 'mileage', title: 'Trips, vehicles and reports' },
  { tag: 'location-stays', title: 'Time on location' },
  { tag: 'devices', title: 'iPhone pairing' },
  { tag: 'integrations', title: 'Keys for external systems' },
  { tag: 'subscription', title: 'Subscription through the App Store' },
];

function RouteRow({ route }: { route: ApiRoute }) {
  return (
    <li className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-3 gap-y-1 border-t border-border py-2 text-xs sm:grid-cols-[3.5rem_minmax(0,14rem)_minmax(0,1fr)_auto] sm:items-center">
      <span className="font-mono font-semibold text-primary">{route.method}</span>
      <code className="min-w-0 break-all font-mono">{route.path}</code>
      <span className="col-span-2 min-w-0 text-muted-foreground sm:col-span-1">{route.summary}</span>
      <span className="col-span-2 inline-flex items-center gap-1 text-muted-foreground sm:col-span-1 sm:justify-self-end">
        {route.requiresSignIn ? <Lock className="size-3 shrink-0" /> : <LockOpen className="size-3 shrink-0" />}
        {route.acceptsKey ? 'Sign in or key' : route.requiresSignIn ? 'Sign-in required' : 'No sign-in'}
      </span>
    </li>
  );
}

export function IntegrationsSettings() {
  const guide = useQuery(apiGuideQuery);
  const connection = useQuery(connectionQuery);
  const base = guide.data ? (USES_BUILT_IN_API ? guide.data.publicHost + API_BASE_URL : API_BASE_URL) : '';
  const routes = (guide.data?.routes ?? []).filter((route) => !/^\/(customers|projects)(\/|$)/.test(route.path));
  const known = new Set(GROUPS.map((group) => group.tag));
  const groups = [...GROUPS, { tag: '', title: 'Other' }]
    .map((group) => ({ ...group, routes: routes.filter((route) => (group.tag === '' ? !known.has(route.group) : route.group === group.tag)) }))
    .filter((group) => group.routes.length > 0);

  return (
    <section className="panel mb-6" aria-labelledby="integrations-heading">
      <div className="panel-header">
        <h2 id="integrations-heading" className="panel-heading">
          <Plug />
          Integrations · MilesToBooks API
        </h2>
        {connection.data && (
          <span className={`tag shrink-0 ${connection.data.reachable ? 'tag-green' : ''}`} role="status">
            {connection.data.reachable ? 'API reachable' : 'API not reachable'}
          </span>
        )}
      </div>
      <div className="trip-body">
        <p className="subtitle">
          Let your accounting software or another system read your mileage, without sharing your sign-in password.
        </p>
        <div className="settings-section">
          <h3 className="mb-4 text-sm font-semibold">Set up your first connection</h3>
          <ConnectionGuide />
        </div>

        {guide.isPending ? (
          <p className="subtitle mt-4">Loading API details…</p>
        ) : guide.isError ? (
          <p className="form-error mt-4" role="alert">
            The API details could not be loaded. Try reloading the page.
          </p>
        ) : (
          <>
            <div className="settings-section">
              <h3 className="text-sm font-semibold">Details for your receiving software</h3>
              <div className="mt-3 text-xs text-muted-foreground">API address</div>
              <code data-testid="api-base" className="mt-1 block break-all font-mono text-sm">
                {base}
              </code>
              <p className="subtitle mt-2">
                {guide.data.title} · contract version {guide.data.version}. This address belongs to the published website; changes
                only appear there after publishing again.
              </p>
              <div className="mt-3">
                <Button variant="outline" size="sm" asChild>
                  <a href={CONTRACT_URL} target="_blank" rel="noreferrer">
                    <FileJson className="mr-2 size-4" />
                    Open the OpenAPI contract
                  </a>
                </Button>
              </div>
              <p className="subtitle mt-2">
                This is the technical instruction file for your software provider or developer. You do not need to understand it yourself.
              </p>
            </div>

            <details className="settings-section">
              <summary className="cursor-pointer text-sm font-semibold">Technical authentication details for your provider</summary>
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <KeyRound className="size-4 shrink-0" />
                Authentication
              </h3>
              <p className="subtitle mt-2">
                Signing in works with an email address and password through <code className="font-mono">POST /auth/login</code>. The answer contains an
                access token (valid for 1 hour) and a refresh token (30 days). Send the access token as{' '}
                <code className="font-mono">Authorization: Bearer &lt;token&gt;</code>.
              </p>
              <p className="subtitle mt-2">
                An external system uses its own key in the same way: <code className="font-mono">Authorization: Bearer rit_…</code>
                . Do not use the session of your iPhone or your personal sign-in in a connection: that gives full access to your account and
                cannot be revoked per connection.
              </p>
            </details>

            <IntegrationKeys />

            <div className="settings-section">
              <h3 className="text-sm font-semibold">Status</h3>
              <p className="subtitle mt-2">
                {connection.data
                  ? connection.data.reachable
                    ? 'The API is reachable at the moment.'
                    : 'The API is not reachable at the moment.'
                  : 'The status is being checked…'}{' '}
                This checks MilesToBooks, not your accounting connection. Check imports in the receiving software to confirm the connection works.
              </p>
            </div>

            <details className="settings-section" style={{ borderBottom: 0 }}>
              <summary className="cursor-pointer text-sm font-semibold">Available routes ({routes.length})</summary>
              {groups.map((group) => (
                <div key={group.tag} className="mt-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{group.title}</h4>
                  <ul className="mt-2">
                    {group.routes.map((route) => (
                      <RouteRow key={`${route.method} ${route.path}`} route={route} />
                    ))}
                  </ul>
                </div>
              ))}
            </details>
          </>
        )}
      </div>
    </section>
  );
}
