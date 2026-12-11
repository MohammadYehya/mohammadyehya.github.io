"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FocusEvent, type PointerEvent } from "react";
import { pages } from "@/lib/pages";
import s from "./Frame.module.css";

// The pages, each with its number in front (Home's 00 is my name, before them in the bar). On a laptop they sit in a
// line in the bar. On a phone the bar keeps to one row, my name and Menu, and Menu opens them as a list over the page,
// big enough to tap, drawn down from under the bar

// The Resume page draws the CV with a PDF library that takes a moment to start. With a mouse or the keyboard it
// starts loading as soon as the pointer or focus is on its link, rather than once it's been picked. Not for a touch:
// it would only hold up the tap
let cv: Promise<unknown> | null = null;
const warm = () => (cv ??= import("./CVPages").catch(() => (cv = null)));

export function PageNumber({ n }: { n: number }) {
  return (
    <span className={s.number} aria-hidden="true">
      {String(n).padStart(2, "0")}
    </span>
  );
}

export default function Menu({ here }: { here: string }) {
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    // The list starts right under the bar, wherever the page has scrolled it to, and the page stays put under it
    const bar = nav.current?.closest("[data-bar]");
    const top = Math.max(0, Math.round(bar?.getBoundingClientRect().bottom ?? 0));
    nav.current?.style.setProperty("--menu-top", `${top}px`);
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    // Back to a laptop's width, the pages are in the bar again
    const wide = matchMedia("(min-width: 60.0625rem)");
    const onWide = () => wide.matches && setOpen(false);
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      root.style.overflow = before;
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  return (
    <nav ref={nav} aria-label="Main" className={open ? s.open : undefined}>
      <button
        ref={button}
        type="button"
        className={s.toggle}
        aria-expanded={open}
        aria-controls="pages"
        data-menu-button
        onClick={() => setOpen(!open)}
      >
        {open ? "Close" : "Menu"}
      </button>
      <ul id="pages" className={s.pages}>
        {pages.map((p, i) => (
          <li key={p.href}>
            <Link
              href={p.href}
              aria-current={here === p.href ? "page" : undefined}
              // Leaving, the sweep carries the open list away with the old page, so it stays open here until the new
              // page takes over (the sweep has taken the click). Closing it straight away showed the page under it
              // for a moment before the sweep's copy of it went up. Staying, or with no sweep, it just closes
              onClick={(e) => !e.nativeEvent.defaultPrevented && setOpen(false)}
              {...(p.href === "/Resume" && {
                onPointerEnter: (e: PointerEvent) => e.pointerType === "mouse" && warm(),
                onFocus: (e: FocusEvent<HTMLElement>) => e.currentTarget.matches(":focus-visible") && warm(),
              })}
            >
              <PageNumber n={i + 1} />
              {p.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
