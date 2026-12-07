import Link from "next/link";
import { WORDMARK_PATHS } from "@/components/brand/Logo";
import { appLink } from "./links";

const POINTER = "cursor-[url(/cursor/pointer.svg)_28_28,pointer]";

const columns = [
  {
    title: "Product",
    links: [
      ["Markets", "/monad/markets"],
      ["Trade", "/base/trade"],
      ["Earn", "/base/earn"],
      ["Stats", "/monad/stats"],
    ],
  },
  {
    title: "Safety",
    links: [
      ["Help and risks", "/monad/help"],
      ["Close without Levra", "/exit"],
      ["Contracts", "/monad/help#contracts"],
    ],
  },
] as const;

/** A plain footer: the links, then the wordmark as wide as the page. */
export function LandingClosing() {
  return (
    <footer id="landing-footer" className="bg-ink px-[3vw] pt-[9vh] pb-[76px] text-white">
      <div className="flex flex-wrap items-start justify-between gap-x-16 gap-y-10 px-[2vw]">
        <div className="max-w-[340px]">
          <p className="font-[family-name:var(--font-dm-sans)] text-[22px] leading-[1.25] font-bold">A margin account for tokenized stocks.</p>
          <Link
            href={appLink("/monad/markets")}
            target="_blank"
            rel="noopener noreferrer"
            className={`mt-5 inline-flex h-10 items-center rounded-full bg-lime px-5 font-[family-name:var(--font-dm-mono)] text-[12px] tracking-[0.08em] text-ink uppercase transition-opacity hover:opacity-85 ${POINTER}`}
          >
            Open the app ↗
          </Link>
        </div>
        <div className="flex gap-x-16 gap-y-8 max-sm:w-full max-sm:justify-between">
          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title} className="flex flex-col gap-2.5 font-[family-name:var(--font-dm-sans)] text-[15px]">
              <span className="mb-1 font-[family-name:var(--font-dm-mono)] text-[11px] tracking-[0.08em] text-white/50 uppercase">{col.title}</span>
              {col.links.map(([label, href]) => (
                <Link key={label} href={appLink(href)} target="_blank" rel="noopener noreferrer" className={`text-white/85 transition-colors hover:text-lime ${POINTER}`}>
                  {label}
                </Link>
              ))}
            </nav>
          ))}
        </div>
      </div>

      <svg viewBox="0 0 306 70" role="img" aria-label="Levra" className="mt-[8vh] block h-auto w-full fill-white">
        {WORDMARK_PATHS.map((d) => (
          <path key={d.slice(0, 16)} d={d} />
        ))}
      </svg>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 px-[2vw] font-[family-name:var(--font-dm-mono)] text-[11px] tracking-[0.06em] text-white/55 uppercase">
        <span>© 2026 Levra</span>
        <span>Not available in the US · Not audited · Limits are initial proposals</span>
      </div>
    </footer>
  );
}
