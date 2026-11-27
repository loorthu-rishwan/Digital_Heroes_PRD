import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { Database } from '@/types/database';

/**
 * Creates an administrative Supabase client using SUPABASE_SERVICE_ROLE_KEY.
 * CRITICAL: STRICTLY SERVER-SIDE ONLY. Never import or call from client components.
 */
export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder-project.supabase.co';
  const rawKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const isRealServiceKey = Boolean(
    rawKey &&
    !rawKey.includes('placeholder') &&
    rawKey.trim().length > 15
  );
  const serviceRoleKey =
    (isRealServiceKey ? rawKey : null) ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    'placeholder-anon-key';

  return createSupabaseClient<Database>(supabaseUrl, serviceRoleKey!, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
