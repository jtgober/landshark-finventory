import type { ClubChartData } from "./clubCharts";
import { encodeGif, type GifFrame } from "./gif";

export type ChartKind = "year" | "week" | "clock";

const SIZE = 720;
const BG = "#fcfcfb";
const INK = "#0b0b0b";
const MUTE = "#52514e";
const GRID = "#e6e5e0";
const BLUE = "#2a78d6";
const TINT = "#e6eff9";
const CX = SIZE / 2;
const CY = 405;
const R = 225;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function buildPalette(): number[][] {
  const bg = rgb(BG);
  const palette = [bg, rgb(GRID), rgb(TINT)];
  for (const hex of [INK, MUTE, BLUE]) {
    const c = rgb(hex);
    for (let step = 1; step <= 16; step++) palette.push(c.map((v, i) => Math.round(bg[i] + ((v - bg[i]) * step) / 16)));
  }
  return palette;
}

function toIndexes(rgba: Uint8ClampedArray, palette: number[][], cache: Map<number, number>) {
  const out = new Uint8Array(rgba.length / 4);
  for (let p = 0; p < out.length; p++) {
    const r = rgba[p * 4];
    const g = rgba[p * 4 + 1];
    const b = rgba[p * 4 + 2];
    const key = (r << 16) | (g << 8) | b;
    let best = cache.get(key);
    if (best === undefined) {
      let distance = Infinity;
      best = 0;
      palette.forEach((c, i) => {
        const d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2;
        if (d < distance) {
          distance = d;
          best = i;
        }
      });
      cache.set(key, best);
    }
    out[p] = best;
  }
  return out;
}

type Ctx = CanvasRenderingContext2D;

const font = (ctx: Ctx, weight: number, px: number) => (ctx.font = `${weight} ${px}px system-ui, sans-serif`);
const whole = (n: number) => Math.round(n).toLocaleString("en-US");
const hourName = (h: number) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;

/** Point at `radius` from the centre, `turn` of the way clockwise from 12 o'clock. */
const at = (turn: number, radius: number): [number, number] => [
  CX + radius * Math.sin(turn * 2 * Math.PI),
  CY - radius * Math.cos(turn * 2 * Math.PI),
];

function header(ctx: Ctx, title: string, subtitle: string) {
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = INK;
  font(ctx, 700, 34);
  ctx.fillText(title, 32, 58);
  ctx.fillStyle = MUTE;
  font(ctx, 400, 20);
  ctx.fillText(subtitle, 32, 92);
}

function path(ctx: Ctx, points: [number, number][]) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
}

interface Radar {
  title: string;
  subtitle: string;
  spokes: string[];
  now: number[];
  nowLabel: string;
  before: number[] | null;
  beforeLabel: string;
}

