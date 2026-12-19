import { defineTool } from '@lovable.dev/mcp-js';
import { jsonResult, readRitora } from '../ritora-api';

export default defineTool({
  name: 'list_vehicles',
  title: 'List vehicles',
  description: "List the signed-in user's vehicles. Odometer readings are in kilometres.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_input, ctx) => jsonResult('vehicles', await readRitora(ctx, '/vehicles')),
});
