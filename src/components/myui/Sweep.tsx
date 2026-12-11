"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { prepared, sweeping } from "@/lib/sweep";

// Moving between pages: one hairline sweeps down the frame, with the new page drawn in above it and the old one
// still below. The old page is a copy of its frame laid exactly over the new one and cut away from the top as the
// line passes. Nothing in it stops: Home's grain and Contact's mark are moved into the copy still moving, and the
// videos carry on playing. Only for the site's own pages, followed from a link; back and forward, or reduced
// motion, just change page
const PAGES = ["/", "/Skills", "/Projects", "/Experience", "/Education", "/Resume", "/Contact"];
const SWEEP = { duration: 680, easing: "cubic-bezier(0.65, 0, 0.35, 1)", fill: "forwards" } as const;

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

// Resolves once the new page's content is in place
function arrived(to: string, old: Element | null) {
  return new Promise<Element | null>((done) => {
    const t0 = performance.now();
    const look = () => {
      const main = document.querySelector("[data-frame]:not([data-leaving]) main");
      if (location.pathname === to && main && main !== old) done(main);
      else if (performance.now() - t0 > 3000) done(null);
      else setTimeout(look, 16);
    };
    look();
  });
}

// Then waits for the pictures it shows to be loaded and ready to draw (for 400ms at most), so they don't appear
// as the line passes, and drawing them for the first time doesn't hold up the sweep. And for anything still being
// got ready to show (Home's grain, for a second or so at most)
async function pictures(main: Element | null) {
  if (!main) return;
  const shown = [...main.querySelectorAll("img")].filter((img) => {
    const r = img.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
  });
  await Promise.all([
    Promise.race([Promise.all(shown.map((img) => img.decode().catch(() => {}))), wait(400)]),
    prepared(main, 1200),
  ]);
}


