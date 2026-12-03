"use client";

import Link from "next/link";
import { appLink } from "./links";
import { useDeviceImages } from "./useDeviceImages";

const POINTER = "cursor-[url(/cursor/pointer.svg)_28_28,pointer]";

const links = [
  ["Markets", "/monad/markets"],
  ["Help and risks", "/monad/help"],
  ["Stats", "/monad/stats"],
  ["Close without Levra", "/exit"],
  ["Contracts", "/monad/help#contracts"],
] as const;

/** The close: the grid's capsule drips into black, a classic phone stands in the huge call to open the app. */
export function LandingClosing() {
  const images = useDeviceImages();
  return (
    <footer id="landing-footer" className="relative overflow-hidden bg-ink pb-[90px] text-lime max-md:pb-[120px]">
      <svg aria-hidden viewBox="0 0 200 120" preserveAspectRatio="none" className="absolute top-0 left-1/2 h-[22vh] w-[26vw] -translate-x-1/2 max-md:hidden">
        <path d="M0 0H200C200 40 130 50 112 92C108 102 104 118 100 120C96 118 92 102 88 92C70 50 0 40 0 0Z" fill="#a8b8ff" />
      </svg>
      <Link href={appLink("/monad/markets")} target="_blank" rel="noopener noreferrer" className={`relative mx-auto block h-[78vh] min-h-[460px] ${POINTER}`} aria-label="Open the Levra app">
        <span className="absolute inset-x-0 top-[54%] -translate-y-1/2 text-center font-[family-name:var(--font-dm-sans)] text-[13.5vw] leading-[0.82] font-extrabold tracking-[-0.05em] uppercase max-md:top-[30%] max-md:text-[22vw]">
          Open <br className="md:hidden" />
          Levra
        </span>
        {images && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={images.closing} alt="" aria-hidden className="device-float absolute bottom-0 left-1/2 h-[82%] -translate-x-1/2 max-md:left-[40%] max-md:h-[52%]" />
        )}
      </Link>
      <div className="relative flex flex-wrap items-center justify-between gap-x-8 gap-y-3 px-[5vw] font-[family-name:var(--font-dm-mono)] text-[11px] tracking-[0.06em] uppercase">
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          {links.map(([label, href]) => (
            <Link key={label} href={appLink(href)} target="_blank" rel="noopener noreferrer" className={`text-lime/80 transition-colors hover:text-lime ${POINTER}`}>
              {label}
            </Link>
          ))}
        </nav>
        <span className="text-lime/60">© 2026 Levra · Not available in the US · Not audited</span>
      </div>
    </footer>
  );
}
