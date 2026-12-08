"use client";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { align, Box, lower, measure, play, slidePage, stop } from "./flip";
import { neighbours } from "./skillLinks";

// The cards either side of an open one, and which of its buttons to focus
export type Steps = {
  previous: string;
  next: string;
  focus: "close" | "previous" | "next";
};
type Focus = Steps["focus"];

const scroller = () =>
  document.querySelector<HTMLElement>("[data-radix-scroll-area-viewport]");

// One card open at a time on a page of tiles. Opening, closing or stepping
// slides every tile from where it was to where it ends up. Tiles mark
// themselves with data-flip (see flip.ts). `names` are the tiles shown, in
// order, for the arrows to step through. `paused` lets the page have the
// keyboard, while a menu is open say.
export function useCardFlip(names: string[], paused = false) {
  const [open, setOpen] = useState<string | null>(null);
  // Which button the open card focuses: its close button, or the arrow that
  // stepped to it
  const [via, setVia] = useState<Focus>("close");
  const faces = useRef(new Map<string, HTMLButtonElement>());
  const returnTo = useRef<string | null>(null);
  const before = useRef<Map<string, Box> | null>(null);
  // How far down the page was scrolled just before the change
  const scrolled = useRef<number | null>(null);

  const around = open ? neighbours(names, open) : null;
  const previous = around?.previous;
  const following = around?.next;
  const steps = useMemo(
    () =>
      previous && following
        ? { previous, next: following, focus: via }
        : undefined,
    [previous, following, via],
  );

  // Handlers read the latest values from here so they never change, which
  // lets the tiles skip re-rendering when another card opens
  const latest = useRef({ open, steps });
  useLayoutEffect(() => {
    latest.current = { open, steps };
  });

  const show = useCallback((name: string | null, focus: Focus = "close") => {
    before.current = measure(
      document.querySelectorAll<HTMLElement>("[data-flip]"),
    );
    scrolled.current = scroller()?.scrollTop ?? null;
    setOpen(name);
    setVia(focus);
  }, []);

  const step = useCallback(
    (direction: "previous" | "next") => {
      const target = latest.current.steps?.[direction];
      if (target) show(target, direction);
    },
    [show],
  );

  const close = useCallback(() => {
    returnTo.current = latest.current.open;
    show(null);
  }, [show]);

  const registerFace = useCallback(
    (name: string, element: HTMLButtonElement | null) => {
      if (element) faces.current.set(name, element);
      else faces.current.delete(name);
    },
    [],
  );

  // A search or filter that hides the open card closes it
  const shown = names.join("\n");
  useEffect(() => {
    if (open && !shown.split("\n").includes(open)) setOpen(null);
  }, [open, shown]);

  // Runs after the change is on the page but before it's painted
  useLayoutEffect(() => {
    const from = before.current;
    before.current = null;
    const was = scrolled.current;
    scrolled.current = null;
    const viewport = scroller();
    if (!viewport) return;
    const elements = [...document.querySelectorAll<HTMLElement>("[data-flip]")];
    stop();
    // The page can now be too short for where it was scrolled to, after
    // closing a card near the bottom say. The browser cuts the scroll back,
    // but only for good once the shrinking card stops holding the page open,
    // so everything jumped near the end. The cut is made now instead, and
    // the page slides down into it with the tiles (see slidePage)
    const bottom = viewport.scrollHeight - viewport.clientHeight;
    const cut = was !== null && was > bottom + 0.5 ? was - bottom : 0;
    if (cut) viewport.scrollTop = bottom;
    const after = measure(elements);
    const view = viewport.getBoundingClientRect();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // How far to scroll: an opened card sits in the middle of the screen
    // when it fits (top on phones), and a closed tile is kept on screen
    let shift = 0;
    const name = open ?? returnTo.current;
    const box = name ? after.get(name) : undefined;
    if (box) {
      const top = box.top - view.top;
      if (open) {
        const centre =
          window.matchMedia("(min-width: 768px)").matches &&
          box.height + 24 <= view.height;
        shift = centre ? top - (view.height - box.height) / 2 : top - 12;
      } else if (top < 0 || top + box.height > view.height) {
        shift = top - 12;
      }
    }
    // Never past either end of the page as it'll be
    shift = Math.min(
      Math.max(shift, -viewport.scrollTop),
      bottom - viewport.scrollTop,
    );

    // Further than a screen away, cut straight there rather than scrolling
    // past everything in between, and line the old layout up with the new
    // one around the card so only what changed near it moves
    const far = Math.abs(shift) > view.height;
    // Scrolls before the animations are set up, while the layout just
    // measured is still fresh
    if (Math.abs(shift) > 1)
      viewport.scrollBy({
        top: shift,
        behavior: still || far ? "auto" : "smooth",
      });
    if (from && !still) {
      // Measured before the cut, so moved down with it. The page sliding
      // from where it was makes up the difference
      const old = cut ? lower(from, cut) : from;
      const start =
        far && name
          ? align(
              elements.map((element) => element.dataset.flip!),
              old,
              after,
              name,
            )
          : old;
      const content = viewport.firstElementChild;
      if (cut && content instanceof HTMLElement) slidePage(content, cut);
      // Animate what's on screen now or will be once the scroll lands
      const onScreen = (b: Box, offset: number) =>
        b.top + b.height > view.top + offset - 100 &&
        b.top < view.bottom + offset + 100;
      play(
        elements,
        start,
        after,
        (b) => (!far && onScreen(b, 0)) || onScreen(b, shift),
      );
    }

    // Focus moves back on the next frame, once the browser has drawn the
    // change, so it doesn't hold up the first frame of the animation
    if (!open && returnTo.current) {
      const face = faces.current.get(returnTo.current);
      returnTo.current = null;
      const id = requestAnimationFrame(() =>
        face?.focus({ preventScroll: true }),
      );
      return () => cancelAnimationFrame(id);
    }
  }, [open]);

  useEffect(() => {
    if (!open || paused) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") return close();
      // Left and right step to the card either side, unless they're moving
      // the caret in a text box or the browser is using them
      const arrow = event.key === "ArrowLeft" || event.key === "ArrowRight";
      const target = event.target as HTMLElement | null;
      const typing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);
      const modified =
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
      if (!arrow || typing || modified || event.repeat) return;
      event.preventDefault();
      step(event.key === "ArrowLeft" ? "previous" : "next");
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, paused, close, step]);

  return { open, steps, show, step, close, registerFace };
}
