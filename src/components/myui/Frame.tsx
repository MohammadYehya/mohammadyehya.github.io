import Link from "next/link";
import type { ReactNode } from "react";
import s from "./Frame.module.css";

// The frame stays in the site, so it shows straight away while the data loads
const pages = [
  { name: "Skills", href: "/Skills" },
  { name: "Projects", href: "/Projects" },
  { name: "Experience", href: "/Experience" },
  { name: "Education", href: "/Education" },
  { name: "Resume", href: "/Resume" },
  { name: "Contact", href: "/Contact" },
];

// The frame every page sits in. `here` is the page's own address, marked in the bar. A page that fits the screen
// (Home) passes scroll={false} and lays itself out in the frame; the rest scroll inside it. Every page in the bar
// has its number in front, Home's 00; the page you're on has its number in ink
export default function Frame({
  here,
  scroll = true,
  children,
}: {
  here: string;
  scroll?: boolean;
  children: ReactNode;
}) {
  const number = (n: number) => (
    <span className={s.number} aria-hidden="true">
      {String(n).padStart(2, "0")}
    </span>
  );
  return (
    <div className={s.page}>
      <div className={s.frame} data-frame>
        <header className={s.bar} data-bar>
          <Link href="/" aria-current={here === "/" ? "page" : undefined}>
            {number(0)}
            Mohammad Yehya
          </Link>
          <nav aria-label="Main">
            <ul className={s.pages}>
              {pages.map((p, i) => (
                <li key={p.href}>
                  <Link
                    href={p.href}
                    aria-current={here === p.href ? "page" : undefined}
                  >
                    {number(i + 1)}
                    {p.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </header>
        {scroll ? (
          <div className={s.scroll} data-scroll>
            {children}
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}
