import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { Shell } from '@/features/ritora/shell';
import { TripsPage } from '@/features/ritora/trips';
import { tripsQuery, vehiclesQuery } from '@/features/ritora/queries';
import { exclusiveUpperBound } from '@/lib/ritora/contract';
import type { TripFilters } from '@/lib/ritora/types';

const searchSchema = z.object({
  started_after: z.string().default(''),
  started_before: z.string().default(''),
  vehicle_id: z.string().default(''),
  classification: z.string().default(''),
  page: z.coerce.number().int().min(1).default(1),
});

const PAGE_SIZE = 25;

/** Turns the address bar state into the query the trips endpoint expects. */
function tripFilters(search: z.infer<typeof searchSchema>, pageSize: number): TripFilters {
  return {
    started_after: search.started_after,
    started_before: exclusiveUpperBound(search.started_before),
    vehicle_id: search.vehicle_id,
    classification: search.classification,
    limit: pageSize,
    offset: (search.page - 1) * pageSize,
  };
}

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
    const filters = tripFilters(search, PAGE_SIZE);
    return Promise.all([
      context.queryClient.ensureQueryData(tripsQuery(filters)),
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
  const filters = tripFilters(search, PAGE_SIZE);
  const { data } = useSuspenseQuery(tripsQuery(filters));
  const { data: vehicles = [] } = useSuspenseQuery(vehiclesQuery);
  return (
    <Shell title="Ritten">
      <TripsPage data={data} vehicles={vehicles} filters={search} />
    </Shell>
  );
}
