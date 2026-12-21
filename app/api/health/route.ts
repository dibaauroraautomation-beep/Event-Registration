// Place this file at: app/api/health/route.ts
//
// GET /api/health -> quick status + Supabase diagnostics.
// Open https://<your-app>.vercel.app/api/health after deploying: if something is
// wrong with the Supabase env vars / key / table it tells you exactly what.
// (It never prints the keys themselves.)

import { NextResponse } from 'next/server';
import { getSupabaseAdmin, keyRole, readSupabaseEnv } from '@/lib/supabaseServer';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { url, serviceKey } = readSupabaseEnv();
  const info: Record<string, unknown> = {
    ok: true,
    supabaseUrlSet: Boolean(url),
    supabaseUrlHost: url ? url.replace(/^https?:\/\//, '') : null,
    serviceKeySet: Boolean(serviceKey),
    serviceKeyRole: serviceKey ? keyRole(serviceKey) : null, // must be "service_role"
  };

  try {
    const { count, error } = await getSupabaseAdmin().from('events').select('id', { count: 'exact', head: true });
    if (error) {
      info.ok = false;
      info.database = 'error';
      info.error = error.message;
    } else {
      info.database = 'connected';
      info.eventsCount = count ?? 0;
    }
  } catch (err) {
    info.ok = false;
    info.database = 'not connected';
    info.error = err instanceof Error ? err.message : String(err);
  }

  return NextResponse.json(info, { status: info.ok ? 200 : 500 });
}
