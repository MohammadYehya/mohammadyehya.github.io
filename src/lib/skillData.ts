import type { Certification, JobEntry, Project, SiteData } from "./content";
import { marks } from "./career";
import { aliases, buildSkillLinks, jobSkills, type SkillLinks } from "./skillLinks";

export type { Certification, JobPoint, Project } from "./content";
export type Job = JobEntry & { text: string };
export type Links = SkillLinks<Project, Job>;

// The data, and everything the pages work out from it, once per visit
export type Site = SiteData & {
  jobs: Job[];
  // The skills I used at each job, by its title, in the order its tile shows them
  skillsAt: Map<string, string[]>;
  // The skills one point on a job's card names, in the order it names them
  pointSkills: (text: string) => string[];
  // The jobs that used a skill, newest first
  jobsUsing: (skill: string) => Job[];
  // Where my education meets the Experience page's line (see career.ts)
  jobMarks: ReturnType<typeof marks>;
  skillLinks: Map<string, Links>;
  // Each skill's logo, for drawing it outside its own tile
  skillLogos: Map<string, string>;
  certifications: Map<string, Certification[]>;
  // Logos and badges the skill cards show, so the page can load them before a
  // card opens
  cardImages: string[];
};

// For a skill in no project or job. Its card still opens, for its depth and parts
export const noLinks: Links = {
  projects: [],
  jobs: [],
  related: [],
  summary: "",
};

export function derive(data: SiteData): Site {
  const skillNames = data.skills.flatMap((group) =>
    group.content.map((skill) => skill.name)
  );

  const jobs: Job[] = data.experience.map((job) => ({
    ...job,
    text: job.points.map((point) => point.text).join(" "),
  }));

  const skillsAt = new Map(
    jobs.map((job) => [job.title, jobSkills(job, skillNames, aliases)])
  );

  const certifications = new Map<string, Certification[]>();
  for (const cert of data.education.certifications)
    for (const skill of cert.skills)
      certifications.set(skill, [...(certifications.get(skill) ?? []), cert]);

  return {
    ...data,
    jobs,
    skillsAt,
    pointSkills: (text) => jobSkills({ text }, skillNames, aliases),
    jobsUsing: (skill) =>
      jobs.filter((job) => skillsAt.get(job.title)?.includes(skill)),
    jobMarks: marks(jobs, data.education.schools),
    skillLinks: buildSkillLinks(skillNames, data.projects, jobs, aliases),
    skillLogos: new Map(
      data.skills.flatMap((group) =>
        group.content.map((skill) => [skill.name, skill.imgpath] as const)
      )
    ),
    certifications,
    cardImages: [
      ...new Set([
        ...data.projects.map((project) => project.Logo),
        ...data.experience.map((job) => job.logo),
        ...data.education.certifications.map((cert) => cert.badge),
      ]),
    ].filter((src): src is string => Boolean(src)),
  };
}
