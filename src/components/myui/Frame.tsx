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
// (Home) passes scroll={false} and lays itself out in the frame; the rest scroll inside it
export default function Frame({
  here,
  scroll = true,
  children,
}: {
  here: string;
  scroll?: boolean;
  children: ReactNode;
}) {
  const dot = <span className={s.dot} aria-hidden="true" />;
  return (
    <div className={s.page}>
      <div className={s.frame} data-frame>
        <header className={s.bar} data-bar>
          <Link href="/" aria-current={here === "/" ? "page" : undefined}>
            {here === "/" && dot}
            Mohammad Yehya
          </Link>
          <nav aria-label="Main">
            <ul className={s.pages}>
              {pages.map((p) => (
                <li key={p.href}>
                  <Link
                    href={p.href}
                    aria-current={here === p.href ? "page" : undefined}
                  >
                    {here === p.href && dot}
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
