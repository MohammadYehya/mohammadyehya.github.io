// Layout for the picture in a skill card: the steps I've reached with a skill
// in the middle, and its parts around them. Everything is in the units of a
// 400 by 225 box, which the card scales to fit its column

export const W = 400;
export const H = 225;
export const CX = W / 2;
export const CY = H / 2;
// The parts keep 6 clear of a circle this big in the middle, where the steps go
export const MIDDLE = 52.5;
export const PILL_H = 22;
// Space kept between a pill and the edge of the box
export const EDGE = 6;
// Pill text is 12px at full size. Widths are a generous guess from the
// number of letters, so the real text always fits inside its guess
const CHAR = 6.6;
const PAD = 20;

export const STEPS = [
  "Tried it",
  "Built something with it",
  "Shipped it",
  "Use it daily",
] as const;

// The same steps, short enough to fit under their symbols in the middle
export const SHORT_STEPS = [
  "Tried it",
  "Built with it",
  "Shipped it",
  "Use it daily",
] as const;

// The steps in the middle: one symbol each in a row, the latest one's name
// under them. Its name is 10.5px at full size, guessed generously like the pills
export const TRAIL_H = 44;
export const TRAIL_ICON = 15;
export const TRAIL_GAP = 7;
const TRAIL_PAD = 11;
const TRAIL_CHAR = 6;

export function trailWidth(level: number): number {
  const row = level * TRAIL_ICON + (level - 1) * TRAIL_GAP;
  const name = Math.ceil(SHORT_STEPS[level - 1].length * TRAIL_CHAR);
  return Math.max(row, name) + 2 * TRAIL_PAD;
}

export type Pill = {
  label: string;
  x: number;
  y: number;
  width: number;
};

export function pillWidth(label: string): number {
  return Math.max(PILL_H, Math.ceil(label.length * CHAR + PAD));
}

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

function around(
  labels: string[],
  turn: number,
  rx: number,
  ry: number,
): Pill[] {
  return labels.map((label, i) => {
    const a = -Math.PI / 2 + turn + (i * 2 * Math.PI) / labels.length;
    const width = pillWidth(label);
    const x = clamp(
      CX + rx * Math.cos(a),
      EDGE + width / 2,
      W - EDGE - width / 2,
    );
    const y = clamp(
      CY + ry * Math.sin(a),
      EDGE + PILL_H / 2,
      H - EDGE - PILL_H / 2,
    );
    return { label, x, y, width };
  });
}

// How crowded a layout is: the tightest gap between two pills, or between a
// pill and the middle, less the room each one needs. Above 0 means it all fits
function slack(pills: Pill[]): number {
  let worst = Infinity;
  const edges = pills.map((p) => ({
    l: p.x - p.width / 2,
    r: p.x + p.width / 2,
    t: p.y - PILL_H / 2,
    b: p.y + PILL_H / 2,
  }));
  edges.forEach((a, i) => {
    const nx = clamp(CX, a.l, a.r);
    const ny = clamp(CY, a.t, a.b);
    worst = Math.min(worst, Math.hypot(nx - CX, ny - CY) - MIDDLE - 6);
    for (const b of edges.slice(i + 1)) {
      const apart = Math.max(b.l - a.r, a.l - b.r, b.t - a.b, a.t - b.b);
      worst = Math.min(worst, apart - 4);
    }
  });
  return worst;
}

// Spreads the parts evenly round an oval, then tries turning the oval a little
// and making it wider or taller, and keeps whichever leaves the most room
function bestAround(labels: string[]): [Pill[], number] {
  const step = (2 * Math.PI) / Math.max(labels.length, 1);
  let best = around(labels, 0, 142, 88);
  let room = slack(best);
  for (const k of [0, 1, 2, 3, -1, -2, -3])
    for (const rx of [142, 132, 152, 162])
      for (const ry of [88, 82, 92]) {
        const pills = around(labels, (k * step) / 8, rx, ry);
        const r = slack(pills);
        if (r > room) {
          best = pills;
          room = r;
        }
      }
  return [best, room];
}

// The same parts, longest first into the spots nearest the top and bottom,
// where a wide pill can use the whole width of the box
function longestToEnds(labels: string[]): string[] {
  const n = labels.length;
  const height = (i: number) =>
    Math.abs(Math.sin((i * 2 * Math.PI) / n - Math.PI / 2));
  const spots = labels
    .map((_, i) => i)
    .sort((a, b) => height(b) - height(a) || a - b);
  const longest = [...labels].sort((a, b) => b.length - a.length);
  const out: string[] = [];
  spots.forEach((spot, i) => (out[spot] = longest[i]));
  return out;
}

// Keeps the parts in the order they're written when they fit that way
export function placeParts(labels: string[]): Pill[] {
  const [inOrder, room] = bestAround(labels);
  if (room >= 0) return inOrder;
  const [moved, movedRoom] = bestAround(longestToEnds(labels));
  return movedRoom > room ? moved : inOrder;
}

// The line under the picture, e.g. "Shipped it, in 1 job and 3 projects"
export function levelLine(
  level: number,
  projects: number,
  jobs: number,
): string {
  const step = STEPS[level - 1];
  const where: string[] = [];
  if (jobs) where.push(jobs === 1 ? "1 job" : `${jobs} jobs`);
  if (projects)
    where.push(projects === 1 ? "1 project" : `${projects} projects`);
  if (where.length) return `${step}, in ${where.join(" and ")}`;
  // Nothing to point at: only say so when I've just tried it
  return level === 1 ? `${step}, in no project or job yet` : step;
}
