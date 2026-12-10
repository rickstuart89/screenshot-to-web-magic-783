import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { CompanyPage } from '@/features/ritora/company';
import { companyQuery } from '@/features/ritora/queries';
import { driverQuery } from '@/features/driver/queries';
export const Route = createFileRoute('/_authenticated/koppelen')({
  validateSearch: z.object({ c: z.string().optional() }),
  head: () => ({ meta: [{ title: 'Auto koppelen · RITORA' }, { name: 'description', content: 'Keur de koppeling van een auto goed.' }, { name: 'robots', content: 'noindex' }] }),
  loader: async ({ context }) => { await context.queryClient.ensureQueryData(driverQuery); await context.queryClient.ensureQueryData(companyQuery); },
  component: Page,
  errorComponent: ({ error }) => <div className="workspace"><h1>Gegevens konden niet laden</h1><p className="subtitle">{error instanceof Error ? error.message : 'Probeer opnieuw.'}</p></div>,
  notFoundComponent: () => <div className="workspace">Niet gevonden</div>,
});
function Page() { const { data } = useSuspenseQuery(driverQuery); const { c } = Route.useSearch(); return <CompanyPage email={data.email} initialCode={c ?? ''} />; }
