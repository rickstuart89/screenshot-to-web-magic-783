import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { Shell } from '@/features/ritora/shell';
import { TripsPage } from '@/features/ritora/trips';
import { tripsQuery, vehiclesQuery } from '@/features/ritora/queries';

const searchSchema = z.object({
  from: z.string().default(''),
  to: z.string().default(''),
  vehicle_id: z.string().default(''),
  classification: z.string().default(''),
  page: z.coerce.number().int().min(1).default(1),
});

const PAGE_SIZE = 25;

export const Route = createFileRoute('/_authenticated/ritten/')({
  validateSearch: (search) => searchSchema.parse(search),
  head: () => ({
    meta: [
      { title: 'Ritten · RITORA' },
      { name: 'description', content: 'Je ritten met filters op datum, voertuig en classificatie.' },
      { property: 'og:title', content: 'Ritten · RITORA' },
      { property: 'og:description', content: 'Je ritten met filters op datum, voertuig en classificatie.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  loader: ({ context, location }) => {
    const search = searchSchema.parse(location.search);
    return Promise.all([
      context.queryClient.ensureQueryData(tripsQuery({ ...search, limit: PAGE_SIZE, offset: (search.page - 1) * PAGE_SIZE })),
      context.queryClient.ensureQueryData(vehiclesQuery),
    ]);
  },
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
  const search = Route.useSearch();
  const filters = { ...search, limit: PAGE_SIZE, offset: (search.page - 1) * PAGE_SIZE };
  const { data } = useSuspenseQuery(tripsQuery(filters));
  const { data: vehicles = [] } = useSuspenseQuery(vehiclesQuery);
  return (
    <Shell title="Ritten">
      <TripsPage data={data} vehicles={vehicles} filters={search} />
    </Shell>
  );
}
