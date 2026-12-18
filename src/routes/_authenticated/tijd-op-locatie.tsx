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

export const Route = createFileRoute('/_authenticated/tijd-op-locatie')({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: 'Tijd op locatie · RITORA' },
      { name: 'description', content: 'Je locatiebezoeken en verblijfsduur, apart van je rijtijd.' },
      { property: 'og:title', content: 'Tijd op locatie · RITORA' },
      { property: 'og:description', content: 'Je locatiebezoeken en verblijfsduur, apart van je rijtijd.' },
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
      <h1>Tijd op locatie kon niet laden</h1>
      <p className="subtitle">{error instanceof Error ? error.message : 'Probeer opnieuw.'}</p>
    </div>
  ),
  notFoundComponent: () => <div className="workspace">Niet gevonden</div>,
});

function Page() {
  const search = Route.useSearch();
  const { data } = useSuspenseQuery(monthStaysQuery(search.year, search.month));
  return (
    <Shell title="Tijd op locatie">
      <LocationTimePage month={data} state={search} />
    </Shell>
  );
}
