import Link from "next/link";
import { appLink } from "./links";

const POINTER = "cursor-[url(/cursor/pointer.svg)_28_28,pointer]";

function Pill({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`roll inline-flex h-7 items-center rounded-full border border-lime px-3.5 font-[family-name:var(--font-dm-mono)] text-[11px] tracking-[0.08em] text-lime uppercase transition-colors duration-300 hover:bg-lime hover:text-ink ${POINTER}`}
    >
      {children}
    </Link>
  );
}

/** The thin black bar that stays at the bottom of the screen, as in the reference: the notices and two ways in. */
export function LandingBar() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex h-[52px] items-center gap-6 bg-ink px-[5vw] text-lime">
      <p className="min-w-0 flex-1 truncate font-[family-name:var(--font-dm-mono)] text-[10px] tracking-[0.08em] uppercase opacity-80">
        <span className="max-md:hidden">Not available in the US · </span>Limits are initial proposals · Your funds stay in your own Morpho position
      </p>
      <div className="flex shrink-0 gap-2">
        <Pill href={appLink("/monad/markets")}>See markets</Pill>
        <Pill href={appLink("/base/trade")}>Trade now</Pill>
      </div>
    </div>
  );
}
