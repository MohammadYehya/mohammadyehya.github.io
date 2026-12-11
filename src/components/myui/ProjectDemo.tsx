"use client";
import { useEffect, useRef } from "react";
import type { Demo } from "@/lib/content";
import { focusRing } from "./card";

export type { Demo };

// A short loop of the project at work. Either a video, or an animated svg
// that has a still copy for people who ask for less motion
export default function ProjectDemo({ demo }: { demo: Demo }) {
  const video = useRef<HTMLVideoElement>(null);

  // A video starts once the card has opened, and never for people who ask
  // for less motion: they get its first frame
  useEffect(() => {
    const element = video.current;
    if (!element || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const start = setTimeout(() => element.play().catch(() => {}), 450);
    return () => clearTimeout(start);
  }, []);

  const shape =
    "relative w-full aspect-[1100/574] overflow-hidden rounded-xl bg-[#222424]";

  return (
    <figure data-demo className="flex flex-col gap-2">
      {/\.mp4(\?|$)/.test(demo.file) ? (
        <div role="img" aria-label={demo.alt} className={shape}>
          <video
            ref={video}
            src={demo.file}
            poster={demo.poster}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden
            className="absolute inset-0 w-full h-full object-cover"
          />
        </div>
      ) : (
        <div className={shape}>
          <picture>
            {demo.still && (
              <source
                media="(prefers-reduced-motion: reduce)"
                srcSet={demo.still}
              />
            )}
            {/* A plain img, as next/image can't swap in the still copy */}
            <img
              src={demo.file}
              alt={demo.alt}
              data-media
              className="absolute inset-0 w-full h-full"
            />
          </picture>
        </div>
      )}
      {demo.credit && (
        <figcaption className="text-[13px] text-neutral-500">
          From a{" "}
          {demo.credit.map((source, index) => (
            <span key={source.url}>
              {index > 0 && ", "}
              <a
                href={source.url}
                className={`underline underline-offset-2 hover:text-neutral-900 rounded-sm ${focusRing}`}
              >
                {source.label}
              </a>
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  );
}
