// Place this file at: app/api/events/[id]/register/route.ts
//
// POST /api/events/:id/register   body: { name, email, phone? }
//
// 1. takes one seat (safe against two people registering at the same moment),
// 2. sends the registration to your n8n webhook (EVENT_WEBHOOK_URL), if set,
// 3. gives the seat back if the webhook fails, so seats and n8n never drift apart.

import { NextRequest, NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { parseRegistration } from '@/lib/validate';
import type { EventRow } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

type Ctx = { params: Promise<{ id: string }> };

// Change seats_left by `delta` using compare-and-set: the update only succeeds
// if nobody changed seats_left in between; otherwise we re-read and retry.
async function changeSeats(
  db: SupabaseClient,
  id: number,
  delta: 1 | -1
): Promise<{ ok: true; event: EventRow } | { ok: false; reason: 'not_found' | 'sold_out' | 'busy' | 'error'; message?: string }> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data: current, error: readError } = await db.from('events').select('*').eq('id', id).maybeSingle();
    if (readError) return { ok: false, reason: 'error', message: readError.message };
    if (!current) return { ok: false, reason: 'not_found' };

    const left = current.seats_left ?? 0;
    if (delta === -1 && left <= 0) return { ok: false, reason: 'sold_out' };

    const { data: updated, error: writeError } = await db
      .from('events')
      .update({ seats_left: left + delta })
      .eq('id', id)
      .eq('seats_left', left)
      .select()
      .maybeSingle();

    if (writeError) return { ok: false, reason: 'error', message: writeError.message };
    if (updated) return { ok: true, event: updated as EventRow };
    // someone else changed the seat count first -> try again
  }
  return { ok: false, reason: 'busy' };
}

export async function POST(req: NextRequest, ctx: Ctx) {
  const { id: rawId } = await ctx.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'Invalid event id.' }, { status: 400 });
  }

  const parsed = parseRegistration(await req.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const db = getSupabaseAdmin();

    const taken = await changeSeats(db, id, -1);
    if (!taken.ok) {
      if (taken.reason === 'not_found') return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
      if (taken.reason === 'sold_out') return NextResponse.json({ error: 'Sorry, this event is sold out.' }, { status: 409 });
      if (taken.reason === 'busy') return NextResponse.json({ error: 'Many people are registering right now. Please try again.' }, { status: 503 });
      return NextResponse.json({ error: taken.message || 'Could not reserve a seat.' }, { status: 500 });
    }

    const webhookUrl = process.env.EVENT_WEBHOOK_URL;
    if (webhookUrl) {
      let webhookOk = false;
      try {
        const res = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: {
              id: taken.event.id,
              title: taken.event.title,
              category: taken.event.category,
              event_date: taken.event.event_date,
              start_time: taken.event.start_time,
              end_time: taken.event.end_time,
              venue: taken.event.venue,
              address: taken.event.address,
              form_link: taken.event.form_link,
            },
            registrant: parsed.value,
            seats_left: taken.event.seats_left,
            registered_at: new Date().toISOString(),
          }),
          signal: AbortSignal.timeout(15000),
        });
        webhookOk = res.ok;
      } catch {
        webhookOk = false;
      }

      if (!webhookOk) {
        await changeSeats(db, id, 1); // give the seat back
        return NextResponse.json(
          { error: 'Registration could not be sent right now. Your seat was not taken — please try again.' },
          { status: 502 }
        );
      }
    }

    return NextResponse.json({ ok: true, event: taken.event });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Server error' }, { status: 500 });
  }
}
