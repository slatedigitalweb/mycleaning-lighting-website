import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../../lib/bindings.server";

export const Route = createFileRoute("/api/gallery")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { DB } = bindings();
        if (!DB) return Response.json({ ok: true, items: [] });
        const kind = new URL(request.url).searchParams.get("kind") === "community" ? "community" : "work";
        const res = await DB.prepare(
          "SELECT id, caption, image_key, kind FROM gallery WHERE kind = ? ORDER BY created_at DESC LIMIT 24",
        )
          .bind(kind)
          .all();
        return Response.json(
          { ok: true, items: res.results ?? [] },
          { headers: { "Cache-Control": "public, max-age=60" } },
        );
      },
    },
  },
});
