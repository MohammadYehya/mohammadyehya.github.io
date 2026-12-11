import type { Metadata } from "next";
import Link from "next/link";
import Frame from "@/components/myui/Frame";
import { pages } from "@/lib/pages";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

// An address typed the wrong way round (/projects, /Skills/, /Resume.html) goes straight to its page, before
// anything shows. GitHub Pages answers every address it doesn't have with this page
const PAGES = ["/", ...pages.map((page) => page.href)];
const fix = `(function(){try{var p=location.pathname.replace(/\\/index(\\.html)?$/i,"/").replace(/\\.html$/i,"").replace(/\\/+$/,"")||"/",a=${JSON.stringify(PAGES)};for(var i=0;i<a.length;i++)if(a[i].toLowerCase()===p.toLowerCase()&&a[i]!==location.pathname){location.replace(a[i]+location.search+location.hash);return}}catch(e){}})()`;

export default function NotFound() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: fix }} />
      <Frame here="">
        <main>
          <div className="page-col">
            <h1 className="page-title">Page not found</h1>
            <p className="mt-6 max-w-[40ch] text-lg text-neutral-600">
              There&rsquo;s nothing at this address. It may have a typo in it, or the page has moved.
            </p>
            <p className="mt-8">
              <Link
                href="/"
                className="inline-flex items-center min-h-11 text-[15px] font-semibold underline underline-offset-4 decoration-1 hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
              >
                Back to the home page
              </Link>
            </p>
          </div>
        </main>
      </Frame>
    </>
  );
}
