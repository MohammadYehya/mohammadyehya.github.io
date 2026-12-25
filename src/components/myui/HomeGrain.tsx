"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Github, Linkedin } from "lucide-react";
import { worked } from "@/lib/career";
import { startGrain } from "@/lib/grain";
import s from "./HomeGrain.module.css";
import { useSite } from "./SiteData";

type Props = {
  first: string;
  last: string;
  role: string;
  about: string;
  figures: { value: string; label: string; href: string }[];
  github: string;
  linkedin: string;
};

// The docs fix and the withdrawn paper have cards, but aren't projects I completed
const counted = (p: { type: string; endDate: string }) =>
  p.endDate !== "Present" && !/^Open Source|withdrawn/.test(p.type);

// Home's words from the data, and the figures worked out from it
export function HomeFromData() {
  const { profile, projects, experience } = useSite();
  const figures = [
    { value: String(projects.filter(counted).length), label: "Projects Completed", href: "/Projects" },
    { value: `${Math.floor(worked(experience) / 12)}+`, label: "Years of Experience", href: "/Experience" },
    { value: String(experience.length), label: "Organizations worked with", href: "/Experience" },
  ];
  return (
    <HomeGrain
      first={profile.name}
      last={profile.lastname}
      role={profile.profession}
      about={profile.about.replace(/'/g, "’")}
      figures={figures}
      github={profile.github}
      linkedin={profile.linkedin}
    />
  );
}

// Home's words, with the grain drawn behind them across the frame
export default function HomeGrain({
  first,
  last,
  role,
  about,
  figures,
  github,
  linkedin,
}: Props) {
  const main = useRef<HTMLElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = main.current?.closest<HTMLElement>("[data-frame]");
    const bar = frame?.querySelector<HTMLElement>("[data-bar]");
    const grain =
      frame && bar && intro.current && stage.current
        ? startGrain({
            frame,
            bar,
            intro: intro.current,
            stage: stage.current,
            className: s.grain,
          })
        : null;
    if (!grain) stage.current?.removeAttribute("data-preparing"); // no grain to wait for
    return () => grain?.stop();
  }, []);

  return (
    <main className={s.home} id="main" ref={main}>
      <div className={s.intro} ref={intro}>
        <h1 className={s.name}>
          {first} <span className={s.last}>{last},</span>
        </h1>
        <p className={s.role}>{role}</p>
        <p className={s.about}>{about}</p>
        {/* Each figure leads to the page it counts */}
        <ul className={s.readings}>
          {figures.map((f) => (
            <li key={f.label}>
              <Link href={f.href} aria-label={`${f.value} ${f.label}`}>
                <span className={s.reading}>{f.value}</span>
                <span className={s.unit}>{f.label}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className={s.links}>
          <Link className={`${s.btn} ${s.solid}`} href="/Contact">
            Contact
          </Link>
          <Link className={s.btn} href="/Resume">
            Resume
          </Link>
          <a className={s.icon} href={github} rel="me" aria-label="GitHub">
            <Github strokeWidth={1.5} aria-hidden="true" />
          </a>
          <a className={s.icon} href={linkedin} rel="me" aria-label="LinkedIn">
            <Linkedin strokeWidth={1.5} aria-hidden="true" />
          </a>
        </div>
      </div>
      {/* Until the grain shows (grain.ts) */}
      <div className={s.stage} ref={stage} aria-hidden="true" data-preparing="" />
    </main>
  );
}
