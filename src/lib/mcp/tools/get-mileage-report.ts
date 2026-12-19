import { defineTool } from '@lovable.dev/mcp-js';
import { z } from 'zod';
import { jsonResult, readRitora } from '../ritora-api';

export default defineTool({
  name: 'get_mileage_report',
  title: 'Get mileage report',
  description:
    "Read the signed-in user's mileage totals for one month, or for a whole year when no month is given: trip count, total, business and private kilometres, and how many trips are still unclassified or incomplete.",
  inputSchema: {
    year: z.number().int().min(2000).max(2200).describe('Calendar year, e.g. 2026.'),
    month: z.number().int().min(1).max(12).optional().describe('Month 1-12; leave out for the yearly report.'),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ year, month }, ctx) =>
    jsonResult('report', await readRitora(ctx, month === undefined ? '/reports/yearly' : '/reports/monthly', { year, month })),
});
