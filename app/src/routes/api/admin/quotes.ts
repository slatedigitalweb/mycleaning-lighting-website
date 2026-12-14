import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../../../lib/bindings.server";
import { isAdmin, unauthorized } from "../../../lib/admin.server";
import { UUID_RE } from "../../../lib/upload.server";

const STATUSES = ["new", "contacted", "quoted", "won", "lost"];

export const Route = createFileRoute("/api/admin/quotes")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!(await isAdmin(request))) return unauthorized();
        const { DB } = bindings();
        if (!DB) return Response.json({ ok: true, items: [] });
        const res = await DB.prepare(
          "SELECT id, created_at, name, phone, email, address, notes, colors, runs, status, design_key, photo_key FROM quotes ORDER BY created_at DESC LIMIT 300",
        ).all();
        return Response.json({ ok: true, items: res.results ?? [] }, { headers: { "Cache-Control": "no-store" } });
      },
      POST: async ({ request }) => {
        if (!(await isAdmin(request))) return unauthorized();
        const { DB } = bindings();
        if (!DB) return Response.json({ ok: false }, { status: 503 });
        let body: { id?: unknown; status?: unknown };
        try {
          body = (await request.json()) as { id?: unknown; status?: unknown };
        } catch {
          return Response.json({ ok: false, error: "bad_json" }, { status: 400 });
        }
        const id = String(body.id ?? "");
        const status = String(body.status ?? "");
        if (!UUID_RE.test(id) || !STATUSES.includes(status)) {
          return Response.json({ ok: false, error: "bad_input" }, { status: 400 });
        }
        await DB.prepare("UPDATE quotes SET status = ? WHERE id = ?").bind(status, id).run();
        return Response.json({ ok: true });
      },
    },
  },
});
