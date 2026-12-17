import { useEffect, useRef } from "react";

/**
 * Fixed background behind the whole page: a slow, low-key night sky with
 * twinkling, drifting stars and two layers of northern pine silhouettes along
 * the bottom that sway gently and shift a little as you scroll.
 * Draws one static frame for reduced-motion users, and pauses in hidden tabs.
 */
type Star = { x: number; y: number; r: number; a: number; tw: number; ph: number; vx: number };
type Tree = { x: number; h: number; v: number };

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
    out.push({ x, h: minH + rand() * (maxH - minH), v: Math.floor(rand() * 8) });
    x += 0.01 + rand() * 0.028;
  }
  return out;
}

/**
 * Renders one realistic spruce silhouette to an offscreen canvas: a tapering
 * trunk with uneven, drooping branches that carry clumps of needles, so the
 * outline reads like a real northern pine rather than a stack of triangles.
 */
function makeSpruce(rand: () => number, h: number, color: string): HTMLCanvasElement {
  const w = Math.ceil(h * 0.62);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = Math.ceil(h + 4);
  const g = c.getContext("2d");
  if (!g) return c;
  const cx = w / 2 + (rand() - 0.5) * w * 0.04;
  const top = 2;
  const base = h + 2;
  const lean = (rand() - 0.5) * h * 0.03;
  g.fillStyle = color;
  g.strokeStyle = color;
  g.lineCap = "round";
  // trunk
  g.beginPath();
  g.moveTo(cx - h * 0.012, base);
  g.lineTo(cx + lean - 0.6, top + h * 0.02);
  g.lineTo(cx + lean + 0.6, top + h * 0.02);
  g.lineTo(cx + h * 0.012, base);
  g.fill();
  // leader tip
  g.lineWidth = Math.max(0.8, h * 0.006);
  g.beginPath();
  g.moveTo(cx + lean, top + h * 0.05);
  g.lineTo(cx + lean + (rand() - 0.5) * 2, top - 1);
  g.stroke();
  const maxHalf = w * 0.46;
  let y = top + h * 0.03;
  while (y < base - h * 0.05) {
    const f = (y - top) / h; // 0 at top, 1 at bottom
    const trunkX = cx + lean * (1 - f);
    for (const side of [-1, 1]) {
      if (rand() < 0.12) continue; // gaps make it look natural
      // Uneven, conical length with some ragged shorter and longer limbs
      const len = maxHalf * Math.pow(f, 0.92) * (0.55 + rand() * 0.6) + h * 0.015;
      const droop = len * (0.18 + rand() * 0.22) * (0.5 + f);
      const up = len * 0.08;
      const ex = trunkX + side * len;
      const ey = y + droop;
      const mx = trunkX + side * len * 0.5;
      const my = y - up + droop * 0.2;
      g.lineWidth = Math.max(0.7, h * 0.008 * (1 - f * 0.4));
      g.beginPath();
      g.moveTo(trunkX, y);
      g.quadraticCurveTo(mx, my, ex, ey);
      g.stroke();
      // needle clumps hanging from the branch
      const n = Math.max(3, Math.round(len / (h * 0.012)));
      for (let k = 1; k <= n; k++) {
        const t = k / n;
        const bx = (1 - t) * (1 - t) * trunkX + 2 * (1 - t) * t * mx + t * t * ex;
        const by = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * my + t * t * ey;
        const clump = h * (0.012 + 0.03 * (1 - t) * (0.4 + f)) * (0.6 + rand() * 0.8);
        g.lineWidth = Math.max(0.5, h * 0.0045);
        g.beginPath();
        // hanging needles: short strokes angled down and outward
        for (let q = 0; q < 3; q++) {
          const ang = Math.PI / 2 + side * (0.25 + rand() * 0.7) * -1;
          g.moveTo(bx, by);
          g.lineTo(bx + Math.cos(ang) * clump * 0.6 * side * -1 + side * clump * 0.3, by + Math.sin(ang) * clump);
        }
        g.stroke();
        // soft foliage mass so the tree has body, not just sticks
        g.beginPath();
        g.ellipse(bx, by + clump * 0.25, clump * 0.55, clump * 0.42, side * 0.4, 0, Math.PI * 2);
        g.fill();
      }
    }
    y += h * (0.018 + rand() * 0.022) * (0.7 + (1 - (y - top) / h) * 0.6);
  }
  return c;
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
    const spriteRand = seeded(424242);
    const farSprites = Array.from({ length: 8 }, () => makeSpruce(spriteRand, 240, "#072536"));
    const nearSprites = Array.from({ length: 8 }, () => makeSpruce(spriteRand, 320, "#020B11"));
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
      const layers: [Tree[], HTMLCanvasElement[], string, number, number][] = [
        [far, farSprites, "#072536", 0.25, 0.6],
        [near, nearSprites, "#020B11", 0.55, 1],
      ];
      for (const [trees, sprites, color, par, swayAmt] of layers) {
        const shift = -((scroll * 0.04 * par) % (W * 0.08)) + Math.sin(t * 0.05) * 6 * par;
        for (const tr of trees) {
          const img = sprites[tr.v];
          const th = tr.h * scale;
          const tw = (img.width / img.height) * th;
          const bx = tr.x * W * 1.08 + shift;
          const sway = reduce ? 0 : Math.sin(t * 0.6 + tr.x * 12) * 0.012 * swayAmt;
          ctx.save();
          ctx.translate(bx, H + 4);
          ctx.transform(1, 0, sway, 1, 0, 0);
          ctx.drawImage(img, -tw / 2, -th, tw, th);
          ctx.restore();
        }
        ctx.fillStyle = color;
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
