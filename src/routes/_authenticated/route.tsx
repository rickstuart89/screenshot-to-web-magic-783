import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { sessionQuery } from '@/features/ritora/queries';

/**
 * Every private page sits behind this guard.
 * The session comes from an httpOnly cookie the browser cannot read, so the
 * check runs through a server function instead of client-side storage.
 */
export const Route = createFileRoute('/_authenticated')({
  ssr: false,
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQuery);
    if (!session.signedIn) throw redirect({ to: '/auth' });
  },
  component: () => <Outlet />,
});
