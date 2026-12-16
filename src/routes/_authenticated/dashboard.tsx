import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Dashboard } from '@/features/ritora/dashboard';
import { Shell } from '@/features/ritora/shell';
import { overviewQuery } from '@/features/ritora/queries';

export const Route = createFileRoute('/_authenticated/dashboard')({
  head: () => ({
    meta: [
      { title: 'Dashboard · RITORA' },
      { name: 'description', content: 'Overzicht van je ritten, kilometers en wat nog classificatie nodig heeft.' },
      { property: 'og:title', content: 'Dashboard · RITORA' },
      { property: 'og:description', content: 'Overzicht van je ritten en kilometers.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(overviewQuery),
  component: Page,
  errorComponent: ({ error }) => (
    <div className="workspace">
      <h1>Gegevens konden niet laden</h1>
      <p className="subtitle">{error instanceof Error ? error.message : 'Probeer opnieuw.'}</p>
    </div>
  ),
  notFoundComponent: () => <div className="workspace">Niet gevonden</div>,
});

function Page() {
  const { data } = useSuspenseQuery(overviewQuery);
  return (
    <Shell title="Dashboard">
      <Dashboard data={data} />
    </Shell>
  );
}
