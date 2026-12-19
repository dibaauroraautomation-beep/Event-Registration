// Place this file at: lib/supabaseServer.ts
//
// SERVER-ONLY Supabase client (used by the route handlers in app/api/*).
// It uses the service-role key, which bypasses Row Level Security, so it must
// never be imported from a "use client" file and the key must never be exposed
// with a NEXT_PUBLIC_ prefix.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cached: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (cached) return cached;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Set them in .env.local (and in Vercel → Environment Variables).'
    );
  }

  cached = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}
