// Place this file at: app/api/health/route.ts
//
// GET /api/health -> { ok: true }   (same endpoint the old Express app had)

import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ ok: true });
}
