"use client";
import { memo } from "react";
import Image from "next/image";
import SkillCard from "./SkillCard";
import type { Skill } from "@/lib/content";
import type { Links } from "@/lib/skillData";
import { STEPS } from "@/lib/depth";
import type { Steps } from "@/lib/useCardFlip";
import { fill, frame, ink, openCard, skillSizes } from "./card";

export type { Skill };

// Every logo the same way: the same height, a little taller than the tile so its top and bottom are cut alike,
// starting the same distance from the tile's right edge and running off it if it's wide. The few whose letters
// that would cut sit on the tile's bottom edge or fit inside it whole, and on a phone stay inside its right edge
const PLACE = {
  cut: "top-1/2 -translate-y-1/2 h-[60px] md:h-[84px]",
  bottom: "bottom-0 h-[60px] md:h-[84px] max-md:left-[calc(100%-60px)]",
  whole:
    "top-1/2 -translate-y-1/2 h-10 md:h-11 max-md:left-auto max-md:right-2",
};

function Logo({ src, fit = "cut" }: { src: string; fit?: keyof typeof PLACE }) {
  return (
    <span
      aria-hidden
      className={`absolute left-[calc(100%-50px)] md:left-[calc(100%-120px)] pointer-events-none ${PLACE[fit]}`}
    >
      <Image
        src={src}
        alt=""
        width={168}
        height={84}
        className="h-full w-auto max-w-none"
        draggable={false}
      />
    </span>
  );
}

// data-flip marks what the page animates when a card opens or closes, and
// data-flip-fill, data-flip-frame and data-flip-content its layers
function SkillTile({
  skill,
  group,
  links,
  open,
  steps,
  registerFace,
  onOpen,
  onClose,
  onPick,
  onStep,
}: {
  skill: Skill;
  group: string;
  links: Links;
  open: boolean;
  steps?: Steps;
  registerFace: (name: string, element: HTMLButtonElement | null) => void;
  onOpen: (name: string) => void;
  onClose: () => void;
  onPick: (name: string) => void;
  onStep: (direction: "previous" | "next") => void;
}) {
  if (open) {
    return (
      <div
        data-flip={skill.name}
        data-skill={skill.name}
        data-open="true"
        className={`${openCard} ${ink}`}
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
            <SkillCard
              skill={skill}
              group={group}
              links={links}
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

  return (
    <div
      data-flip={skill.name}
      data-skill={skill.name}
      className={`group/tile relative h-14 ${ink} ${skillSizes}`}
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
          ref={(element) => registerFace(skill.name, element)}
          type="button"
          onClick={() => onOpen(skill.name)}
          aria-expanded={false}
          className="group relative flex flex-row items-center w-full h-full text-left rounded-xl cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-black"
        >
          <span className="relative z-[1] flex flex-col w-full pl-3 pr-[56px] md:pl-5 md:pr-[132px]">
            <span className="font-bold font-mono text-[clamp(11.5px,3.2vw,13px)] leading-4 md:text-base md:leading-6 transition-transform duration-150 md:group-hover:-translate-y-2 md:group-focus-visible:-translate-y-2 md:[@media(hover:none)]:-translate-y-2">
              {skill.name}
            </span>
            {/* On a phone, two to a row, there's only room for the name, a touch smaller
                on the narrowest phones so ten letters still fit; the card says the rest */}
            <span className="max-md:hidden absolute left-5 top-full -mt-1.5 text-xs text-neutral-500 whitespace-nowrap opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100">
              {/* A skill in no project or job shows how far I've taken it */}
              {links.summary || STEPS[skill.proficiency - 1]}
            </span>
          </span>
          <Logo src={skill.imgpath} fit={skill.logoFit} />
        </button>
      </div>
    </div>
  );
}

// Only the tiles whose props change re-render when a card opens
export default memo(SkillTile);
