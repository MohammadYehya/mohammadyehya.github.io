import Image from "next/image";
import { when } from "@/lib/projects";
import type { Project } from "@/lib/skillData";

// A project in a few lines: its logo and name, what it is and when, and what
// it does in a sentence. Used on its tile and wherever a card points to it.
// The name's row is as tall as a logo either way, so tiles with and without
// one line up across a row
export default function ProjectSummary({ project }: { project: Project }) {
  return (
    <>
      <span className="flex items-center gap-2.5 min-h-7">
        {project.Logo && (
          <Image
            src={project.Logo}
            alt=""
            width={28}
            height={28}
            className="shrink-0 w-7 h-7 object-contain"
          />
        )}
        <b className="text-[15px] leading-snug line-clamp-2">{project.title}</b>
      </span>
      <span className="text-xs text-neutral-500">
        {project.type},{" "}
        {/* The dates move to the next line as one, never split */}
        <span className="whitespace-nowrap">{when(project)}</span>
      </span>
      <span className="text-[13px] leading-snug text-neutral-600 line-clamp-2">
        {project.summary}
      </span>
    </>
  );
}
