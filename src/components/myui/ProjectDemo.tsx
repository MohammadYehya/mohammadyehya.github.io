"use client";
import { useEffect, useRef } from "react";
import { focusRing } from "./card";

export type Demo = {
  file: string;
  poster?: string;
  alt: string;
  credit?: { label: string; url: string }[];
};

const dir = "/data/demos/";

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
      {demo.file.endsWith(".mp4") ? (
        <div role="img" aria-label={demo.alt} className={shape}>
          <video
            ref={video}
            src={dir + demo.file}
            poster={demo.poster && dir + demo.poster}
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
            <source
              media="(prefers-reduced-motion: reduce)"
              srcSet={dir + demo.file.replace(/\.svg$/, "-still.svg")}
            />
            {/* A plain img, as next/image can't swap in the still copy */}
            <img
              src={dir + demo.file}
              alt={demo.alt}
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
