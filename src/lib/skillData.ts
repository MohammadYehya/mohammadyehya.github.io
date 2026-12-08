import {
  MyCertifications,
  MyExperiences,
  MyProjects,
  MySkills,
} from "../../public/data/config";
import { buildSkillLinks, SkillLinks } from "./skillLinks";

export type Project = (typeof MyProjects.content)[number];
export type Job = (typeof MyExperiences.content)[number] & { text: string };
export type Links = SkillLinks<Project, Job>;
export type Certification = (typeof MyCertifications)[number];

// Names in my job descriptions that are spelled differently from the skill
const aliases: Record<string, string[]> = {
  NextJS: ["Next.js"],
  ExpressJS: ["Express.js"],
  NodeJS: ["Node.js"],
};

const skillNames = MySkills.content.flatMap((group) =>
  group.content.map((skill) => skill.name)
);

const jobs: Job[] = MyExperiences.content.map((job) => ({
  ...job,
  text: job.desc.join(" "),
}));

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
