import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Shell } from '@/features/ritora/shell';
import { VehiclesPage } from '@/features/ritora/vehicles';
import { vehiclesQuery } from '@/features/ritora/queries';

export const Route = createFileRoute('/_authenticated/voertuigen')({
  head: () => ({
    meta: [
      { title: 'Voertuigen · RITORA' },
      { name: 'description', content: 'De voertuigen waar je ritten aan gekoppeld worden.' },
      { property: 'og:title', content: 'Voertuigen · RITORA' },
      { property: 'og:description', content: 'De voertuigen waar je ritten aan gekoppeld worden.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(vehiclesQuery),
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
  const { data } = useSuspenseQuery(vehiclesQuery);
  return (
    <Shell title="Voertuigen">
      <VehiclesPage vehicles={data} />
    </Shell>
  );
}