/** `progress` counts spokes drawn, so 2.5 is halfway from the third to the fourth. */
function drawRadar(ctx: Ctx, c: Radar, progress: number) {
  const n = c.spokes.length;
  const max = Math.max(1, ...c.now, ...(c.before ?? []));
  const point = (v: number, i: number) => at(i / n, (v / max) * R);
  header(ctx, c.title, c.subtitle);

  ctx.strokeStyle = GRID;
  ctx.lineWidth = 1.5;
  for (let ring = 1; ring <= 4; ring++) {
    path(ctx, c.spokes.map((_, i) => at(i / n, (R * ring) / 4)));
    ctx.closePath();
    ctx.stroke();
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = MUTE;
  font(ctx, 500, 18);
  c.spokes.forEach((label, i) => {
    path(ctx, [[CX, CY], at(i / n, R)]);
    ctx.stroke();
    ctx.fillText(label, ...at(i / n, R + 30));
  });

  // Draw up to the current progress. A finished year or week closes the loop.
  const last = Math.min(Math.floor(progress), c.now.length - 1);
  const points = c.now.slice(0, last + 1).map(point);
  const part = progress - last;
  if (part > 0 && last + 1 < c.now.length) {
    const from = point(c.now[last], last);
    const to = point(c.now[last + 1], last + 1);
    points.push([from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part]);
  }
  const closed = c.now.length === n && progress >= n - 1;

  path(ctx, closed ? points : [[CX, CY], ...points]);
  ctx.fillStyle = TINT;
  ctx.fill();

  if (c.before) {
    ctx.strokeStyle = MUTE;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    path(ctx, c.before.map(point));
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.strokeStyle = BLUE;
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  path(ctx, points);
  if (closed) ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = BLUE;
  for (let i = 0; i <= last; i++) {
    ctx.beginPath();
    ctx.arc(...point(c.now[i], i), 5, 0, 2 * Math.PI);
    ctx.fill();
  }

  const peak = c.now.indexOf(Math.max(...c.now));
  ctx.textAlign = "left";
  ctx.fillStyle = BLUE;
  ctx.fillRect(32, 116, 24, 4);
  ctx.fillStyle = INK;
  font(ctx, 500, 18);
  ctx.fillText(c.nowLabel, 64, 119);
  if (c.before) {
    ctx.fillStyle = MUTE;
    ctx.fillRect(32, 144, 9, 3);
    ctx.fillRect(47, 144, 9, 3);
    ctx.fillStyle = INK;
    ctx.fillText(c.beforeLabel, 64, 146);
  }
  if (progress >= peak && c.now[peak] > 0) {
    ctx.textAlign = "center";
    font(ctx, 700, 22);
    ctx.fillText(`Peak: ${c.spokes[peak]}, ${whole(c.now[peak])} hrs`, CX, 695);
  }
}

function drawClock(ctx: Ctx, year: number, starts: number[], shown: number, grow: number) {
  const max = Math.max(1, ...starts);
  const peak = starts.indexOf(Math.max(...starts));
  const inner = 80;
  header(ctx, "When the Landsharks train", `Activity start times, ${year}`);

  starts.forEach((count, h) => {
    if (h >= shown || count === 0) return;
    const radius = inner + ((R - inner) * count * (h === shown - 1 ? grow : 1)) / max;
    const angle = (h / 24) * 2 * Math.PI - Math.PI / 2;
    const half = Math.PI / 24 - 0.012;
    ctx.beginPath();
    ctx.arc(CX, CY, radius, angle - half, angle + half);
    ctx.arc(CX, CY, inner, angle + half, angle - half, true);
    ctx.closePath();
    ctx.fillStyle = BLUE;
    ctx.fill();
  });

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = MUTE;
  font(ctx, 500, 18);
  for (let h = 0; h < 24; h += 3) ctx.fillText(hourName(h), ...at(h / 24, R + 34));

  if (shown === 24 && grow === 1) {
    ctx.fillStyle = INK;
    font(ctx, 700, 34);
    ctx.fillText(hourName(peak), CX, CY - 10);
    ctx.fillStyle = MUTE;
    font(ctx, 400, 15);
    ctx.fillText("most popular", CX, CY + 22);
  }
}

/** Builds one animated GIF. Throws if there is nothing to draw for that chart. */
export function renderClubChartGif(canvas: HTMLCanvasElement, data: ClubChartData, kind: ChartKind) {
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("This browser can't draw the chart.");

  const palette = buildPalette();
  const cache = new Map<number, number>();
  const frames: GifFrame[] = [];
  const snap = (delayMs: number) =>
    frames.push({ pixels: toIndexes(ctx.getImageData(0, 0, SIZE, SIZE).data, palette, cache), delayMs });

  if (kind === "clock") {
    for (let shown = 1; shown <= 24; shown++) {
      for (const grow of [0.5, 1]) {
        drawClock(ctx, data.year, data.startHours, shown, grow);
        snap(shown === 24 && grow === 1 ? 4000 : 60);
      }
    }
  } else {
    if (kind === "week" && !data.week) throw new Error("No week to show.");
    const chart: Radar =
      kind === "week"
        ? {
            title: "Landsharks weekly report",
            subtitle: `${data.week!.label}  •  ${whole(data.week!.hours.reduce((a, b) => a + b, 0))} hours`,
            spokes: DAYS,
            now: data.week!.hours,
            nowLabel: "That week",
            before: data.week!.previous,
            beforeLabel: "Week before",
          }
        : {
            title: `Landsharks ${data.year}`,
            subtitle: `Training hours by month  •  ${whole(data.months.reduce((a, b) => a + b, 0))} total`,
            spokes: MONTHS,
            now: data.months,
            nowLabel: String(data.year),
            before: data.lastYearMonths,
            beforeLabel: String(data.year - 1),
          };
    const end = chart.now.length === chart.spokes.length ? chart.now.length : chart.now.length - 1;
    for (let step = 0; step <= end * 3; step++) {
      drawRadar(ctx, chart, step / 3);
      snap(step === end * 3 ? 4000 : step % 3 === 0 ? 200 : 60);
    }
  }
  return encodeGif(SIZE, SIZE, palette, frames);
}
