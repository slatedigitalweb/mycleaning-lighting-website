// Booking rules shared by the website form and the backend.
export const BOOKING = {
  timeZone: "America/Detroit",
  /** Arrival times offered each working day. */
  slots: ["09:00", "12:00", "15:00"],
  /** Hours one website booking holds. */
  slotHours: 3,
  /** Days of the week we take bookings (0 = Sunday). */
  days: [1, 2, 3, 4, 5, 6],
  /** Earliest bookable day, counted from today. */
  leadDays: 1,
  /** How far ahead people can book. */
  horizonDays: 60,
};

export const SERVICES = [
  { id: "lighting-quote", label: "Free lighting quote visit", sector: "lighting" },
  { id: "windows-out", label: "Outside window cleaning", sector: "windows" },
  { id: "windows-both", label: "Inside and outside window cleaning", sector: "windows" },
] as const;

export type Busy = { date: string; start: string; hours: number };
export type OpenDay = { date: string; times: string[] };

const minutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + (m || 0);
};

/** Today's date (YYYY-MM-DD) where the business is. */
export function localToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: BOOKING.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** A job with no start time holds its whole day. */
function clashes(slot: string, b: Busy): boolean {
  if (!b.start) return true;
  const s = minutes(slot);
  const from = minutes(b.start);
  return s < from + (b.hours > 0 ? b.hours : BOOKING.slotHours) * 60 && from < s + BOOKING.slotHours * 60;
}

export function openDays(today: string, busy: Busy[]): OpenDay[] {
  const out: OpenDay[] = [];
  for (let i = BOOKING.leadDays; i <= BOOKING.horizonDays; i++) {
    const date = addDays(today, i);
    if (!BOOKING.days.includes(new Date(`${date}T12:00:00Z`).getUTCDay())) continue;
    const taken = busy.filter((b) => b.date === date);
    const times = BOOKING.slots.filter((s) => !taken.some((b) => clashes(s, b)));
    if (times.length) out.push({ date, times });
  }
  return out;
}

export function timeLabel(t: string): string {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h >= 12 ? "pm" : "am"}`;
}

export function dateLabel(date: string, style: "long" | "short" = "long"): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    weekday: style,
    month: style,
    day: "numeric",
  });
}
