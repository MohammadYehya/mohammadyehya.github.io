"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { MyProjects } from "../../../public/data/config";
import { linkLabel, relatedProjects, skillHref, when } from "@/lib/projects";
import { skillLogos } from "@/lib/skillData";
import type { Project } from "@/lib/skillData";
import type { System } from "@/lib/skillLinks";
import type { Steps } from "@/lib/useCardFlip";
import ProjectDemo, { type Demo } from "./ProjectDemo";
import ProjectSummary from "./ProjectSummary";
import ProjectSystem from "./ProjectSystem";
import { CardButtons, focusRing, label, Reveal } from "./card";

export default function ProjectCard({
  project,
  steps,
  onClose,
  onPick,
  onStep,
}: {
  project: Project;
  steps?: Steps;
  onClose: () => void;
  onPick: (name: string) => void;
  onStep: (direction: "previous" | "next") => void;
}) {
  let order = 0;
  const next = () => order++;
  const system = project.system as System | undefined;
  const demo = project.demo as Demo | undefined;
  const related = relatedProjects(MyProjects.content, project.title);
  const button = linkLabel(project.link);
  // The title across the top, then the words and the diagram on the left and
  // the demo and related projects on the right. With neither of those,
  // everything sits in one column in the middle. Either way a short card's
  // content sits halfway down it. Two columns only from 1024px: on a tablet a
  // long name needs the whole width. In one column the demo comes straight
  // after the title
  const side = Boolean(demo) || related.length > 0;

  // Kept clear of the buttons in the corner
  const head = (
    <div
      className={`order-1 lg:order-none ${side ? "lg:col-span-2 lg:pr-32" : ""}`}
    >
      <Reveal order={next()} className="flex items-center gap-3.5">
        {project.Logo && (
          <Image
            src={project.Logo}
            alt=""
            width={48}
            height={48}
            className="shrink-0 w-12 h-12 object-contain"
          />
        )}
        <h2 className="font-bold text-3xl leading-tight break-words min-w-0">
          {project.title}
        </h2>
      </Reveal>
      <Reveal order={next()}>
        <p className="text-sm text-neutral-500 mt-2">
          {project.type}, {when(project)}
        </p>
      </Reveal>
    </div>
  );

  const shown = demo && (
    <Reveal order={next()} className="order-2">
      <ProjectDemo demo={demo} />
    </Reveal>
  );

  const about = (
    <div className="order-3">
      <Reveal order={next()}>
        <p className="text-lg leading-relaxed text-neutral-800 mb-6">
          {project.description}
        </p>
      </Reveal>
      {button && (
        <Reveal order={next()} className="mb-7 last:mb-0">
          <a
            href={project.link}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-black text-sm text-white hover:bg-neutral-700 ${focusRing}`}
          >
            {button}
            <ArrowUpRight aria-hidden className="w-4 h-4" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </Reveal>
      )}
      {project.tech.length > 0 && (
        <>
          <Reveal order={next()}>
            <p className={label}>Built with</p>
          </Reveal>
          <Reveal
            order={next()}
            data-tech
            className="flex flex-wrap gap-2 mb-8 last:mb-0"
          >
            {project.tech.map((name) => {
              const logo = skillLogos.get(name);
              return (
                <Link
                  key={name}
                  href={skillHref(name)}
                  className={`flex items-center gap-1.5 py-1 pr-3 ${logo ? "pl-1.5" : "pl-3"} rounded-full border border-neutral-300 bg-white font-mono text-[13px] font-medium text-neutral-800 hover:bg-slate-100 ${focusRing}`}
                >
                  {logo && (
                    <Image
                      src={logo}
                      alt=""
                      width={18}
                      height={18}
                      className="w-[18px] h-[18px] object-contain"
                    />
                  )}
                  {name}
                </Link>
              );
            })}
          </Reveal>
        </>
      )}
      {system && (
        <>
          <Reveal order={next()}>
            <p className={label}>How it fits together</p>
          </Reveal>
          <Reveal order={next()}>
            <ProjectSystem title={project.title} system={system} />
          </Reveal>
        </>
      )}
    </div>
  );

  return (
    <div role="region" aria-label={project.title} className="relative">
      <CardButtons
        name={project.title}
        kind="project"
        steps={steps}
        onClose={onClose}
        onStep={onStep}
      />

      <div
        data-project-panel
        className={`grid grid-cols-1 gap-8 lg:gap-x-10 lg:gap-y-5 p-5 pt-16 md:px-8 md:pb-8 lg:pt-7 md:min-h-[calc(100vh-142px)] md:content-center ${
          side
            ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start"
            : "md:max-w-2xl md:mx-auto"
        }`}
      >
        {head}
        <div className="contents lg:block">{about}</div>

        {side && (
          <div className="contents lg:block">
            {shown}
            {related.length > 0 && (
              <div className="order-4 lg:mt-10 lg:first:mt-0">
                <Reveal order={next()}>
                  <p className={label}>Related projects</p>
                </Reveal>
                <div
                  data-related
                  className="grid grid-cols-1 md:grid-cols-2 gap-3"
                >
                  {related.map((other) => (
                    <Reveal key={other.title} order={next()}>
                      <button
                        type="button"
                        onClick={() => onPick(other.title)}
                        className={`flex flex-col gap-1.5 w-full h-full px-4 py-3.5 text-left rounded-xl border border-neutral-200 bg-white hover:border-neutral-400 ${focusRing}`}
                      >
                        <ProjectSummary project={other} />
                      </button>
                    </Reveal>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
