"use client";
import { memo } from "react";
import Image from "next/image";
import { slugify } from "@/lib/skillLinks";
import type { Project } from "@/lib/skillData";
import type { Steps } from "@/lib/useCardFlip";
import ProjectCard from "./ProjectCard";
import ProjectSummary from "./ProjectSummary";
import { fill, frame, ink, openCard, sizes } from "./card";
import { useSite } from "./SiteData";

// How many of a project's logos fit along the bottom of its tile
const SHOWN = 6;

// data-flip marks what the page animates when a card opens or closes, and
// data-flip-fill, data-flip-frame and data-flip-content its layers. The id
// is what #links from the skill cards point at.
function ProjectTile({
  project,
  open,
  steps,
  registerFace,
  onOpen,
  onClose,
  onPick,
  onStep,
}: {
  project: Project;
  open: boolean;
  steps?: Steps;
  registerFace: (name: string, element: HTMLButtonElement | null) => void;
  onOpen: (name: string) => void;
  onClose: () => void;
  onPick: (name: string) => void;
  onStep: (direction: "previous" | "next") => void;
}) {
  const { skillLogos } = useSite();
  const { title } = project;
  const marks = {
    "data-flip": title,
    "data-project": title,
    id: slugify(title),
  };

  if (open) {
    return (
      <div {...marks} data-open="true" className={`${openCard} ${ink}`}>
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
            <ProjectCard
              project={project}
              steps={steps}
              onClose={onClose}
              onPick={onPick}
              onStep={onStep}
            />
          </div>
        </div>
      </div>
    );
  }

  const logos = project.tech.filter((name) => skillLogos.has(name));
  const more = logos.length - SHOWN;
  return (
    <div {...marks} className={`group/tile relative ${ink} ${sizes}`}>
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
          className="flex flex-col gap-1.5 w-full h-full px-4 py-3.5 text-left rounded-xl cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-black"
        >
          <ProjectSummary project={project} />
          {logos.length > 0 && (
            <span
              aria-hidden
              className="flex items-center gap-2.5 mt-auto pt-2"
            >
              {logos.slice(0, SHOWN).map((name) => (
                <Image
                  key={name}
                  src={skillLogos.get(name)!}
                  alt=""
                  width={20}
                  height={20}
                  className="w-5 h-5 object-contain"
                  draggable={false}
                />
              ))}
              {more > 0 && (
                <span className="text-xs text-neutral-500">+{more}</span>
              )}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}

// Only the tiles whose props change re-render when a card opens
export default memo(ProjectTile);
