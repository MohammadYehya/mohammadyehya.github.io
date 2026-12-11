"use client";
import { ReactNode, useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  FileText,
  Github,
  Linkedin,
  Mail,
  Phone,
} from "lucide-react";
import { useSite } from "./SiteData";
import { focusRing } from "./card";

const row =
  "flex items-center gap-4 rounded-xl px-3 py-3 -mx-3 transition-colors duration-150";
// The icons make room for the addresses on a phone
const icon =
  "flex-none hidden sm:flex items-center justify-center w-10 h-10 rounded-lg border border-neutral-200 bg-white text-neutral-700 [&>svg]:w-[18px] [&>svg]:h-[18px]";
const small = "block text-[13px] leading-[18px] text-neutral-500";
const value =
  "block text-[15px] leading-[22px] text-neutral-900 [overflow-wrap:anywhere]";

// A link's address without the https://www. and the slash at the end
const bare = (url: string) =>
  url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

// Every way to reach me, each with what it's for: copy the email or number,
// write or call, open my profiles, download my resume
export default function ContactRows() {
  const { profile, cv } = useSite();
  return (
    <div className="flex flex-col gap-1">
      <div data-contact="email" className={row}>
        <span aria-hidden className={icon}>
          <Mail />
        </span>
        <span className="min-w-0 flex-1">
          <span className={small}>Email</span>
          <a
            href={`mailto:${profile.email}`}
            className={`${value} underline decoration-neutral-300 underline-offset-[3px] hover:decoration-neutral-800 rounded-sm ${focusRing}`}
          >
            {profile.email}
          </a>
        </span>
        <CopyButton text={profile.email} what="email" />
      </div>
      <div data-contact="phone" className={row}>
        <span aria-hidden className={icon}>
          <Phone />
        </span>
        <span className="min-w-0 flex-1">
          <span className={small}>Phone</span>
          <a
            href={`tel:${profile.phone.replace(/\s/g, "")}`}
            className={`${value} underline decoration-neutral-300 underline-offset-[3px] hover:decoration-neutral-800 rounded-sm ${focusRing}`}
          >
            {profile.phone}
          </a>
        </span>
        <CopyButton text={profile.phone} what="number" />
      </div>
      <Out
        name="linkedin"
        href={profile.linkedin}
        label="LinkedIn"
        glyph={<Linkedin />}
      />
      <Out
        name="github"
        href={profile.github}
        label="GitHub"
        glyph={<Github />}
      />
      <a
        data-contact="cv"
        href={cv}
        download="Mohammad Yehya CV.pdf"
        className={`group ${row} hover:bg-neutral-100 ${focusRing}`}
      >
        <span aria-hidden className={icon}>
          <FileText />
        </span>
        <span className="min-w-0 flex-1">
          <span className={small}>Resume</span>
          <span className={value}>Download it as a PDF</span>
        </span>
        <Download
          aria-hidden
          className="flex-none w-4 h-4 text-neutral-400 transition-transform duration-200 group-hover:translate-y-0.5"
        />
      </a>
    </div>
  );
}

// A profile on another site, opened in a new tab
function Out({
  name,
  href,
  label,
  glyph,
}: {
  name: string;
  href: string;
  label: string;
  glyph: ReactNode;
}) {
  return (
    <a
      data-contact={name}
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`group ${row} hover:bg-neutral-100 ${focusRing}`}
    >
      <span aria-hidden className={icon}>
        {glyph}
      </span>
      <span className="min-w-0 flex-1">
        <span className={small}>{label}</span>
        <span className={value}>{bare(href)}</span>
      </span>
      <ArrowUpRight
        aria-hidden
        className="flex-none w-4 h-4 text-neutral-400 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
      />
    </a>
  );
}

// Copies its text, then says so for two seconds. A screen reader hears it
// through the status next to the button, as some don't read a live region
// inside one
function CopyButton({ text, what }: { text: string; what: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };
  return (
    <>
      <button
        type="button"
        data-copy
        onClick={copy}
        aria-label={copied ? `Copied the ${what}` : `Copy the ${what}`}
        className={`flex-none inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[13px] leading-[18px] text-neutral-700 transition-colors duration-150 hover:bg-neutral-100 ${focusRing}`}
      >
        {copied ? (
          <Check aria-hidden className="w-3.5 h-3.5" />
        ) : (
          <Copy aria-hidden className="w-3.5 h-3.5" />
        )}
        {copied ? "Copied" : "Copy"}
      </button>
      <span role="status" className="sr-only">
        {copied ? `Copied the ${what}` : ""}
      </span>
    </>
  );
}

// The time where I live, so it's clear whether now is a good time to call.
// Worked out in the browser and kept current
export function LocalTime() {
  const { profile } = useSite();
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => {
    const format = new Intl.DateTimeFormat("en-US", {
      timeZone: profile.timeZone,
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
    const tick = () => {
      const parts = format.formatToParts(new Date());
      const part = (type: string) =>
        parts.find((item) => item.type === type)?.value ?? "";
      setTime(
        `${part("hour")}:${part("minute")} ${part("dayPeriod").toLowerCase()}`,
      );
    };
    tick();
    const every = setInterval(tick, 15000);
    return () => clearInterval(every);
  }, [profile.timeZone]);
  const city = profile.location.split(",")[0];
  return (
    <p className="text-lg text-neutral-600">
      I&apos;m based in {profile.location}.
      {time && (
        <>
          {" "}
          <span data-local-time>
            It&apos;s {time} in {city} right now
          </span>
          .
        </>
      )}
    </p>
  );
}
