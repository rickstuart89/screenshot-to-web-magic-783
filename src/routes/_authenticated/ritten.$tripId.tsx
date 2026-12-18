import { createFileRoute, notFound } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Shell } from '@/features/ritora/shell';
import { TripDetailPage } from '@/features/ritora/trip-detail';
import { customersQuery, projectsQuery, tripQuery, tripStaysQuery, vehiclesQuery } from '@/features/ritora/queries';

export const Route = createFileRoute('/_authenticated/ritten/$tripId')({
  head: () => ({
    meta: [
      { title: 'Ritdetails · RITORA' },
      { name: 'description', content: 'Vertrek, aankomst, afstanden en kilometerstanden van één rit.' },
      { property: 'og:title', content: 'Ritdetails · RITORA' },
      { property: 'og:description', content: 'Alle gegevens van één rit.' },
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
      <h1>Rit kon niet laden</h1>
      <p className="subtitle">{error instanceof Error ? error.message : 'Probeer opnieuw.'}</p>
    </div>
  ),
  notFoundComponent: () => <div className="workspace">Deze rit bestaat niet.</div>,
});

function Page() {
  const { tripId } = Route.useParams();
  const { data } = useSuspenseQuery(tripQuery(tripId));
  const { data: stays } = useSuspenseQuery(tripStaysQuery(tripId));
  if (!data) throw notFound();
  return (
    <Shell title="Ritten">
      <TripDetailPage trip={data} stays={stays} />
    </Shell>
  );
}
