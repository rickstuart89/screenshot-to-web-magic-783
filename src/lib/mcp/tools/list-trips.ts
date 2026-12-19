import { defineTool } from '@lovable.dev/mcp-js';
import { z } from 'zod';
import { jsonResult, readRitora } from '../ritora-api';

export default defineTool({
  name: 'list_trips',
  title: 'List trips',
  description:
    "List the signed-in user's trips, newest first, optionally filtered by period, vehicle and classification. Distances are in kilometres; GPS distance, corrected distance and odometer readings are separate fields. A trip is business only when classified as business.",
  inputSchema: {
    started_after: z.string().max(40).optional().describe('Only trips starting on or after this ISO 8601 date-time, e.g. 2026-12-01T00:00:00Z.'),
    started_before: z.string().max(40).optional().describe('Only trips starting before this ISO 8601 date-time.'),
    vehicle_id: z.string().max(100).optional().describe('Only trips of this vehicle; ids come from list_vehicles.'),
    classification: z.enum(['pending', 'business', 'private', 'mixed']).optional().describe('pending means not classified yet.'),
    limit: z.number().int().min(1).max(200).optional().describe('Number of trips to return, 50 by default.'),
    offset: z.number().int().min(0).optional().describe('Number of trips to skip, for the next page.'),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (input, ctx) =>
    jsonResult('trips', await readRitora(ctx, '/trips', { ...input, limit: input.limit ?? 50, offset: input.offset ?? 0 })),
});
