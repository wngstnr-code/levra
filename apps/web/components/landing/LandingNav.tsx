"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Logo } from "../brand/Logo";
import { onIntroDone } from "./IntroLoader";
import { LcdButton } from "./LcdButton";
import { appLink } from "./links";

const links = [
  ["MARKETS", appLink("/monad/markets")],
  ["EARN", appLink("/monad/earn")],
  ["STATS", appLink("/monad/stats")],
  ["HELP", appLink("/monad/help")],
] as const;

const POINTER = "cursor-[url(/cursor/pointer.svg)_28_28,pointer]";

/** True when the first painted background under the point, ignoring the nav itself, is dark. */
function darkAt(x: number, y: number, nav: Element) {
  for (const el of document.elementsFromPoint(x, y)) {
    if (nav.contains(el)) continue;
    const m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
    if (!m || (m[3] !== undefined && Number(m[3]) < 0.5)) continue;
    const [r, g, b] = m.map(Number) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 140;
  }
  return true;
}

/**
 * Floats over the page with no fill. Each part (the mark, the wordmark, every link, the hairline) reads the colour
 * right under it on every frame: ink over light colours, white with a lime mark over dark ones.
 */
export function LandingNav() {
  const bar = useRef<HTMLElement>(null);
  // Hidden while scrolling down, back as soon as the reader scrolls up.
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      setHidden(y > last && y > 100);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Probes only while the page moves (and a moment after, for colour transitions), not on every idle frame.
  useEffect(() => {
    const nav = bar.current;
    if (!nav) return;
    let raf = 0;
    let until = 0;
    const probe = () => {
      nav.querySelectorAll<HTMLElement>("[data-probe]").forEach((el) => {
        const r = el.getBoundingClientRect();
        // The mark is the first square of the logo; everything else is probed at its centre.
        const x = el.dataset.probe === "mark" ? r.left + r.height / 2 : r.left + r.width / 2;
        const dark = darkAt(x, r.top + r.height / 2, nav);
        if (el.dataset.probe === "link") el.toggleAttribute("data-dark", dark);
        else el.parentElement?.toggleAttribute(`data-${el.dataset.probe}-dark`, dark);
      });
      const line = nav.getBoundingClientRect().bottom + 1;
      const darkLine = [0.15, 0.5, 0.85].filter((f) => darkAt(window.innerWidth * f, line, nav)).length >= 2;
      nav.toggleAttribute("data-dark", darkLine);
    };
    const frame = (now: number) => {
      probe();
      raf = now < until ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => {
      until = performance.now() + 1000;
      if (!raf) raf = requestAnimationFrame(frame);
    };
    wake();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    const offIntro = onIntroDone(wake);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
      offIntro();
    };
  }, []);

  return (
    <header
      ref={bar}
      className={`group/nav fixed inset-x-0 top-0 z-30 h-[100px] border-b border-ink/20 transition-[translate,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] data-[dark]:border-white/25 ${hidden ? "-translate-y-[170px]" : "translate-y-0"}`}
    >
      <div className="relative flex h-full items-center px-8 max-md:px-5">
        <Link href="/landing" aria-label="Levra home" className={`relative [&_g]:fill-ink [&>svg>path]:fill-ink [&[data-mark-dark]>svg>path]:fill-lime [&[data-word-dark]_g]:fill-white ${POINTER}`}>
          <Logo className="h-9 w-auto" />
          {/* Two probes over one logo, so the mark and the word can switch on their own. */}
          <span data-probe="mark" aria-hidden className="absolute inset-y-0 left-0 w-9" />
          <span data-probe="word" aria-hidden className="absolute inset-y-0 right-0 left-11" />
        </Link>
        <nav aria-label="Main" className="absolute left-1/2 flex -translate-x-1/2 gap-12 max-lg:hidden">
          {links.map(([label, href]) => (
            <Link
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              data-probe="link"
              className={`font-[family-name:var(--font-league)] text-[26px] leading-none text-ink/80 hover:text-ink data-[dark]:text-white/85 data-[dark]:hover:text-white ${POINTER}`}
            >
              {label}
            </Link>
          ))}
        </nav>
        <LcdButton href={appLink("/monad/markets")} label="Open app" newTab className="ml-auto" />
      </div>
    </header>
  );
}
