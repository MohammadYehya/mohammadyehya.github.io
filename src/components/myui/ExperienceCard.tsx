"use client";
import { CSSProperties, ReactNode, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { duration } from "@/lib/career";
import { skillHref } from "@/lib/projects";
import { slugify } from "@/lib/skillLinks";
import type { Job } from "@/lib/skillData";
import type { Steps } from "@/lib/useCardFlip";
import JobLogo from "./JobLogo";
import type { Demo } from "./ProjectDemo";
import { CardButtons, focusRing, label, Reveal, revealDelay } from "./card";
import { useSite } from "./SiteData";

// A point with the part that matters set in bold, and the project it names
// (if any) linked to its card on Projects
function Point({
  text,
  bold,
  project,
}: {
  text: string;
  bold?: string;
  project?: string;
}) {
  const marks = [
    { part: bold, kind: "bold" },
    { part: project, kind: "project" },
  ]
    .map((mark) => ({ ...mark, at: mark.part ? text.indexOf(mark.part) : -1 }))
    .filter((mark) => mark.at !== -1)
    .sort((a, b) => a.at - b.at);
  const out: ReactNode[] = [];
  let from = 0;
  for (const { part, kind, at } of marks) {
    // The publish stops a point whose bold text and project overlap, so this never skips one
    if (!part || at < from) continue;
    out.push(text.slice(from, at));
    out.push(
      kind === "bold" ? (
        <b key={at} className="font-semibold text-neutral-900">
          {part}
        </b>
      ) : (
        <Link
          key={at}
          href={`/Projects#${slugify(part)}`}
          title="Opens its card on Projects"
          className={`text-neutral-900 underline decoration-neutral-300 underline-offset-[3px] hover:decoration-neutral-900 rounded-sm ${focusRing}`}
        >
          {part}
        </Link>
      ),
    );
    from = at + part.length;
  }
  out.push(text.slice(from));
  return <>{out}</>;
}

// The project's demo, playing once the card has opened and only while it's
// on screen. Never for people who ask for less motion: they get its still
function JobDemo({ demo }: { demo: Demo }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = video.current;
    if (!element || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    let seen = true;
    let ready = false;
    const update = () => {
      if (seen && ready) element.play().catch(() => {});
      else element.pause();
    };
    const start = setTimeout(() => {
      ready = true;
      update();
    }, 450);
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      update();
    });
    watch.observe(element);
    return () => {
      clearTimeout(start);
      watch.disconnect();
      element.pause();
    };
  }, []);
  return (
    <video
      ref={video}
      src={demo.file}
      poster={demo.poster}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden
      className="block w-full aspect-[1100/574] object-cover bg-[#222424]"
    />
  );
}

// What a point or a tool being pointed at lights up: the tools a point
// names, or the points that name a tool. Nothing dims if there's nothing to
// light
type Pointed = { point: number } | { tool: string } | null;

