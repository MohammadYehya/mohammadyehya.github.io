import Image from "next/image";
import { when } from "@/lib/projects";
import type { Project } from "@/lib/skillData";

// A project in a few lines: its logo and name, what it is and when, and the
// start of what it does. Used on its tile and wherever a card points to it.
export default function ProjectSummary({ project }: { project: Project }) {
  return (
    <>
      <span className="flex items-center gap-2.5">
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
        {project.type}, {when(project)}
      </span>
      <span className="text-[13px] leading-snug text-neutral-600 line-clamp-2">
        {project.description}
      </span>
    </>
  );
}
