import { createClient } from '@supabase/supabase-js';
import type { SOSSignal } from '@/data/rescueCenters';

// These will be undefined if the user hasn't set up Supabase yet.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/**
 * Sync a batch of SOS signals to the cloud.
 */
export async function syncSignalsToCloud(signals: SOSSignal[]) {
  if (!supabase) return { success: false, error: 'Supabase not configured' };
  
  try {
    const { error } = await supabase
      .from('sos_signals')
      .upsert(signals, { onConflict: 'id' });

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('[Supabase Sync Error]', error);
    return { success: false, error };
  }
}
