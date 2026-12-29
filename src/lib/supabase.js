import { createClient } from '@supabase/supabase-js';
import { APP_CONFIG } from '../config.js';

export const PUBLIC_COLUMNS =
  'id, created_at, animal_type, status, city, location_detail, gmaps_url, whatsapp, description, image_urls';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    /^https?:\/\//i.test(supabaseUrl)
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    })
  : null;

export function getPublicImageUrl(path) {
  if (!supabase) return '';
  const { data } = supabase.storage
    .from(APP_CONFIG.imageBucket)
    .getPublicUrl(path);
  return data?.publicUrl || '';
}
