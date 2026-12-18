import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Shell } from '@/features/ritora/shell';
import { CustomersPage } from '@/features/ritora/customers';
import { customersQuery } from '@/features/ritora/queries';

export const Route = createFileRoute('/_authenticated/customers')({
  head: () => ({
    meta: [
      { title: 'Customers · RITORA' },
      { name: 'description', content: 'Customers you can link to a trip.' },
      { property: 'og:title', content: 'Customers · RITORA' },
      { property: 'og:description', content: 'Customers you can link to a trip.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(customersQuery),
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
  const { data } = useSuspenseQuery(customersQuery);
  return (
    <Shell title="Customers">
      <CustomersPage customers={data} />
    </Shell>
  );
}