export default function ExperienceCard({
  job,
  steps,
  onClose,
  onStep,
}: {
  job: Job;
  steps?: Steps;
  onClose: () => void;
  onStep: (direction: "previous" | "next") => void;
}) {
  const {
    certifications,
    jobs,
    jobsUsing,
    pointSkills,
    projects,
    skillLogos,
    skillsAt,
  } = useSite();
  let order = 0;
  const next = () => order++;
  const skills = skillsAt.get(job.title) ?? [];
  const named = job.points.map((point) => pointSkills(point.text));
  const project = job.project
    ? projects.find((item) => item.title === job.project)
    : undefined;
  const demo = project?.demo;
  const at = jobs.findIndex((item) => item.title === job.title);
  const newer = jobs[at - 1];
  const older = jobs[at + 1];
  const time = duration(job.dates[0], job.dates[1]);

  const [pointed, setPointed] = useState<Pointed>(null);
  const litTools =
    pointed && "point" in pointed ? named[pointed.point] : undefined;
  const litPoints =
    pointed && "tool" in pointed
      ? named.flatMap((names, index) =>
          names.includes(pointed.tool) ? [index] : [],
        )
      : undefined;
  const pointState = (index: number) => {
    if (pointed && "point" in pointed)
      return pointed.point === index ? "lit" : null;
    if (litPoints?.length) return litPoints.includes(index) ? "lit" : "dim";
    return null;
  };
  const toolState = (name: string) => {
    if (pointed && "tool" in pointed)
      return pointed.tool === name ? "lit" : null;
    if (litTools?.length) return litTools.includes(name) ? "lit" : "dim";
    return null;
  };
  const leave = () => setPointed(null);

  return (
    <div
      role="region"
      aria-label={job.title}
      className="relative"
      style={{ "--brand": job.brand } as CSSProperties}
    >
      <CardButtons
        name={job.title}
        kind="job"
        steps={steps}
        onClose={onClose}
        onStep={onStep}
      />

      <div data-job-panel className="p-5 pt-16 md:px-9 md:pt-8 md:pb-7">
        {/* Kept clear of the buttons in the corner */}
        <Reveal
          order={next()}
          className="flex items-center gap-3.5 md:gap-[18px] md:pr-36"
        >
          <JobLogo src={job.logo} wide={job.wideLogo} size={76} />
          <div className="min-w-0">
            <h2 className="font-light tracking-tight text-[26px] md:text-[34px] leading-[1.1] break-words">
              {job.title}
            </h2>
            <p className="mt-1.5 text-[15px] md:text-base text-neutral-700">
              {job.positions[0]}
            </p>
            {/* The dates never break in two */}
            <p data-job-meta className="mt-0.5 text-sm text-neutral-500">
              <span data-card-dates className="whitespace-nowrap">
                {job.dates.join(" – ")}
              </span>
              {time && `, ${time}`}, {job.location}
            </p>
          </div>
        </Reveal>

        {/* What I did on the left. On the right the project I built there,
            if it was all one, and the tools */}
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-7 md:gap-9 mt-8">
          <div>
            <Reveal order={next()}>
              <p className={label}>What I did</p>
            </Reveal>
            <ul
              data-job-points
              role="list"
              className="flex flex-col gap-1 -ml-3.5"
            >
              {job.points.map((point, index) => {
                const state = pointState(index);
                return (
                  <li
                    key={point.text}
                    data-lit={state === "lit" || undefined}
                    data-dim={state === "dim" || undefined}
                    onPointerEnter={() => setPointed({ point: index })}
                    onPointerLeave={leave}
                    className="job-point skill-reveal"
                    style={revealDelay(next())}
                  >
                    <p className="flex-1 m-0">
                      <Point
                        text={point.text}
                        bold={point.bold}
                        project={point.project}
                      />
                    </p>
                    {named[index].length > 0 && (
                      <span
                        data-point-tools
                        className="flex shrink-0 gap-1.5 pt-1"
                      >
                        {named[index]
                          .filter((name) => skillLogos.has(name))
                          .map((name) => (
                            <Image
                              key={name}
                              src={skillLogos.get(name)!}
                              alt={name}
                              title={name}
                              width={20}
                              height={20}
                              className="w-5 h-5 object-contain"
                            />
                          ))}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
          <div>
            {project && demo && (
              <>
                <Reveal order={next()}>
                  <p className={label}>What I built there</p>
                </Reveal>
                <Reveal order={next()} className="mb-7">
                  <Link
                    data-job-project
                    href={`/Projects#${slugify(project.title)}`}
                    className={`block overflow-hidden rounded-xl border border-neutral-200 bg-white hover:border-neutral-400 ${focusRing}`}
                  >
                    <JobDemo demo={demo} />
                    <span className="block px-4 py-3">
                      <b className="block text-[15px]">{project.title}</b>
                      <span className="text-[13px] text-neutral-500">
                        {project.type}. Opens its card on Projects
                      </span>
                    </span>
                  </Link>
                </Reveal>
              </>
            )}
            <Reveal order={next()}>
              <p className={label}>Tools I used</p>
            </Reveal>
            {/* Each one opens its card on the Skills page. Under its name, its
                certifications, or else the other jobs I used it at */}
            <div data-job-chips className="grid grid-cols-2 gap-2">
              {skills.map((name) => {
                const logo = skillLogos.get(name);
                const certs = certifications.get(name) ?? [];
                const also = jobsUsing(name).filter(
                  (other) => other.title !== job.title,
                );
                const state = toolState(name);
                return (
                  <Link
                    key={name}
                    href={skillHref(name)}
                    data-lit={state === "lit" || undefined}
                    data-dim={state === "dim" || undefined}
                    onPointerEnter={() => setPointed({ tool: name })}
                    onPointerLeave={leave}
                    onFocus={() => setPointed({ tool: name })}
                    onBlur={leave}
                    className={`job-tool skill-reveal ${focusRing}`}
                    style={revealDelay(next())}
                  >
                    <span className="job-tool-icon">
                      {logo && (
                        <Image
                          src={logo}
                          alt=""
                          width={22}
                          height={22}
                          className="w-[22px] h-[22px] object-contain"
                        />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span
                        data-tool-name
                        className="block truncate text-sm font-medium leading-tight text-neutral-900"
                      >
                        {name}
                      </span>
                      {certs.length > 0 ? (
                        <span data-tool-certs className="job-tool-sub">
                          {certs.map((cert) => (
                            <Image
                              key={cert.code}
                              src={cert.badge}
                              alt={cert.name}
                              title={`${cert.name} (${cert.code})`}
                              width={20}
                              height={20}
                              className="w-5 h-5 object-contain"
                            />
                          ))}
                          <span>
                            {certs.length} certification
                            {certs.length === 1 ? "" : "s"}
                          </span>
                        </span>
                      ) : (
                        also.length > 0 && (
                          <span data-tool-also className="job-tool-sub">
                            <span>Also at</span>
                            {/* The box sits round the logo rather than on it, so greying the logo leaves the box alone */}
                            {also.map((other) => (
                              <span
                                key={other.title}
                                title={other.title}
                                className={`flex ${other.wideLogo ? "w-9" : "w-[18px]"} h-[18px] p-px border border-neutral-200 bg-white`}
                              >
                                <Image
                                  src={other.logo}
                                  alt={other.title}
                                  width={other.wideLogo ? 36 : 18}
                                  height={18}
                                  className="w-full h-full object-contain"
                                />
                              </span>
                            ))}
                          </span>
                        )
                      )}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* The jobs either side, newest first like the page */}
        {(newer || older) && (
          <Reveal
            order={next()}
            data-job-nav
            className="flex flex-col md:flex-row justify-between gap-3 mt-8 pt-5 border-t border-neutral-100"
          >
            {newer && (
              <button
                type="button"
                data-go="previous"
                onClick={() => onStep("previous")}
                className={`job-go ${focusRing}`}
              >
                <JobBadge job={newer} />
                <span>
                  <small>After this</small>
                  <strong>{newer.title}</strong>
                </span>
              </button>
            )}
            {older && (
              <button
                type="button"
                data-go="next"
                onClick={() => onStep("next")}
                className={`job-go md:ml-auto md:flex-row-reverse md:text-right ${focusRing}`}
              >
                <JobBadge job={older} />
                <span>
                  <small>Before this</small>
                  <strong>{older.title}</strong>
                </span>
              </button>
            )}
          </Reveal>
        )}
      </div>
    </div>
  );
}

function JobBadge({ job }: { job: Job }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center h-10 ${job.wideLogo ? "w-[68px]" : "w-10"} p-1.5 border border-neutral-200 bg-white`}
    >
      <Image
        src={job.logo}
        alt=""
        width={job.wideLogo ? 64 : 32}
        height={32}
        className="w-full h-full object-contain"
      />
    </span>
  );
}
