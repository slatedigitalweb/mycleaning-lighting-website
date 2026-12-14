import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../../../lib/bindings.server";

const KEY_RE =
  /^(quotes\/[0-9a-f-]{36}\/(design|photo)\.jpg|gallery\/[0-9a-f-]{36}\.(jpg|png|webp))$/;

export const Route = createFileRoute("/api/img/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const { STORAGE } = bindings();
        const key = String((params as { _splat?: string })._splat ?? "");
        if (!STORAGE || !KEY_RE.test(key)) return new Response("Not found", { status: 404 });
        const obj = await STORAGE.get(key);
        if (!obj) return new Response("Not found", { status: 404 });
        const isGallery = key.startsWith("gallery/");
        return new Response(obj.body as unknown as ReadableStream, {
          headers: {
            "Content-Type": obj.httpMetadata?.contentType ?? "image/jpeg",
            "Cache-Control": isGallery ? "public, max-age=86400" : "private, max-age=3600",
            "X-Robots-Tag": isGallery ? "all" : "noindex",
          },
        });
      },
    },
  },
});
