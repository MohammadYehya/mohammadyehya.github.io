"use client";
import { useEffect, useRef } from "react";
import { drawMark } from "@/lib/marks";
import { afterSweep } from "@/lib/sweep";
import { useSite } from "./SiteData";

// Contact's mark: ground made from the letters of my name, drawn in Home's grain
export default function ContactMark() {
  const ref = useRef<HTMLCanvasElement>(null);
  const { name, lastname } = useSite().profile;

  useEffect(() => {
    if (!ref.current) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Leaving Contact, it goes on moving in the sweep's copy of the page until the line has passed
    return afterSweep(drawMark(ref.current, { name: `${name} ${lastname}`.trim(), still }));
  }, [name, lastname]);

  return (
    <div className="pt-8 lg:py-0">
      <canvas
        ref={ref}
        role="img"
        aria-label="My mark: ground with a hill for every letter of my name, in grain"
        className="w-[160px] lg:w-[clamp(280px,22vw,440px)] aspect-square text-neutral-950"
      />
    </div>
  );
}
