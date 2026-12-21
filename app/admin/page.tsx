'use client';

// Place this file at: app/admin/page.tsx
//
// "Event Admin Dashboard" - same design and behaviour as the original admin page
// (Add / Edit / Delete events, list refreshes live). Data is saved in Supabase
// through /api/events. If ADMIN_PASSWORD is NOT set, no login is shown.

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { DEFAULT_FORM_LINK, type EventRow } from '@/lib/types';

const FIELDS = ['title', 'category', 'seats_total', 'event_date', 'start_time', 'venue', 'address', 'description'] as const;
type Field = (typeof FIELDS)[number];
type Form = Record<Field, string>;

const EMPTY: Form = {
  title: '',
  category: '',
  seats_total: '',
  event_date: '',
  start_time: '',
  venue: '',
  address: '',
  description: '',
};

function colorFor(category: string): string {
  const c = category.toLowerCase();
  if (c === 'workshop') return 'red';
  if (c === 'conference') return 'orange';
  if (c === 'discussion') return 'blue';
  return 'purple';
}

export default function AdminPage() {
  const [password, setPassword] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [needLogin, setNeedLogin] = useState(false);
  const [gateError, setGateError] = useState('');
  const [events, setEvents] = useState<EventRow[] | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [invalid, setInvalid] = useState<Partial<Record<Field, boolean>>>({});
  const [editing, setEditing] = useState<EventRow | null>(null);
  const [saving, setSaving] = useState(false);
  const formRef = useRef<HTMLFormElement | null>(null);

  const checkAccess = useCallback(async (pw: string) => {
    try {
      const res = await fetch('/api/admin/check', { method: 'POST', headers: { 'x-admin-password': pw } });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        setUnlocked(true);
        setNeedLogin(false);
        setGateError('');
      } else {
        setNeedLogin(true);
        if (pw) setGateError(json.error || 'Wrong password.');
      }
    } catch {
      setNeedLogin(true);
      setGateError('Could not reach the server.');
    }
  }, []);

  // On open: if no password is configured, the page opens straight away.
  useEffect(() => {
    const t = setTimeout(() => checkAccess(''), 0);
    return () => clearTimeout(t);
  }, [checkAccess]);

  const [loadError, setLoadError] = useState('');
  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/events', { cache: 'no-store' });
      const json = await res.json().catch(() => null);
      if (res.ok && Array.isArray(json)) {
        setEvents(json);
        setLoadError('');
      } else {
        setLoadError((json && json.error) || `Could not load events (HTTP ${res.status}).`);
      }
    } catch {
      setLoadError('Could not reach the server.');
    }
  }, []);

  useEffect(() => {
    if (!unlocked) return;
    const first = setTimeout(load, 0);
    const timer = setInterval(load, 8000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [unlocked, load]);

  function resetForm() {
    setForm(EMPTY);
    setInvalid({});
    setEditing(null);
  }

  function startEdit(ev: EventRow) {
    setEditing(ev);
    setInvalid({});
    setForm({
      title: ev.title,
      category: ev.category || '',
      seats_total: String(ev.seats_total ?? ''),
      event_date: ev.event_date,
      start_time: ev.start_time,
      venue: ev.venue || '',
      address: ev.address || '',
      description: ev.description || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    // Same rule as the original: every field is required, seats at least 1.
    const bad: Partial<Record<Field, boolean>> = {};
    for (const f of FIELDS) if (!form[f].trim()) bad[f] = true;
    if (!(Number(form.seats_total) >= 1)) bad.seats_total = true;
    setInvalid(bad);
    if (Object.keys(bad).length) {
      alert('Please fill all required fields.');
      return;
    }

    const total = Math.max(1, Math.floor(Number(form.seats_total)));
    const left = editing ? Math.max(0, (editing.seats_left ?? 0) + (total - (editing.seats_total ?? 0))) : total;

    setSaving(true);
    try {
      const res = await fetch(editing ? `/api/events/${editing.id}` : '/api/events', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-password': password },
        body: JSON.stringify({
          title: form.title,
          category: form.category,
          description: form.description,
          event_date: form.event_date,
          start_time: form.start_time,
          end_time: editing?.end_time || '',
          seats_total: total,
          seats_left: left,
          venue: form.venue,
          address: form.address,
          form_link: editing?.form_link || DEFAULT_FORM_LINK,
          color: colorFor(form.category),
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        alert(`Failed to save event${j?.error ? `: ${j.error}` : ` (HTTP ${res.status})`}`);
        return;
      }
      resetForm();
      await load();
    } catch {
      alert('Failed to save event: could not reach the server.');
    } finally {
      setSaving(false);
    }
  }

  async function remove(ev: EventRow) {
    if (!confirm('Do you really want to delete this event?')) return;
    await fetch(`/api/events/${ev.id}`, { method: 'DELETE', headers: { 'x-admin-password': password } });
    if (editing?.id === ev.id) resetForm();
    load();
  }

  function setField(f: Field, v: string) {
    setForm((p) => ({ ...p, [f]: v }));
  }
  const cls = (f: Field) => (invalid[f] ? 'invalid' : undefined);

  return (
    <div className="adm">
      <div className="page">
        <header className="navbar">
          <div>
            <h1>Event Admin Dashboard</h1>
            <p>Manage events by date/time. User dashboard updates immediately (live polling).</p>
          </div>
          <div className="nav-actions">
            <Link className="user-view-btn" href="/">
              User View
            </Link>
          </div>
        </header>

        {!unlocked ? (
          needLogin ? (
            <form
              className="card login"
              onSubmit={(e) => {
                e.preventDefault();
                checkAccess(password);
              }}
            >
              <h2>Admin login</h2>
              {gateError ? <p className="err">{gateError}</p> : null}
              <label>
                Password
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
              </label>
              <div className="actions">
                <button type="submit" className="primary" disabled={!password}>
                  Open
                </button>
              </div>
            </form>
          ) : null
        ) : (
          <div className="panel-grid">
            <section className="card">
              <h2>{editing ? `Edit Event #${editing.id}` : 'Add Event'}</h2>
              <form ref={formRef} onSubmit={submit} noValidate>
                <div className="grid">
                  <label className="full">
                    Title
                    <input className={cls('title')} value={form.title} onChange={(e) => setField('title', e.target.value)} />
                  </label>

                  <label>
                    Event Type
                    <select className={cls('category')} value={form.category} onChange={(e) => setField('category', e.target.value)}>
                      <option value="">Select type</option>
                      <option value="Workshop">Workshop</option>
                      <option value="Conference">Conference</option>
                      <option value="Discussion">Discussion</option>
                      {form.category && !['Workshop', 'Conference', 'Discussion'].includes(form.category) ? (
                        <option value={form.category}>{form.category}</option>
                      ) : null}
                    </select>
                  </label>
                  <label>
                    Total Seats
                    <input className={cls('seats_total')} type="number" min={1} value={form.seats_total} onChange={(e) => setField('seats_total', e.target.value)} />
                  </label>

                  <label>
                    Date
                    <input className={cls('event_date')} type="date" value={form.event_date} onChange={(e) => setField('event_date', e.target.value)} />
                  </label>
                  <label>
                    Start Time
                    <input className={cls('start_time')} type="time" value={form.start_time} onChange={(e) => setField('start_time', e.target.value)} />
                  </label>

                  <label>
                    Venue
                    <input className={cls('venue')} value={form.venue} onChange={(e) => setField('venue', e.target.value)} />
                  </label>
                  <label>
                    Address
                    <input className={cls('address')} value={form.address} onChange={(e) => setField('address', e.target.value)} />
                  </label>

                  <label className="full">
                    Description
                    <textarea className={cls('description')} rows={3} value={form.description} onChange={(e) => setField('description', e.target.value)} />
                  </label>
                </div>

                <div className="actions">
                  <button type="submit" className="primary" disabled={saving}>
                    Save
                  </button>
                  <button type="button" onClick={resetForm}>
                    Reset
                  </button>
                </div>
              </form>
            </section>

            <section className="card events-card">
              <h2>Events</h2>
              {loadError ? <p className="err">⚠ {loadError}</p> : null}
              <div>
                {events && events.length === 0 ? <p>No events yet.</p> : null}
                {(events || []).map((e) => (
                  <div className="event" key={e.id}>
                    <div className="event-top">
                      <strong>{e.title}</strong>
                      <span className="badge">{e.category || 'Event'}</span>
                    </div>
                    <div className="meta">
                      {e.event_date} • {e.start_time}
                    </div>
                    <div className="meta">
                      {e.venue || '-'}
                      {e.address ? ` • ${e.address}` : ''}
                    </div>
                    <div className="meta">Seats: {e.seats_total || 0}</div>
                    <div className="row-actions">
                      <button type="button" onClick={() => startEdit(e)}>
                        Edit
                      </button>
                      <button type="button" onClick={() => remove(e)}>
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
