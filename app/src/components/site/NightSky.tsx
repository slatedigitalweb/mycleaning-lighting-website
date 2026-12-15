import { useEffect, useRef } from "react";

/**
 * Fixed background behind the whole page: a slow, low-key night sky with
 * twinkling, drifting stars and two layers of northern pine silhouettes along
 * the bottom that sway gently and shift a little as you scroll.
 * Draws one static frame for reduced-motion users, and pauses in hidden tabs.
 */
type Star = { x: number; y: number; r: number; a: number; tw: number; ph: number; vx: number };
type Tree = { x: number; h: number; w: number; tiers: number };

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeTrees(rand: () => number, count: number, minH: number, maxH: number): Tree[] {
  const out: Tree[] = [];
  let x = -0.04;
  for (let i = 0; i < count && x < 1.08; i++) {
    const h = minH + rand() * (maxH - minH);
    out.push({ x, h, w: h * (0.34 + rand() * 0.12), tiers: 5 + Math.floor(rand() * 4) });
    x += 0.012 + rand() * 0.03;
  }
  return out;
}

function drawPine(ctx: CanvasRenderingContext2D, cx: number, base: number, t: Tree, sway: number) {
  const { h, w, tiers } = t;
  const top = base - h;
  ctx.beginPath();
  ctx.moveTo(cx + sway, top);
  // Jagged tiers down the right side, then back up the left side.
  for (let i = 1; i <= tiers; i++) {
    const f = i / tiers;
    const y = top + h * 0.92 * f;
    const half = (w / 2) * f;
    const lean = sway * (1 - f);
    ctx.lineTo(cx + lean + half, y);
    if (i < tiers) ctx.lineTo(cx + lean + half * 0.45, y - h * 0.02);
  }
  ctx.lineTo(cx + w * 0.06, base - h * 0.08);
  ctx.lineTo(cx + w * 0.06, base + 2);
  ctx.lineTo(cx - w * 0.06, base + 2);
  ctx.lineTo(cx - w * 0.06, base - h * 0.08);
  for (let i = tiers; i >= 1; i--) {
    const f = i / tiers;
    const y = top + h * 0.92 * f;
    const half = (w / 2) * f;
    const lean = sway * (1 - f);
    if (i < tiers) ctx.lineTo(cx + lean - half * 0.45, y - h * 0.02);
    ctx.lineTo(cx + lean - half, y);
  }
  ctx.closePath();
  ctx.fill();
}

export function NightSky() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rand = seeded(20261215);
    const far = makeTrees(rand, 90, 55, 120);
    const near = makeTrees(rand, 70, 85, 175);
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

      // Two treelines. The far one is lighter and moves less.
      const scale = Math.min(1, Math.max(0.55, H / 900));
      const layers: [Tree[], string, number, number][] = [
        [far, "#06202E", 0.25, 0.6],
        [near, "#020B11", 0.55, 1],
      ];
      for (const [trees, color, par, swayAmt] of layers) {
        ctx.fillStyle = color;
        const shift = -((scroll * 0.04 * par) % (W * 0.08)) + Math.sin(t * 0.05) * 6 * par;
        for (const tr of trees) {
          const sway = reduce ? 0 : Math.sin(t * 0.6 + tr.x * 12) * 1.6 * swayAmt;
          drawPine(ctx, tr.x * W * 1.08 + shift, H + 4, { ...tr, h: tr.h * scale, w: tr.w * scale }, sway);
        }
        ctx.fillRect(0, H - 6, W, 6);
      }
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
