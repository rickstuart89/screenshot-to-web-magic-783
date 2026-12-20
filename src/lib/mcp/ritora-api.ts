import { ToolError, type ToolContext } from '@lovable.dev/mcp-js';

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

/**
 * Assistants read through the same MilesToBooks API handler as the website and the iPhone app,
 * as the signed-in user, so the same rules and per-user access apply. Reads only.
 */
export async function readRitora(ctx: ToolContext, path: string, query: Record<string, string | number | undefined> = {}): Promise<Json> {
  const token = ctx.getToken();
  if (!ctx.isAuthenticated() || !token) throw new ToolError('Not signed in to MilesToBooks.');

  const url = new URL(`http://ritora.internal/api/v1${path}`);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
  }
  const { handleRitoraApi } = await import('../ritora/backend/router.server');
  const { asAssistantRequest } = await import('../ritora/backend/supabase.server');
  const response = await handleRitoraApi(asAssistantRequest(new Request(url, { method: 'GET', headers: { accept: 'application/json', authorization: `Bearer ${token}` } })));
  const text = await response.text();
  let body: Json = null;
  try {
    body = text ? (JSON.parse(text) as Json) : null;
  } catch {
    body = null;
  }
  if (!response.ok) {
    const detail = body && typeof body === 'object' && !Array.isArray(body) && typeof body['detail'] === 'string' ? body['detail'] : '';
    if (response.status === 404) throw new ToolError(detail || 'Not found.');
    if (response.status === 401 || response.status === 403) throw new ToolError(detail || 'No access to this MilesToBooks data.');
    if (response.status === 422) throw new ToolError(detail || 'The input is not valid.');
    throw new ToolError('MilesToBooks could not answer this request. Try again later.');
  }
  return body;
}

export const jsonResult = (key: string, value: Json) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(value) }],
  structuredContent: { [key]: value },
});
