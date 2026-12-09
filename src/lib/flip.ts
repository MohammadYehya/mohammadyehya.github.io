// Slides elements from where they were to where they are now after the
// layout changes, using the browser's own animations. Everything animated
// is a transform, so the browser runs it without redrawing anything or
// waiting on the page's scripts. Kept free of imports so it can be tested
// with `node --test`.

export type Box = { left: number; top: number; width: number; height: number };

export function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (a: number, b: number, u: number) =>
    3 * (1 - u) * (1 - u) * u * a + 3 * (1 - u) * u * u * b + u * u * u;
  const slope = (a: number, b: number, u: number) =>
    3 * (1 - u) * (1 - u) * a + 6 * (1 - u) * u * (b - a) + 3 * u * u * (1 - b);
  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let u = t;
    for (let i = 0; i < 8; i++) {
      const error = at(x1, x2, u) - t;
      const d = slope(x1, x2, u);
      if (Math.abs(error) < 1e-6 || d === 0) break;
      u = Math.min(1, Math.max(0, u - error / d));
    }
    return at(y1, y2, u);
  };
}

export const EASE_CSS = "cubic-bezier(0.2, 0.8, 0.2, 1)";
export const ease = cubicBezier(0.2, 0.8, 0.2, 1);

const round = (value: number) => +value.toFixed(4);

// Keyframes for a box that changes size: the box itself, its content
// (scaled back so it doesn't look stretched), and the pieces its border is
// drawn with while it moves. Corners are scaled back like the content, so
// they keep their size. Edges run between the corners and are scaled back
// across their width, so they stay 1px thick.
export function flipFrames(
  from: Box,
  to: Box,
  options: { steps: number; radius: number; ease: (t: number) => number },
) {
  const r = options.radius;
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  const sx = from.width / to.width;
  const sy = from.height / to.height;
  const box: Keyframe[] = [];
  const content: Keyframe[] = [];
  const across: Keyframe[] = [];
  const down: Keyframe[] = [];
  for (let i = 0; i <= options.steps; i++) {
    const offset = i / options.steps;
    const p = options.ease(offset);
    const scaleX = sx + (1 - sx) * p;
    const scaleY = sy + (1 - sy) * p;
    const width = to.width * scaleX;
    const height = to.height * scaleY;
    box.push({
      offset,
      transform: `translate(${round(dx * (1 - p))}px, ${round(dy * (1 - p))}px) scale(${round(scaleX)}, ${round(scaleY)})`,
    });
    content.push({
      offset,
      transform: `scale(${round(1 / scaleX)}, ${round(1 / scaleY)})`,
    });
    across.push({
      offset,
      transform: `translate(${round(r / scaleX)}px, 0px) scale(${round(1 - (2 * r) / width)}, ${round(1 / scaleY)})`,
    });
    down.push({
      offset,
      transform: `translate(0px, ${round(r / scaleY)}px) scale(${round(1 / scaleX)}, ${round(1 - (2 * r) / height)})`,
    });
  }
  return { box, content, across, down };
}

const DURATION = 500;
const STEPS = 16;
const RADIUS = 12;

export function measure(elements: Iterable<HTMLElement>) {
  const boxes = new Map<string, Box>();
  for (const element of elements) {
    const key = element.dataset.flip;
    if (key) boxes.set(key, element.getBoundingClientRect());
  }
  return boxes;
}

// For a long jump that cuts straight to a card instead of scrolling: shifts
// the old layout so it lines up with the new one just before the card
// (`name`), so only what changed around the card moves. `keys` are the
// data-flip names in page order.
export function align(
  keys: string[],
  before: Map<string, Box>,
  after: Map<string, Box>,
  name: string,
) {
  let delta = 0;
  for (let i = keys.indexOf(name) - 1; i >= 0; i--) {
    const a = before.get(keys[i]);
    const b = after.get(keys[i]);
    if (
      a &&
      b &&
      Math.abs(a.width - b.width) <= 1 &&
      Math.abs(a.height - b.height) <= 1
    ) {
      delta = b.top - a.top;
      break;
    }
  }
  const lined = new Map<string, Box>();
  for (const [key, box] of before)
    lined.set(key, {
      left: box.left,
      top: box.top + delta,
      width: box.width,
      height: box.height,
    });
  return lined;
}

// Everything play() has started and not yet finished
const running = new Set<Animation>();
// The newest animation on each element that was given its own layer
const latest = new WeakMap<Element, Animation>();

function run(
  element: HTMLElement,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
  layer = false,
) {
  const animation = element.animate(keyframes, options);
  running.add(animation);
  if (layer) {
    // Lets the browser keep a moving element on its own layer only while
    // it moves
    element.style.willChange = "transform";
    latest.set(element, animation);
  }
  const done = () => {
    running.delete(animation);
    if (latest.get(element) === animation) {
      latest.delete(element);
      element.style.willChange = "";
    }
  };
  animation.finished?.then(done, done);
  return animation;
}

// Stops anything still running, so measure() gives the real new positions
export function stop() {
  for (const animation of running) animation.cancel();
  running.clear();
}

// The pieces each frame is drawn with right now
const kits = new WeakMap<HTMLElement, HTMLElement>();

