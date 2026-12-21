'use client';

// Place this file at: app/page.tsx
//
// "Event Registration Dashboard" - month calendar on the left, events of the
// selected date on the right. Same layout / behaviour as the original app:
//   * Language select (English / Dutch)
//   * Notifications button, Profile menu (Event Settings, Booking Summary)
//   * Register for Event -> opens the event's registration form link
//   * Booking Summary mode -> seats total / booked / empty + Participants Details
//   * Events are refreshed every 15 seconds (live)

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { DEFAULT_FORM_LINK, type EventRow } from '@/lib/types';
import { TEXTS, dotColor, type Lang } from '@/lib/i18n';
import { parseYmd, todayYmd } from '@/lib/format';

const PARTICIPANTS_URL = process.env.NEXT_PUBLIC_PARTICIPANTS_URL || '';

const svgProps = {
  viewBox: '0 0 24 24',
  width: 16,
  height: 16,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

const CalendarIcon = () => (
  <svg {...svgProps}>
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);
const ClockIcon = () => (
  <svg {...svgProps}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);
const UsersIcon = () => (
  <svg {...svgProps}>
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);
const PinIcon = () => (
  <svg {...svgProps}>
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);
const TicketIcon = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 4 }}>
    <rect x="2" y="6" width="20" height="12" rx="2" />
    <path d="M8 6v12M12 6v12M16 6v12" />
  </svg>
);

