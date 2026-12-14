import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../../../lib/bindings.server";
import { isAdmin, unauthorized } from "../../../lib/admin.server";
import { UUID_RE, imageExt, textField } from "../../../lib/upload.server";

export const Route = createFileRoute("/api/admin/gallery")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!(await isAdmin(request))) return unauthorized();
        const { DB, STORAGE } = bindings();
        if (!DB || !STORAGE) return Response.json({ ok: false }, { status: 503 });
        const form = await request.formData();
        const file = form.get("file");
        if (!(file instanceof File)) return Response.json({ ok: false, error: "missing_file" }, { status: 400 });
        const ext = imageExt(file);
        if (!ext) return Response.json({ ok: false, error: "bad_file" }, { status: 400 });
        const id = crypto.randomUUID();
        const key = `gallery/${id}.${ext}`;
        await STORAGE.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
        await DB.prepare("INSERT INTO gallery (id, caption, image_key, content_type, kind) VALUES (?, ?, ?, ?, ?)")
          .bind(id, textField(form, "caption", 140), key, file.type, textField(form, "kind", 20) === "community" ? "community" : "work")
          .run();
        return Response.json({ ok: true, id });
      },
      DELETE: async ({ request }) => {
        if (!(await isAdmin(request))) return unauthorized();
        const { DB, STORAGE } = bindings();
        if (!DB || !STORAGE) return Response.json({ ok: false }, { status: 503 });
        const id = new URL(request.url).searchParams.get("id") ?? "";
        if (!UUID_RE.test(id)) return Response.json({ ok: false }, { status: 400 });
        const row = await DB.prepare("SELECT image_key FROM gallery WHERE id = ?").bind(id).first<{ image_key: string }>();
        if (row) {
          await STORAGE.delete(row.image_key);
          await DB.prepare("DELETE FROM gallery WHERE id = ?").bind(id).run();
        }
        return Response.json({ ok: true });
      },
    },
  },
});
