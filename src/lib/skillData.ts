import {
  MyCertifications,
  MyEducations,
  MyExperiences,
  MyProjects,
  MySkills,
} from "../../public/data/config";
import { marks } from "./career";
import { aliases, buildSkillLinks, jobSkills, SkillLinks } from "./skillLinks";

export type Project = (typeof MyProjects.content)[number];
// A line on a job's card: the part set in bold and the project it names, if
// any, are both in its text
export type JobPoint = { text: string; bold?: string; project?: string };
export type Job = Omit<(typeof MyExperiences.content)[number], "points"> & {
  points: JobPoint[];
  text: string;
};
export type Links = SkillLinks<Project, Job>;
export type Certification = (typeof MyCertifications)[number];

const skillNames = MySkills.content.flatMap((group) =>
  group.content.map((skill) => skill.name)
);

export const jobs: Job[] = MyExperiences.content.map((job) => ({
  ...job,
  text: job.points.map((point) => point.text).join(" "),
}));

// The skills I used at each job, by its title, in the order its tile shows them
export const skillsAt = new Map(
  jobs.map((job) => [job.title, jobSkills(job, skillNames, aliases)])
);

// The skills one point on a job's card names, in the order it names them
export const pointSkills = (text: string) =>
  jobSkills({ text }, skillNames, aliases);

// The jobs that used a skill, newest first
export const jobsUsing = (skill: string) =>
  jobs.filter((job) => skillsAt.get(job.title)?.includes(skill));

// Where my education meets the Experience page's line (see career.ts)
export const jobMarks = marks(jobs, MyEducations.content);

// For a skill in no project or job. Its card still opens, for its depth and parts
export const noLinks: Links = {
  projects: [],
  jobs: [],
  related: [],
  summary: "",
};

export const skillLinks: Map<string, Links> = buildSkillLinks(
  skillNames,
  MyProjects.content,
  jobs,
  aliases
);

// Each skill's logo, for drawing it outside its own tile
export const skillLogos = new Map(
  MySkills.content.flatMap((group) =>
    group.content.map((skill) => [skill.name, skill.imgpath] as const)
  )
);

export const certifications = new Map<string, Certification[]>();
for (const cert of MyCertifications)
  for (const skill of cert.skills)
    certifications.set(skill, [...(certifications.get(skill) ?? []), cert]);

// Logos and badges the skill cards show, so the page can load them before a
// card opens
export const cardImages = [
  ...new Set([
    ...MyProjects.content.map((project) => project.Logo),
    ...MyExperiences.content.map((job) => job.logo),
    ...MyCertifications.map((cert) => cert.badge),
  ]),
].filter((src): src is string => Boolean(src));