function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function HomePage() {
  const router = useRouter();
  const [events, setEvents] = useState<EventRow[]>([]);
  const [language, setLanguage] = useState<Lang>('English');
  const [storageReady, setStorageReady] = useState(false);
  // Date state is set after mount so server HTML and client HTML always match.
  const [selected, setSelected] = useState<string>('');
  const [viewMonth, setViewMonth] = useState<Date>(() => new Date(2000, 0, 1));
  const [mode, setMode] = useState<'register' | 'summary'>('register');
  const [menuOpen, setMenuOpen] = useState(false);
  const [summaryEvent, setSummaryEvent] = useState<EventRow | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const t = TEXTS[language];

  // Restore saved language (after hydration, so server/client HTML match).
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('event-language');
      if (saved === 'English' || saved === 'Dutch') setLanguage(saved);
    } catch {
      /* ignore */
    }
    const now = parseYmd(todayYmd());
    setSelected(todayYmd());
    setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setStorageReady(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!storageReady) return;
    try {
      window.localStorage.setItem('event-language', language);
    } catch {
      /* ignore */
    }
    document.documentElement.lang = language === 'Dutch' ? 'nl' : 'en';
  }, [language, storageReady]);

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
      setLoadError('Could not reach the server.'); // keep whatever events we already have
    }
  }, []);

  useEffect(() => {
    // initial load + live polling
    const first = setTimeout(load, 0);
    const timer = setInterval(load, 15000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [load]);

  // Close the profile menu on outside click.
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [menuOpen]);

  const byDate = useMemo(() => {
    const map = new Map<string, EventRow[]>();
    for (const ev of events) {
      const list = map.get(ev.event_date) || [];
      list.push(ev);
      map.set(ev.event_date, list);
    }
    for (const list of map.values()) list.sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''));
    return map;
  }, [events]);

  // Only the weeks the month needs (4-6 rows), starting on Sunday.
  const cells = useMemo(() => {
    const first = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1);
    const start = new Date(first);
    start.setDate(1 - first.getDay());
    const daysInMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0).getDate();
    const total = Math.ceil((first.getDay() + daysInMonth) / 7) * 7;
    return Array.from({ length: total }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return { date: d, key: ymd(d), muted: d.getMonth() !== viewMonth.getMonth() };
    });
  }, [viewMonth]);

  const monthLabel = viewMonth.toLocaleDateString(t.locale, { month: 'long', year: 'numeric' });
  const dayEvents = byDate.get(selected) || [];

  function shiftMonth(delta: number) {
    setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1));
  }

  function goToday() {
    const now = parseYmd(todayYmd());
    setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelected(todayYmd());
  }

  function pickDay(d: Date, key: string, muted: boolean) {
    setSelected(key);
    if (muted) setViewMonth(new Date(d.getFullYear(), d.getMonth(), 1));
  }

  const [booking, setBooking] = useState<number | null>(null);

  // Click on "Register for Event": open the Google Form and take one seat.
  // The same browser only takes a seat once per event (re-clicking just reopens the form).
  async function register(ev: EventRow) {
    const link = ev.form_link || DEFAULT_FORM_LINK;
    // Open the form first, inside the click, so the browser doesn't block the pop-up.
    window.open(link, '_blank', 'noopener,noreferrer');

    let done: number[] = [];
    try {
      done = JSON.parse(window.localStorage.getItem('booked-events') || '[]');
    } catch {
      /* ignore */
    }
    if (done.includes(ev.id)) return;

    setBooking(ev.id);
    try {
      const res = await fetch(`/api/events/${ev.id}/book`, { method: 'POST' });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.event) {
        setEvents((list) => list.map((e) => (e.id === ev.id ? json.event : e)));
        try {
          window.localStorage.setItem('booked-events', JSON.stringify([...done, ev.id]));
        } catch {
          /* ignore */
        }
      } else if (json?.error) {
        alert(json.error);
      }
    } catch {
      /* seat count refreshes on the next poll */
    } finally {
      setBooking(null);
      load();
    }
  }

  function openParticipants() {
    if (PARTICIPANTS_URL) window.open(PARTICIPANTS_URL, '_blank', 'noopener,noreferrer');
    else router.push('/admin');
  }

  function seatsOf(ev: EventRow) {
    const total = Math.max(0, ev.seats_total ?? 0);
    const left = Math.min(Math.max(0, ev.seats_left ?? 0), total || Math.max(0, ev.seats_left ?? 0));
    const booked = Math.max(0, total - left);
    return { total, left, booked };
  }

  const longDate = (key: string) =>
    parseYmd(key).toLocaleDateString(t.locale, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  const summarySeats = summaryEvent ? seatsOf(summaryEvent) : null;

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand-wrap">
          <h1 className="nav-title">{mode === 'summary' ? t.bookingSummary : t.appName}</h1>
          <nav className="main-nav" />
        </div>
        <div className="top-actions">
          <select
            className="lang-select"
            aria-label={t.languageLabel}
            value={language}
            onChange={(e) => setLanguage(e.target.value as Lang)}
          >
            <option value="English">English</option>
            <option value="Dutch">Dutch</option>
          </select>
          <button className="notify-btn" type="button" aria-label="Notifications" title={t.notifications}>
            ◔
          </button>
          <div className="profile-wrap" ref={menuRef}>
            <button
              className="profile-chip"
              type="button"
              aria-label="Profile"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span className="avatar">👩🏻</span>
            </button>
            {menuOpen ? (
              <div className="profile-menu" role="menu" aria-label={t.profileMenuLabel}>
                <button
                  className="profile-menu-item"
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    router.push('/admin');
                  }}
                >
                  {t.eventSettings}
                </button>
                <button
                  className="profile-menu-item"
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setMode((m) => (m === 'summary' ? 'register' : 'summary'));
                  }}
                >
                  {mode === 'summary' ? t.eventRegistration : t.bookingSummary}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <main className="content-grid">
        <section className="calendar-card">
          <div className="calendar-head">
            <div className="month-nav">
              <button className="square-btn" type="button" onClick={() => shiftMonth(-1)}>
                ‹
              </button>
              <button className="square-btn" type="button" onClick={() => shiftMonth(1)}>
                ›
              </button>
            </div>
            <h2>{monthLabel}</h2>
            <button className="today" type="button" onClick={goToday}>
              {t.today}
            </button>
          </div>

          <div className="weekdays">
            {t.weekDays.map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>

          <div className="calendar-grid">
            {cells.map((c) => {
              const list = byDate.get(c.key) || [];
              const colors = Array.from(new Set(list.map((e) => dotColor(e.category))));
              return (
                <button
                  key={c.key}
                  type="button"
                  className={`day${c.muted ? ' muted' : ''}${c.key === selected ? ' selected' : ''}`}
                  onClick={() => pickDay(c.date, c.key, c.muted)}
                >
                  <span>{c.date.getDate()}</span>
                  <div className="dots">
                    {colors.map((col) => (
                      <i key={col} className={`dot ${col}`} />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="legend">
            <span>
              <i className="dot red" />
              Workshop
            </span>
            <span>
              <i className="dot blue" />
              Discussion
            </span>
            <span>
              <i className="dot orange" />
              Conference
            </span>
          </div>
        </section>

        <aside className="details-card">
          {loadError ? <p className="status" style={{ color: '#b91c1c' }}>⚠ {loadError}</p> : null}
          {dayEvents.length === 0 ? <p className="status">{t.noEvents}</p> : null}

          {dayEvents.map((ev) => {
            const s = seatsOf(ev);
            const soldOut = s.left <= 0;

            if (mode === 'summary') {
              return (
                <article className="event-item summary-item" key={ev.id}>
                  <div className="summary-top">
                    <strong>{ev.title}</strong>
                    <span className="badge">{ev.category}</span>
                  </div>
                  <div className="meta">
                    {ev.event_date} • {ev.start_time}
                  </div>
                  <div className="meta">{[ev.venue, ev.address].filter(Boolean).join(' • ')}</div>
                  {ev.description ? <p className="desc">{ev.description}</p> : null}
                  <button className="summary-btn" type="button" onClick={() => setSummaryEvent(ev)}>
                    {t.bookingSummary}
                  </button>
                </article>
              );
            }

            return (
              <article className="event-item" key={ev.id}>
                <div className="top-line" />
                <div className="event-top">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/event.svg" alt="Event" />
                  <div>
                    <h3>{ev.title}</h3>
                    <span className="badge">
                      <TicketIcon />
                      {ev.category}
                    </span>
                  </div>
                </div>
                {ev.description ? <p className="desc">{ev.description}</p> : null}
                <ul className="meta-list">
                  <li>
                    <span>
                      <CalendarIcon />
                    </span>
                    <div>
                      <small>{t.labels.date}</small>
                      <strong>{longDate(ev.event_date)}</strong>
                    </div>
                  </li>
                  <li>
                    <span>
                      <ClockIcon />
                    </span>
                    <div>
                      <small>{t.labels.time}</small>
                      <strong>{ev.start_time}</strong>
                    </div>
                  </li>
                  <li>
                    <span>
                      <UsersIcon />
                    </span>
                    <div>
                      <small>{t.labels.seats}</small>
                      <strong>{s.total}</strong>
                    </div>
                    <em className={soldOut ? 'no-seat' : ''}>
                      {soldOut ? t.noSeatAvailable : `${s.left} ${t.left}`}
                    </em>
                  </li>
                  <li>
                    <span>
                      <PinIcon />
                    </span>
                    <div>
                      <small>{t.labels.venue}</small>
                      <strong>{ev.venue}</strong>
                      <small>{ev.address}</small>
                    </div>
                  </li>
                </ul>
                <button className="register" type="button" disabled={soldOut || booking === ev.id} onClick={() => register(ev)}>
                  {t.cta}
                </button>
                <p className="status">{t.status}</p>
              </article>
            );
          })}
        </aside>
      </main>

      {summaryEvent && summarySeats ? (
        <div className="summary-modal-backdrop" onClick={() => setSummaryEvent(null)}>
          <div className="summary-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <button className="summary-close" type="button" aria-label="Close" onClick={() => setSummaryEvent(null)}>
              ×
            </button>
            <h3>{summaryEvent.title}</h3>
            <div className="summary-grid">
              <div className="summary-stat total">
                <small>{t.totalSeats}</small>
                <strong>{summarySeats.total}</strong>
              </div>
              <div className="summary-stat booked">
                <small>{t.seatsBooked}</small>
                <strong>{summarySeats.booked}</strong>
              </div>
              <div className="summary-stat empty">
                <small>{t.seatsEmpty}</small>
                <strong>{summarySeats.left}</strong>
              </div>
            </div>
            <div className="summary-bars">
              <div className="bar booked" style={{ width: `${summarySeats.total ? (summarySeats.booked / summarySeats.total) * 100 : 0}%` }} />
              <div className="bar empty" style={{ width: `${summarySeats.total ? (summarySeats.left / summarySeats.total) * 100 : 100}%` }} />
            </div>
            <button className="participants-btn" type="button" onClick={openParticipants}>
              {t.participantsDetails}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
