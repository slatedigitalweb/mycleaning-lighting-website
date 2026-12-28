import { useCallback, useEffect, useState, type FormEvent } from "react";
import { SERVICES, dateLabel, timeLabel, type OpenDay } from "../../lib/booking";
import { SITE } from "../../lib/site";

const API = import.meta.env.VITE_STATIC_SITE === "1" ? `${SITE.backend}/api/bookings` : "/api/bookings";

type Booked = { service: string; date: string; start: string; address: string; email: string };

/** Sends a form to the booking backend. Resolves to an error code, or null when it was saved. */
export async function sendBooking(fd: FormData): Promise<string | null> {
  try {
    const res = await fetch(API, { method: "POST", body: fd });
    const json = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    return res.ok && json?.ok ? null : (json?.error ?? "send_failed");
  } catch {
    return "send_failed";
  }
}

const MESSAGES: Record<string, string> = {
  missing_details: "Fill in your name, phone, email, street address and city so we can confirm the visit.",
  bad_email: "That email doesn't look right. We send your confirmation there, so please check it.",
  slot_taken: "Someone just took that time. Please pick another one.",
  too_many: `We couldn't add another booking online today. Please call or text ${SITE.phone}.`,
};

export function Booking() {
  const [days, setDays] = useState<OpenDay[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [date, setDate] = useState("");
  const [start, setStart] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [booked, setBooked] = useState<Booked | null>(null);

  const load = useCallback(() => {
    fetch(API)
      .then((r) => r.json())
      .then((j: { ok?: boolean; days?: OpenDay[] }) => {
        if (!j.ok || !j.days) throw new Error("unavailable");
        setDays(j.days);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const times = days?.find((d) => d.date === date)?.times ?? [];

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) ?? "").trim();
    if (!date || !start) { setError("Pick a day and an arrival time."); return; }
    if (["name", "phone", "email", "address", "city"].some((k) => !get(k))) { setError(MESSAGES.missing_details); return; }
    setError("");
    setSending(true);
    const problem = await sendBooking(fd);
    setSending(false);
    if (problem) {
      setError(MESSAGES[problem] ?? `Sorry, that didn't go through. Please call or text ${SITE.phone}.`);
      if (problem === "slot_taken") { setStart(""); load(); }
      return;
    }
    setBooked({
      service: SERVICES.find((s) => s.id === get("service"))?.label ?? "",
      date,
      start,
      address: `${get("address")}, ${get("city")}`,
      email: get("email"),
    });
  };

  return (
    <section className="quote book" id="book">
      <div className="wrap grid">
        <div>
          <h2>Book a visit</h2>
          <p className="lead" style={{ marginTop: 22 }}>Pick a service and an open time. It goes straight onto our schedule, and we'll email you the details.</p>
          <div className="contact">
            <div><span>Rather talk first?</span><a href={SITE.tel}>{SITE.phone}</a></div>
          </div>
        </div>
        {booked ? (
          <div className="qform" role="status">
            <div className="full">
              <h3>You're booked</h3>
              <dl className="book-done">
                <dt>Service</dt><dd>{booked.service}</dd>
                <dt>Date</dt><dd>{dateLabel(booked.date)}</dd>
                <dt>Arrival</dt><dd>{timeLabel(booked.start)}</dd>
                <dt>Location</dt><dd>{booked.address}</dd>
              </dl>
              <p>We'll send a confirmation to {booked.email}. Need to change something? Call or text {SITE.phone}.</p>
            </div>
          </div>
        ) : (
          <form className="qform" onSubmit={submit} noValidate>
            <label className="full">Service
              <select name="service">{SERVICES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
            </label>
            <label className="full">Day
              <select name="date" value={date} disabled={!days?.length} onChange={(e) => { setDate(e.target.value); setStart(""); }}>
                <option value="">{days ? (days.length ? "Choose a day" : "No open days right now") : failed ? "Open times didn't load" : "Loading open days..."}</option>
                {days?.map((d) => <option key={d.date} value={d.date}>{dateLabel(d.date)}</option>)}
              </select>
            </label>
            {date ? (
              <fieldset className="full book-times">
                <legend>Arrival time</legend>
                {times.map((t) => (
                  <label key={t}><input type="radio" name="start" value={t} checked={start === t} onChange={() => setStart(t)} /><span>{timeLabel(t)}</span></label>
                ))}
              </fieldset>
            ) : null}
            <label>Name<input name="name" autoComplete="name" maxLength={120} /></label>
            <label>Phone<input name="phone" type="tel" autoComplete="tel" maxLength={40} /></label>
            <label className="full">Email <small>For your confirmation</small><input name="email" type="email" autoComplete="email" maxLength={160} /></label>
            <label>Street address<input name="address" autoComplete="address-line1" maxLength={240} /></label>
            <label>City<input name="city" autoComplete="address-level2" maxLength={80} /></label>
            <label className="full">Anything we should know? <small>Optional</small><textarea name="notes" maxLength={2000} placeholder="Stories, gate code, dog in the yard" /></label>
            <label className="hp" aria-hidden="true">Leave empty<input name="company_website" tabIndex={-1} autoComplete="off" /></label>
            <button className="send" type="submit" disabled={sending || !days?.length}><span />{sending ? "Booking..." : "Book this time"}</button>
            {error ? <p className="msg err" role="alert">{error}</p> : null}
            {failed ? <p className="msg err" role="alert">Open times didn't load. Please call or text {SITE.phone} to book.</p> : null}
          </form>
        )}
      </div>
    </section>
  );
}
