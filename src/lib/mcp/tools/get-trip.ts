import { defineTool } from '@lovable.dev/mcp-js';
import { z } from 'zod';
import { jsonResult, readRitora } from '../ritora-api';

export default defineTool({
  name: 'get_trip',
  title: 'Get trip',
  description: "Read one of the signed-in user's trips in full, including its change history. Distances are in kilometres.",
  inputSchema: { trip_id: z.string().min(1).max(100).describe('The trip id, as returned by list_trips.') },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ trip_id }, ctx) => jsonResult('trip', await readRitora(ctx, `/trips/${encodeURIComponent(trip_id)}`)),
});
