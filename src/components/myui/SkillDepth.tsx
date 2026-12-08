import { Fragment } from "react";
import {
  CalendarCheck,
  FlaskConical,
  Hammer,
  PackageCheck,
} from "lucide-react";
import {
  CX,
  CY,
  H,
  SHORT_STEPS,
  STEPS,
  W,
  levelLine,
  placeParts,
  trailWidth,
} from "@/lib/depth";

// One symbol per step: tried it, built with it, shipped it, use it daily
const SYMBOLS = [FlaskConical, Hammer, PackageCheck, CalendarCheck];

// The steps I've reached, in a row, the latest in black. Each says what it is
// on hover. Small, it sits by the level line without its name
function StepTrail({
  level,
  small = false,
}: {
  level: number;
  small?: boolean;
}) {
  return (
    <span
      aria-hidden
      className="depth-trail"
      style={
        small ? undefined : { width: `calc(${trailWidth(level)} * var(--u))` }
      }
    >
      <span className="depth-trail-row">
        {SYMBOLS.slice(0, level).map((Symbol, i) => (
          <Fragment key={STEPS[i]}>
            {i > 0 && <span className="depth-trail-link" />}
            <span
              className="depth-step"
              data-now={i === level - 1 || undefined}
            >
              <Symbol className="depth-step-icon" />
              <span className="depth-tip">{STEPS[i]}</span>
            </span>
          </Fragment>
        ))}
      </span>
      <span className="depth-trail-name">{SHORT_STEPS[level - 1]}</span>
    </span>
  );
}

// The steps I've reached with a skill in the middle, and its parts around
// them, solid for the ones I've used. In a narrow column the box goes, the
// steps sit small by the level line and the parts show as a row (see
// .skill-depth in globals.css), so the card's height never depends on
// measuring anything
export default function SkillDepth({
  name,
  level,
  parts,
  used,
  projects,
  jobs,
}: {
  name: string;
  level: number;
  parts: string[];
  used: string[];
  projects: number;
  jobs: number;
}) {
  const pills = placeParts(parts);
  const line = levelLine(level, projects, jobs);
  const step = STEPS[level - 1];
  const notYet = parts.filter((part) => !used.includes(part));

  return (
    <div className="skill-depth" data-depth={level}>
      <div
        aria-hidden
        className="depth-box relative aspect-video rounded-xl border border-neutral-100 bg-neutral-50 overflow-hidden"
      >
        {/* Lines run from the middle, under the steps */}
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="absolute inset-0 w-full h-full"
        >
          {pills.map((pill) => (
            <line
              key={pill.label}
              className="depth-line"
              data-used={used.includes(pill.label) || undefined}
              x1={CX}
              y1={CY}
              x2={pill.x}
              y2={pill.y}
            />
          ))}
        </svg>
        {pills.map((pill) => (
          <span
            key={pill.label}
            data-part
            data-used={used.includes(pill.label) || undefined}
            className="depth-pill"
            style={{
              left: `${(pill.x / W) * 100}%`,
              top: `${(pill.y / H) * 100}%`,
            }}
          >
            {pill.label}
          </span>
        ))}
        <StepTrail level={level} />
      </div>
      <p className="depth-level flex items-center gap-2.5 mt-2.5 text-[13px] text-neutral-500">
        <StepTrail level={level} small />
        <span data-level-line>
          <b className="font-semibold text-black">{step}</b>
          {line.slice(step.length)}
        </span>
      </p>
      <div aria-hidden className="depth-chips">
        {parts.map((part) => (
          <span
            key={part}
            className="depth-chip"
            data-used={used.includes(part) || undefined}
          >
            {part}
          </span>
        ))}
      </div>
      <p className="sr-only">
        {used.length > 0 && `Parts of ${name} I've used: ${used.join(", ")}. `}
        {notYet.length > 0 && `Not yet: ${notYet.join(", ")}.`}
      </p>
    </div>
  );
}
