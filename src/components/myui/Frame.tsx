import Link from "next/link";
import type { ReactNode } from "react";
import Menu, { PageNumber } from "./Menu";
import s from "./Frame.module.css";

// The frame every page sits in. `here` is the page's own address, marked in the bar. A page that fits the screen
// (Home) passes scroll={false} and lays itself out in the frame; the rest scroll inside it. Every page in the bar
// has its number in front, Home's 00; the page you're on has its number in ink. The frame stays in the site, so it
// shows straight away while the data loads
export default function Frame({
  here,
  scroll = true,
  children,
}: {
  here: string;
  scroll?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={s.page}>
      <div className={s.frame} data-frame>
        <header className={s.bar} data-bar>
          <Link href="/" aria-current={here === "/" ? "page" : undefined}>
            <PageNumber n={0} />
            Mohammad Yehya
          </Link>
          <Menu here={here} />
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
