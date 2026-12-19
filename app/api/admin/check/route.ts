// Place this file at: app/api/admin/check/route.ts
//
// POST /api/admin/check  (header x-admin-password) -> { ok: true } or 401/503.
// Used by the admin page to verify the password before showing the editor.

import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  return NextResponse.json({ ok: true, protected: Boolean(process.env.ADMIN_PASSWORD) });
}
