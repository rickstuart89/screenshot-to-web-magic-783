import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Shell } from '@/features/ritora/shell';
import { CustomersPage } from '@/features/ritora/customers';
import { customersQuery } from '@/features/ritora/queries';

export const Route = createFileRoute('/_authenticated/klanten')({
  head: () => ({
    meta: [
      { title: 'Klanten · RITORA' },
      { name: 'description', content: 'Klanten die je aan een rit kunt koppelen.' },
      { property: 'og:title', content: 'Klanten · RITORA' },
      { property: 'og:description', content: 'Klanten die je aan een rit kunt koppelen.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(customersQuery),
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
  const { data } = useSuspenseQuery(customersQuery);
  return (
    <Shell title="Klanten">
      <CustomersPage customers={data} />
    </Shell>
  );
}
