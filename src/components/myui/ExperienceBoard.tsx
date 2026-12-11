"use client";
import { CSSProperties, useCallback, useEffect, useMemo, useState } from "react";
import { slugify } from "@/lib/skillLinks";
import { MARK, timeline } from "@/lib/timeline";
import { useCardFlip } from "@/lib/useCardFlip";
import ExperienceTile, { Mark, Rail } from "./ExperienceTile";
import { useSite } from "./SiteData";

// A skill being followed across the jobs, and the tile it was picked on
type Thread = { skill: string; from: string };

// My jobs as tiles either side of a line, newest first. Each one opens into
// its card in place, like the skills and projects do. My education marks the
// line where it meets the jobs: the degree I'm doing now, and graduating
export default function ExperienceBoard() {
  const { jobMarks, jobs, jobsUsing, skillsAt } = useSite();
  const titles = useMemo(() => jobs.map((job) => job.title), [jobs]);
  const { open, steps, show, step, close, registerFace } = useCardFlip(titles);
  const at = open === null ? null : titles.indexOf(open);
  const marked = useMemo(() => jobMarks.map((mark) => mark.at), [jobMarks]);
  const { places, rows, below, line } = timeline(jobs.length, at, marked);
  const lead = marked.includes(0);

  // Pointing at a skill's logo on a tile keeps the jobs that used it lit
  // and fades the rest. A tap anywhere else lets go of it on a touch screen
  const [thread, setThread] = useState<Thread | null>(null);
  const onThread = useCallback(
    (skill: string | null, from?: string) =>
      setThread(skill && from ? { skill, from } : null),
    [],
  );
  useEffect(() => {
    if (!thread) return;
    const away = (event: PointerEvent) => {
      if (!(event.target as Element).closest?.("[data-skill-logo]"))
        setThread(null);
    };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [thread]);
  const usedAt = thread ? jobsUsing(thread.skill).length : 0;

  // A link from elsewhere, like /Experience#syslab-ai on Education, opens
  // that job's card. The # is cleared after, so a reload starts closed
  useEffect(() => {
    const follow = () => {
      const id = window.location.hash.slice(1);
      const job = jobs.find((item) => slugify(item.title) === id);
      if (!job) return;
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
      show(job.title);
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [jobs, show]);

  // The job whose card just closed, so its dot waits for the tile to get
  // back before showing (see .timeline-rail[data-back])
  const [shown, setShown] = useState(open);
  const [back, setBack] = useState<string | null>(null);
  if (open !== shown) {
    setBack(shown);
    setShown(open);
    setThread(null);
  }

  return (
    <ol
      data-timeline
      className="timeline"
      data-lead={lead || undefined}
      style={
        {
          ...(rows ? { "--rows": rows } : {}),
          "--below": `${below}px`,
          "--lead-space": `${MARK.leadSpace}px`,
          "--mark-lead": `${MARK.lead}px`,
          "--mark-wide": `${MARK.wide}px`,
          "--mark-narrow": `${MARK.narrow}px`,
          "--mark-space": `${MARK.narrowSpace}px`,
        } as CSSProperties
      }
    >
      {line && (
        <li
          aria-hidden
          data-flip="timeline line"
          data-line
          className="timeline-spine"
          style={
            {
              "--line-wide": line.wide.rows,
              "--line-wide-top": `${line.wide.top}px`,
              "--line-wide-bottom": `${line.wide.bottom}px`,
              "--line-narrow": line.narrow.rows,
              "--line-narrow-top": `${line.narrow.top}px`,
              "--line-narrow-bottom": `${line.narrow.bottom}px`,
            } as CSSProperties
          }
        />
      )}
      {jobs.map((job, index) => {
        const place = places[index];
        const isOpen = index === at;
        const mark = jobMarks.find((item) => item.at === index);
        const uses = thread
          ? (skillsAt.get(job.title) ?? []).includes(thread.skill)
          : false;
        return (
          <li
            key={job.title}
            data-side={place.side}
            data-open={isOpen || undefined}
            data-marked={mark ? (index === 0 ? "lead" : "mark") : undefined}
            data-dim={(thread && !uses) || undefined}
            style={
              { "--row": place.row, "--row-sm": index + 1 } as CSSProperties
            }
          >
            {mark && <Mark name={job.title} mark={mark} />}
            {!isOpen && <Rail name={job.title} back={job.title === back} />}
            <ExperienceTile
              job={job}
              open={isOpen}
              steps={isOpen ? steps : undefined}
              thread={uses ? thread!.skill : null}
              label={
                thread?.from === job.title
                  ? `${thread.skill}, used at ${usedAt} job${usedAt === 1 ? "" : "s"}`
                  : null
              }
              registerFace={registerFace}
              onOpen={show}
              onClose={close}
              onStep={step}
              onThread={onThread}
            />
          </li>
        );
      })}
    </ol>
  );
}
