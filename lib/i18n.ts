// Place this file at: lib/i18n.ts
//
// UI texts of the dashboard: English + Dutch (same wording as the original app).

export type Lang = 'English' | 'Dutch';

export interface Texts {
  locale: string;
  weekDays: string[];
  appName: string;
  today: string;
  languageLabel: string;
  profileMenuLabel: string;
  eventSettings: string;
  bookingSummary: string;
  eventRegistration: string;
  totalSeats: string;
  seatsBooked: string;
  seatsEmpty: string;
  participantsDetails: string;
  noEvents: string;
  labels: { date: string; time: string; seats: string; venue: string };
  cta: string;
  status: string;
  left: string;
  noSeatAvailable: string;
  notifications: string;
}

export const TEXTS: Record<Lang, Texts> = {
  English: {
    locale: 'en-US',
    weekDays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    appName: 'Event Registration Dashboard',
    today: 'Today',
    languageLabel: 'Language',
    profileMenuLabel: 'Profile menu',
    eventSettings: 'Event Settings',
    bookingSummary: 'Booking Summary',
    eventRegistration: 'Event Registration',
    totalSeats: 'Total Seats',
    seatsBooked: 'Seats Booked',
    seatsEmpty: 'Seats Empty',
    participantsDetails: 'Participants Details',
    noEvents: 'No events on this date.',
    labels: { date: 'Date', time: 'Time & Duration', seats: 'Total Seats', venue: 'Venue' },
    cta: 'Register for Event  →',
    status: 'Registration is open  •  Secure your spot today!',
    left: 'Left',
    noSeatAvailable: 'No seat available',
    notifications: 'Notifications',
  },
  Dutch: {
    locale: 'nl-NL',
    weekDays: ['Zo', 'Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za'],
    appName: 'Event Registratie Dashboard',
    today: 'Vandaag',
    languageLabel: 'Taal',
    profileMenuLabel: 'Profiel menu',
    eventSettings: 'Eventinstellingen',
    bookingSummary: 'Boekingsoverzicht',
    eventRegistration: 'Evenementregistratie',
    totalSeats: 'Totaal plaatsen',
    seatsBooked: 'Geboekt',
    seatsEmpty: 'Leeg',
    participantsDetails: 'Deelnemersdetails',
    noEvents: 'Geen evenementen op deze datum.',
    labels: { date: 'Datum', time: 'Tijd & Duur', seats: 'Totaal Plaatsen', venue: 'Locatie' },
    cta: 'Registreer voor evenement →',
    status: 'Registratie is open • Reserveer vandaag je plek!',
    left: 'Over',
    noSeatAvailable: 'Geen plaats beschikbaar',
    notifications: 'Meldingen',
  },
};

/** Calendar dot colour per category (same as the legend). */
export function dotColor(category: string | null | undefined): 'red' | 'blue' | 'orange' | 'purple' {
  const c = (category || '').toLowerCase();
  if (c === 'workshop') return 'red';
  if (c === 'discussion') return 'blue';
  if (c === 'conference') return 'orange';
  return 'purple';
}
