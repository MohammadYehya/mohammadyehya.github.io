"use client";
import {
  Component,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { loadData } from "@/lib/content";
import { derive, type Site } from "@/lib/skillData";

type State = { site: Site | null; failed: boolean; tries: number; retry: () => void };

const Data = createContext<State>({ site: null, failed: false, tries: 0, retry: () => {} });

// Fetches the data once per visit and keeps it while moving between pages. It sits in the layout, which stays put
// when a link changes the page, so only a fresh load of the site fetches it again
export function SiteDataProvider({ children }: { children: ReactNode }) {
  const [site, setSite] = useState<Site | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);

  const load = useCallback(() => {
    setFailed(false);
    // A mistake in the data that trips up working things out from it counts as not loading too
    loadData()
      .then(derive)
      .then(setSite, () => setFailed(true));
  }, []);
  useEffect(load, [load]);
  const retry = useCallback(() => {
    setTries((count) => count + 1);
    load();
  }, [load]);

  // How much to darken the logos whose colours turn pale in grey. See --level in globals.css
  const levels = useMemo(
    () =>
      Object.entries(site?.levels ?? {})
        .map(([src, level]) => `main img[src$="${src}"] { --level: ${level}; }`)
        .join("\n"),
    [site]
  );

  // The logos on Skills' first screen, fetched quietly once the site's in and the browser has a moment, so the first
  // move there doesn't wait for them to come in (the sweep holds the line until the pictures it shows are ready).
  // Not for a visitor who's asked to save data
  useEffect(() => {
    if (!site) return;
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const first = site.skills
      .flatMap((group) => group.content)
      .filter((skill) => skill.proficiency > 1)
      .slice(0, 24)
      .map((skill) => skill.imgpath);
    const fetchAll = () => {
      for (const src of first) {
        const img = new Image();
        img.fetchPriority = "low";
        img.src = src;
      }
    };
    if (!("requestIdleCallback" in window)) {
      const id = setTimeout(fetchAll, 3000);
      return () => clearTimeout(id);
    }
    const id = requestIdleCallback(fetchAll, { timeout: 4000 });
    return () => cancelIdleCallback(id);
  }, [site]);

  const state = useMemo(() => ({ site, failed, tries, retry }), [site, failed, tries, retry]);
  return (
    <Data.Provider value={state}>
      {levels && <style>{levels}</style>}
      {children}
    </Data.Provider>
  );
}

// Only inside <Loaded>, where the data is always there
export function useSite(): Site {
  const { site } = useContext(Data);
  if (!site) throw new Error("useSite is only for what's inside <Loaded>");
  return site;
}

// A page's content, once the data's there. Until then the frame stands empty; if the data can't be fetched, the
// page's title and a line say so
export function Loaded({ title, children }: { title?: string; children: ReactNode }) {
  const { site, failed, tries, retry } = useContext(Data);
  if (site) return <Caught title={title} retry={retry}>{children}</Caught>;
  if (!failed) return null;
  return <Failed title={title} again={tries > 0} retry={retry} />;
}

// If the data has a mistake the publish's checks let through, the page that trips on it says it couldn't load
// instead of going blank. Each page has its own, so the rest of the site still works
class Caught extends Component<
  { title?: string; retry: () => void; children: ReactNode },
  { broke: boolean; tries: number }
> {
  state = { broke: false, tries: 0 };
  static getDerivedStateFromError() {
    return { broke: true };
  }
  render() {
    if (!this.state.broke) return this.props.children;
    return (
      <Failed
        title={this.props.title}
        again={this.state.tries > 0}
        retry={() => {
          this.setState(({ tries }) => ({ broke: false, tries: tries + 1 }));
          this.props.retry();
        }}
      />
    );
  }
}

// When trying again fails too, focus goes back to try again rather than the top of the page
function Failed({ title, again, retry }: { title?: string; again: boolean; retry: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (again) button.current?.focus();
  }, [again]);
  return (
    <main>
      <div className="page-col">
        {title && <h1 className="page-title mb-8">{title}</h1>}
        <p role="alert" className="text-sm text-neutral-500">
          This page couldn&rsquo;t load. Check your connection and{" "}
          <button
            ref={button}
            type="button"
            onClick={retry}
            className="underline underline-offset-2 hover:text-black rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            try again
          </button>
          .
        </p>
      </div>
    </main>
  );
}
