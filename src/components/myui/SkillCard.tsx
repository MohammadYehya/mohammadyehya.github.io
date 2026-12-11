"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { slugify } from "@/lib/skillLinks";
import type { Links } from "@/lib/skillData";
import type { Steps } from "@/lib/useCardFlip";
import ProjectSummary from "./ProjectSummary";
import SkillDepth from "./SkillDepth";
import type { Skill } from "./SkillTile";
import { CardButtons, focusRing, label, Reveal } from "./card";
import { useSite } from "./SiteData";

export default function SkillCard({
  skill,
  group,
  links,
  steps,
  onClose,
  onPick,
  onStep,
}: {
  skill: Skill;
  group: string;
  links: Links;
  steps?: Steps;
  onClose: () => void;
  onPick: (name: string) => void;
  onStep: (direction: "previous" | "next") => void;
}) {
  let order = 0;
  const next = () => order++;
  const { projects, jobs, related } = links;
  const certs = useSite().certifications.get(skill.name) ?? [];
  // A skill in no project or job, with no certificate, has nothing for the
  // right column, so its words and picture move there next to the logo
  const side = projects.length > 0 || jobs.length > 0 || certs.length > 0;

  const logo = (
    <Reveal
      order={next()}
      data-skill-logo
      className={`flex items-center justify-center aspect-video rounded-xl border border-neutral-100 bg-neutral-50 overflow-hidden ${side ? "mb-5" : ""}`}
    >
      <Image
        src={skill.imgpath}
        alt=""
        width={350}
        height={1}
        className="w-[46%] h-[75%] object-contain"
        draggable={false}
      />
    </Reveal>
  );

  // The name, what I used it for, how far I've taken it, and what goes with it
  const about = (
    <>
      <Reveal order={next()}>
        <h2 className="font-mono font-light tracking-tight text-3xl break-words">
          {skill.name}
        </h2>
      </Reveal>
      <Reveal order={next()}>
        <p className="text-sm text-neutral-500 mt-1.5 mb-4">{group}</p>
      </Reveal>
      {skill.note && (
        <Reveal order={next()}>
          <p className="text-lg leading-relaxed text-neutral-800 mb-6">
            {skill.note}
          </p>
        </Reveal>
      )}
      <Reveal order={next()} className="mb-6 last:mb-0">
        <SkillDepth
          name={skill.name}
          level={skill.proficiency}
          parts={skill.parts}
          used={skill.used}
          projects={projects.length}
          jobs={jobs.length}
        />
      </Reveal>
      {related.length > 0 && (
        <>
          <Reveal order={next()}>
            <p className={label}>Often used with</p>
          </Reveal>
          <Reveal
            order={next()}
            data-related
            className="flex flex-wrap gap-2 mb-6"
          >
            {related.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => onPick(name)}
                className={`px-3 py-1 border border-neutral-300 bg-white font-mono text-[13px] font-medium text-neutral-800 hover:bg-slate-100 ${focusRing}`}
              >
                {name}
              </button>
            ))}
          </Reveal>
        </>
      )}
    </>
  );

  return (
    <div role="region" aria-label={skill.name} className="relative">
      <CardButtons
        name={skill.name}
        kind="skill"
        steps={steps}
        onClose={onClose}
        onStep={onStep}
      />

      <div
        data-skill-panel
        className={`grid grid-cols-1 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-6 md:gap-10 p-5 pt-16 md:px-8 md:pt-7 md:pb-8 ${side ? "" : "md:min-h-[calc(100vh-142px)] md:content-center"}`}
      >
        {side ? (
          <div>
            {logo}
            {about}
          </div>
        ) : (
          <>
            <div>{logo}</div>
            <div>{about}</div>
          </>
        )}

        {side && (
          <div>
            {projects.length > 0 && (
              <>
                <Reveal order={next()}>
                  <p className={label}>
                    {projects.length === 1
                      ? "1 project"
                      : `${projects.length} projects`}
                  </p>
                </Reveal>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {projects.map((project) => (
                    <Reveal key={project.title} order={next()}>
                      <Link
                        href={`/Projects#${slugify(project.title)}`}
                        className={`flex flex-col gap-1.5 h-full px-4 py-3.5 rounded-xl border border-neutral-200 bg-white hover:border-neutral-400 ${focusRing}`}
                      >
                        <ProjectSummary project={project} />
                      </Link>
                    </Reveal>
                  ))}
                </div>
                {/* The way to the Projects page sits right under the projects it leads to */}
                <Reveal order={next()} className="mt-3 mb-7">
                  <Link
                    href={`/Projects?skill=${encodeURIComponent(skill.name)}`}
                    className={`inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-900 ${focusRing}`}
                  >
                    {projects.length === 1
                      ? "See it on the Projects page"
                      : `See all ${projects.length} on the Projects page`}
                    <ArrowRight aria-hidden className="w-3.5 h-3.5" />
                  </Link>
                </Reveal>
              </>
            )}
            {jobs.length > 0 && (
              <>
                <Reveal order={next()}>
                  <p className={label}>Work</p>
                </Reveal>
                {jobs.map((job) => (
                  <Reveal
                    key={job.title}
                    order={next()}
                    className="flex items-center gap-3.5 py-2.5 border-b border-neutral-100"
                  >
                    <Image
                      src={job.logo}
                      alt=""
                      width={36}
                      height={36}
                      className="w-9 h-9 object-contain"
                    />
                    <span>
                      <b className="block text-[15px]">{job.title}</b>
                      <span className="text-[13px] text-neutral-500">
                        {job.positions[0]}, {job.dates.join(" – ")}
                      </span>
                    </span>
                  </Reveal>
                ))}
              </>
            )}
            {certs.length > 0 && (
              <>
                {/* The project grid already leaves room below it */}
                <Reveal
                  order={next()}
                  className={jobs.length > 0 ? "mt-7" : ""}
                >
                  <p className={label}>Certifications</p>
                </Reveal>
                <Reveal order={next()}>
                  <div data-certs className="flex flex-col gap-2">
                    {certs.map((cert) => (
                      <a
                        key={cert.code}
                        href={cert.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`flex items-center gap-3 py-2 pl-2 pr-3.5 rounded-xl border border-neutral-200 bg-white hover:border-neutral-400 ${focusRing}`}
                      >
                        <Image
                          src={cert.badge}
                          alt=""
                          width={44}
                          height={44}
                          className="w-11 h-11 object-contain"
                        />
                        <span className="flex-1 min-w-0">
                          <b className="block text-[15px] leading-snug">
                            {cert.name}
                          </b>
                          <span className="text-[13px] text-neutral-500">
                            {cert.code}, on Microsoft Learn
                          </span>
                          <span className="sr-only"> (opens in a new tab)</span>
                        </span>
                        <ArrowUpRight
                          aria-hidden
                          className="shrink-0 w-4 h-4 text-neutral-400"
                        />
                      </a>
                    ))}
                  </div>
                </Reveal>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
