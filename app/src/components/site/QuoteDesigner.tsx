import { useCallback, useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from "react";
import { PRESETS, hexToRgba, presetById, sampleAlong, type Pt } from "../../lib/lights";
import { SITE } from "../../lib/site";

/** True when built for static hosting (GitHub Pages), where there is no /api backend. */
const STATIC_SITE = import.meta.env.VITE_STATIC_SITE === "1";

/**
 * Sends a real multipart form post to FormSubmit with the images attached as files.
 * It posts into a hidden iframe so the visitor stays on the page. FormSubmit only
 * documents attachments for regular form posts, which is why this isn't a fetch.
 */
export function emailWithAttachments(fields: Record<string, string>, files: [string, Blob, string][]): Promise<void> {
  return new Promise((resolve) => {
    const frameName = `fs-${Date.now()}`;
    const frame = document.createElement("iframe");
    frame.name = frameName;
    frame.title = "Sending";
    frame.style.display = "none";
    const form = document.createElement("form");
    form.method = "POST";
    form.enctype = "multipart/form-data";
    form.action = `https://formsubmit.co/${SITE.ownerEmail}`;
    form.target = frameName;
    form.style.display = "none";
    for (const [k, v] of Object.entries(fields)) {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = k;
      input.value = v;
      form.appendChild(input);
    }
    for (const [k, blob, filename] of files) {
      const input = document.createElement("input");
      input.type = "file";
      input.name = k;
      const dt = new DataTransfer();
      dt.items.add(new File([blob], filename, { type: blob.type || "image/jpeg" }));
      input.files = dt.files;
      form.appendChild(input);
    }
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      window.setTimeout(() => { form.remove(); frame.remove(); }, 60000);
      resolve();
    };
    frame.addEventListener("load", finish);
    window.setTimeout(finish, 15000);
    document.body.appendChild(frame);
    document.body.appendChild(form);
    form.submit();
  });
}

type Mode = "line" | "free";
type Stroke = { mode: Mode; preset: string; pts: Pt[] };
type Status = { kind: "idle" } | { kind: "sending" } | { kind: "error"; message: string } | { kind: "done"; id: string };

const MAX_SIDE = 1600;

function bulbSpacing(w: number) {
  return Math.max(9, Math.round(w / 95));
}

