import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { mutationSchema } from './rules';
import { userCaller, applyMutation, ApiError } from './core.server';

/** Web writes go through the same mutation engine as the /v1 API and the car app. */
export async function webMutation(db: SupabaseClient<Database>, userId: string, input: { entity: 'trip' | 'vehicle'; op: 'create' | 'update' | 'delete'; id?: string; base_revision?: number; reason?: string; data: Record<string, unknown> }) {
  const caller = await userCaller(db, userId, null, true);
  const parsed = mutationSchema.safeParse({ ...input, mutation_id: crypto.randomUUID(), idempotency_key: `web-${crypto.randomUUID()}` });
  if (!parsed.success) throw new Error(parsed.error.issues.map(i => i.message).join(' '));
  try {
    const r = await applyMutation(caller, parsed.data);
    if (r.status === 'conflict') throw new Error('Deze registratie is intussen elders gewijzigd. Vernieuw de pagina en probeer opnieuw.');
    if (r.status === 'not_found') throw new Error('Registratie niet gevonden.');
    return { ok: true as const, id: r.id, revision: r.revision };
  } catch (e) { throw new Error(e instanceof ApiError || e instanceof Error ? e.message : 'Opslaan mislukt.'); }
}
