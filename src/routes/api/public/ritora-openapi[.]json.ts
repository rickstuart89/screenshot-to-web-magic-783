import { createFileRoute } from '@tanstack/react-router';

/** The API contract for people building an integration. It holds no account data, so it needs no sign-in. */
export const Route = createFileRoute('/api/public/ritora-openapi.json')({
  server: {
    handlers: {
      GET: async () => {
        const { contractText } = await import('@/lib/ritora/openapi.server');
        return new Response(contractText(), {
          headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300' },
        });
      },
    },
  },
});
