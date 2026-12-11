"use client";
import { useEffect } from "react";
import { prepared } from "@/lib/sweep";
import "./opening.css";

// How the site opens when it's loaded (any full load of a page; moving between pages is the sweep, Sweep.tsx). The
// screen's bare paper, hidden before it first paints by the layout's head script (opening.css), with my name in the
// middle in the menu's monospace, its letters running through random ones until each settles on its own, from the
// left, as the site loads. Then the slit: a hairline grows out from either side of the name to the frame's edges (never
// across it) and parts, the name's top half going up with the upper line and its bottom half down with the lower,
// each in the gap its line leaves for it. The lines settle as the frame's top and bottom edges, the menu and the page
// between them.
// It follows what's really come in (the code, the content, the fonts, the pictures), creeping on slowly while it waits
// so it never stands still, and never runs quicker than LEAST, so a quick load still shows the name settle
const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";
const LEAST = 1300;
const NAME = "Mohammad Yehya";
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

function part(style: Partial<CSSStyleDeclaration>) {
  const d = document.createElement("div");
  d.setAttribute("aria-hidden", "true");
  Object.assign(d.style, { position: "fixed", pointerEvents: "none", zIndex: "41", ...style });
  document.body.append(d);
  return d;
}

// The frame's edges, and the middle of the screen, where the name sits and the slit opens
type At = { left: number; width: number; top: number; bottom: number; mid: number };
function where(): At | null {
  const f = document.querySelector<HTMLElement>("[data-frame]")?.getBoundingClientRect();
  if (!f) return null;
  return { left: f.left, width: f.width, top: f.top, bottom: f.bottom - 1, mid: Math.round(innerHeight / 2) };
}

