import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../../lib/bindings.server";
import { imageExt, textField } from "../../lib/upload.server";

export const Route = createFileRoute("/api/quotes")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { DB, STORAGE } = bindings();
        if (!DB || !STORAGE) {
          return Response.json({ ok: false, error: "storage_unavailable" }, { status: 503 });
        }
        let form: FormData;
        try {
          form = await request.formData();
        } catch {
          return Response.json({ ok: false, error: "bad_form" }, { status: 400 });
        }
        // Honeypot: real visitors never fill this hidden field.
        if (textField(form, "company_website", 200)) {
          return Response.json({ ok: true, id: null });
        }
        const name = textField(form, "name", 120);
        const phone = textField(form, "phone", 40);
        const email = textField(form, "email", 160);
        const address = textField(form, "address", 240);
        const notes = textField(form, "notes", 2000);
        const colors = textField(form, "colors", 240);
        const runs = Math.max(0, Math.min(500, parseInt(textField(form, "runs", 6), 10) || 0));
        if (!name || (!phone && !email)) {
          return Response.json({ ok: false, error: "missing_contact" }, { status: 400 });
        }
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return Response.json({ ok: false, error: "bad_email" }, { status: 400 });
        }
        const design = form.get("design");
        if (!(design instanceof File) || imageExt(design) === null) {
          return Response.json({ ok: false, error: "bad_design" }, { status: 400 });
        }
        const id = crypto.randomUUID();
        const designKey = `quotes/${id}/design.jpg`;
        await STORAGE.put(designKey, await design.arrayBuffer(), {
          httpMetadata: { contentType: design.type },
        });
        let photoKey: string | null = null;
        const photo = form.get("photo");
        if (photo instanceof File && imageExt(photo) !== null) {
          photoKey = `quotes/${id}/photo.jpg`;
          await STORAGE.put(photoKey, await photo.arrayBuffer(), {
            httpMetadata: { contentType: photo.type },
          });
        }
        await DB.prepare(
          "INSERT INTO quotes (id, name, phone, email, address, notes, colors, runs, design_key, photo_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        )
          .bind(id, name, phone, email, address, notes, colors, runs, designKey, photoKey)
          .run();
        return Response.json({ ok: true, id });
      },
    },
  },
});
