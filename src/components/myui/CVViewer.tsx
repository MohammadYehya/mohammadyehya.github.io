"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Download, ExternalLink } from "lucide-react";
import { pdfDate } from "@/lib/cv";
import { isPage, scroller as viewport, shown } from "@/lib/scroller";
import { inSweep, swept } from "@/lib/sweep";
import { SheetPlaceholder } from "./CVSheet";
import { useSite } from "./SiteData";

const CVPages = dynamic(() => import("./CVPages"), {
  ssr: false,
  loading: () => <SheetPlaceholder />,
});

const button =
  "flex items-center gap-2 px-3 py-1.5 text-sm rounded-lg border border-neutral-300 bg-white hover:bg-slate-100 transition-colors duration-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black";

// A section of the CV, from the PDF's own bookmarks: its page, and how far
// up that page it starts, in the PDF's units (counted from the bottom)
type Section = { title: string; page: number; top: number; height: number };
type About = { sections: Section[]; updated: string | null; pages: number };

async function read(pdf: PDFDocumentProxy): Promise<About> {
  const [outline, meta] = await Promise.all([
    pdf.getOutline(),
    pdf.getMetadata(),
  ]);
  const sections: Section[] = [];
  for (const item of outline ?? []) {
    const dest =
      typeof item.dest === "string"
        ? await pdf.getDestination(item.dest)
        : item.dest;
    if (!dest?.[0]) continue;
    const index = await pdf.getPageIndex(dest[0]);
    const [, bottom, , top] = (await pdf.getPage(index + 1)).view;
    const height = top - bottom;
    sections.push({
      title: item.title,
      page: index + 1,
      top: typeof dest[3] === "number" ? dest[3] : height,
      height,
    });
  }
  const info = meta.info as { ModDate?: string; CreationDate?: string };
  return {
    sections,
    updated: pdfDate(info.ModDate ?? info.CreationDate),
    pages: pdf.numPages,
  };
}

// How far under the bar a section lands after a jump. The current section
// is worked out with the same gap, so the two always agree
const GAP = 12;

// Where a section starts on screen right now
function where(section: Section) {
  const sheet = document.querySelector(`[data-cv-page="${section.page}"]`);
  if (!sheet) return null;
  const box = sheet.getBoundingClientRect();
  return box.top + (1 - section.top / section.height) * box.height;
}

// The CV the data names, which MohammadYehya builds from its main.tex
export function CVFromData() {
  return <CVViewer file={useSite().cv} />;
}

