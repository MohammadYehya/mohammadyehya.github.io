// What a page scrolls in (see Frame): the box inside the frame on a laptop,
// or the whole page on a phone, where the frame grows with what's in it
export function scroller(): HTMLElement | null {
  const box = document.querySelector<HTMLElement>("[data-scroll]");
  if (box && getComputedStyle(box).overflowY !== "visible") return box;
  return document.scrollingElement as HTMLElement | null;
}

// Whether it's the whole page that scrolls
export const isPage = (view: HTMLElement) => view === document.scrollingElement;

// The part of the screen it shows
export function shown(view: HTMLElement) {
  if (!isPage(view)) return view.getBoundingClientRect();
  return { top: 0, bottom: window.innerHeight, height: window.innerHeight };
}

// Everything that moves when it scrolls
export function scrolled(view: HTMLElement) {
  const inner = isPage(view)
    ? document.querySelector("[data-scroll]")
    : view.firstElementChild;
  return inner instanceof HTMLElement ? inner : null;
}
