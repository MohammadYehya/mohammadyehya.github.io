"use client";
import { memo } from "react";
import Image from "next/image";
import SkillCard from "./SkillCard";
import type { Links } from "@/lib/skillData";
import { STEPS } from "@/lib/depth";
import type { Steps } from "@/lib/useCardFlip";
import { fill, frame, ink, openCard, sizes } from "./card";

export type Skill = {
  name: string;
  imgpath: string;
  note?: string;
  // 1 tried it, 2 built something with it, 3 shipped it, 4 use it daily
  proficiency: number;
  parts: string[];
  used: string[];
};

function Logo({ src }: { src: string }) {
  return (
    <Image
      src={src}
      alt=""
      width={175}
      height={1}
      className="opacity-80"
      draggable={false}
    />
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
      className={`group/tile relative h-14 ${ink} ${sizes}`}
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
          className="group flex flex-row items-center w-full h-full text-left rounded-xl cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-black"
        >
          <span className="relative flex flex-col w-full pl-5">
            <span className="font-bold font-mono transition-transform duration-150 group-hover:-translate-y-2 group-focus-visible:-translate-y-2 [@media(hover:none)]:-translate-y-2">
              {skill.name}
            </span>
            <span className="absolute left-5 top-full -mt-1.5 text-xs text-neutral-500 whitespace-nowrap opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100">
              {/* A skill in no project or job shows how far I've taken it */}
              {links.summary || STEPS[skill.proficiency - 1]}
            </span>
          </span>
          <Logo src={skill.imgpath} />
        </button>
      </div>
    </div>
  );
}

// Only the tiles whose props change re-render when a card opens
export default memo(SkillTile);