// And gives the page a moment to finish building itself (a few frames in a row arriving on time), so the sweep
// doesn't stutter
function settled(max = 250) {
  return new Promise<void>((done) => {
    const t0 = performance.now();
    let last = t0;
    let calm = 0;
    const frame = (now: number) => {
      calm = now - last < 40 ? calm + 1 : 0;
      last = now;
      if (calm >= 3 || now - t0 > max) done();
      else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}

// A copy's CSS animations start again from the beginning, so a page's parts would come in all over again on the way
// out (Education's lines drawing, an open card's parts rising in). Each is set to where its twin on the page is, or
// to its end if the page's has finished and gone
function still(frame: HTMLElement, copy: HTMLElement, from: NodeListOf<HTMLElement>, to: NodeListOf<HTMLElement>) {
  const page = new Map<Element, Element>([[copy, frame]]);
  to.forEach((twin, i) => page.set(twin, from[i]));
  for (const a of copy.getAnimations({ subtree: true })) {
    if (!(a instanceof CSSAnimation) || a.timeline !== document.timeline) continue;
    const effect = a.effect as KeyframeEffect | null;
    const el = effect?.target && page.get(effect.target);
    if (!effect || !el) continue;
    const theirs = el
      .getAnimations()
      .find(
        (b): b is CSSAnimation =>
          b instanceof CSSAnimation &&
          b.animationName === a.animationName &&
          (b.effect as KeyframeEffect | null)?.pseudoElement === effect.pseudoElement,
      );
    try {
      if (theirs && theirs.currentTime !== null) {
        a.currentTime = theirs.currentTime;
        if (theirs.playState === "paused") a.pause();
      } else a.finish();
    } catch {
      // One that never ends and has no twin left carries on as it is
    }
  }
}

// A copy of the page's frame, exactly where it is now and showing what it shows: the same scroll, what's typed, the
// same moment of its videos and animations. Its canvases are the page's own, moved across still drawing
async function copyOf(frame: HTMLElement) {
  const r = frame.getBoundingClientRect();
  const copy = frame.cloneNode(true) as HTMLElement;
  copy.dataset.leaving = "";
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  Object.assign(copy.style, {
    position: "fixed",
    left: `${r.left}px`,
    top: `${r.top}px`,
    width: `${r.width}px`,
    height: `${r.height}px`,
    margin: "0",
    zIndex: "40",
    // All but solid: behind a solid cover the browser leaves the new page undrawn until the line uncovers it, and
    // drawing it then (its logos, the first time) would stall the sweep. Nothing of it shows through
    background: "color-mix(in srgb, var(--paper) 99.9%, transparent)",
    visibility: "hidden",
  });
  document.body.append(copy);

  const from = frame.querySelectorAll<HTMLElement>("*");
  const to = copy.querySelectorAll<HTMLElement>("*");
  const ready: Promise<unknown>[] = [];
  const canvases: [HTMLCanvasElement, HTMLCanvasElement][] = [];
  from.forEach((el, i) => {
    const twin = to[i];
    if (el.scrollTop || el.scrollLeft) {
      twin.scrollTop = el.scrollTop;
      twin.scrollLeft = el.scrollLeft;
    }
    if (el instanceof HTMLCanvasElement && twin instanceof HTMLCanvasElement) canvases.push([el, twin]);
    else if (el instanceof HTMLInputElement && twin instanceof HTMLInputElement) twin.value = el.value;
    else if (el instanceof HTMLImageElement && twin instanceof HTMLImageElement && el.complete && el.naturalWidth) {
      twin.loading = "eager";
      ready.push(twin.decode().catch(() => {}));
    } else if (el instanceof HTMLVideoElement && twin instanceof HTMLVideoElement && el.readyState >= 2) {
      twin.muted = true;
      twin.currentTime = el.currentTime;
      if (!el.paused) twin.play().catch(() => {});
      ready.push(new Promise((done) => twin.addEventListener("seeked", done, { once: true })));
    }
  });
  for (const el of copy.querySelectorAll("[id]")) el.removeAttribute("id");
  still(frame, copy, from, to);
  // Shown once its pictures are ready, so it looks no different from the page under it
  await Promise.race([Promise.all(ready), wait(150)]);
  copy.style.visibility = "";
  // Each canvas swaps places with its blank twin
  for (const [running, blank] of canvases) {
    const spot = document.createComment("");
    blank.replaceWith(spot);
    running.replaceWith(blank);
    spot.replaceWith(running);
  }
  return copy;
}

export default function Sweep() {
  const router = useRouter();

  useEffect(() => {
    let moving = false;

    const go = async (href: string, to: string, frame: HTMLElement, bar: HTMLElement) => {
      const f = frame.getBoundingClientRect();
      const top = Math.max(bar.getBoundingClientRect().bottom, 0);
      const bottom = Math.min(f.bottom - 1, innerHeight);
      const old = frame.querySelector("main");
      const parts: Element[] = [];
      let done = () => {};
      sweeping(new Promise<void>((end) => (done = end)));
      let pushed = false;
      try {
        const copy = await copyOf(frame);
        parts.push(copy);
        // The new page's bar shows as soon as it's there: the copy starts below it
        copy.style.clipPath = `inset(${top - f.top}px 0 0 0)`;
        pushed = true;
        router.push(href);
        await pictures(await arrived(to, old));
        await settled();

        const line = document.createElement("div");
        line.setAttribute("aria-hidden", "true");
        Object.assign(line.style, {
          position: "fixed",
          left: `${f.left + 1}px`,
          top: "0",
          width: `${f.width - 2}px`,
          height: "1px",
          background: "var(--ink)",
          zIndex: "41",
          pointerEvents: "none",
          transform: `translateY(${top}px)`,
        });
        document.body.append(line);
        parts.push(line);
        await Promise.all([
          copy.animate(
            [{ clipPath: `inset(${top - f.top}px 0 0 0)` }, { clipPath: `inset(${bottom - f.top}px 0 0 0)` }],
            SWEEP,
          ).finished,
          line.animate([{ transform: `translateY(${top}px)` }, { transform: `translateY(${bottom - 1}px)` }], SWEEP)
            .finished,
        ]);
      } catch {
        // Whatever went wrong, the page still changes
        if (!pushed) router.push(href);
      } finally {
        for (const p of parts) p.remove();
        done();
      }
    };

    // Sweeps to a page. A page clicked while the line's still moving is next, once it's passed
    let next: URL | null = null;
    const start = async (url: URL) => {
      const href = url.pathname + url.search + url.hash;
      const frame = document.querySelector<HTMLElement>("[data-frame]:not([data-leaving])");
      const bar = frame?.querySelector<HTMLElement>("[data-bar]");
      moving = true;
      if (frame && bar) await go(href, url.pathname, frame, bar);
      else router.push(href);
      moving = false;
      const then = next;
      next = null;
      if (then && then.pathname !== location.pathname) start(then);
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== "_self")) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || !PAGES.includes(url.pathname)) return;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const here = url.pathname === location.pathname;
      if (moving) {
        // The last page clicked is the one it goes on to; the page it's moving to means stay
        e.preventDefault();
        next = here ? null : url;
        return;
      }
      if (here) return;
      e.preventDefault();
      start(url);
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return null;
}
