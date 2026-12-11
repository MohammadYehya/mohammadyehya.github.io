// While the page sweep runs (Sweep.tsx), the page you're leaving stays on screen as a copy until the line has
// passed, and what moves on it (Home's grain, Contact's mark) is moved into that copy, still going. Its own page
// has gone by then, so stopping it waits for the sweep to end
const running = new Set<Promise<unknown>>();

export function sweeping(until: Promise<unknown>) {
  running.add(until);
  until.finally(() => running.delete(until));
}

// Whether a sweep is under way, and when it's over
export const inSweep = () => running.size > 0;
export const swept = () => Promise.allSettled([...running]).then(() => {});

export function afterSweep(stop: () => void) {
  return () => {
    if (running.size) Promise.allSettled([...running]).then(stop);
    else stop();
  };
}

// Waits (for `most` ms at most) for anything on the page still being got ready to show, marked data-preparing, like
// Home's grain
export async function prepared(main: Element, most: number) {
  const t0 = performance.now();
  while (main.querySelector("[data-preparing]") && performance.now() - t0 < most)
    await new Promise((done) => setTimeout(done, 16));
}
