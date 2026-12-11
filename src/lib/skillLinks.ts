// Works out where each skill was used. Kept free of imports so it can be
// tested on its own with `node --test`.

export type SkillLinks<P, J> = {
  projects: P[];
  jobs: J[];
  related: string[];
  summary: string;
};

export function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

export function summarise(projects: number, jobs: number): string {
  const parts: string[] = [];
  if (projects > 0) parts.push(plural(projects, "project"));
  if (jobs > 0) parts.push(plural(jobs, "job"));
  return parts.join(", ");
}

// Where a skill is first named in some text, or -1. "C" shouldn't match
// "C++" or "C#", and "Java" shouldn't match "Javascript"
export function firstMention(text: string, term: string): number {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // The character before is matched and stepped over rather than looked behind at, which Safari before 16.4
  // can't read
  const found = new RegExp(
    `(^|[^A-Za-z0-9+#])${escaped}(?![A-Za-z0-9+#])`,
    "i"
  ).exec(text);
  return found ? found.index + found[1].length : -1;
}

export function mentions(text: string, term: string): boolean {
  return firstMention(text, term) !== -1;
}

// Names in my job descriptions that are spelled differently from the skill
export const aliases: Record<string, string[]> = {
  "Next.js": ["NextJS"],
  "Express.js": ["ExpressJS"],
  "Node.js": ["NodeJS"],
  "Three.js": ["ThreeJS"],
  "Tailwind CSS": ["TailwindCSS", "Tailwind"],
  "x86 Assembly": ["MASM"],
};

// The skills I used at a job: the ones its text names, in the order it names
// them, then the ones in its tech list that the text doesn't. The skill
// cards read this too, so the two pages always agree
export function jobSkills(
  job: { text: string; tech?: string[] },
  skills: string[],
  aliases: Record<string, string[]>
): string[] {
  const named = skills
    .map((name) => {
      const found = [name, ...(aliases[name] ?? [])]
        .map((term) => firstMention(job.text, term))
        .filter((at) => at !== -1);
      return { name, at: found.length ? Math.min(...found) : -1 };
    })
    .filter((skill) => skill.at !== -1)
    .sort((a, b) => a.at - b.at)
    .map((skill) => skill.name);
  const listed = (job.tech ?? []).filter(
    (name) => skills.includes(name) && !named.includes(name)
  );
  return [...new Set([...named, ...listed])];
}

const MAX_RELATED = 6;

export function buildSkillLinks<
  P extends { tech: string[] },
  J extends { text: string; tech?: string[] }
>(
  skills: string[],
  projects: P[],
  jobs: J[],
  aliases: Record<string, string[]>
): Map<string, SkillLinks<P, J>> {
  const known = new Set(skills);
  const links = new Map<string, SkillLinks<P, J>>();
  const used = new Map(
    jobs.map((job) => [job, new Set(jobSkills(job, skills, aliases))])
  );

  for (const name of skills) {
    const usedIn = projects.filter((project) => project.tech.includes(name));
    const workedAt = jobs.filter((job) => used.get(job)!.has(name));
    if (usedIn.length === 0 && workedAt.length === 0) continue;

    const shared = new Map<string, number>();
    for (const project of usedIn) {
      for (const other of project.tech) {
        if (other === name || !known.has(other)) continue;
        shared.set(other, (shared.get(other) ?? 0) + 1);
      }
    }
    const related = [...shared.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, MAX_RELATED)
      .map(([other]) => other);

    links.set(name, {
      projects: usedIn,
      jobs: workedAt,
      related,
      summary: summarise(usedIn.length, workedAt.length),
    });
  }
  return links;
}

// The skills either side of this one, going round at the ends, so a card
// can step to the next one without closing
export function neighbours(
  names: string[],
  name: string
): { previous: string; next: string } | null {
  const at = names.indexOf(name);
  if (at === -1 || names.length < 2) return null;
  return {
    previous: names[(at - 1 + names.length) % names.length],
    next: names[(at + 1) % names.length],
  };
}

// How a project fits together, from what the user sees to what it runs on.
// `tech` is from the project's tech list and `other` is anything that isn't
export type System = {
  stages: { role: string; tech: string[]; other?: string[] }[];
  runsOn?: string[];
};

// Keeps a project's diagram in step with its tech list
export function systemProblems(tech: string[], system: System): string[] {
  const problems: string[] = [];
  const roles = system.stages.map((stage) => stage.role);
  system.stages.forEach((stage, index) => {
    if (!stage.role) problems.push(`stage ${index + 1} has no role`);
    else if (roles.indexOf(stage.role) !== index)
      problems.push(`${stage.role} is used for more than one stage`);
    if (stage.tech.length === 0 && !stage.other?.length)
      problems.push(`stage ${index + 1} is empty`);
  });
  const shown = [
    ...system.stages.flatMap((stage) => stage.tech),
    ...(system.runsOn ?? []),
  ];
  for (const name of shown)
    if (!tech.includes(name))
      problems.push(`${name} is in the system but not the project's tech`);
  for (const name of tech)
    if (!shown.includes(name))
      problems.push(`${name} is in the project's tech but not the system`);
  return problems;
}
