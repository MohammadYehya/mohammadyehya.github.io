"use client";
import { ReactNode, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { Steps } from "@/lib/useCardFlip";

// What the skill and project tiles and cards share

export const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black";
export const label = "text-[13px] text-neutral-500 mb-2.5";
export const square = `flex items-center justify-center w-9 h-9 rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-slate-100 hover:text-black ${focusRing}`;

// No lasting will-change here: the flip gives a tile its own layer only while
// it moves. Kept on one for good, Chrome kept the tile drawn as sharp as the
// biggest it had been scaled to, so after going through every card the tiles
// filled its memory and some went blank when the card closed
// Two or three to a row, filling it edge to edge
export const sizes =
  "w-full md:w-[calc((100%-0.75rem)/2)] lg:w-[calc((100%-1.5rem)/3)]";
// Skills are two to a row even on a phone
export const skillSizes =
  "w-[calc((100%-0.75rem)/2)] lg:w-[calc((100%-1.5rem)/3)]";
export const ink = "text-neutral-950 dark:text-neutral-50";
// A tile's background and shadow, and its border on a separate
// layer above them, both behind the content. Only the border is redrawn
// while the tile grows or shrinks, to keep its corners round.
export const fill = "absolute inset-0 rounded-xl bg-white dark:bg-neutral-950";
export const frame =
  "absolute inset-0 rounded-xl border dark:border-neutral-800";
// An open card fills most of the screen
export const openCard =
  "relative w-full min-w-full max-w-full min-h-[calc(100vh-140px)]";

// Each part fades in once the card has nearly finished growing (it isn't
// scaled back while the card grows, so it has to wait). Plain CSS
// animations, so the browser runs them without any script per frame
export const REVEAL = 300;
// For a part that has to be its own element, like a list item
export const revealDelay = (order: number) => ({
  animationDelay: `${REVEAL + order * 35}ms`,
});
export function Reveal({
  order,
  className = "",
  children,
  ...rest
}: {
  order: number;
  className?: string;
  children: ReactNode;
} & { [data: `data-${string}`]: string | boolean | undefined }) {
  return (
    <div
      className={`skill-reveal ${className}`}
      style={revealDelay(order)}
      {...rest}
    >
      {children}
    </div>
  );
}

// The arrows to the cards either side and the close button, top right. They
// stay pinned just under the bar while the card scrolls, instead of sliding
// under it, and never leave the card
export function CardButtons({
  name,
  kind,
  steps,
  onClose,
  onStep,
}: {
  name: string;
  kind: "skill" | "project" | "job";
  steps?: Steps;
  onClose: () => void;
  onStep: (direction: "previous" | "next") => void;
}) {
  const buttons = {
    close: useRef<HTMLButtonElement>(null),
    previous: useRef<HTMLButtonElement>(null),
    next: useRef<HTMLButtonElement>(null),
  };
  // Focus starts on the close button, or on the arrow that opened this card
  // so pressing it again keeps going. On the next frame, so focusing doesn't
  // hold up the card's first frame
  const focus = steps?.focus ?? "close";
  useEffect(() => {
    const id = requestAnimationFrame(() =>
      (buttons[focus].current ?? buttons.close.current)?.focus({
        preventScroll: true,
      }),
    );
    return () => cancelAnimationFrame(id);
    // Only when the card opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    // A layer over the whole card, so the pinned row can't run past its end
    <div className="absolute inset-0 z-10 pointer-events-none">
      <div className="card-pin sticky top-0 h-16">
        <div
          style={{ animationDelay: `${REVEAL}ms` }}
          className="skill-reveal absolute top-3.5 right-3.5 flex gap-1.5 pointer-events-auto"
        >
          {steps && (
            <>
              <button
                ref={buttons.previous}
                type="button"
                onClick={() => onStep("previous")}
                aria-label={`Previous ${kind}: ${steps.previous}`}
                title={`${steps.previous} (left arrow)`}
                className={square}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                ref={buttons.next}
                type="button"
                onClick={() => onStep("next")}
                aria-label={`Next ${kind}: ${steps.next}`}
                title={`${steps.next} (right arrow)`}
                className={square}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}
          <button
            ref={buttons.close}
            type="button"
            onClick={onClose}
            aria-label={`Close ${name}`}
            title="Close (Esc)"
            className={square}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
