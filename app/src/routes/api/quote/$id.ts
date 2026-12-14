import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../../../lib/bindings.server";
import { UUID_RE } from "../../../lib/upload.server";

export const Route = createFileRoute("/api/quote/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const { DB } = bindings();
        const id = String(params.id ?? "").toLowerCase();
        if (!DB || !UUID_RE.test(id)) {
          return Response.json({ ok: false, error: "not_found" }, { status: 404 });
        }
        const row = await DB.prepare(
          "SELECT id, created_at, name, phone, email, address, notes, colors, runs, status, design_key, photo_key FROM quotes WHERE id = ?",
        )
          .bind(id)
          .first();
        if (!row) return Response.json({ ok: false, error: "not_found" }, { status: 404 });
        return Response.json(
          { ok: true, quote: row },
          { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } },
        );
      },
    },
  },
});