function drawScene(
  ctx: CanvasRenderingContext2D,
  base: HTMLCanvasElement,
  strokes: Stroke[],
  active: Stroke | null,
  hover: Pt | null,
) {
  const w = base.width;
  const h = base.height;
  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(base, 0, 0);
  // Slight dusk grade so the lights read like they do at night.
  ctx.fillStyle = "rgba(14, 22, 52, 0.38)";
  ctx.fillRect(0, 0, w, h);

  const s = bulbSpacing(w);
  const r = s * 0.27;
  const all = active ? [...strokes, active] : strokes;
  for (const st of all) {
    const pts = st === active && st.mode === "line" && hover ? [...st.pts, hover] : st.pts;
    if (pts.length === 0) continue;
    const colors = presetById(st.preset).colors;
    // track
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = "rgba(240, 240, 250, 0.35)";
    ctx.lineWidth = Math.max(1.5, r * 0.6);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.stroke();
    // bulbs
    const bulbs = sampleAlong(pts, s);
    ctx.globalCompositeOperation = "lighter";
    bulbs.forEach((b, i) => {
      const c = colors[i % colors.length];
      const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r * 6);
      g.addColorStop(0, hexToRgba(c, 0.55));
      g.addColorStop(0.35, hexToRgba(c, 0.18));
      g.addColorStop(1, hexToRgba(c, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, r * 6, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalCompositeOperation = "source-over";
    bulbs.forEach((b, i) => {
      const c = colors[i % colors.length];
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.beginPath();
      ctx.arc(b.x, b.y, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    });
    // anchor dots for an in-progress straight run
    if (st === active && st.mode === "line") {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#ff7fb0";
      ctx.lineWidth = Math.max(2, r * 0.5);
      for (const p of st.pts) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }
}

function canvasToBlob(c: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    c.toBlob((b) => (b ? resolve(b) : reject(new Error("export_failed"))), "image/jpeg", quality);
  });
}

export function QuoteDesigner() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const baseRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const drawingRef = useRef(false);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [active, setActive] = useState<Stroke | null>(null);
  const [hover, setHover] = useState<Pt | null>(null);
  const [mode, setMode] = useState<Mode>("line");
  const [preset, setPreset] = useState("warm");
  const [over, setOver] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  useEffect(() => {
    const c = canvasRef.current;
    const base = baseRef.current;
    if (!c || !base || !size) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    drawScene(ctx, base, strokes, active, hover);
  }, [size, strokes, active, hover]);

  const loadFile = useCallback((file: File | undefined) => {
    if (!file) return;
    setLoadError(null);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.round(img.naturalWidth * scale);
      const h = Math.round(img.naturalHeight * scale);
      const base = document.createElement("canvas");
      base.width = w;
      base.height = h;
      base.getContext("2d")?.drawImage(img, 0, 0, w, h);
      baseRef.current = base;
      URL.revokeObjectURL(url);
      setStrokes([]);
      setActive(null);
      setHover(null);
      setSize({ w, h });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setLoadError("We couldn't open that photo. Try a JPG or PNG, or take a screenshot of it and upload that.");
    };
    img.src = url;
  }, []);

  function toImg(e: ReactPointerEvent<HTMLCanvasElement>): Pt {
    const c = e.currentTarget;
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * c.width,
      y: ((e.clientY - rect.top) / rect.height) * c.height,
    };
  }

  function onDown(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (status.kind === "done") return;
    const p = toImg(e);
    if (mode === "free") {
      e.currentTarget.setPointerCapture(e.pointerId);
      drawingRef.current = true;
      setActive({ mode: "free", preset, pts: [p] });
      return;
    }
    if (active && active.mode === "line") setActive({ ...active, pts: [...active.pts, p] });
    else setActive({ mode: "line", preset, pts: [p] });
  }

  function onMove(e: ReactPointerEvent<HTMLCanvasElement>) {
    const p = toImg(e);
    if (mode === "free") {
      if (!drawingRef.current || !active) return;
      const last = active.pts[active.pts.length - 1];
      const min = size ? bulbSpacing(size.w) / 2 : 4;
      if (Math.hypot(p.x - last.x, p.y - last.y) >= min) setActive({ ...active, pts: [...active.pts, p] });
      return;
    }
    if (active && e.pointerType === "mouse") setHover(p);
  }

  function onUp() {
    if (mode !== "free" || !drawingRef.current) return;
    drawingRef.current = false;
    if (active && active.pts.length > 1) setStrokes((s) => [...s, active]);
    setActive(null);
  }

  function finishRun() {
    if (active && active.pts.length > 1) setStrokes((s) => [...s, active]);
    setActive(null);
    setHover(null);
  }

  function undo() {
    if (active && active.mode === "line" && active.pts.length > 1) {
      setActive({ ...active, pts: active.pts.slice(0, -1) });
      return;
    }
    if (active) {
      setActive(null);
      setHover(null);
      return;
    }
    setStrokes((s) => s.slice(0, -1));
  }

  function clearAll() {
    setStrokes([]);
    setActive(null);
    setHover(null);
  }

  function choosePreset(id: string) {
    setPreset(id);
    if (active) setActive({ ...active, preset: id });
  }

  function chooseMode(m: Mode) {
    finishRun();
    setMode(m);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const base = baseRef.current;
    const finalStrokes = active && active.pts.length > 1 ? [...strokes, active] : strokes;
    if (!base) {
      setStatus({ kind: "error", message: "Add a photo of your home first." });
      return;
    }
    if (finalStrokes.length === 0) {
      setStatus({ kind: "error", message: "Draw at least one run of lights on your photo." });
      return;
    }
    const fd = new FormData(form);
    const name = String(fd.get("name") ?? "").trim();
    const phone = String(fd.get("phone") ?? "").trim();
    const email = String(fd.get("email") ?? "").trim();
    if (!name || (!phone && !email)) {
      setStatus({ kind: "error", message: "Add your name and a phone number or email so we can reach you." });
      return;
    }
    setStrokes(finalStrokes);
    setActive(null);
    setHover(null);
    setStatus({ kind: "sending" });
    try {
      const out = document.createElement("canvas");
      out.width = base.width;
      out.height = base.height;
      const octx = out.getContext("2d");
      if (!octx) throw new Error("no_canvas");
      drawScene(octx, base, finalStrokes, null, null);
      const [design, photo] = await Promise.all([canvasToBlob(out, 0.86), canvasToBlob(base, 0.82)]);
      const colors = Array.from(new Set(finalStrokes.map((s) => presetById(s.preset).label))).join(", ");
      fd.append("design", design, "design.jpg");
      fd.append("photo", photo, "photo.jpg");
      fd.append("colors", colors);
      fd.append("runs", String(finalStrokes.length));
      if (STATIC_SITE) {
        // Static hosting (GitHub Pages): email the design straight to the owner as attachments.
        if (String(fd.get("company_website") ?? "")) { setStatus({ kind: "done", id: "" }); return; }
        await emailWithAttachments({
          _subject: `New lighting quote request from ${name}`,
          _template: "table",
          _captcha: "false",
          ...(email ? { _replyto: email } : {}),
          Name: name,
          Phone: phone || "Not given",
          Email: email || "Not given",
          Address: String(fd.get("address") ?? "") || "Not given",
          Colors: colors,
          "Light runs drawn": String(finalStrokes.length),
          Notes: String(fd.get("notes") ?? "") || "None",
        }, [["design", design, "lighting-design.jpg"], ["photo", photo, "home-photo.jpg"]]);
        setStatus({ kind: "done", id: "" });
        return;
      }
      const res = await fetch("/api/quotes", { method: "POST", body: fd });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; id?: string | null; error?: string } | null;
      if (!res.ok || !json?.ok) throw new Error(json?.error ?? "send_failed");
      const id = json.id ?? "";
      if (id) {
        const link = `${window.location.origin}/q/${id}`;
        // Email the owner a summary with a link to the full design.
        const mail = new FormData();
        const fields: Record<string, string> = {
          _subject: `New lighting quote request from ${name}`,
          _template: "table",
          _captcha: "false",
          Name: name,
          Phone: phone || "Not given",
          Email: email || "Not given",
          Address: String(fd.get("address") ?? "") || "Not given",
          Colors: colors,
          "Light runs drawn": String(finalStrokes.length),
          Notes: String(fd.get("notes") ?? "") || "None",
          "View the design": link,
        };
        if (email) fields._replyto = email;
        for (const [k, v] of Object.entries(fields)) mail.append(k, v);
        // A simple form post (no custom headers) so the browser sends it without a CORS preflight.
        await fetch(`https://formsubmit.co/ajax/${SITE.ownerEmail}`, { method: "POST", mode: "no-cors", body: mail }).catch(() => null);
      }
      setStatus({ kind: "done", id });
    } catch {
      setStatus({ kind: "error", message: `Something went wrong sending your design. Please try again, or email us at ${SITE.ownerEmail}.` });
    }
  }

  function downloadDesign() {
    const base = baseRef.current;
    if (!base) return;
    const out = document.createElement("canvas");
    out.width = base.width;
    out.height = base.height;
    const octx = out.getContext("2d");
    if (!octx) return;
    drawScene(octx, base, strokes, null, null);
    const a = document.createElement("a");
    a.href = out.toDataURL("image/jpeg", 0.9);
    a.download = "my-lighting-design.jpg";
    a.click();
  }

  const canFinish = Boolean(active && active.mode === "line" && active.pts.length > 1);
  const canUndo = Boolean(active) || strokes.length > 0;

  return (
    <div className="dz-grid">
      <div className="dz-panel">
        <p className="dz-step">Step 1 and 2</p>
        <h2 className="dz-h lr-display">Upload your home, then draw your lights</h2>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => loadFile(e.target.files?.[0] ?? undefined)}
        />
        {!size ? (
          <div
            className="dz-drop"
            data-over={over}
            role="button"
            tabIndex={0}
            onClick={() => fileRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") fileRef.current?.click();
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(false);
              loadFile(e.dataTransfer.files?.[0]);
            }}
            style={{ marginTop: 14 }}
          >
            <svg width="54" height="54" viewBox="0 0 48 48" fill="none" aria-hidden="true">
              <path d="M6 24 24 9l18 15" stroke="#5CC8E4" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M11 21v18h26V21" stroke="#A9B3CF" strokeWidth="2.5" strokeLinejoin="round" />
              {[10, 15, 20, 24, 28, 33, 38].map((x, i) => (
                <circle key={x} cx={x} cy={i < 4 ? 26 - i * 4.2 : 26 - (6 - i) * 4.2} r="1.8" fill="#5CC8E4" />
              ))}
            </svg>
            <strong>Add a photo of your home</strong>
            <span>A straight-on shot of the front works best. Daytime or night, phone photos are perfect.</span>
            <span className="dz-pick">Choose photo</span>
            {loadError ? <p className="dz-error">{loadError}</p> : null}
          </div>
        ) : (
          <>
            <div className="dz-chips lr-chips" style={{ paddingLeft: 0 }}>
              {PRESETS.map((p) => (
                <button key={p.id} type="button" className="lr-chip" aria-pressed={preset === p.id} onClick={() => choosePreset(p.id)}>
                  <span className="lr-swatch">
                    {p.colors.slice(0, 3).map((c) => (
                      <i key={c} style={{ background: c, color: c }} />
                    ))}
                  </span>
                  {p.label}
                </button>
              ))}
            </div>
            <div className="dz-canvas-wrap">
              <canvas
                ref={canvasRef}
                className="dz-canvas"
                width={size.w}
                height={size.h}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                onPointerLeave={() => setHover(null)}
                onDoubleClick={finishRun}
                aria-label="Your home photo. Tap along the roofline to place lights."
              />
            </div>
            <div className="dz-toolbar">
              <div className="dz-group">
                <button type="button" className="dz-tool" aria-pressed={mode === "line"} onClick={() => chooseMode("line")}>
                  Straight runs
                </button>
                <button type="button" className="dz-tool" aria-pressed={mode === "free"} onClick={() => chooseMode("free")}>
                  Freehand
                </button>
                {canFinish ? (
                  <button type="button" className="dz-finish" onClick={finishRun}>
                    Finish this run
                  </button>
                ) : null}
              </div>
              <div className="dz-group">
                <button type="button" className="dz-tool" onClick={undo} disabled={!canUndo}>
                  Undo
                </button>
                <button type="button" className="dz-tool" onClick={clearAll} disabled={!canUndo}>
                  Clear
                </button>
                <button type="button" className="dz-tool" onClick={() => fileRef.current?.click()}>
                  New photo
                </button>
              </div>
            </div>
            <p className="dz-hint">
              {mode === "line" ? (
                <>
                  <b>Tap each corner</b> of the roofline you want lit, then press <b>Finish this run</b>. Start a new run anywhere for another section.
                </>
              ) : (
                <>
                  <b>Drag your finger or mouse</b> along any edge to paint lights. Great for curves, trees and walkways.
                </>
              )}
            </p>
          </>
        )}
      </div>

      <div className="dz-panel">
        {status.kind === "done" ? (
          <div className="dz-done">
            <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
              <circle cx="28" cy="28" r="26" fill="rgba(92,200,228,0.15)" stroke="#5CC8E4" strokeWidth="2" />
              <path d="m18 29 7 7 13-15" fill="none" stroke="#5CC8E4" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <h3>Your design is in</h3>
            <p>Thanks! We have your photo and the lights you drew. We will look it over and reach out with your custom quote.</p>
            <p>
              <button type="button" className="dz-tool" onClick={downloadDesign}>
                Save a copy of my design
              </button>
            </p>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <p className="dz-step">Step 3</p>
            <h2 className="dz-h lr-display">Send it for a free quote</h2>
            <div className="dz-two">
              <label className="dz-field">
                <span>Your name</span>
                <input name="name" autoComplete="name" required maxLength={120} />
              </label>
              <label className="dz-field">
                <span>Phone</span>
                <input name="phone" type="tel" autoComplete="tel" maxLength={40} />
              </label>
            </div>
            <label className="dz-field">
              <span>Email</span>
              <input name="email" type="email" autoComplete="email" maxLength={160} />
            </label>
            <label className="dz-field">
              <span>Home address or town</span>
              <input name="address" autoComplete="street-address" maxLength={240} />
            </label>
            <label className="dz-field">
              <span>Anything else? (optional)</span>
              <textarea name="notes" rows={3} maxLength={2000} placeholder="Two-story? Want the garage too? Best time to call?" />
            </label>
            <label className="lr-hp" aria-hidden="true">
              Leave empty
              <input name="company_website" tabIndex={-1} autoComplete="off" />
            </label>
            <div style={{ marginTop: 18 }}>
              <button type="submit" className="cta-submit" disabled={status.kind === "sending"}>
                {status.kind === "sending" ? "Sending your design..." : "Send my design"}
              </button>
            </div>
            {status.kind === "error" ? <p className="dz-error">{status.message}</p> : null}
            <p className="dz-hint">
              {strokes.length + (active && active.pts.length > 1 ? 1 : 0)} light run(s) drawn. Your photo is only used to prepare your quote.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
