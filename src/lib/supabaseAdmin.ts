import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

const hasValidUrl =
  Boolean(supabaseUrl) &&
  !supabaseUrl.includes('your-supabase-url') &&
  !supabaseUrl.includes('your-project-id');

export const isSupabaseAdminConfigured = Boolean(hasValidUrl && serviceRoleKey);

const serverKey = serviceRoleKey || anonKey;

export const supabaseServer =
  hasValidUrl && serverKey
    ? createClient(supabaseUrl, serverKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      })
    : null;
