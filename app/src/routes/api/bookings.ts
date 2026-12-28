import { createFileRoute } from "@tanstack/react-router";
import type { D1Database } from "@cloudflare/workers-types";
import { bindings } from "../../lib/bindings.server";
import { BOOKING, SERVICES, addDays, localToday, openDays, type Busy } from "../../lib/booking";
import { corsHeaders, withCors } from "../../lib/cors.server";
import { textField } from "../../lib/upload.server";

/** Limits that keep a bot from filling the calendar. */
const MAX_PER_CONTACT_PER_DAY = 3;
const MAX_PER_DAY = 40;

export const Route = createFileRoute("/api/bookings")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => new Response(null, { status: 204, headers: corsHeaders(request) }),
      GET: async ({ request }) => withCors(request, await availability()),
      POST: async ({ request }) => withCors(request, await create(request)),
    },
  },
});

const fail = (error: string, status: number) => Response.json({ ok: false, error }, { status });

async function loadOpenDays(DB: D1Database) {
  const today = localToday();
  const last = addDays(today, BOOKING.horizonDays);
  const res = await DB.prepare(
    "SELECT date, start, hours FROM hq_busy WHERE date BETWEEN ?1 AND ?2 " +
      "UNION ALL SELECT date, start, ?3 AS hours FROM bookings WHERE kind = 'booking' AND hq_synced = 0 AND date BETWEEN ?1 AND ?2",
  )
    .bind(today, last, BOOKING.slotHours)
    .all<Busy>();
  return openDays(today, res.results ?? []);
}

async function availability(): Promise<Response> {
  const { DB } = bindings();
  if (!DB) return fail("storage_unavailable", 503);
  return Response.json({ ok: true, days: await loadOpenDays(DB) }, { headers: { "Cache-Control": "no-store" } });
}

async function create(request: Request): Promise<Response> {
  const { DB } = bindings();
  if (!DB) return fail("storage_unavailable", 503);
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("bad_form", 400);
  }
  // Honeypot: real visitors never fill this hidden field.
  if (textField(form, "company_website", 200)) return Response.json({ ok: true, id: null });

  const isQuote = textField(form, "kind", 20) === "quote";
  const name = textField(form, "name", 120).replace(/\s+/g, " ");
  const phone = textField(form, "phone", 40);
  const email = textField(form, "email", 160).toLowerCase();
  const address = textField(form, "address", 240);
  const city = textField(form, "city", 80);
  const notes = textField(form, "notes", 2000);
  if (!phone && !email) return fail("missing_contact", 400);
  if (email && !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) return fail("bad_email", 400);

  let service = textField(form, "interest", 80) || "Quote request";
  let sector = "lighting";
  let date: string | null = null;
  let start: string | null = null;
  if (!isQuote) {
    const chosen = SERVICES.find((s) => s.id === textField(form, "service", 40));
    if (!chosen) return fail("bad_service", 400);
    if (!name || !email || !phone || !address || !city) return fail("missing_details", 400);
    service = chosen.label;
    sector = chosen.sector;
    date = textField(form, "date", 10);
    start = textField(form, "start", 5);
  }

  const recent = await DB.prepare(
    "SELECT COUNT(*) AS total, COALESCE(SUM((?1 <> '' AND email = ?1) OR (?2 <> '' AND phone = ?2)), 0) AS mine FROM bookings WHERE created_at > datetime('now', '-1 day')",
  )
    .bind(email, phone)
    .first<{ total: number; mine: number }>();
  if (recent && (recent.total >= MAX_PER_DAY || recent.mine >= MAX_PER_CONTACT_PER_DAY)) return fail("too_many", 429);

  if (!isQuote) {
    const open = await loadOpenDays(DB);
    if (!open.some((d) => d.date === date && d.times.includes(start ?? ""))) return fail("slot_taken", 409);
  }
  const id = crypto.randomUUID();
  // The unique index on (date, start) settles two people booking the same time at once.
  const res = await DB.prepare(
    "INSERT INTO bookings (id, kind, service, sector, date, start, name, phone, email, address, city, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING",
  )
    .bind(id, isQuote ? "quote" : "booking", service, sector, date, start, name || "Website visitor", phone, email, address, city, notes)
    .run();
  if (!res.meta.changes) return fail("slot_taken", 409);
  return Response.json({ ok: true, id });
}
