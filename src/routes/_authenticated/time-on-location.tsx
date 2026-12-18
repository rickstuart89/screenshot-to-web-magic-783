import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { Shell } from '@/features/ritora/shell';
import { LocationTimePage } from '@/features/ritora/location-stays';
import { monthStaysQuery } from '@/features/ritora/queries';

const now = new Date();

const searchSchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).default(now.getFullYear()).catch(now.getFullYear()),
  month: z.coerce.number().int().min(1).max(12).default(now.getMonth() + 1).catch(now.getMonth() + 1),
});

export const Route = createFileRoute('/_authenticated/time-on-location')({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: 'Time on location · RITORA' },
      { name: 'description', content: 'Your location visits and how long you stayed, apart from your driving time.' },
      { property: 'og:title', content: 'Time on location · RITORA' },
      { property: 'og:description', content: 'Your location visits and how long you stayed, apart from your driving time.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  loaderDeps: ({ search }) => ({ year: search.year, month: search.month }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(monthStaysQuery(deps.year, deps.month)),
  component: Page,
  errorComponent: ({ error }) => (
    <div className="workspace">
      <h1>Time on location could not be loaded</h1>
      <p className="subtitle">{error instanceof Error ? error.message : 'Try again.'}</p>
    </div>
  ),
  notFoundComponent: () => <div className="workspace">Not found</div>,
});

function Page() {
  const search = Route.useSearch();
  const { data } = useSuspenseQuery(monthStaysQuery(search.year, search.month));
  return (
    <Shell title="Time on location">
      <LocationTimePage month={data} state={search} />
    </Shell>
  );
}
