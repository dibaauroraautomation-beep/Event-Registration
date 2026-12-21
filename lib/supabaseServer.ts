// Place this file at: lib/supabaseServer.ts
//
// SERVER-ONLY Supabase client (used by the route handlers in app/api/*).
// It uses the service-role key, which bypasses Row Level Security, so it must
// never be imported from a "use client" file and the key must never be exposed
// with a NEXT_PUBLIC_ prefix.
//
// Because RLS is ON for `events` and has no public policies, using the *anon*
// key here makes every read return an empty list and every insert fail. That is
// the most common reason for "events don't show / Failed to save event", so this
// file checks the key type and reports a clear error instead of failing silently.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cached: SupabaseClient | null = null;

function env(...names: string[]): string {
  for (const n of names) {
    // trim() removes accidental spaces / line-breaks / quotes pasted into Vercel.
    const v = (process.env[n] || '').trim().replace(/^["']|["']$/g, '');
    if (v) return v;
  }
  return '';
}

/** Reads the `role` claim of a legacy JWT key ('anon' | 'service_role'). Returns null for sb_* keys. */
export function keyRole(key: string): string | null {
  if (key.startsWith('sb_secret_')) return 'service_role';
  if (key.startsWith('sb_publishable_')) return 'anon';
  try {
    const payload = JSON.parse(Buffer.from(key.split('.')[1] || '', 'base64url').toString('utf8'));
    return typeof payload.role === 'string' ? payload.role : null;
  } catch {
    return null;
  }
}

export function readSupabaseEnv() {
  const url = env('NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_URL').replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
  const serviceKey = env('SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SERVICE_KEY', 'SUPABASE_SECRET_KEY');
  return { url, serviceKey };
}

export function getSupabaseAdmin(): SupabaseClient {
  if (cached) return cached;

  const { url, serviceKey } = readSupabaseEnv();

  if (!url || !serviceKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Set them in .env.local (and in Vercel → Settings → Environment Variables, then Redeploy).'
    );
  }
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/i.test(url) && !/^https?:\/\/(localhost|127\.0\.0\.1)/i.test(url)) {
    throw new Error(`NEXT_PUBLIC_SUPABASE_URL looks wrong ("${url}"). It must look like https://<project-ref>.supabase.co`);
  }
  if (keyRole(serviceKey) === 'anon') {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY contains the ANON / publishable key. Use the "service_role" (secret) key from Supabase → Project Settings → API.'
    );
  }

  cached = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}
