// Place this file at: lib/seats.ts
//
// Shared seat counter used by the register and book routes (server-only).

import type { SupabaseClient } from '@supabase/supabase-js';
import type { EventRow } from '@/lib/types';

// Change seats_left by `delta` using compare-and-set: the update only succeeds
// if nobody changed seats_left in between; otherwise we re-read and retry.
export async function changeSeats(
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

