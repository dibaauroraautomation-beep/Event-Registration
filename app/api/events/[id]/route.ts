// Place this file at: app/api/events/[id]/route.ts
//
// GET    /api/events/:id  -> one event (public)
// PUT    /api/events/:id  -> update an event (admin password required)
// DELETE /api/events/:id  -> delete an event (admin password required)

import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseServer';
import { requireAdmin } from '@/lib/adminAuth';
import { parseEventInput } from '@/lib/validate';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

async function readId(ctx: Ctx): Promise<number | null> {
  const { id } = await ctx.params;
  const n = Number(id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function fail(err: unknown) {
  return NextResponse.json({ error: err instanceof Error ? err.message : 'Server error' }, { status: 500 });
}

export async function GET(_req: NextRequest, ctx: Ctx) {
  const id = await readId(ctx);
  if (!id) return NextResponse.json({ error: 'Invalid event id.' }, { status: 400 });

  try {
    const { data, error } = await getSupabaseAdmin().from('events').select('*').eq('id', id).maybeSingle();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    return NextResponse.json(data);
  } catch (err) {
    return fail(err);
  }
}

export async function PUT(req: NextRequest, ctx: Ctx) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const id = await readId(ctx);
  if (!id) return NextResponse.json({ error: 'Invalid event id.' }, { status: 400 });

  const parsed = parseEventInput(await req.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const { data, error } = await getSupabaseAdmin()
      .from('events')
      .update({ ...parsed.value, updated_at: new Date().toISOString().slice(0, 19).replace('T', ' ') })
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    return NextResponse.json(data);
  } catch (err) {
    return fail(err);
  }
}

export async function DELETE(req: NextRequest, ctx: Ctx) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const id = await readId(ctx);
  if (!id) return NextResponse.json({ error: 'Invalid event id.' }, { status: 400 });

  try {
    const { error } = await getSupabaseAdmin().from('events').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return fail(err);
  }
}
