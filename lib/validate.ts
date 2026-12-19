// Place this file at: lib/validate.ts
//
// Input checking for the event admin form and the registration form.

import { EVENT_COLORS, type EventInput } from '@/lib/types';

const DATE_RX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RX = /^([01]\d|2[0-3]):[0-5]\d$/;

function cleanText(v: unknown, max: number): string | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s ? s.slice(0, max) : null;
}

function cleanInt(v: unknown, fallback = 0): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.floor(n));
}

export function parseEventInput(
  body: unknown
): { ok: true; value: EventInput } | { ok: false; error: string } {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;

  const title = cleanText(b.title, 200);
  if (!title) return { ok: false, error: 'Title is required.' };

  const event_date = String(b.event_date || '').trim();
  if (!DATE_RX.test(event_date)) return { ok: false, error: 'Date must look like YYYY-MM-DD.' };

  const start_time = String(b.start_time || '').trim();
  if (!TIME_RX.test(start_time)) return { ok: false, error: 'Start time must look like HH:MM.' };

  const endRaw = String(b.end_time || '').trim();
  if (endRaw && !TIME_RX.test(endRaw)) return { ok: false, error: 'End time must look like HH:MM.' };

  const formLink = cleanText(b.form_link, 500);
  if (formLink && !/^https?:\/\//i.test(formLink)) {
    return { ok: false, error: 'Form link must start with http:// or https://' };
  }

  const seats_total = cleanInt(b.seats_total);
  const seats_left = b.seats_left === undefined || b.seats_left === '' ? seats_total : cleanInt(b.seats_left);

  const color = String(b.color || 'blue').toLowerCase();

  return {
    ok: true,
    value: {
      title,
      category: cleanText(b.category, 80),
      description: cleanText(b.description, 4000),
      event_date,
      start_time,
      end_time: endRaw || null,
      seats_total,
      seats_left,
      venue: cleanText(b.venue, 200),
      address: cleanText(b.address, 300),
      form_link: formLink,
      color: (EVENT_COLORS as readonly string[]).includes(color) ? color : 'blue',
    },
  };
}

export interface RegistrationInput {
  name: string;
  email: string;
  phone: string | null;
}

export function parseRegistration(
  body: unknown
): { ok: true; value: RegistrationInput } | { ok: false; error: string } {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const name = cleanText(b.name, 120);
  const email = cleanText(b.email, 200);

  if (!name) return { ok: false, error: 'Please enter your name.' };
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  return { ok: true, value: { name, email, phone: cleanText(b.phone, 40) } };
}