// Hides a tile's real border (data-flip-frame) and draws it with four
// corners and four edges that only move and scale. The background
// (data-flip-fill) loses its rounding meanwhile: stretched, its corners
// would bulge into big curves inside the border.
function drawBorder(
  frame: HTMLElement,
  color: string,
  fill: HTMLElement | null,
  frames: ReturnType<typeof flipFrames>,
  timing: KeyframeAnimationOptions,
) {
  kits.get(frame)?.remove();
  const kit = document.createElement("div");
  kit.style.cssText = `position:absolute;inset:-1px;pointer-events:none;visibility:visible;color:${color}`;
  const size = `${RADIUS}px`;
  const pieces: [string, Keyframe[], string?][] = [];
  // Each corner shows one quarter of a whole round border. Drawn with just
  // two sides and one rounded corner, the first card to open waited a few
  // hundred ms while the GPU worked out how to draw that kind of border
  for (const v of ["top", "bottom"])
    for (const h of ["left", "right"])
      pieces.push([
        `${v}:0;${h}:0;width:${size};height:${size};overflow:hidden;transform-origin:${h} ${v}`,
        frames.content,
        `position:absolute;${v}:0;${h}:0;width:${RADIUS * 2}px;height:${RADIUS * 2}px;border:1px solid;border-radius:${size}`,
      ]);
  for (const v of ["top", "bottom"])
    pieces.push([
      `${v}:0;left:0;right:0;height:1px;background:currentColor;transform-origin:left ${v}`,
      frames.across,
    ]);
  for (const h of ["left", "right"])
    pieces.push([
      `${h}:0;top:0;bottom:0;width:1px;background:currentColor;transform-origin:${h} top`,
      frames.down,
    ]);
  const animations = pieces.map(([css, keyframes, inner]) => {
    const piece = document.createElement("div");
    piece.style.cssText = `position:absolute;${css}`;
    if (inner) {
      const ring = document.createElement("div");
      ring.style.cssText = inner;
      piece.append(ring);
    }
    kit.append(piece);
    return run(piece, keyframes, timing);
  });
  frame.append(kit);
  frame.style.visibility = "hidden";
  if (fill) fill.style.borderRadius = "0";
  kits.set(frame, kit);
  const done = () => {
    kit.remove();
    if (kits.get(frame) === kit) {
      kits.delete(frame);
      frame.style.visibility = "";
      if (fill) fill.style.borderRadius = "";
    }
  };
  animations[0].finished?.then(done, done);
}

// `before` is measure() from just before the change and `after` from just
// after it (once stop() has run). Only elements that `visible` accepts,
// before or after, are animated; the rest are off screen and just move.
export function play(
  elements: HTMLElement[],
  before: Map<string, Box>,
  after: Map<string, Box>,
  visible: (box: Box) => boolean,
) {
  // Everything is read first and written after, so the browser doesn't
  // have to work out the page's styles again halfway through
  const jobs = [];
  for (const element of elements) {
    const key = element.dataset.flip!;
    const from = before.get(key);
    const to = after.get(key);
    if (!from || !to || (!visible(from) && !visible(to))) continue;
    const resized =
      Math.abs(from.width - to.width) > 1 ||
      Math.abs(from.height - to.height) > 1;
    const moved =
      Math.abs(from.left - to.left) > 0.5 || Math.abs(from.top - to.top) > 0.5;
    if (!resized && !moved) continue;
    const frame = resized
      ? element.querySelector<HTMLElement>("[data-flip-frame]")
      : null;
    jobs.push({
      element,
      from,
      to,
      resized,
      frame,
      color: frame ? getComputedStyle(frame).borderTopColor : "",
    });
  }

  const timing = { duration: DURATION, id: "flip" };
  for (const { element, from, to, resized, frame, color } of jobs) {
    element.style.transformOrigin = "0 0";

    if (!resized) {
      run(
        element,
        [
          {
            transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)`,
          },
          { transform: "none" },
        ],
        { ...timing, easing: EASE_CSS },
        true,
      );
      continue;
    }

    // Nothing inside to keep from stretching, like the line on the
    // Experience page: stretched in one go on the curve everything that only
    // moves uses, so its ends keep up with them exactly. The steps below
    // follow the curve in straight bits and lag it a little
    const content = element.querySelector<HTMLElement>("[data-flip-content]");
    if (!frame && !content) {
      run(
        element,
        [
          {
            transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`,
          },
          { transform: "none" },
        ],
        { ...timing, easing: EASE_CSS },
        true,
      );
      continue;
    }

    const frames = flipFrames(from, to, { steps: STEPS, radius: RADIUS, ease });
    run(element, frames.box, timing, true);
    const fill = element.querySelector<HTMLElement>("[data-flip-fill]");
    if (frame) drawBorder(frame, color, fill, frames, timing);

    // A growing card's content stays hidden until the card is nearly open,
    // so only a shrinking tile's face needs scaling back. Scaling a whole
    // card back is what made the browser redraw it at several sizes.
    if (content && to.width * to.height < from.width * from.height) {
      content.style.transformOrigin = "0 0";
      run(content, frames.content, timing, true);
      run(content, [{ opacity: 0 }, { opacity: 1 }], {
        duration: 200,
        delay: 180,
        fill: "backwards",
        id: "flip",
      });
    }
  }
}

// A change that leaves the page too short for where it was scrolled to has
// the browser cut the scroll back, which drops everything `by` px down the
// screen at once. The page's content starts that much higher, where it was,
// and slides down with the tiles, timed just like them
export function slidePage(content: HTMLElement, by: number) {
  run(
    content,
    [{ transform: `translate(0px, ${-by}px)` }, { transform: "none" }],
    { duration: DURATION, id: "flip", easing: EASE_CSS },
    true,
  );
}

// The same boxes, `by` px further down
export function lower(boxes: Map<string, Box>, by: number) {
  const moved = new Map<string, Box>();
  for (const [key, box] of boxes)
    moved.set(key, {
      left: box.left,
      top: box.top + by,
      width: box.width,
      height: box.height,
    });
  return moved;
}
