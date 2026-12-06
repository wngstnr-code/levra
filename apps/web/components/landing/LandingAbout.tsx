"use client";

import { forwardRef, useEffect, useRef } from "react";
/** A word run, or one of the retro icons below. */
type Piece = string | { icon: keyof typeof icons };

/** Three short lines on what Levra is, one icon in the middle of each. */
const copy: Piece[][] = [
  ["Long or short", { icon: "chart" }, "real stocks,"],
  ["with leverage", { icon: "lever" }, "from one account,"],
  ["held in", { icon: "vault" }, "your own Morpho position."],
];

/**
 * A retro icon: a 12 x 12 pixel bitmap drawn on a small LCD with a raised bevel, like the phone screens in the hero.
 * Each string is one row; "#" is a lit pixel.
 */
function PixelIcon({ rows }: { rows: string[] }) {
  return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className="absolute inset-0 h-full w-full drop-shadow-[0_0.06em_0_rgba(10,10,11,0.85)]">
      <rect x="0" y="0" width="16" height="16" fill="#0a0a0b" />
      <rect x="1" y="1" width="14" height="14" fill="#b7cf7a" />
      <rect x="1" y="1" width="14" height="1" fill="#e4f2b4" />
      <rect x="1" y="1" width="1" height="14" fill="#e4f2b4" />
      <rect x="1" y="14" width="14" height="1" fill="#7f9a46" />
      <rect x="14" y="1" width="1" height="14" fill="#7f9a46" />
      {rows.flatMap((row, y) => [...row].map((c, x) => (c === "#" ? <rect key={`${x}-${y}`} x={x + 2} y={y + 2} width="1" height="1" fill="#1b2610" /> : null)))}
    </svg>
  );
}

const icons = {
  chart: (
    <PixelIcon
      rows={[
        "............",
        ".......#####",
        "..........##",
        ".........#.#",
        "........#..#",
        "...#...#....",
        "..#.#.#.....",
        ".#...#......",
        "#...........",
        "............",
        "############",
        "............",
      ]}
    />
  ),
  lever: (
    <PixelIcon
      rows={[
        "............",
        "..........##",
        "........####",
        "###...####..",
        "###.####....",
        "######......",
        "####........",
        ".....##.....",
        "....####....",
        "...######...",
        "..########..",
        "############",
      ]}
    />
  ),
  vault: (
    <PixelIcon
      rows={[
        "....####....",
        "...#....#...",
        "..#......#..",
        "..#......#..",
        "############",
        "#..........#",
        "#....##....#",
        "#....##....#",
        "#.....#....#",
        "#.....#....#",
        "#..........#",
        "############",
      ]}
    />
  ),
};

const GLYPHS = "#$%&*+<>?@/=0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
/** How many characters at the front of the reveal are scrambled at once. */
const FRONT = 6;

const Pic = forwardRef<HTMLSpanElement, { children: React.ReactNode }>(function Pic({ children }, ref) {
  return (
    <span ref={ref} data-unit="pic" className="about-pic relative mx-[0.2em] inline-block h-[0.95em] w-[0.95em] align-[-0.12em]">
      {children}
    </span>
  );
});

/**
 * "What is Levra": three short lines with a retro pixel icon in the middle of each. As the reader scrolls, it fills in from grey to ink; the
 * front of the fill scrambles with an RGB split before each letter settles, and each picture glitches in when reached.
 */
export const LandingAbout = forwardRef<HTMLElement>(function LandingAbout(_, outer) {
  const section = useRef<HTMLElement | null>(null);
  const text = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = section.current;
    const p = text.current;
    if (!el || !p) return;
    const units = [...p.querySelectorAll<HTMLElement>("[data-unit]")];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const frame = () => {
      // Tied to the text itself as it scrolls past: starts when it enters at the bottom, done near the upper third.
      const r = p.getBoundingClientRect();
      const vh = window.innerHeight;
      const t = still ? 1 : Math.min(1, Math.max(0, (vh * 0.95 - r.top) / (vh * 0.95 - vh * 0.3 + r.height * 0.5)));
      const n = Math.round(t * units.length);
      units.forEach((u, i) => {
        const on = i < n;
        const front = !on && i < n + FRONT && n > 0 && n < units.length;
        u.toggleAttribute("data-on", on);
        u.toggleAttribute("data-front", front);
        // The real letter keeps its width; the scrambled one is drawn over it, so the line never shifts.
        if (front && u.dataset.unit === "ch" && u.dataset.c !== " ") u.dataset.g = GLYPHS[Math.floor(Math.random() * GLYPHS.length)]!;
      });
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e?.isIntersecting) raf = requestAnimationFrame(frame);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  const setRefs = (node: HTMLElement | null) => {
    section.current = node;
    if (typeof outer === "function") outer(node);
    else if (outer) outer.current = node;
  };

  return (
    <section ref={setRefs} aria-label="What is Levra" className="relative z-10 -mt-[45svh] origin-top-left bg-lime text-ink will-change-transform">
      <div className="flex min-h-svh flex-col items-center justify-center px-[5vw] pt-[30svh] pb-[22svh]">
        <p className="mb-8 font-[family-name:var(--font-dm-mono)] text-[11px] tracking-[0.08em] uppercase">What is Levra</p>
        <p ref={text} aria-label={copy.flat().filter((x) => typeof x === "string").join(" ")} className="max-w-[1400px] text-center font-[family-name:var(--font-dm-sans)] text-[5vw] leading-[1.15] font-semibold tracking-[-0.025em] max-md:text-[8.4vw]">
          {copy.map((line, li) => (
            <span key={li} aria-hidden className="md:block after:content-['_'] md:after:content-none">
              {line.map((piece, pi) =>
                typeof piece === "string" ? (
                  [...piece].map((c, ci) => (
                    <span key={`${pi}-${ci}`} data-unit="ch" data-c={c} className="about-ch">
                      {c}
                    </span>
                  ))
                ) : (
                  <Pic key={pi}>{icons[piece.icon]}</Pic>
                ),
              )}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
});
