import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { Shell } from '@/features/ritora/shell';
import { ReportsPage } from '@/features/ritora/reports';
import { monthlyQuery, yearMonthsQuery, yearlyQuery } from '@/features/ritora/queries';

const now = new Date();

const searchSchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).default(now.getFullYear()),
  month: z.coerce.number().int().min(1).max(12).default(now.getMonth() + 1),
});

export const Route = createFileRoute('/_authenticated/reports')({
  validateSearch: (search) => searchSchema.parse(search),
  head: () => ({
    meta: [
      { title: 'Reports · MilesToBooks' },
      { name: 'description', content: 'Monthly and yearly totals of your trips, business and private apart.' },
      { property: 'og:title', content: 'Reports · MilesToBooks' },
      { property: 'og:description', content: 'Monthly and yearly totals of your trips.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex' },
    ],
  }),
  loader: ({ context, location }) => {
    const search = searchSchema.parse(location.search);
    return Promise.all([
      context.queryClient.ensureQueryData(monthlyQuery(search.year, search.month)),
      context.queryClient.ensureQueryData(yearlyQuery(search.year)),
      context.queryClient.ensureQueryData(yearMonthsQuery(search.year)),
    ]);
  },
  component: Page,
  errorComponent: ({ error }) => (
    <div className="workspace">
      <h1>The reports could not be loaded</h1>
      <p className="subtitle">{error instanceof Error ? error.message : 'Try again.'}</p>
    </div>
  ),
  notFoundComponent: () => <div className="workspace">Not found</div>,
});

function Page() {
  const search = Route.useSearch();
  const { data: monthly } = useSuspenseQuery(monthlyQuery(search.year, search.month));
  const { data: yearly } = useSuspenseQuery(yearlyQuery(search.year));
  const { data: months } = useSuspenseQuery(yearMonthsQuery(search.year));
  return (
    <Shell title="Reports">
      <ReportsPage monthly={monthly} yearly={yearly} months={months} state={search} />
    </Shell>
  );
}
