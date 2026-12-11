"use client";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { useSite } from "./SiteData";
import { focusRing, REVEAL } from "./card";

// The same two groups as on my CV, AI first, then any other group the data has
const GROUPS = ["AI", "Cloud and platform"];

// My certifications under the schools, each linking to its own credential on
// Microsoft Learn. They come in after the schools have
export default function Certifications() {
  const { profile, education } = useSite();
  const certs = education.certifications;
  const groups = [...new Set([...GROUPS, ...certs.map((cert) => cert.group)])].filter((group) =>
    certs.some((cert) => cert.group === group)
  );
  let order = 0;
  const delay = () => ({ animationDelay: `${REVEAL + 600 + order++ * 40}ms` });
  return (
    <section data-certs-section className="mt-16 pl-[30px] md:pl-[44px]">
      <div
        className="skill-reveal flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"
        style={delay()}
      >
        <h2 className="text-3xl font-light tracking-tight">Certifications</h2>
        <a
          data-certs-all
          href={profile.credentials}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1 rounded text-sm text-neutral-500 hover:text-neutral-900 ${focusRing}`}
        >
          All of them on Microsoft Learn
          <ArrowUpRight aria-hidden className="w-4 h-4" />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
      {groups.map((group) => (
        <div key={group} data-cert-group={group} className="mt-6">
          <h3
            className="skill-reveal mb-2.5 text-[13px] leading-[18px] text-neutral-500"
            style={delay()}
          >
            {group}
          </h3>
          <ul role="list" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {certs.filter((cert) => cert.group === group).map(
              (cert) => (
                <li
                  key={cert.code}
                  className="skill-reveal min-w-0"
                  style={delay()}
                >
                  <a
                    data-cert={cert.code}
                    href={cert.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex items-center gap-3 h-full py-2.5 pl-2.5 pr-3.5 rounded-xl border border-neutral-200 bg-white transition-colors duration-150 hover:border-neutral-400 ${focusRing}`}
                  >
                    <Image
                      src={cert.badge}
                      alt=""
                      width={52}
                      height={52}
                      className="w-[52px] h-[52px] object-contain shrink-0"
                    />
                    <span className="flex-1 min-w-0">
                      <b className="block text-[15px] leading-snug">
                        {cert.name}
                      </b>
                      <span className="text-[13px] text-neutral-500">
                        {cert.code}, on Microsoft Learn
                      </span>
                      <span className="sr-only"> (opens in a new tab)</span>
                    </span>
                    <ArrowUpRight
                      aria-hidden
                      className="shrink-0 w-4 h-4 text-neutral-400"
                    />
                  </a>
                </li>
              ),
            )}
          </ul>
        </div>
      ))}
    </section>
  );
}
