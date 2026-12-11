"use client";
import { CSSProperties, useId } from "react";
import Image from "next/image";
import {
  Box,
  Camera,
  ChartLine,
  Circle,
  Globe,
  Mic,
  ScanSearch,
  Sparkles,
  Video,
  type LucideIcon,
} from "lucide-react";
import { constellation, NODE } from "@/lib/constellation";
import type { System } from "@/lib/skillLinks";
import { focusRing } from "./card";
import { useSite } from "./SiteData";

// The parts of a project that aren't my skills have no logo on the site, so
// they get a simple icon instead
const icons: Record<string, LucideIcon> = {
  "Lecture video": Video,
  "Muse Spark": Sparkles,
  "Muse Voice Transcribe": Mic,
  "Up to 9 camera feeds": Camera,
  YOLOv8: ScanSearch,
  "Online crypto API": Globe,
  ZooKeeper: Box,
  yfinance: ChartLine,
  "GitHub Pages": Globe,
};

const items = (stage: System["stages"][number]) => [
  ...stage.tech,
  ...(stage.other ?? []),
];
const percent = (value: number, of: number) => `${(value / of) * 100}%`;

// One logo or icon. Focusable, so a tap or the keyboard can show its name.
// The one being pointed at rises above the rest, so its name is never
// hidden behind a later bubble or logo.
function Node({ name, style }: { name: string; style: CSSProperties }) {
  const logo = useSite().skillLogos.get(name);
  const Icon = icons[name] ?? Circle;
  return (
    <span
      data-node
      role="img"
      aria-label={name}
      tabIndex={0}
      style={style}
      className={`group/node absolute -translate-x-1/2 -translate-y-1/2 aspect-square flex items-center justify-center rounded-full hover:z-20 focus:z-20 ${
        logo
          ? "border border-neutral-200 bg-white shadow-sm"
          : "bg-neutral-200/70 text-neutral-500"
      } ${focusRing}`}
    >
      {logo ? (
        <Image
          src={logo}
          alt=""
          width={36}
          height={36}
          className="w-[58%] h-[58%] object-contain"
          draggable={false}
        />
      ) : (
        <Icon aria-hidden className="w-[46%] h-[46%]" />
      )}
      <span
        data-tip
        aria-hidden
        className="pointer-events-none absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-md bg-neutral-950 px-2 py-0.5 text-xs text-white opacity-0 transition-opacity duration-100 group-hover/node:opacity-100 group-focus/node:opacity-100 motion-reduce:transition-none"
      >
        {name}
      </span>
    </span>
  );
}

// How a project fits together, drawn as bubbles of logos joined in order,
// from what you see to what it runs on
export default function ProjectSystem({
  title,
  system,
}: {
  title: string;
  system: System;
}) {
  // Plain characters only, as it goes inside url(#...)
  const arrow = `fits-arrow-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const layout = constellation(
    system.stages.map((stage) => ({ count: items(stage).length })),
  );
  const { width, height } = layout;
  const at = (x: number, y: number, size: number): CSSProperties => ({
    left: percent(x, width),
    top: percent(y, height),
    width: percent(size, width),
  });

  return (
    <figure
      data-system
      aria-label={`How ${title} fits together`}
      className="flex flex-col items-center gap-3 px-4 py-4 rounded-xl border border-neutral-100 bg-neutral-50"
    >
      {/* Laid out at a set size, then shrunk if the column is narrower */}
      <div
        className="relative w-full"
        style={{ maxWidth: width, aspectRatio: `${width} / ${height}` }}
      >
        <svg
          aria-hidden
          viewBox={`0 0 ${width} ${height}`}
          className="absolute inset-0 w-full h-full overflow-visible"
        >
          <defs>
            <marker
              id={arrow}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="7"
              markerHeight="7"
              markerUnits="userSpaceOnUse"
              orient="auto"
            >
              <path d="M0,0 L8,4 L0,8 z" className="fill-neutral-400" />
            </marker>
          </defs>
          {layout.arrows.map(({ start, control, end }, index) => (
            <path
              key={index}
              d={`M${start.x},${start.y} Q${control.x},${control.y} ${end.x},${end.y}`}
              fill="none"
              className="stroke-neutral-300"
              strokeWidth={1.5}
              markerEnd={`url(#${arrow})`}
            />
          ))}
        </svg>
        <ol>
          {system.stages.map((stage, index) => {
            const spot = layout.stages[index];
            return (
              <li key={stage.role}>
                <span
                  data-bubble
                  aria-hidden
                  style={at(spot.x, spot.y, spot.r * 2)}
                  className="absolute -translate-x-1/2 -translate-y-1/2 aspect-square rounded-full border border-neutral-200 bg-white"
                />
                <span
                  className="absolute whitespace-nowrap text-xs text-neutral-600"
                  style={{
                    left: percent(spot.x, width),
                    top: percent(
                      spot.above ? spot.y - spot.r - 4 : spot.y + spot.r + 4,
                      height,
                    ),
                    transform: spot.above
                      ? "translate(-50%, -100%)"
                      : "translate(-50%, 0)",
                  }}
                >
                  {stage.role}
                </span>
                {items(stage).map((name, item) => (
                  <Node
                    key={name}
                    name={name}
                    style={at(spot.items[item].x, spot.items[item].y, NODE)}
                  />
                ))}
              </li>
            );
          })}
        </ol>
      </div>

      {system.runsOn && (
        <figcaption className="flex items-center gap-1.5">
          <span className="mr-1 text-xs text-neutral-600">Runs on</span>
          {system.runsOn.map((name) => (
            <span
              key={name}
              className="relative"
              style={{ width: NODE, height: NODE }}
            >
              <Node
                name={name}
                style={{ left: "50%", top: "50%", width: NODE }}
              />
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  );
}
