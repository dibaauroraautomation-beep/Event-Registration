// Place this file at: lib/format.ts
//
// Date / time / seat helpers used by the public dashboard and the admin page.
// Dates are handled as plain 'YYYY-MM-DD' strings, so there are no timezone surprises.

import type { EventRow } from '@/lib/types';

export function parseYmd(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function todayYmd(): string {
  const n = new Date();
  const mm = String(n.getMonth() + 1).padStart(2, '0');
  const dd = String(n.getDate()).padStart(2, '0');
  return `${n.getFullYear()}-${mm}-${dd}`;
}

export function formatLongDate(ymd: string): string {
  return parseYmd(ymd).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function monthShort(ymd: string): string {
  return parseYmd(ymd).toLocaleDateString('en-US', { month: 'short' });
}

export function dayNumber(ymd: string): string {
  return String(parseYmd(ymd).getDate());
}

export function formatTime(hhmm: string | null | undefined): string {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return '';
  let h = Number(m[1]);
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m[2]} ${ap}`;
}

export function formatTimeRange(ev: Pick<EventRow, 'start_time' | 'end_time'>): string {
  const a = formatTime(ev.start_time);
  const b = formatTime(ev.end_time);
  return b ? `${a} – ${b}` : a;
}

export function seatInfo(ev: Pick<EventRow, 'seats_total' | 'seats_left'>) {
  const total = Math.max(0, ev.seats_total ?? 0);
  const left = Math.max(0, ev.seats_left ?? 0);
  const soldOut = left <= 0;
  // Old data can have seats_left > seats_total; never show more than 100% free.
  const shownLeft = total > 0 ? Math.min(left, total) : left;
  const filledPct = total > 0 ? Math.round(((total - shownLeft) / total) * 100) : 100;
  return { total, left: shownLeft, soldOut, filledPct };
}
