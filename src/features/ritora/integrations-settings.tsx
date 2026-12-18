import { useQuery } from '@tanstack/react-query';
import { FileJson, KeyRound, Lock, LockOpen, Plug } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { API_BASE_URL, USES_BUILT_IN_API } from '@/lib/ritora/config';
import { CONTRACT_URL, type ApiRoute } from '@/lib/ritora/openapi';
import { IntegrationKeys } from './integration-keys';
import { apiGuideQuery, connectionQuery } from './queries';

const GROUPS: { tag: string; title: string }[] = [
  { tag: 'authentication', title: 'Account en inloggen' },
  { tag: 'mileage', title: 'Ritten, voertuigen, klanten, projecten en rapporten' },
  { tag: 'location-stays', title: 'Tijd op locatie' },
  { tag: 'devices', title: 'iPhone-koppeling' },
  { tag: 'integrations', title: 'Sleutels voor externe systemen' },
  { tag: 'subscription', title: 'Abonnement via de App Store' },
];

function RouteRow({ route }: { route: ApiRoute }) {
  return (
    <li className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-3 gap-y-1 border-t border-border py-2 text-xs sm:grid-cols-[3.5rem_minmax(0,14rem)_minmax(0,1fr)_auto] sm:items-center">
      <span className="font-mono font-semibold text-primary">{route.method}</span>
      <code className="min-w-0 break-all font-mono">{route.path}</code>
      <span className="col-span-2 min-w-0 text-muted-foreground sm:col-span-1">{route.summary}</span>
      <span className="col-span-2 inline-flex items-center gap-1 text-muted-foreground sm:col-span-1 sm:justify-self-end">
        {route.requiresSignIn ? <Lock className="size-3 shrink-0" /> : <LockOpen className="size-3 shrink-0" />}
        {route.acceptsKey ? 'Inloggen of sleutel' : route.requiresSignIn ? 'Inloggen vereist' : 'Zonder inloggen'}
      </span>
    </li>
  );
}

export function IntegrationsSettings() {
  const guide = useQuery(apiGuideQuery);
  const connection = useQuery(connectionQuery);
  const base = guide.data ? (USES_BUILT_IN_API ? guide.data.publicHost + API_BASE_URL : API_BASE_URL) : '';
  const routes = guide.data?.routes ?? [];
  const known = new Set(GROUPS.map((group) => group.tag));
  const groups = [...GROUPS, { tag: '', title: 'Overig' }]
    .map((group) => ({ ...group, routes: routes.filter((route) => (group.tag === '' ? !known.has(route.group) : route.group === group.tag)) }))
    .filter((group) => group.routes.length > 0);

  return (
    <section className="panel mb-6" aria-labelledby="integrations-heading">
      <div className="panel-header">
        <h2 id="integrations-heading" className="panel-heading">
          <Plug />
          Integraties · RITORA API
        </h2>
        {connection.data && (
          <span className={`tag shrink-0 ${connection.data.reachable ? 'tag-green' : ''}`} role="status">
            {connection.data.reachable ? 'API bereikbaar' : 'API niet bereikbaar'}
          </span>
        )}
      </div>
      <div className="trip-body">
        <p className="subtitle">
          Voor koppelingen met je boekhouding of andere systemen. De iPhone-app en deze website gebruiken dezelfde API.
        </p>

        {guide.isPending ? (
          <p className="subtitle mt-4">API-gegevens ophalen…</p>
        ) : guide.isError ? (
          <p className="form-error mt-4" role="alert">
            De API-gegevens konden niet worden opgehaald. Probeer de pagina opnieuw te laden.
          </p>
        ) : (
          <>
            <div className="settings-section">
              <h3 className="text-sm font-semibold">Adres en documentatie</h3>
              <div className="mt-3 text-xs text-muted-foreground">API-adres</div>
              <code data-testid="api-base" className="mt-1 block break-all font-mono text-sm">
                {base}
              </code>
              <p className="subtitle mt-2">
                {guide.data.title} · contractversie {guide.data.version}. Dit adres is van de gepubliceerde website; wijzigingen zijn daar
                pas zichtbaar na opnieuw publiceren.
              </p>
              <div className="mt-3">
                <Button variant="outline" size="sm" asChild>
                  <a href={CONTRACT_URL} target="_blank" rel="noreferrer">
                    <FileJson className="mr-2 size-4" />
                    OpenAPI-contract openen
                  </a>
                </Button>
              </div>
              <p className="subtitle mt-2">
                Het contract beschrijft alle routes, velden en foutmeldingen en is te importeren in tools zoals Postman of Swagger.
              </p>
            </div>

            <div className="settings-section">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <KeyRound className="size-4 shrink-0" />
                Authenticatie
              </h3>
              <p className="subtitle mt-2">
                Inloggen gaat met e-mailadres en wachtwoord via <code className="font-mono">POST /auth/login</code>. Het antwoord bevat een
                toegangstoken (1 uur geldig) en een verversingstoken (30 dagen). Stuur het toegangstoken mee als{' '}
                <code className="font-mono">Authorization: Bearer &lt;token&gt;</code>.
              </p>
              <p className="subtitle mt-2">
                Een extern systeem gebruikt een eigen sleutel op dezelfde manier: <code className="font-mono">Authorization: Bearer rit_…</code>
                . Gebruik de sessie van je iPhone of je persoonlijke inlog niet in een koppeling: die geeft volledige toegang tot je account en
                is niet per koppeling in te trekken.
              </p>
            </div>

            <IntegrationKeys />

            <div className="settings-section">
              <h3 className="text-sm font-semibold">Status</h3>
              <p className="subtitle mt-2">
                {connection.data
                  ? connection.data.reachable
                    ? 'De API is op dit moment bereikbaar.'
                    : 'De API is op dit moment niet bereikbaar.'
                  : 'De status wordt gecontroleerd…'}{' '}
                Het contract heeft geen aparte statusroute. Een antwoord 401 op een beveiligde route betekent dat de API werkt en om inloggen
                vraagt; alleen het uitblijven van een antwoord betekent dat de API niet bereikbaar is.
              </p>
            </div>

            <details className="settings-section" style={{ borderBottom: 0 }}>
              <summary className="cursor-pointer text-sm font-semibold">Beschikbare routes ({routes.length})</summary>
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
