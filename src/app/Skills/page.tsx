"use client";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Frame from "@/components/myui/Frame";
import SkillTile from "@/components/myui/SkillTile";
import { Loaded, useSite } from "@/components/myui/SiteData";
import type { SkillGroup } from "@/lib/content";
import { noLinks } from "@/lib/skillData";
import { skillForHash } from "@/lib/projects";
import { useCardFlip } from "@/lib/useCardFlip";
import { Search, SlidersHorizontal, X } from "lucide-react";

// "Next.js" finds "NextJS", while "C++" and "C#" stay apart from "C"
const simplify = (text: string) => text.toLowerCase().replace(/[^a-z0-9+#]/g, "");

function shelves(skills: SkillGroup[]) {
  const groups = skills.filter((group) => group.content.length > 0);
  return {
    groups,
    total: groups.reduce((sum, group) => sum + group.content.length, 0),
    names: groups.flatMap((group) => group.content.map((skill) => skill.name)),
    // The skills I've only tried. They stay tucked away until asked for, or until a search looks for one
    triedOnly: groups.reduce(
      (sum, group) => sum + group.content.filter((skill) => skill.proficiency === 1).length,
      0
    ),
  };
}

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black";

export default function Skills() {
  return (
    <Frame here="/Skills">
      <Loaded title="Skills">
        <SkillsPage />
      </Loaded>
    </Frame>
  );
}

function SkillsPage() {
  const { skills, cardImages, skillLinks } = useSite();
  const { groups, total, names, triedOnly } = useMemo(() => shelves(skills), [skills]);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [tried, setTried] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const searchBox = useRef<HTMLInputElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setOpen(true);
    // Load the rest of the logos once the page is idle, so tiles that slide
    // into view while a card opens, and the logos inside the cards, are
    // ready instead of loading mid-animation
    const warm = () => {
      document
        .querySelectorAll<HTMLImageElement>('main img[loading="lazy"]')
        .forEach((image) => (image.loading = "eager"));
      for (const src of cardImages) new Image().src = src;
    };
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(warm, { timeout: 3000 })
      : window.setTimeout(warm, 2000);
    const onKey = (event: KeyboardEvent) => {
      const typing =
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement;
      if (event.key === "/" && !typing) {
        event.preventDefault();
        searchBox.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, [cardImages]);

  const term = simplify(query);
  const showTried = tried || term !== "";
  const matching = useMemo(
    () =>
      groups.map((group) => ({
        ...group,
        content: group.content.filter(
          (skill) =>
            (showTried || skill.proficiency > 1) &&
            simplify(skill.name).includes(term)
        ),
      })),
    [groups, term, showTried]
  );
  const shown = matching.filter(
    (group) =>
      group.content.length > 0 &&
      (picked.length === 0 || picked.includes(group.group))
  );
  const count = shown.reduce((sum, group) => sum + group.content.length, 0);
  const filtered = term !== "" || picked.length > 0;
  const visibleNames = shown.flatMap((group) =>
    group.content.map((skill) => skill.name)
  );
  const {
    open: openSkill,
    steps,
    show,
    step,
    close: closeCard,
    registerFace,
  } = useCardFlip(visibleNames, menuOpen);

  // Read from here so pick() never changes, which lets the tiles skip
  // re-rendering when another card opens
  const latest = useRef(visibleNames);
  useLayoutEffect(() => {
    latest.current = visibleNames;
  });

  // A chip can point at a skill the search or filters are hiding
  const pick = useCallback(
    (name: string) => {
      if (!latest.current.includes(name)) {
        setQuery("");
        setPicked([]);
        setTried(true);
      }
      show(name);
    },
    [show]
  );

  // A link from a project's card, like /Skills#C%2B%2B, opens that skill
  useEffect(() => {
    const follow = () => {
      const name = skillForHash(window.location.hash, names);
      if (!name) return;
      window.history.replaceState(null, "", window.location.pathname);
      pick(name);
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [names, pick]);

  const toggle = (name: string) =>
    setPicked((current) =>
      current.includes(name)
        ? current.filter((item) => item !== name)
        : [...current, name]
    );
  const clear = () => {
    setQuery("");
    setPicked([]);
  };

  const closeMenu = () => {
    setMenuOpen(false);
    menuButton.current?.focus();
  };

  useEffect(() => {
    if (!menuOpen) return;
    menu.current?.querySelector("input")?.focus();
    const onPointer = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButton.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
        <main
          className={`transition-all duration-1000 ${
            open ? "opacity-100" : "opacity-0"
          }`}
        >
          <div className="page-col">
            <h1 className="page-title mb-8">Skills</h1>

            <div role="search" className="flex flex-col items-start gap-3">
              <div className="flex w-full max-w-xl gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 pointer-events-none" />
                <input
                  ref={searchBox}
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => event.key === "Escape" && setQuery("")}
                  placeholder="Search skills"
                  aria-label="Search skills"
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full h-11 pl-10 pr-10 rounded-lg border border-neutral-300 bg-white text-base placeholder:text-neutral-500 hover:border-neutral-400 focus:border-black focus:outline-none focus-visible:ring-2 focus-visible:ring-black/10"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      searchBox.current?.focus();
                    }}
                    aria-label="Clear search"
                    className={`absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-neutral-500 hover:bg-slate-100 hover:text-black ${focusRing}`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                ) : (
                  <kbd className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 items-center justify-center w-6 h-6 rounded border border-neutral-300 text-xs font-mono text-neutral-500 pointer-events-none">
                    /
                  </kbd>
                )}
              </div>

              <div
                ref={menu}
                className="relative"
                onBlur={(event) => {
                  const next = event.relatedTarget as Node | null;
                  if (next && !event.currentTarget.contains(next))
                    setMenuOpen(false);
                }}
              >
                <button
                  ref={menuButton}
                  type="button"
                  onClick={() => setMenuOpen((current) => !current)}
                  aria-expanded={menuOpen}
                  aria-controls="skill-filters"
                  className={`flex items-center gap-2 h-11 px-3.5 rounded-lg border bg-white text-sm text-neutral-800 hover:bg-slate-100 transition-colors duration-100 ${
                    picked.length > 0 || menuOpen
                      ? "border-black"
                      : "border-neutral-300"
                  } ${focusRing}`}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  Filters
                  {picked.length > 0 && (
                    <span className="flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-black text-white text-xs tabular-nums">
                      {picked.length}
                    </span>
                  )}
                </button>

                {menuOpen && (
                  <div
                    id="skill-filters"
                    className="absolute right-0 top-full mt-2 z-30 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-neutral-200 bg-white p-1.5 shadow-xl"
                  >
                    <fieldset>
                      <legend className="px-2.5 pt-1.5 pb-2 text-xs text-neutral-500">
                        Show only these categories
                      </legend>
                      {matching.map((group) => {
                        const active = picked.includes(group.group);
                        const empty = group.content.length === 0;
                        return (
                          <label
                            key={group.group}
                            className={`flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm cursor-pointer hover:bg-slate-100 ${
                              empty && !active
                                ? "text-neutral-400"
                                : "text-neutral-800"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={active}
                              onChange={() => toggle(group.group)}
                              className={`w-4 h-4 shrink-0 accent-black cursor-pointer ${focusRing}`}
                            />
                            <span className="flex-1">{group.group}</span>
                            <span className="tabular-nums text-neutral-500">
                              {group.content.length}
                            </span>
                          </label>
                        );
                      })}
                    </fieldset>
                    <div className="flex items-center justify-between mt-1.5 pt-1.5 px-1 border-t border-neutral-100">
                      <button
                        type="button"
                        onClick={() => setPicked([])}
                        disabled={picked.length === 0}
                        className={`px-2 py-1.5 text-sm rounded-md text-neutral-600 hover:bg-slate-100 disabled:text-neutral-300 disabled:hover:bg-transparent ${focusRing}`}
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={closeMenu}
                        className={`px-3 py-1.5 text-sm rounded-md bg-black text-white hover:bg-neutral-700 ${focusRing}`}
                      >
                        Done
                      </button>
                    </div>
                  </div>
                )}
              </div>
              </div>

              {picked.length > 0 && (
                <div className="flex flex-wrap gap-2 max-w-xl">
                  {groups
                    .filter((group) => picked.includes(group.group))
                    .map((group) => (
                      <button
                        key={group.group}
                        type="button"
                        onClick={() => toggle(group.group)}
                        aria-label={`Remove the ${group.group} filter`}
                        className={`flex items-center gap-1.5 pl-3 pr-2 py-1 text-sm border border-neutral-300 bg-white text-neutral-800 hover:bg-slate-100 ${focusRing}`}
                      >
                        {group.group}
                        <X className="w-3.5 h-3.5 text-neutral-500" />
                      </button>
                    ))}
                </div>
              )}

              <p
                aria-live="polite"
                className="flex items-center gap-2 text-sm text-neutral-500"
              >
                {filtered
                  ? `Showing ${count} of ${total} skills`
                  : `${count} skills`}
                {!filtered && (
                  <button
                    type="button"
                    onClick={() => setTried((current) => !current)}
                    aria-pressed={tried}
                    className={`underline underline-offset-2 hover:text-black rounded ${focusRing}`}
                  >
                    {tried
                      ? "Hide the ones I've only tried"
                      : `Show ${triedOnly} more I've only tried`}
                  </button>
                )}
                {filtered && (
                  <button
                    type="button"
                    onClick={clear}
                    className={`underline underline-offset-2 hover:text-black rounded ${focusRing}`}
                  >
                    Clear
                  </button>
                )}
              </p>
            </div>

            {shown.length === 0 && (
              <div className="flex flex-col items-center gap-3 py-16 text-neutral-500">
                <p>
                  {term
                    ? `No skills match "${query.trim()}"${
                        picked.length > 0 ? " in the picked groups" : ""
                      }.`
                    : "No skills in the picked groups."}
                </p>
                <button
                  type="button"
                  onClick={clear}
                  className={`px-3 py-1.5 text-sm rounded-lg border border-neutral-300 bg-white text-neutral-800 hover:bg-slate-100 ${focusRing}`}
                >
                  Clear search and filters
                </button>
              </div>
            )}

            <>
              {shown.map((item) => (
                <section key={item.group}>
                  <div
                    data-flip={`group ${item.group}`}
                    className="flex items-center mt-10 will-change-transform"
                  >
                    <div className="w-[50px] border flex"></div>
                    <div className="flex text-sm px-4 text-neutral-500">
                      {item.group}
                    </div>
                    <div className="border flex flex-1"></div>
                  </div>
                  <div className="relative flex flex-wrap gap-3 mt-4">
                    {item.content.map((details) => (
                      <SkillTile
                        key={details.name}
                        skill={details}
                        group={item.group}
                        links={skillLinks.get(details.name) ?? noLinks}
                        open={openSkill === details.name}
                        registerFace={registerFace}
                        steps={
                          openSkill === details.name ? steps : undefined
                        }
                        onOpen={show}
                        onClose={closeCard}
                        onPick={pick}
                        onStep={step}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </>
          </div>
        </main>
  );
}
