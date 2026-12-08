"use client";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { MyProjects } from "../../../public/data/config";
import { uses } from "@/lib/projects";
import { slugify } from "@/lib/skillLinks";
import { useCardFlip } from "@/lib/useCardFlip";
import ProjectTile from "./ProjectTile";
import { focusRing } from "./card";

const projects = MyProjects.content;

// Links from the Skills page: ?skill=FastAPI shows only the projects that
// use it. Reading the URL needs the browser, so the page shows every
// project first (ProjectBoard on its own) and swaps this in once it loads.
export default function ProjectGrid() {
  const name = useSearchParams().get("skill");
  const skill =
    name && projects.some((project) => uses(project, name)) ? name : null;
  return <ProjectBoard skill={skill} />;
}

export function ProjectBoard({ skill = null }: { skill?: string | null }) {
  // Clearing the filter is kept here as well as in the URL, so a card can
  // clear it and open another project in one go
  const [dropped, setDropped] = useState<string | null>(null);
  const using = skill && skill !== dropped ? skill : null;
  const shown = using
    ? projects.filter((project) => uses(project, using))
    : projects;
  const titles = shown.map((project) => project.title);
  const { open, steps, show, step, close, registerFace } = useCardFlip(titles);

  const latest = useRef({ titles, using });
  useLayoutEffect(() => {
    latest.current = { titles, using };
  });

  const clearSkill = useCallback(() => {
    setDropped(latest.current.using);
    window.history.replaceState(
      null,
      "",
      window.location.pathname + window.location.hash,
    );
  }, []);

  // A related project can be one the filter is hiding
  const pick = useCallback(
    (title: string) => {
      if (!latest.current.titles.includes(title)) clearSkill();
      show(title);
    },
    [show, clearSkill],
  );

  // A link from a skill card, like /Projects#replay-board, opens that
  // project. Ids are plain a-z, 0-9 and dashes, so there's nothing to decode.
  useEffect(() => {
    const follow = () => {
      const id = window.location.hash.slice(1);
      const project = projects.find((item) => slugify(item.title) === id);
      if (!project) return;
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
      pick(project.title);
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [pick]);

  return (
    <>
      {using && (
        <div className="flex justify-center mb-6">
          <button
            type="button"
            onClick={clearSkill}
            className={`flex items-center gap-1.5 pl-3 pr-2 py-1 text-sm rounded-full border border-neutral-300 bg-white text-neutral-800 hover:bg-slate-100 ${focusRing}`}
          >
            Using {using}
            <X className="w-3.5 h-3.5 text-neutral-500" aria-hidden />
            <span className="sr-only">, show all projects</span>
          </button>
        </div>
      )}
      <div className="relative flex flex-wrap justify-center gap-y-3 md:gap-x-3">
        {shown.map((project) => (
          <ProjectTile
            key={project.title}
            project={project}
            open={open === project.title}
            steps={open === project.title ? steps : undefined}
            registerFace={registerFace}
            onOpen={show}
            onClose={close}
            onPick={pick}
            onStep={step}
          />
        ))}
      </div>
    </>
  );
}
