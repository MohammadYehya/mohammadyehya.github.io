// Everything the site shows comes from my MohammadYehya repo, which publishes it as one data.json next to the
// logos, clips and CV. It's fetched once per visit, so a change there shows up without rebuilding the site.
// Only type imports, which leave nothing behind, so it can be tested with `node --test`.
import type { System } from "./skillLinks";

export type Profile = {
  name: string;
  lastname: string;
  email: string;
  phone: string;
  // Where I live, for the local time on the Contact page
  location: string;
  timeZone: string;
  profession: string;
  about: string;
  github: string;
  linkedin: string;
  // Where anyone can check all my certifications
  credentials: string;
};

export type Skill = {
  name: string;
  imgpath: string;
  // For the few logos whose letters the usual crop would cut. "bottom" sits the logo on the
  // tile's bottom edge so only its top runs off, "whole" fits all of it inside the tile
  logoFit?: "bottom" | "whole";
  note?: string;
  // 1 tried it, 2 built something with it, 3 shipped it, 4 use it daily
  proficiency: number;
  parts: string[];
  used: string[];
};

export type SkillGroup = { group: string; content: Skill[] };

export type Demo = {
  file: string;
  poster?: string;
  // The still copy of an animated svg, for people who ask for less motion
  still?: string;
  alt: string;
  credit?: { label: string; url: string }[];
};

export type Project = {
  title: string;
  Logo: string | null;
  type: string;
  description: string;
  summary: string;
  startDate: string;
  endDate: string;
  link: string;
  demo?: Demo;
  tech: string[];
  system?: System;
};

// A line on a job's card: the part set in bold and the project it names, if
// any, are both in its text
export type JobPoint = { text: string; bold?: string; project?: string };

export type JobEntry = {
  logo: string;
  wideLogo?: boolean;
  title: string;
  brand: string;
  positions: string[];
  location: string;
  dates: string[];
  headline: string;
  points: JobPoint[];
  tech?: string[];
  project?: string;
};

export type School = {
  logo: string;
  title: string;
  location: string;
  startDate: string;
  endDate: string;
  desc: string;
};

export type Certification = {
  name: string;
  code: string;
  group: string;
  badge: string;
  link: string;
  skills: string[];
};

export type SiteData = {
  profile: Profile;
  skills: SkillGroup[];
  projects: Project[];
  experience: JobEntry[];
  education: { schools: School[]; certifications: Certification[] };
  cv: string;
  // How much to darken a logo whose colours turn pale in grey, by its address. See --level in globals.css
  levels: Record<string, number>;
};

export const DATA_BASE = "/MohammadYehya/";

// The data names its files from its own folder; this puts its address in front
export function resolve(data: SiteData, base: string = DATA_BASE): SiteData {
  const at = (file: string) => base + file;
  return {
    ...data,
    skills: data.skills.map((group) => ({
      ...group,
      content: group.content.map((skill) => ({ ...skill, imgpath: at(skill.imgpath) })),
    })),
    projects: data.projects.map((project) => ({
      ...project,
      Logo: project.Logo && at(project.Logo),
      ...(project.demo && {
        demo: {
          ...project.demo,
          file: at(project.demo.file),
          ...(project.demo.poster && { poster: at(project.demo.poster) }),
          ...(project.demo.still && { still: at(project.demo.still) }),
        },
      }),
    })),
    experience: data.experience.map((job) => ({ ...job, logo: at(job.logo) })),
    education: {
      schools: data.education.schools.map((school) => ({ ...school, logo: at(school.logo) })),
      certifications: data.education.certifications.map((cert) => ({ ...cert, badge: at(cert.badge) })),
    },
    cv: at(data.cv),
    levels: Object.fromEntries(Object.entries(data.levels).map(([file, level]) => [at(file), level])),
  };
}

let loading: Promise<SiteData> | null = null;

// Once per visit. Every page after the first uses the same copy. "no-cache" asks the server whether data.json
// changed instead of trusting the browser's copy; the files it names carry their own version, so those are only
// fetched again when they change. A request that hangs gives up after 15 seconds, so the page can say so
export function loadData(): Promise<SiteData> {
  loading ??= fetch(DATA_BASE + "data.json", {
    cache: "no-cache",
    signal: AbortSignal.timeout(15000),
  })
    .then((response) => {
      if (!response.ok) throw new Error(`data.json: ${response.status}`);
      return response.json();
    })
    .then((data: SiteData) => resolve(data))
    .catch((error) => {
      // So trying again fetches again
      loading = null;
      throw error;
    });
  return loading;
}
