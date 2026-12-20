import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Dashboard } from '@/features/ritora/dashboard';
import { Shell } from '@/features/ritora/shell';
import { overviewQuery } from '@/features/ritora/queries';

export const Route = createFileRoute('/_authenticated/dashboard')({
  head: () => ({
    meta: [
      { title: 'Dashboard · MilesToBooks' },
      { name: 'description', content: 'An overview of your trips, kilometres and what still needs a classification.' },
      { property: 'og:title', content: 'Dashboard · MilesToBooks' },
      { property: 'og:description', content: 'An overview of your trips and kilometres.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(overviewQuery),
  component: Page,
  errorComponent: ({ error }) => (
    <div className="workspace">
      <h1>The data could not be loaded</h1>
      <p className="subtitle">{error instanceof Error ? error.message : 'Try again.'}</p>
    </div>
  ),
  notFoundComponent: () => <div className="workspace">Not found</div>,
});

function Page() {
  const { data } = useSuspenseQuery(overviewQuery);
  return (
    <Shell title="Dashboard">
      <Dashboard data={data} />
    </Shell>
  );
}
