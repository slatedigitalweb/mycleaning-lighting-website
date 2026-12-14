import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { SiteHeader, SiteFooter, FONT_LINKS } from "../components/site/Chrome";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Owner dashboard" }, { name: "robots", content: "noindex, nofollow" }], links: FONT_LINKS }),
  component: Admin,
});

type Quote = {
  id: string;
  created_at: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  colors: string | null;
  runs: number;
  status: string;
  design_key: string;
};
type GalleryItem = { id: string; caption: string | null; image_key: string };

const STATUSES = ["new", "contacted", "quoted", "won", "lost"];
const KEY = "lr-admin-key";

function Admin() {
  const [key, setKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (k: string) => {
    const res = await fetch("/api/admin/quotes", { headers: { "x-admin-key": k } });
    const j = (await res.json().catch(() => ({}))) as { ok?: boolean; items?: Quote[]; configured?: boolean };
    if (!res.ok || !j.ok) {
      sessionStorage.removeItem(KEY);
      setKey(null);
      setError(
        j.configured === false
          ? "The owner password has not been set up yet. Add a website secret named ADMIN_PASSWORD, then redeploy."
          : "That password did not work.",
      );
      return;
    }
    setError(null);
    setKey(k);
    sessionStorage.setItem(KEY, k);
    setQuotes(j.items ?? []);
    const [c, w] = (await Promise.all([
      fetch("/api/gallery?kind=community").then((r) => r.json()).catch(() => ({})),
      fetch("/api/gallery?kind=work").then((r) => r.json()).catch(() => ({})),
    ])) as { items?: GalleryItem[] }[];
    setGallery([...(c.items ?? []), ...(w.items ?? [])]);
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem(KEY);
    if (saved) void load(saved);
  }, [load]);

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const k = String(new FormData(e.currentTarget).get("password") ?? "");
    if (k) await load(k);
  }

  async function setStatus(id: string, status: string) {
    if (!key) return;
    setQuotes((qs) => qs.map((q) => (q.id === id ? { ...q, status } : q)));
    await fetch("/api/admin/quotes", {
      method: "POST",
      headers: { "x-admin-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
  }

  async function upload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!key) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const files = fd.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
    const caption = String(fd.get("caption") ?? "");
    const kind = String(fd.get("kind") ?? "community");
    setBusy(true);
    for (const file of files) {
      const one = new FormData();
      one.append("file", await shrink(file), "photo.jpg");
      one.append("caption", caption);
      one.append("kind", kind);
      await fetch("/api/admin/gallery", { method: "POST", headers: { "x-admin-key": key }, body: one });
    }
    setBusy(false);
    form.reset();
    await load(key);
  }

  async function remove(id: string) {
    if (!key) return;
    await fetch(`/api/admin/gallery?id=${id}`, { method: "DELETE", headers: { "x-admin-key": key } });
    setGallery((g) => g.filter((x) => x.id !== id));
  }

  return (
    <div className="lr-page">
      <SiteHeader />
      <main className="lr-wrap qv">
        <h1 className="lr-display" style={{ fontSize: 38, margin: "0 0 20px" }}>Owner dashboard</h1>
        {!key ? (
          <form className="dz-panel" onSubmit={login} style={{ maxWidth: 420 }}>
            <label className="dz-field">
              <span>Password</span>
              <input name="password" type="password" autoComplete="current-password" />
            </label>
            <div style={{ marginTop: 14 }}>
              <button type="submit" className="ad-btn">Sign in</button>
            </div>
            {error ? <p className="dz-error">{error}</p> : null}
          </form>
        ) : (
          <>
            <h2 className="lr-display" style={{ fontSize: 26 }}>Quote requests ({quotes.length})</h2>
            {quotes.length === 0 ? <p style={{ color: "var(--muted)" }}>No requests yet.</p> : null}
            {quotes.map((q) => (
              <div className="ad-row" key={q.id}>
                <a href={`/q/${q.id}`} target="_blank" rel="noreferrer">
                  <img src={`/api/img/${q.design_key}`} alt={`Design from ${q.name}`} loading="lazy" />
                </a>
                <div>
                  <strong style={{ fontSize: 18 }}>{q.name}</strong>
                  <div style={{ color: "var(--muted)", fontSize: 14, marginTop: 4 }}>
                    {new Date(q.created_at.replace(" ", "T") + "Z").toLocaleString()}
                  </div>
                  <div style={{ marginTop: 8, lineHeight: 1.6 }}>
                    {q.phone ? <><a href={`tel:${q.phone}`} style={{ color: "var(--glow)" }}>{q.phone}</a><br /></> : null}
                    {q.email ? <><a href={`mailto:${q.email}`} style={{ color: "var(--glow)" }}>{q.email}</a><br /></> : null}
                    {q.address ? <>{q.address}<br /></> : null}
                    <span style={{ color: "var(--muted)" }}>{q.colors} · {q.runs} run(s)</span>
                    {q.notes ? <p style={{ margin: "6px 0 0" }}>{q.notes}</p> : null}
                  </div>
                </div>
                <select value={q.status} onChange={(e) => void setStatus(q.id, e.target.value)} aria-label="Status">
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            ))}

            <h2 className="lr-display" style={{ fontSize: 26, marginTop: 48 }}>Photos on the home page</h2>
            <form className="dz-panel" onSubmit={upload}>
              <div className="dz-group" style={{ alignItems: "center" }}>
                <input className="ad-input" type="file" name="files" accept="image/*" multiple />
                <select className="ad-input" name="kind" defaultValue="community" aria-label="Where to show these photos">
                  <option value="community">In the community section</option>
                  <option value="work">In recent installs</option>
                </select>
                <input className="ad-input" name="caption" placeholder="Caption (optional)" maxLength={140} />
                <button type="submit" className="ad-btn" disabled={busy}>{busy ? "Uploading..." : "Add photos"}</button>
              </div>
              <div className="ad-thumbs">
                {gallery.map((g) => (
                  <figure key={g.id}>
                    <img src={`/api/img/${g.image_key}`} alt={g.caption ?? ""} />
                    <button type="button" className="ad-del" style={{ marginTop: 6 }} onClick={() => void remove(g.id)}>Remove</button>
                  </figure>
                ))}
              </div>
            </form>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

// Resize big phone photos in the browser before upload.
async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const scale = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * scale);
    c.height = Math.round(img.naturalHeight * scale);
    c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((resolve) => c.toBlob((b) => resolve(b ?? file), "image/jpeg", 0.85));
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}
