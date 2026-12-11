"use client";
import { CSSProperties, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { duration, during, month, progress } from "@/lib/career";
import type { Project, School } from "@/lib/content";
import { slugify } from "@/lib/skillLinks";
import { focusRing, REVEAL } from "./card";
import { useSite } from "./SiteData";

// How many projects a school shows before "+N more"
const SHOWN = 6;
// The schools come in one after another, each line drawing down after its
// tile
const STEP = 120;

// Newest first, by the month each one started. Ones without a start date
// can't be placed, so they're left out
const started = (projects: Project[]) =>
  projects
    .filter((project) => month(project.startDate) !== null)
    .sort((a, b) => month(b.startDate)! - month(a.startDate)!);

const label = "text-[13px] leading-[18px] text-neutral-500";
const chip = `inline-flex items-center rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-[13px] leading-[18px] text-neutral-800 transition-colors duration-150 hover:border-neutral-400 hover:bg-neutral-50 ${focusRing}`;

// My schools on a line, newest first, like the jobs on Experience. Each one
// says what I got out of it, and links to the jobs and projects I started
// while I was there
export default function Schools() {
  const { schools } = useSite().education;
  return (
    <ol data-schools role="list" className="flex flex-col gap-6">
      {schools.map((school, index) => (
        <SchoolItem
          key={school.title}
          school={school}
          index={index}
          last={index === schools.length - 1}
        />
      ))}
    </ol>
  );
}

function SchoolItem({
  school,
  index,
  last,
}: {
  school: School;
  index: number;
  last: boolean;
}) {
  const { jobs, projects } = useSite();
  const current = school.endDate.includes("(Expected)");
  const time = duration(school.startDate, school.endDate);
  const dates = `${school.startDate} – ${school.endDate}`;
  const results = school.desc ? school.desc.split(", ") : [];
  const worked = during(
    school.startDate,
    school.endDate,
    jobs,
    (job) => job.dates[0],
  );
  const built = during(
    school.startDate,
    school.endDate,
    started(projects),
    (project) => project.startDate,
  );
  const delay = REVEAL + index * STEP;

  return (
    <li
      data-school={school.title}
      data-current={current || undefined}
      className="school skill-reveal"
      style={{ animationDelay: `${delay}ms` } as CSSProperties}
    >
      <span data-school-dot aria-hidden className="school-dot" />
      {!last && (
        <span
          data-school-line
          aria-hidden
          className="school-line"
          style={{ animationDelay: `${delay + 150}ms` }}
        />
      )}
      <div
        data-school-tile
        className="rounded-xl border border-neutral-200 bg-white p-5 md:p-6"
      >
        <div className="flex items-start gap-4">
          <span className="flex-none flex items-center justify-center w-11 h-11 md:w-12 md:h-12 rounded-xl border border-neutral-200 bg-white p-1.5">
            <Image
              src={school.logo}
              alt=""
              width={48}
              height={48}
              className="w-full h-full object-contain"
              draggable={false}
            />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-4">
              <h2
                data-school-title
                className="text-[17px] md:text-lg leading-6 font-semibold text-neutral-950"
              >
                {school.title}
              </h2>
              <span className="hidden md:block shrink-0 text-[13px] leading-[18px] text-neutral-500">
                <span data-school-dates>{dates}</span>
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-4 mt-0.5">
              <span data-school-place className={label}>
                {school.location}
              </span>
              {time && (
                <span
                  data-school-duration
                  className="hidden md:block shrink-0 text-[13px] leading-[18px] text-neutral-500"
                >
                  {time}
                </span>
              )}
            </div>
            {/* On a phone the dates go under the place, with how long it
                ran after them */}
            <p className="md:hidden text-[13px] leading-[18px] text-neutral-500 mt-0.5">
              <span data-school-dates>{dates}</span>
              {time && (
                <span data-school-duration className="ml-2.5 text-neutral-500">
                  {time}
                </span>
              )}
            </p>
          </div>
        </div>

        {results.length > 0 && (
          <p data-school-result className="flex flex-wrap gap-2 mt-4 md:ml-16">
            {results.map((result) => (
              <span
                key={result}
                className="bg-neutral-100 px-3 py-1 text-[13px] leading-[18px] font-medium text-neutral-800"
              >
                {result}
              </span>
            ))}
          </p>
        )}

        {current && <Progress school={school} />}

        {(worked.length > 0 || built.length > 0) && (
          <div className="mt-5 pt-4 border-t border-neutral-100 md:ml-16 flex flex-col gap-3">
            <p className={label}>
              {current ? "Since I started" : "While I studied here"}
            </p>
            {worked.length > 0 && (
              <Row name={worked.length === 1 ? "Job" : "Jobs"}>
                <ul
                  data-school-jobs
                  role="list"
                  className="flex flex-wrap gap-2"
                >
                  {worked.map((job) => (
                    <li key={job.title}>
                      <Link
                        href={`/Experience#${slugify(job.title)}`}
                        className={`${chip} gap-2`}
                      >
                        <Image
                          src={job.logo}
                          alt=""
                          width={job.wideLogo ? 36 : 18}
                          height={18}
                          className={`${job.wideLogo ? "w-9" : "w-[18px]"} h-[18px] object-contain`}
                          draggable={false}
                        />
                        {job.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </Row>
            )}
            {built.length > 0 && (
              <Row name={built.length === 1 ? "Project" : "Projects"}>
                <Projects built={built} />
              </Row>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

// A label beside its chips on a wide screen, above them on a phone
function Row({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col md:flex-row md:items-start gap-1.5 md:gap-4">
      <span className={`${label} md:w-16 md:flex-none md:pt-[5px]`}>
        {name}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

// The newest few, and the rest behind "+N more". Showing them moves focus
// to the first new one, so a keyboard carries on from where it was
function Projects({ built }: { built: Project[] }) {
  const [all, setAll] = useState(false);
  const first = useRef<HTMLAnchorElement>(null);
  const shown = all ? built : built.slice(0, SHOWN);
  const hidden = built.length - SHOWN;

  useEffect(() => {
    if (all) first.current?.focus();
  }, [all]);

  return (
    <ul data-school-projects role="list" className="flex flex-wrap gap-2">
      {shown.map((project, index) => (
        <li
          key={project.title}
          className={index >= SHOWN ? "skill-reveal" : undefined}
          style={
            index >= SHOWN
              ? { animationDelay: `${(index - SHOWN) * 25}ms` }
              : undefined
          }
        >
          <Link
            ref={index === SHOWN ? first : undefined}
            href={`/Projects#${slugify(project.title)}`}
            className={chip}
          >
            {project.title}
          </Link>
        </li>
      ))}
      {!all && hidden > 0 && (
        <li>
          <button
            type="button"
            data-more-projects
            onClick={() => setAll(true)}
            className={`${chip} border-dashed text-neutral-600`}
          >
            +{hidden} more
          </button>
        </li>
      )}
    </ul>
  );
}

// How far into the degree I am. Worked out in the browser, so it's never a
// month out of date the way a page built ahead of time would be
function Progress({ school }: { school: School }) {
  const [at, setAt] = useState<ReturnType<typeof progress>>(null);
  useEffect(() => {
    setAt(progress(school.startDate, school.endDate, new Date()));
  }, [school.startDate, school.endDate]);
  if (!at) return null;
  return (
    <div className="mt-5 md:ml-16">
      {/* Only how far in: the dates above already say when it ends */}
      <div className="text-[13px] leading-[18px]">
        <span data-school-now className="font-medium text-neutral-900">
          Month {at.month} of {at.of}
        </span>
      </div>
      <div data-progress className="mt-2 h-1.5 bg-neutral-100 overflow-hidden">
        <div
          data-progress-bar
          className="school-progress h-full bg-neutral-900"
          style={{ width: `${(at.month / at.of) * 100}%` }}
        />
      </div>
    </div>
  );
}
