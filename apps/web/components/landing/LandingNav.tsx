"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Logo } from "../brand/Logo";
import { LcdButton } from "./LcdButton";
import { appLink } from "./links";

const links = [
  ["MARKETS", appLink("/monad/markets")],
  ["EARN", appLink("/monad/earn")],
  ["STATS", appLink("/monad/stats")],
  ["HELP", appLink("/monad/help")],
] as const;

const POINTER = "cursor-[url(/cursor/pointer.svg)_28_28,pointer]";

/** Floats over the hero like the reference: no fill, a hairline under it, links in the condensed face. */
export function LandingNav() {
  // Ink over the lime sections; white over a dark fade on the black ones.
  const [onHero, setOnHero] = useState(true);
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
  useEffect(() => {
    const update = () => {
      const probe = document.elementFromPoint(window.innerWidth / 2, 110)?.closest("section, footer");
      setOnHero(!probe || probe.classList.contains("bg-lime") || probe.getAttribute("data-tone") === "light");
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("levra:tone", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("levra:tone", update);
    };
  }, []);
  const ink = onHero ? "text-ink" : "text-white";
  return (
    <header className={`fixed inset-x-0 top-0 z-30 h-[100px] border-b transition-[translate,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${hidden ? "-translate-y-[170px]" : "translate-y-0"} ${onHero ? "border-ink/15" : "border-white/20"}`}>
      <div aria-hidden className={`pointer-events-none absolute inset-x-0 top-0 h-[170px] bg-gradient-to-b from-black via-black/70 to-transparent transition-opacity duration-500 ${onHero ? "opacity-0" : "opacity-100"}`} />
      <div className="relative flex h-full items-center px-8 max-md:px-5">
        <Link href="/landing" aria-label="Levra home" className={`${ink} ${POINTER}`}>
          <Logo className={`h-9 w-auto transition-colors duration-500 ${onHero ? "[&_g]:fill-ink [&>path]:fill-ink" : "[&_g]:fill-white"}`} />
        </Link>
        <nav aria-label="Main" className="absolute left-1/2 flex -translate-x-1/2 gap-12 max-lg:hidden">
          {links.map(([label, href]) => (
            <Link key={label} href={href} className={`font-[family-name:var(--font-league)] text-[26px] leading-none transition-colors duration-300 ${onHero ? "text-ink/75 hover:text-ink" : "text-white/80 hover:text-white"} ${POINTER}`}>
              {label}
            </Link>
          ))}
        </nav>
        <LcdButton href={appLink("/monad/markets")} label="Open app" newTab className="ml-auto" />
      </div>
    </header>
  );
}
