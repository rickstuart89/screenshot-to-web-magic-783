import { createFileRoute, notFound } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Shell } from '@/features/ritora/shell';
import { TripDetailPage } from '@/features/ritora/trip-detail';
import { customersQuery, projectsQuery, tripQuery, tripStaysQuery, vehiclesQuery } from '@/features/ritora/queries';

export const Route = createFileRoute('/_authenticated/trips/$tripId')({
  head: () => ({
    meta: [
      { title: 'Trip details · RITORA' },
      { name: 'description', content: 'Departure, arrival, distances and odometer readings of one trip.' },
      { property: 'og:title', content: 'Trip details · RITORA' },
      { property: 'og:description', content: 'All data of one trip.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  loader: ({ context, params }) =>
    Promise.all([
      context.queryClient.ensureQueryData(tripQuery(params.tripId)),
      context.queryClient.ensureQueryData(tripStaysQuery(params.tripId)),
      context.queryClient.ensureQueryData(vehiclesQuery),
      context.queryClient.ensureQueryData(customersQuery),
      context.queryClient.ensureQueryData(projectsQuery),
    ]),
  component: Page,
  errorComponent: ({ error }) => (
    <div className="workspace">
      <h1>The trip could not be loaded</h1>
      <p className="subtitle">{error instanceof Error ? error.message : 'Try again.'}</p>
    </div>
  ),
  notFoundComponent: () => <div className="workspace">This trip does not exist.</div>,
});

function Page() {
  const { tripId } = Route.useParams();
  const { data } = useSuspenseQuery(tripQuery(tripId));
  const { data: stays } = useSuspenseQuery(tripStaysQuery(tripId));
  if (!data) throw notFound();
  return (
    <Shell title="Trips">
      <TripDetailPage trip={data} stays={stays} />
    </Shell>
  );
}
