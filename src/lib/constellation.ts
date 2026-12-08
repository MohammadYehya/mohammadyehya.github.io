// Lays out "Where it fits" as a small graph: each stage of a project is a
// bubble of logos, the bubbles zig-zag from left to right and arrows join
// them in order. Kept free of imports so it can be tested with `node --test`.

export const NODE = 34; // a logo's circle
export const BIG = 44; // the open skill's circle, a little bigger
export const LABEL = 20; // room for a stage's name above or below its bubble
const PAD = 9; // between the logos and the edge of their bubble
const APART = 22; // between neighbouring bubbles, with room for an arrow
const SAME_ROW = 14; // between bubbles on the same row
const MIN_STEP = 70; // sideways from one stage to the next
const MIN_DROP = 56; // between the two rows, so it always zig-zags
const MARGIN = 12; // round the whole graph

type Point = { x: number; y: number };

export type Layout = {
  width: number;
  height: number;
  stages: (Point & { r: number; above: boolean; items: Point[] })[];
  arrows: { start: Point; control: Point; end: Point }[];
};

// Logos huddled round a bubble's centre, `spread` apart
function pack(count: number, spread: number): Point[] {
  if (count <= 1) return [{ x: 0, y: 0 }];
  if (count === 2)
    return [
      { x: -spread / 2, y: 0 },
      { x: spread / 2, y: 0 },
    ];
  if (count === 3)
    return [
      { x: 0, y: -spread * 0.55 },
      { x: -spread / 2, y: spread * 0.35 },
      { x: spread / 2, y: spread * 0.35 },
    ];
  if (count === 4)
    return [-1, 1].flatMap((y) =>
      [-1, 1].map((x) => ({ x: (x * spread) / 2, y: (y * spread) / 2 })),
    );
  // A ring, with neighbours exactly `spread` apart
  const radius = spread / (2 * Math.sin(Math.PI / count));
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  });
}

export function constellation(
  stages: { count: number; big?: boolean }[],
): Layout {
  const bubbles = stages.map(({ count, big }) => {
    const size = big ? BIG : NODE;
    const items = pack(count, size + 6);
    const reach = Math.max(...items.map((p) => Math.hypot(p.x, p.y)));
    return { items, r: reach + size / 2 + PAD };
  });
  const n = bubbles.length;

  // Far enough sideways for bubbles on the same row to clear each other,
  // then far enough down for neighbours to clear each other too
  let step = MIN_STEP;
  for (let i = 0; i + 2 < n; i++)
    step = Math.max(step, (bubbles[i].r + bubbles[i + 2].r + SAME_ROW) / 2);
  let drop = MIN_DROP;
  for (let i = 0; i + 1 < n; i++) {
    const need = bubbles[i].r + bubbles[i + 1].r + APART;
    drop = Math.max(drop, Math.sqrt(Math.max(0, need * need - step * step)));
  }

  const radius = (row: number) =>
    Math.max(0, ...bubbles.filter((_, i) => i % 2 === row).map((b) => b.r));
  const top = LABEL + radius(0);
  const bottom = top + drop;
  const left = MARGIN + bubbles[0].r;

  const placed = bubbles.map((bubble, i) => {
    const x = left + i * step;
    const y = i % 2 === 0 ? top : bottom;
    return {
      x,
      y,
      r: bubble.r,
      above: i % 2 === 0,
      items: bubble.items.map((p) => ({ x: x + p.x, y: y + p.y })),
    };
  });

  // From the edge of one bubble to just short of the next, bowed a little
  const arrows = placed.slice(1).map((to, i) => {
    const from = placed[i];
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy);
    const ux = dx / length;
    const uy = dy / length;
    const start = { x: from.x + ux * from.r, y: from.y + uy * from.r };
    const end = { x: to.x - ux * (to.r + 3), y: to.y - uy * (to.r + 3) };
    const control = {
      x: (start.x + end.x) / 2 + uy * 10,
      y: (start.y + end.y) / 2 - ux * 10,
    };
    return { start, control, end };
  });

  return {
    width: left + (n - 1) * step + bubbles[n - 1].r + MARGIN,
    height: n === 1 ? top + radius(0) + 4 : bottom + radius(1) + LABEL,
    stages: placed,
    arrows,
  };
}
