// Small pieces the Projects page and the skill cards share. Kept free of
// imports so it can be tested with `node --test`.

// When I worked on a project: still planning, one month, or a range
export function when(project: { startDate: string; endDate?: string }) {
  if (project.startDate === "") return "Planning";
  if (!project.endDate || project.endDate === project.startDate)
    return project.startDate;
  return `${project.startDate} – ${project.endDate}`;
}

// What the button on a project's card says, from where its link goes
export function linkLabel(url: string | undefined): string | null {
  if (!url) return null;
  let link: URL;
  try {
    link = new URL(url);
  } catch {
    return null;
  }
  const host = link.hostname.replace(/^www\./, "");
  if (host === "github.com")
    return link.pathname.includes("/pull/")
      ? "See the pull request on GitHub"
      : "See it on GitHub";
  if (host === "arxiv.org") return "Read it on arXiv";
  return `Visit ${host}`;
}

// Whether a project lists a tech. Typed loosely on purpose: a project with
// no tech has an empty list, which TypeScript can't call includes on
export function uses(project: { tech: string[] }, name: string) {
  return project.tech.includes(name);
}

// Other projects built with the same things, most in common first. Ties
// keep the order I put my projects in.
export function relatedProjects<P extends { title: string; tech: string[] }>(
  projects: P[],
  title: string,
  max = 4,
): P[] {
  const self = projects.find((project) => project.title === title);
  if (!self) return [];
  return projects
    .filter((project) => project !== self)
    .map((project, index) => ({
      project,
      index,
      shared: project.tech.filter((name) => self.tech.includes(name)).length,
    }))
    .filter((item) => item.shared > 0)
    .sort((a, b) => b.shared - a.shared || a.index - b.index)
    .slice(0, max)
    .map((item) => item.project);
}

// A link to a skill's card. By name rather than slug, as C, C++ and C#
// would all slug to "c"
export function skillHref(name: string) {
  return `/Skills#${encodeURIComponent(name)}`;
}

// The skill a link's hash points at, if it's one of mine
export function skillForHash(hash: string, names: string[]): string | null {
  let name: string;
  try {
    name = decodeURIComponent(hash.replace(/^#/, ""));
  } catch {
    return null;
  }
  return names.includes(name) ? name : null;
}