export default function CVViewer({ file }: { file: string }) {
  const [about, setAbout] = useState<About | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  // Drawing the CV takes a moment and holds everything else up while it's at it. Arriving by the sweep, it starts
  // once the line has passed, so the line doesn't stutter: the page comes in with the sheet's placeholder and the CV
  // fills it. Loaded straight, the opening waits for it to be drawn (up to a point) before it parts
  const [bySweep] = useState(inSweep);
  const [start, setStart] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const onDrawn = useCallback(() => setDrawn(true), []);
  useEffect(() => {
    let on = true;
    swept().then(() => on && setStart(true));
    return () => {
      on = false;
    };
  }, []);
  const bar = useRef<HTMLElement>(null);
  // After a jump, the section picked stays current until the page scrolls
  // away from where the jump left it, by any means: the last sections can sit
  // too near the end to reach the top. `rest` is where the jump stopped
  const pinned = useRef(false);
  const rest = useRef<number | null>(null);
  const wait = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(wait.current), []);
  // Which thing scrolls changes at the phone size, so the spy starts again
  // when a window is resized across it
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const size = matchMedia("(max-width: 60rem)");
    const check = () => setPhone(size.matches);
    check();
    size.addEventListener("change", check);
    return () => size.removeEventListener("change", check);
  }, []);

  const onReady = useCallback((pdf: PDFDocumentProxy) => {
    read(pdf).then(setAbout, () => {});
  }, []);

  const jump = (section: Section) => {
    const view = viewport();
    const y = where(section);
    if (!view || y === null || !bar.current) return;
    const under = bar.current.getBoundingClientRect().height + GAP;
    pinned.current = true;
    rest.current = null;
    // scrollend says where the jump stopped. A jump that doesn't need to
    // move, or a browser without scrollend, settles after a moment instead
    clearTimeout(wait.current);
    wait.current = setTimeout(() => {
      if (pinned.current && rest.current === null)
        rest.current = view.scrollTop;
    }, 1500);
    setCurrent(section.title);
    view.scrollTo({
      top: view.scrollTop + y - shown(view).top - under,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  };

  // The current section is the last one that's reached the bar, or, once
  // the page can't scroll any further, the last one on screen
  useEffect(() => {
    const view = viewport();
    const sections = about?.sections ?? [];
    if (!view || !sections.length) return;
    const settle = () => {
      if (pinned.current && rest.current === null)
        rest.current = view.scrollTop;
    };
    const spy = () => {
      if (
        pinned.current &&
        rest.current !== null &&
        Math.abs(view.scrollTop - rest.current) > 4
      )
        pinned.current = false;
      if (pinned.current || !bar.current) return;
      const line = bar.current.getBoundingClientRect().bottom + GAP + 4;
      const end = view.scrollTop >= view.scrollHeight - view.clientHeight - 2;
      const bottom = shown(view).bottom;
      let now = sections[0].title;
      for (const section of sections) {
        const y = where(section);
        if (y !== null && (y <= line || (end && y < bottom)))
          now = section.title;
      }
      setCurrent(now);
    };
    const free = () => {
      pinned.current = false;
    };
    const press = (event: KeyboardEvent) => {
      if (
        [
          "ArrowUp",
          "ArrowDown",
          "PageUp",
          "PageDown",
          "Home",
          "End",
          " ",
        ].includes(event.key)
      )
        free();
    };
    const down = (event: PointerEvent) => {
      if (!(event.target as Element).closest?.("[data-cv-sections]")) free();
    };
    // A page that scrolls as a whole says so on the window
    const on: HTMLElement | Window = isPage(view) ? window : view;
    on.addEventListener("scroll", spy, { passive: true });
    on.addEventListener("scrollend", settle);
    on.addEventListener("wheel", free, { passive: true });
    on.addEventListener("touchstart", free, { passive: true });
    document.addEventListener("pointerdown", down);
    window.addEventListener("keydown", press);
    spy();
    return () => {
      on.removeEventListener("scroll", spy);
      on.removeEventListener("scrollend", settle);
      on.removeEventListener("wheel", free);
      on.removeEventListener("touchstart", free);
      document.removeEventListener("pointerdown", down);
      window.removeEventListener("keydown", press);
    };
  }, [about, phone]);

  // On a phone the sections scroll sideways: keep the current one in view
  useEffect(() => {
    const nav = bar.current;
    const chip = nav?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!nav || !chip) return;
    // The bar is sticky, so it's the button's offset parent
    const left = chip.offsetLeft;
    if (
      left < nav.scrollLeft ||
      left + chip.offsetWidth > nav.scrollLeft + nav.clientWidth
    )
      nav.scrollTo({ left: left - 16 });
  }, [current]);

  return (
    <div className="w-full max-w-[1080px] flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-[13px] leading-[18px] text-neutral-500">
          {about?.updated && (
            <span data-cv-updated>Updated {about.updated}</span>
          )}
          {about?.updated && about.pages > 0 && ", "}
          {about && about.pages > 0 && (
            <span data-cv-pages>
              {about.pages} page{about.pages === 1 ? "" : "s"}
            </span>
          )}
        </p>
        <div className="flex gap-2 ml-auto">
          <a href={file} download="Mohammad Yehya CV.pdf" className={button}>
            <Download className="w-4 h-4" />
            Download
          </a>
          <a href={file} target="_blank" rel="noreferrer" className={button}>
            <ExternalLink className="w-4 h-4" />
            Open PDF
          </a>
        </div>
      </div>
      {/* The CV's own sections, from its bookmarks. The bar stays at the top,
          just under the line below the menu, as wide as the pages, while they
          scroll under it */}
      {about && about.sections.length > 0 && (
        <nav
          ref={bar}
          data-cv-bar
          data-cv-sections
          aria-label="Sections of the CV"
          className="cv-bar sticky top-px z-10 py-2.5 flex gap-1.5 overflow-x-auto bg-white border-b border-neutral-100"
        >
          {about.sections.map((section) => (
            <button
              key={section.title}
              type="button"
              aria-current={current === section.title ? "true" : undefined}
              onClick={() => jump(section)}
              className="cv-section"
            >
              {section.title}
            </button>
          ))}
        </nav>
      )}
      <div data-preparing={drawn || bySweep ? undefined : ""}>
        {start ? (
          <CVPages file={file} onReady={onReady} onDrawn={onDrawn} />
        ) : (
          <SheetPlaceholder />
        )}
      </div>
    </div>
  );
}
