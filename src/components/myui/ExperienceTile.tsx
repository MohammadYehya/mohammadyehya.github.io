"use client";
import { memo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { duration, type Mark as MarkData } from "@/lib/career";
import type { Job } from "@/lib/skillData";
import type { Steps } from "@/lib/useCardFlip";
import ExperienceCard from "./ExperienceCard";
import JobLogo from "./JobLogo";
import { fill, focusRing, frame, ink } from "./card";
import { useSite } from "./SiteData";

// How many of a job's skill logos fit along the bottom of its tile
const SHOWN = 6;

// The dot and the tick across to the tile. Beside the tile rather than in
// it, and moved by the card animation on its own, so it slides with the tile
// but is never stretched when the tile grows or shrinks. The line itself is
// one piece under all the tiles (see ExperienceBoard). `back` is set on the
// tile whose card just closed
export function Rail({ name, back }: { name: string; back: boolean }) {
  return (
    <span
      data-flip={`${name} dot`}
      data-rail={name}
      data-back={back || undefined}
      aria-hidden
      className="timeline-rail"
    >
      <span data-tick className="timeline-tick" />
      <span data-dot className="timeline-dot" />
    </span>
  );
}

// A mark from my education on the line, above a job: the degree I'm doing
// now, or graduating. A hollow dot, with the words to its right. It moves
// with the tiles when a card opens, and keeps its size
export function Mark({ name, mark }: { name: string; mark: MarkData }) {
  const link = `text-neutral-800 underline decoration-neutral-300 underline-offset-[3px] hover:decoration-neutral-800 rounded-sm ${focusRing}`;
  return (
    <div
      data-flip={`${name} mark`}
      data-mark={mark.kind}
      className="timeline-mark"
    >
      <span data-mark-dot aria-hidden className="timeline-mark-dot" />
      <span data-mark-text className="timeline-mark-text">
        {mark.kind === "now" ? (
          <>
            <b className="font-semibold text-neutral-900">Now</b>{" "}
            <Link href="/Education" className={link}>
              {mark.title}
            </Link>{" "}
            at {mark.place}
          </>
        ) : (
          <>
            Graduated from{" "}
            <Link href="/Education" className={link}>
              {mark.place}
            </Link>
            , {mark.date}
          </>
        )}
      </span>
    </div>
  );
}

// data-flip marks what the page animates when a card opens or closes, and
// data-flip-fill, data-flip-frame and data-flip-content its layers
function ExperienceTile({
  job,
  open,
  steps,
  thread,
  label,
  registerFace,
  onOpen,
  onClose,
  onStep,
  onThread,
}: {
  job: Job;
  open: boolean;
  steps?: Steps;
  // The skill being followed, if this job used it, and the words to show
  // beside the logos if this is the tile it was picked on
  thread: string | null;
  label: string | null;
  registerFace: (name: string, element: HTMLButtonElement | null) => void;
  onOpen: (name: string) => void;
  onClose: () => void;
  onStep: (direction: "previous" | "next") => void;
  onThread: (skill: string | null, from?: string) => void;
}) {
  const { skillLogos, skillsAt } = useSite();
  const { title } = job;
  // A tap on a logo follows its skill instead of opening the card
  const tapped = useRef(false);

  if (open) {
    return (
      <div
        data-flip={title}
        data-job={title}
        data-open="true"
        className={`relative z-[1] w-full ${ink}`}
      >
        <div data-flip-fill aria-hidden className={`${fill} shadow-2xl`} />
        {/* Its own key, so closing swaps in the tile's border rather than
            fading this one's colour across */}
        <div
          key="open-frame"
          data-flip-frame
          aria-hidden
          className={`${frame} border-neutral-300`}
        />
        <div className="relative p-px overflow-clip">
          <div data-flip-content>
            <ExperienceCard
              job={job}
              steps={steps}
              onClose={onClose}
              onStep={onStep}
            />
          </div>
        </div>
      </div>
    );
  }

  const dates = job.dates.join(" – ");
  const time = duration(job.dates[0], job.dates[1]);
  const logos = (skillsAt.get(title) ?? []).filter((name) =>
    skillLogos.has(name),
  );
  const more = logos.length - SHOWN;

  return (
    <div
      data-flip={title}
      data-job={title}
      className={`group/tile relative z-[1] h-full ${ink}`}
    >
      <div data-flip-fill aria-hidden className={`${fill} shadow`} />
      <div
        data-flip-frame
        aria-hidden
        className={`${frame} border-neutral-200 transition-colors duration-150 group-hover/tile:border-neutral-400`}
      />
      <div className="relative h-full p-px overflow-clip">
        <button
          data-flip-content
          ref={(element) => registerFace(title, element)}
          type="button"
          onClick={() => onOpen(title)}
          aria-expanded={false}
          className="flex flex-col gap-3 w-full h-full px-[18px] py-4 text-left rounded-xl cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-black"
        >
          <span className="flex items-start gap-3.5 w-full">
            <JobLogo src={job.logo} wide={job.wideLogo} size={40} />
            <span className="flex-1 min-w-0">
              <span className="flex items-baseline justify-between gap-3">
                <b
                  data-job-name
                  className="min-w-0 md:truncate text-base leading-5 font-semibold"
                >
                  {title}
                </b>
                <span
                  data-job-dates
                  className="hidden md:block shrink-0 whitespace-nowrap text-[13px] text-neutral-500"
                >
                  {dates}
                </span>
              </span>
              {/* How long it ran: under the dates on a wide tile, after them
                  on a phone */}
              <span className="flex items-baseline justify-between gap-3 mt-0.5">
                <span
                  data-job-role
                  className="min-w-0 text-[13px] leading-[18px] text-neutral-500 md:truncate"
                >
                  {job.positions[0]}
                </span>
                {time && (
                  <span
                    data-job-duration
                    className="hidden md:block shrink-0 whitespace-nowrap text-[13px] leading-[18px] text-neutral-500"
                  >
                    {time}
                  </span>
                )}
              </span>
              <span className="md:hidden block text-[13px] leading-[18px] text-neutral-500">
                <span data-job-dates>{dates}</span>
                {time && (
                  <span data-job-duration className="ml-2.5 text-neutral-500">
                    {time}
                  </span>
                )}
              </span>
            </span>
          </span>
          <span
            data-job-headline
            className="text-[14.5px] leading-[1.45] text-neutral-700 lg:line-clamp-2"
          >
            {job.headline}
          </span>
          {logos.length > 0 && (
            <span
              data-job-skills
              aria-hidden
              className="relative flex items-center gap-2.5 mt-auto self-start"
            >
              {/* Pointing at a logo (or tapping it) follows its skill across
                  the jobs: see ExperienceBoard */}
              {logos.slice(0, SHOWN).map((name) => (
                <Image
                  key={name}
                  src={skillLogos.get(name)!}
                  alt=""
                  width={18}
                  height={18}
                  data-skill-logo={name}
                  data-lit={thread === name || undefined}
                  onPointerEnter={(event) =>
                    event.pointerType === "mouse" && onThread(name, title)
                  }
                  onPointerLeave={(event) =>
                    event.pointerType === "mouse" && onThread(null)
                  }
                  onPointerDown={(event) => {
                    if (event.pointerType === "mouse") return;
                    tapped.current = true;
                    onThread(name, title);
                  }}
                  onClick={(event) => {
                    if (!tapped.current) return;
                    tapped.current = false;
                    event.preventDefault();
                    event.stopPropagation();
                  }}
                  className="thread-logo w-[18px] h-[18px] object-contain opacity-80"
                  draggable={false}
                />
              ))}
              {more > 0 && (
                <span data-more className="text-xs text-neutral-500">
                  +{more}
                </span>
              )}
              {label && (
                <span data-thread-label className="thread-label">
                  {label}
                </span>
              )}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}

// Only the tiles whose props change re-render when a card opens
export default memo(ExperienceTile);
