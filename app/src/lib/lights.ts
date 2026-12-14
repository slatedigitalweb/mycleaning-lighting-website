export type Preset = { id: string; label: string; colors: string[] };

export const PRESETS: Preset[] = [
  { id: "warm", label: "Warm white", colors: ["#FFD49A"] },
  { id: "bright", label: "Bright white", colors: ["#EEF4FF"] },
  { id: "blush", label: "Blush pink", colors: ["#FF7FB0"] },
  { id: "holiday", label: "Holiday", colors: ["#FF4040", "#3DE07E", "#FFF1D6"] },
  { id: "usa", label: "Red, white & blue", colors: ["#FF3B4E", "#F5F7FF", "#4A82FF"] },
  { id: "spectrum", label: "Spectrum", colors: ["#FF4D6D", "#FFB13B", "#F2EE5A", "#4BE38A", "#46B8FF", "#A877FF"] },
];

export function presetById(id: string): Preset {
  return PRESETS.find((p) => p.id === id) ?? PRESETS[0];
}

export type Pt = { x: number; y: number };

// Evenly spaced points along a polyline.
export function sampleAlong(points: Pt[], spacing: number): Pt[] {
  if (points.length === 0) return [];
  if (points.length === 1) return [points[0]];
  const out: Pt[] = [points[0]];
  let carry = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len === 0) continue;
    let d = spacing - carry;
    while (d <= len) {
      const t = d / len;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      d += spacing;
    }
    carry = len - (d - spacing);
  }
  return out;
}

export function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
