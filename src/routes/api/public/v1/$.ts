import { createFileRoute } from '@tanstack/react-router';

/** Every method goes to the one API handler; each endpoint checks the caller's bearer token itself. */
async function serve({ request }: { request: Request }): Promise<Response> {
  const { handleRitoraApi } = await import('@/lib/ritora/backend/router.server');
  return handleRitoraApi(request);
}

export const Route = createFileRoute('/api/public/v1/$')({
  server: { handlers: { GET: serve, POST: serve, PUT: serve, DELETE: serve } },
});
