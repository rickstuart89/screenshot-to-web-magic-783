import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Shell } from '@/features/ritora/shell';
import { VehiclesPage } from '@/features/ritora/vehicles';
import { vehiclesQuery } from '@/features/ritora/queries';

export const Route = createFileRoute('/_authenticated/vehicles')({
  head: () => ({
    meta: [
      { title: 'Vehicles · MilesToBooks' },
      { name: 'description', content: 'The vehicles your trips are linked to.' },
      { property: 'og:title', content: 'Vehicles · MilesToBooks' },
      { property: 'og:description', content: 'The vehicles your trips are linked to.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(vehiclesQuery),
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
  const { data } = useSuspenseQuery(vehiclesQuery);
  return (
    <Shell title="Vehicles">
      <VehiclesPage vehicles={data} />
    </Shell>
  );
}
