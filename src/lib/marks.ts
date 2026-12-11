// Contact's mark: ground made from the letters of my name, seen from above, lit from the top left and drawn in the
// same grain as Home (one dot of ink per pixel, shown with the chance the shading gives that spot). Each letter raises
// a hill; where it stands comes from the letter itself, scattered so that letters next to each other in the alphabet
// land apart, and nudged a little by its place in my name so repeated letters don't sit exactly on top of each other.
// The hills rise one letter at a time, then keep slowly swelling and shifting, so the light moves over them. It rests
// while it's off screen, and stays still for anyone who asks for less motion. Kept free of imports so it can be
// tested with `node --test`.

type Pt = [number, number];

const SPAN = 1.12; // the drawing fits a square from -1 to 1, with this much room round it

// The same random numbers on every visit, so the grain always falls the same way
const seeded = (text: string) => {
  let a = 0x811c9dc5;
  for (const ch of text) a = Math.imul(a ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const smooth = (p: number) =>
  p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

const WIDE = 0.15; // how wide a hill is
// Where each letter's hill stands, centred, and scaled down if needed so the ground's edge stays inside the square.
// Each hill breathes and wanders at its own pace, set by its place in my name
export function ground(name: string) {
  // The letters of my name as numbers, a = 1 to z = 26
  const letters = [...name.toLowerCase()]
    .filter((ch) => ch >= "a" && ch <= "z")
    .map((ch) => ch.charCodeAt(0) - 96);
  const raw = letters.map((c, i): Pt => [
    (((c * 5) % 26) / 25) * 1.68 - 0.84 + 0.1 * Math.cos(i * 2.4),
    (((c * 11) % 26) / 25) * 1.68 - 0.84 + 0.1 * Math.sin(i * 2.4),
  ]);
  const xs = raw.map((p) => p[0]),
    ys = raw.map((p) => p[1]);
  const mx = (Math.min(...xs) + Math.max(...xs)) / 2,
    my = (Math.min(...ys) + Math.max(...ys)) / 2;
  const reach = Math.max(Math.max(...xs) - mx, Math.max(...ys) - my, 0.01);
  const s = Math.min(1, (0.94 - 2.2 * WIDE) / reach);
  return {
    hills: raw.map(([x, y]): Pt => [(x - mx) * s, (y - my) * s]),
    pace: raw.map((_, i) => ({
      beat: 7 + ((i * 3) % 5) * 1.3,
      at: i * 2.39996,
    })),
  };
}

// The light, from the top left; the slopes facing away from it take the most grain
const LIGHT = (() => {
  const l = [-0.55, -0.6, 0.58];
  const n = Math.hypot(...l);
  return l.map((v) => v / n);
})();
// Like Home, even the darkest part keeps some paper showing through, so it reads as grain rather than ink
const DENSEST = 0.72;
const BUILD = 2.8; // seconds for the hills to rise, one letter after another
const SWELL = 0.22, // how much a hill grows and shrinks as it breathes
  DRIFT = 0.035; // how far it wanders from its spot

// How far a hill has risen while the mark builds: one after another, each taking a little under a third of the time
const risen = (p: number, i: number, count: number) =>
  smooth(clamp((p - (0.7 * i) / Math.max(1, count - 1)) / 0.3));

// The page's ink as the bytes of one pixel, read the same way Home reads it
const inkOf = (el: Element) => {
  const probe = document.createElement("canvas").getContext("2d");
  if (!probe) return [11, 11, 11];
  probe.fillStyle = "#0b0b0b";
  probe.fillStyle = getComputedStyle(el).color;
  probe.fillRect(0, 0, 1, 1);
  return Array.from(probe.getImageData(0, 0, 1, 1).data.slice(0, 3));
};

// Draws the mark of a name into an empty <canvas>, at whatever size it has on the page; returns how to stop it
export function drawMark(
  cv: HTMLCanvasElement,
  { name, still = false }: { name: string; still?: boolean },
) {
  const g = cv.getContext("2d");
  if (!g) return () => {};
  const { hills, pace } = ground(name);
  const [r, gr, b] = inkOf(cv);
  const ink = (0xff000000 | (b << 16) | (gr << 8) | r) >>> 0;

  let size = 0,
    xs = new Float32Array(0),
    height = new Float32Array(0),
    slopeX = new Float32Array(0),
    slopeY = new Float32Array(0),
    chance = new Float32Array(0),
    image: ImageData | null = null,
    time = still ? BUILD : 0; // seconds of the mark being on screen

  const fit = () => {
    const next = Math.max(8, Math.round(cv.clientWidth) || 240);
    if (next === size) return false;
    size = cv.width = cv.height = next;
    xs = Float32Array.from(
      { length: size },
      (_, i) => ((i + 0.5) / size) * SPAN * 2 - SPAN,
    );
    height = new Float32Array(size * size);
    slopeX = new Float32Array(size * size);
    slopeY = new Float32Array(size * size);
    chance = Float32Array.from({ length: size * size }, seeded(name));
    image = g.createImageData(size, size);
    return true;
  };

  const paint = () => {
    if (!image) return;
    height.fill(0);
    slopeX.fill(0);
    slopeY.fill(0);
    const p = Math.min(1, time / BUILD),
      moving = still ? 0 : 1,
      unit = (SPAN * 2) / size,
      w2 = WIDE * WIDE,
      reach = 3.2 * WIDE;
    hills.forEach(([x, y], n) => {
      const up = risen(p, n, hills.length);
      if (!up) return;
      const { beat, at } = pace[n],
        turn = (Math.PI * 2 * time) / beat;
      const tall = up * (1 + moving * SWELL * Math.sin(turn + at)),
        hx = x + moving * DRIFT * Math.sin(turn / 1.3 + at),
        hy = y + moving * DRIFT * Math.cos(turn / 1.7 + at * 0.7);
      // Only the pixels the hill actually reaches
      const i0 = Math.max(0, Math.floor((hx - reach + SPAN) / unit)),
        i1 = Math.min(size - 1, Math.ceil((hx + reach + SPAN) / unit)),
        j0 = Math.max(0, Math.floor((hy - reach + SPAN) / unit)),
        j1 = Math.min(size - 1, Math.ceil((hy + reach + SPAN) / unit));
      for (let j = j0; j <= j1; j++) {
        const dy = xs[j] - hy;
        for (let i = i0; i <= i1; i++) {
          const dx = xs[i] - hx,
            v = tall * Math.exp(-(dx * dx + dy * dy) / (2 * w2)),
            at = j * size + i;
          height[at] += v;
          slopeX[at] -= (v * dx) / w2;
          slopeY[at] -= (v * dy) / w2;
        }
      }
    });
    const px = new Uint32Array(image.data.buffer);
    for (let at = 0; at < px.length; at++) {
      const h = height[at];
      let dark = 0;
      if (h >= 0.1) {
        const nx = -slopeX[at] * 0.25,
          ny = -slopeY[at] * 0.25,
          lit = Math.max(
            0,
            (nx * LIGHT[0] + ny * LIGHT[1] + LIGHT[2]) / Math.hypot(nx, ny, 1),
          );
        dark =
          (0.04 + (DENSEST - 0.04) * Math.pow(1 - lit, 1.4)) *
          clamp((h - 0.1) / 0.3);
      }
      px[at] = chance[at] < dark ? ink : 0;
    }
    g.putImageData(image, 0, 0);
  };

  fit();
  paint();
  // Redrawn at its new size if the page changes it, wherever it had got to
  const sized = new ResizeObserver(() => fit() && paint());
  sized.observe(cv);
  if (still)
    return () => {
      sized.disconnect();
      g.clearRect(0, 0, cv.width, cv.height);
    };

  // Moves only while it's on screen; the clock counts just that time, so it picks up where it left off. Once the
  // hills have risen it's redrawn every other frame, which is plenty for how slowly they move.
  let raf = 0,
    last = 0,
    odd = false;
  const step = (ms: number) => {
    time += Math.min(0.05, (ms - (last || ms)) / 1000);
    last = ms;
    odd = !odd;
    if (time < BUILD || odd) paint();
    raf = requestAnimationFrame(step);
  };
  const seen = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(raf);
    last = 0;
    if (entry.isIntersecting) raf = requestAnimationFrame(step);
  });
  seen.observe(cv);
  return () => {
    cancelAnimationFrame(raf);
    seen.disconnect();
    sized.disconnect();
    g.clearRect(0, 0, cv.width, cv.height);
  };
}