// Waits for the page's content, the fonts, the pictures in view (and anything else still being got ready to show, like
// Home's grain) and a few frames in a row arriving on time, telling `reach` the share of the way each one is
async function ready(reach: (share: number) => void) {
  // The code's in, or this wouldn't be running
  reach(0.3);
  const t0 = performance.now();
  let main: Element | null = null;
  while (!(main = document.querySelector("[data-frame] main")) && performance.now() - t0 < 15000) await wait(16);
  reach(0.35);
  await document.fonts.ready;
  reach(0.15);
  if (main) {
    const shown = [...main.querySelectorAll("img")].filter((img) => {
      const r = img.getBoundingClientRect();
      return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
    });
    await Promise.all([
      Promise.race([Promise.all(shown.map((img) => img.decode().catch(() => {}))), wait(2000)]),
      prepared(main, 3000),
    ]);
  }
  reach(0.15);
  await new Promise<void>((done) => {
    const s0 = performance.now();
    let last = s0,
      calm = 0;
    const frame = (now: number) => {
      calm = now - last < 40 ? calm + 1 : 0;
      last = now;
      if (calm >= 3 || now - s0 > 300) done();
      else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}

// Runs `draw` each frame with how far the loading's got, from 0 to 1, until the page is in and it's reached 1
function loading(draw: (p: number, now: number) => void) {
  let reached = 0,
    since = performance.now();
  const reach = (share: number) => {
    reached = Math.min(1, reached + share);
    since = performance.now();
  };
  ready(reach).then(() => (reached = 1));
  // Between things coming in, it creeps towards the next, slower the longer it waits
  const target = (now: number) => (reached >= 1 ? 1 : reached + (1 - reached) * 0.5 * (1 - Math.exp(-(now - since) / 1800)));
  return new Promise<void>((done) => {
    let p = 0,
      last = performance.now();
    const frame = (now: number) => {
      p = Math.max(p, Math.min(target(now), p + (now - last) / LEAST));
      last = now;
      draw(p, now);
      if (p >= 1) done();
      else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}

// My name, centred across the screen, placed so the middle of the screen runs through the middle of its letters
// (between the middles of the small letters and the capitals). `cut` is that height down from the top of its box
function name(at: At) {
  const el = part({
    left: "0",
    top: "0",
    width: "100%",
    textAlign: "center",
    whiteSpace: "pre",
    fontFamily: "var(--font-code)",
    fontSize: "calc(var(--text-small) * 1.75)",
    lineHeight: "1",
    letterSpacing: "0.08em",
    // The spacing after the last letter, matched before the first, so the letters themselves are centred
    paddingLeft: "0.08em",
    color: "var(--ink)",
  });
  const text = document.createTextNode("");
  // Sits on the line the letters stand on, to find it
  const base = document.createElement("span");
  base.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
  el.append(text, base);
  const it = {
    el,
    text,
    cut: 0,
    // Measured again once the font's in, as its letters stand at a different height to the stand-in's
    place() {
      const top = el.getBoundingClientRect().top;
      const em = parseFloat(getComputedStyle(el).fontSize);
      it.cut = Math.round(base.getBoundingClientRect().top - top - 0.32 * em);
      el.style.top = `${at.mid - it.cut}px`;
    },
    // Where the line stops either side: the letters' ends, and a little more
    gap(): [number, number] {
      const range = document.createRange();
      range.selectNodeContents(text);
      const r = range.getBoundingClientRect();
      const em = parseFloat(getComputedStyle(el).fontSize);
      return [r.left - 0.9 * em, r.right - 0.08 * em + 0.9 * em];
    },
  };
  return it;
}

// The hairline the slit opens from, from the frame's left edge to its right but for a gap round the name, so it never
// crosses it: two pieces, out from the gap's ends. They take their colour from the line's, to change together
function line(at: At, y: number, gap: [number, number], grown = true) {
  const l = part({
    left: `${at.left}px`,
    top: "0",
    width: `${at.width}px`,
    height: "1px",
    color: "var(--ink)",
    transform: `translateY(${y}px)`,
  });
  const from = Math.max(0, gap[0] - at.left),
    to = Math.min(at.width, gap[1] - at.left);
  const piece = (left: number, width: number, origin: string) => {
    const p = document.createElement("div");
    Object.assign(p.style, {
      position: "absolute",
      top: "0",
      left: `${left}px`,
      width: `${width}px`,
      height: "1px",
      background: "currentColor",
      transformOrigin: origin,
      transform: grown ? "none" : "scaleX(0)",
    });
    l.append(p);
    return p;
  };
  // Once it's landed, the gap closes from both ends, the two meeting in the middle
  const close = (o: KeyframeAnimationOptions) => {
    const half = (to - from) / 2;
    return Promise.all(
      [piece(from, half, "left"), piece(from + half, half, "right")].map(
        (p) => p.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], o).finished,
      ),
    );
  };
  return { l, pieces: [piece(0, from, "right"), piece(to, at.width - to, "left")], close };
}

// The hairline grows out from either side of the name, and the paper parts. The two halves of the line turn the frame's
// grey as they go and settle on its top and bottom edges (on a phone the frame runs on past the screen, so the lower
// one carries on out of sight). The name's halves go with them in their gaps, each slipping out of sight under the
// frame's edge as its line comes in to land, and then the gaps close. The paper keeps the frame's own edge covered
// until they have
async function slit(named: ReturnType<typeof name>) {
  const at = where();
  // A page with no frame just shows
  if (!at) return named.el.remove();
  const { mid } = at;
  const root = getComputedStyle(document.documentElement);
  const ink = root.getPropertyValue("--ink").trim();
  const rule = root.getPropertyValue("--rule").trim();
  const high = Math.max(at.top, -1);
  const low = at.bottom < innerHeight ? at.bottom : innerHeight + 1;
  const sheet = (top: number, height: number) =>
    part({ left: "0", top: `${top}px`, width: "100%", height: `${height}px`, background: "var(--paper)", zIndex: "40" });
  const upper = sheet(0, mid);
  const lower = sheet(mid, innerHeight - mid);
  delete document.documentElement.dataset.cover;

  const gap = named.gap();
  const a = line(at, mid, gap, false);
  await Promise.all(
    a.pieces.map(
      (p) =>
        p.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
          duration: 460,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
          fill: "forwards",
        }).finished,
    ),
  );
  const b = line(at, mid, gap);

  // Each half of the name in a window from the middle to the frame's edge. The row between them is the line's
  const box = named.el.getBoundingClientRect();
  const half = (top: boolean) => {
    const from = top ? Math.max(high, 0) : mid + 1;
    const to = top ? mid : Math.min(low, innerHeight);
    const win = part({ left: "0", top: `${from}px`, width: "100%", height: `${to - from}px`, overflow: "hidden" });
    const copy = named.el.cloneNode(true) as HTMLElement;
    Object.assign(copy.style, {
      position: "absolute",
      top: `${box.top - from}px`,
      clipPath: top ? `inset(0 0 ${box.height - named.cut}px 0)` : `inset(${named.cut + 1}px 0 0 0)`,
    });
    win.append(copy);
    return { win, copy };
  };
  const up = half(true),
    down = half(false);
  named.el.remove();

  const o = { duration: 820, easing: EASE, fill: "forwards" } as const;
  await Promise.all([
    upper.animate([{ clipPath: "inset(0 0 0 0)" }, { clipPath: `inset(0 0 ${mid - high - 1}px 0)` }], o).finished,
    lower.animate([{ clipPath: "inset(0 0 0 0)" }, { clipPath: `inset(${low - mid}px 0 0 0)` }], o).finished,
    a.l.animate(
      [
        { transform: `translateY(${mid}px)`, color: ink },
        { transform: `translateY(${high}px)`, color: rule },
      ],
      o,
    ).finished,
    b.l.animate(
      [
        { transform: `translateY(${mid}px)`, color: ink },
        { transform: `translateY(${low}px)`, color: rule },
      ],
      o,
    ).finished,
    up.copy.animate([{ transform: "translateY(0)" }, { transform: `translateY(${high - mid}px)` }], o).finished,
    down.copy.animate([{ transform: "translateY(0)" }, { transform: `translateY(${low - mid}px)` }], o).finished,
  ]);
  const closing = { duration: 380, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" } as const;
  await Promise.all([a.close(closing), b.close(closing)]);
  for (const p of [upper, lower, a.l, b.l, up.win, down.win]) p.remove();
}

async function open() {
  const at = where();
  if (!at) return;
  const named = name(at);
  named.place();
  document.fonts.ready.then(() => named.place());
  const gate = [...NAME].map((_, i) => (i / NAME.length) * 0.86 + Math.random() * 0.14);
  const shown = [...NAME].map((c) => (c === " " ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0]));
  let last = 0;
  await loading((p, now) => {
    const roll = now - last > 60;
    if (roll) last = now;
    for (let i = 0; i < NAME.length; i++) {
      if (NAME[i] === " ") continue;
      if (p >= gate[i]) shown[i] = NAME[i];
      else if (roll) shown[i] = GLYPHS[(Math.random() * GLYPHS.length) | 0];
    }
    named.text.data = shown.join("");
  });
  named.text.data = NAME;
  named.place();
  await wait(320);
  await slit(named);
}

export default function Opening() {
  useEffect(() => {
    const html = document.documentElement;
    // Set by the head script on a full load, unless motion's turned down
    if (html.dataset.opening !== "") return;
    html.dataset.opening = "running";
    open().finally(() => {
      delete html.dataset.cover;
      delete html.dataset.opening;
    });
  }, []);
  return null;
}
