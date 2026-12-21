import { useEffect, useRef } from "react";

/**
 * Fixed background behind the whole page: a slow, low-key night sky with
 * twinkling, drifting stars and two layers of northern pine silhouettes along
 * the bottom that sway gently and shift a little as you scroll.
 * Draws one static frame for reduced-motion users, and pauses in hidden tabs.
 */
type Star = { x: number; y: number; r: number; a: number; tw: number; ph: number; vx: number };

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Loads a picture once; draw() skips it until it has loaded. */
function loadImage(src: string): HTMLImageElement {
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  return img;
}

/**
 * Draws a treeline photo across the full width, alternating normal and mirrored
 * copies so the joins are seamless, with its bottom on the bottom of the screen.
 */
function drawTreeline(ctx: CanvasRenderingContext2D, img: HTMLImageElement, W: number, H: number, height: number, offset: number) {
  if (!img.complete || !img.naturalWidth) return;
  const w = (img.naturalWidth / img.naturalHeight) * height;
  const y = H - height + 2;
  let x = -(((offset % (2 * w)) + 2 * w) % (2 * w));
  let i = 0;
  while (x < W) {
    if (i % 2 === 0) ctx.drawImage(img, x, y, w, height);
    else {
      ctx.save();
      ctx.translate(x + w, y);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, w, height);
      ctx.restore();
    }
    x += w;
    i++;
  }
}

export function NightSky() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rand = seeded(20261215);
    const farImg = loadImage("/media/pines-far.webp");
    const nearImg = loadImage("/media/pines-near.webp");
    if (reduce) { farImg.onload = () => draw(0); nearImg.onload = () => draw(0); }
    let stars: Star[] = [];
    let W = 0, H = 0, dpr = 1, raf = 0, running = true;
    let shoot: { x: number; y: number; vx: number; vy: number; life: number } | null = null;
    let nextShoot = 9000 + rand() * 9000;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(260, Math.round((W * H) / 6500));
      const r = seeded(7);
      stars = Array.from({ length: n }, () => ({
        x: r() * W,
        y: r() * H * 0.86,
        r: r() < 0.08 ? 1.3 + r() * 0.7 : 0.4 + r() * 0.8,
        a: 0.25 + r() * 0.6,
        tw: 0.4 + r() * 1.4,
        ph: r() * Math.PI * 2,
        vx: 0.002 + r() * 0.006,
      }));
    };

    const draw = (ms: number) => {
      const t = ms / 1000;
      const scroll = window.scrollY || 0;
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#030F16");
      sky.addColorStop(0.6, "#05192A");
      sky.addColorStop(1, "#08273A");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Faint blue glow low on the horizon, like town lights behind the trees.
      const glow = ctx.createRadialGradient(W * 0.5, H * 1.05, 0, W * 0.5, H * 1.05, Math.max(W, H) * 0.75);
      glow.addColorStop(0, "rgba(31,158,192,0.16)");
      glow.addColorStop(1, "rgba(31,158,192,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      for (const s of stars) {
        const x = (((s.x + t * s.vx * 60 - scroll * 0.02) % W) + W) % W;
        const tw = reduce ? 1 : 0.6 + 0.4 * Math.sin(t * s.tw + s.ph);
        ctx.globalAlpha = s.a * tw;
        ctx.fillStyle = s.r > 1.2 ? "#DDF6FF" : "#B9DDEA";
        ctx.beginPath();
        ctx.arc(x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!reduce) {
        if (!shoot && ms > nextShoot) {
          shoot = { x: W * (0.15 + Math.random() * 0.6), y: H * (0.05 + Math.random() * 0.25), vx: 5.5, vy: 1.8, life: 1 };
          nextShoot = ms + 14000 + Math.random() * 16000;
        }
        if (shoot) {
          const g = ctx.createLinearGradient(shoot.x, shoot.y, shoot.x - shoot.vx * 16, shoot.y - shoot.vy * 16);
          g.addColorStop(0, `rgba(221,246,255,${0.55 * shoot.life})`);
          g.addColorStop(1, "rgba(221,246,255,0)");
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(shoot.x, shoot.y);
          ctx.lineTo(shoot.x - shoot.vx * 16, shoot.y - shoot.vy * 16);
          ctx.stroke();
          shoot.x += shoot.vx;
          shoot.y += shoot.vy;
          shoot.life -= 0.016;
          if (shoot.life <= 0) shoot = null;
        }
      }

      // Two photographic treelines. The far one is hazier and moves less.
      const base = Math.min(Math.max(H * 0.3, 170), 320);
      drawTreeline(ctx, farImg, W, H, base * 1.15, scroll * 0.03 + t * 1.2);
      drawTreeline(ctx, nearImg, W, H, base, scroll * 0.07 + t * 2.4);
    };

    const loop = (ms: number) => {
      if (!running) return;
      draw(ms);
      raf = requestAnimationFrame(loop);
    };
    const onVis = () => {
      if (document.hidden) { running = false; cancelAnimationFrame(raf); }
      else if (!reduce && !running) { running = true; raf = requestAnimationFrame(loop); }
    };

    resize();
    if (reduce) draw(0);
    else raf = requestAnimationFrame(loop);
    const onResize = () => { resize(); if (reduce) draw(0); };
    const onScroll = () => { if (reduce) draw(0); };
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  return <canvas ref={ref} className="night-sky" aria-hidden="true" />;
}
