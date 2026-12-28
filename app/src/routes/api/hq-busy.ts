import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../../lib/bindings.server";
import { UUID_RE } from "../../lib/upload.server";

/** SHA-256 of the random 256-bit key that Business HQ holds. The key itself is never in this repo. */
const HQ_KEY_SHA256 = "59daf7ed158068e11a9bd995072a493fb03665c7788e1957e9f021594d88a8f8";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

async function fromHq(request: Request): Promise<boolean> {
  const given = request.headers.get("x-hq-key") ?? "";
  if (!given) return false;
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(given));
  const hex = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
  return hex === HQ_KEY_SHA256;
}

/** Business HQ replaces the list of taken times, and names the website bookings it now holds. */
export const Route = createFileRoute("/api/hq-busy")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!(await fromHq(request))) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
        const { DB } = bindings();
        if (!DB) return Response.json({ ok: false, error: "storage_unavailable" }, { status: 503 });
        const body = (await request.json().catch(() => null)) as { busy?: unknown; synced?: unknown } | null;
        if (!body || !Array.isArray(body.busy) || !Array.isArray(body.synced)) {
          return Response.json({ ok: false, error: "bad_input" }, { status: 400 });
        }
        const busy = body.busy.slice(0, 500).flatMap((row) => {
          const [date, start, hours] = Array.isArray(row) ? row : [];
          if (typeof date !== "string" || !DATE_RE.test(date)) return [];
          return [{ date, start: typeof start === "string" && TIME_RE.test(start) ? start : "", hours: Math.min(24, Math.max(0, Number(hours) || 0)) }];
        });
        const synced = body.synced.slice(0, 500).filter((id): id is string => typeof id === "string" && UUID_RE.test(id));
        // One batch is one transaction, so the website never sees a half-updated schedule.
        await DB.batch([
          DB.prepare("DELETE FROM hq_busy"),
          DB.prepare("INSERT INTO hq_busy (date, start, hours) SELECT json_extract(value, '$.date'), json_extract(value, '$.start'), json_extract(value, '$.hours') FROM json_each(?)").bind(JSON.stringify(busy)),
          DB.prepare("UPDATE bookings SET hq_synced = 1 WHERE hq_synced = 0 AND id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(synced)),
        ]);
        return Response.json({ ok: true, busy: busy.length });
      },
    },
  },
});
