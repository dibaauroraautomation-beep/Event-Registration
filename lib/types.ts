// Place this file at: lib/types.ts
//
// Shared types + small constants for the Event Registration Dashboard.
// `EventRow` mirrors the `events` table in Supabase (supabase/events.sql).

export interface EventRow {
  id: number;
  title: string;
  category: string | null;
  description: string | null;
  event_date: string; // 'YYYY-MM-DD'
  start_time: string; // 'HH:MM'
  end_time: string | null; // 'HH:MM'
  seats_total: number | null;
  seats_left: number | null;
  venue: string | null;
  address: string | null;
  form_link: string | null;
  color: string | null;
  created_at: string;
  updated_at: string;
}

// What the admin form sends when creating / editing an event.
export interface EventInput {
  title: string;
  category: string | null;
  description: string | null;
  event_date: string;
  start_time: string;
  end_time: string | null;
  seats_total: number;
  seats_left: number;
  venue: string | null;
  address: string | null;
  form_link: string | null;
  color: string;
}

export const EVENT_COLORS = ['blue', 'purple', 'green', 'orange', 'red'] as const;

export const DEFAULT_CATEGORIES = ['Conference', 'Workshop', 'Discussion', 'Time pass'];
