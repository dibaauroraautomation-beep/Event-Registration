// Place this file at: app/api/events/[id]/book/route.ts
//
// POST /api/events/:id/book  -> takes one seat when someone clicks "Register for Event".
// Returns the updated event, or 409 when the event is sold out.

import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { changeSeats } from '@/lib/seats';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_req: NextRequest, ctx: Ctx) {
  const { id: rawId } = await ctx.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: 'Invalid event id.' }, { status: 400 });

  try {
    const r = await changeSeats(getSupabaseAdmin(), id, -1);
    if (r.ok) return NextResponse.json({ ok: true, event: r.event });
    if (r.reason === 'not_found') return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    if (r.reason === 'sold_out') return NextResponse.json({ error: 'Sorry, this event is sold out.' }, { status: 409 });
    if (r.reason === 'busy') return NextResponse.json({ error: 'Many people are registering right now. Please try again.' }, { status: 503 });
    return NextResponse.json({ error: r.message || 'Could not reserve a seat.' }, { status: 500 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Server error' }, { status: 500 });
  }
}
