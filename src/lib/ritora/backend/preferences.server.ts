import type { DisplaySettings } from '@/lib/ritora/types';
import type { Caller } from './supabase.server';

const DEFAULT_SETTINGS: DisplaySettings = { distance_unit: 'km' };

export async function getDisplaySettings(caller: Caller): Promise<DisplaySettings> {
  const { data, error } = await caller.db
    .from('ritora_user_preferences')
    .select('distance_unit')
    .eq('user_id', caller.userId)
    .maybeSingle();
  if (error) throw new Error(`read display settings: ${error.message}`);
  return data?.distance_unit === 'mi' ? { distance_unit: 'mi' } : DEFAULT_SETTINGS;
}

export async function saveDisplaySettings(caller: Caller, input: DisplaySettings): Promise<DisplaySettings> {
  const { data, error } = await caller.db
    .from('ritora_user_preferences')
    .upsert(
      { user_id: caller.userId, distance_unit: input.distance_unit, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' },
    )
    .select('distance_unit')
    .single();
  if (error) throw new Error(`save display settings: ${error.message}`);
  return data?.distance_unit === 'mi' ? { distance_unit: 'mi' } : DEFAULT_SETTINGS;
}
