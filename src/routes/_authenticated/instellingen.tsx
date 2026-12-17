import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Shell } from '@/features/ritora/shell';
import { SettingsPage } from '@/features/ritora/settings';
import { sessionQuery } from '@/features/ritora/queries';

export const Route = createFileRoute('/_authenticated/instellingen')({
  head: () => ({
    meta: [
      { title: 'Instellingen · RITORA' },
      { name: 'description', content: 'Je iPhone koppelen, API-gegevens voor koppelingen, je gegevens exporteren en je account beheren.' },
      { property: 'og:title', content: 'Instellingen · RITORA' },
      { property: 'og:description', content: 'Je iPhone-koppeling, je account en je gegevens.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(sessionQuery),
  component: Page,
  errorComponent: ({ error }) => (
    <div className="workspace">
      <h1>Instellingen konden niet laden</h1>
      <p className="subtitle">{error instanceof Error ? error.message : 'Probeer opnieuw.'}</p>
    </div>
  ),
  notFoundComponent: () => <div className="workspace">Niet gevonden</div>,
});

function Page() {
  const { data } = useSuspenseQuery(sessionQuery);
  return (
    <Shell title="Instellingen">
      <SettingsPage email={data.email} />
    </Shell>
  );
}
