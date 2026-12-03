"use client";

import { useEffect, useRef } from "react";

const steps = [
  ["01", "Bring USDC", "Deposit on Monad, Base or X Layer. USDC from other chains arrives through Circle."],
  ["02", "Pick a stock and a side", "Long with leverage, short when you expect a fall, or lend for interest. You see the limits and the worst past Monday gap before you sign."],
  ["03", "Close any time", "Closing, reducing and adding collateral can never be paused. If the app is down, a public page lets you close straight on the contracts."],
] as const;

/** How it works: three rows on black that print in like an LCD as they enter the screen. */
export function LandingSteps() {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const rows = [...(list.current?.children ?? [])] as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.setAttribute("data-on", "")),
      { rootMargin: "0px 0px -20% 0px" },
    );
    rows.forEach((r) => io.observe(r));
    return () => io.disconnect();
  }, []);

  return (
    <section aria-label="How it works" className="relative bg-ink px-[5vw] pt-[14vh] pb-[16vh] text-lime">
      <p className="font-[family-name:var(--font-dm-mono)] text-[11px] tracking-[0.08em] uppercase opacity-70">How it works</p>
      <ol ref={list} className="mt-10 border-t border-lime/20">
        {steps.map(([n, title, body]) => (
          <li key={n} className="step-row grid grid-cols-12 items-start gap-x-[3vw] gap-y-4 border-b border-lime/20 py-[6vh]">
            <span className="col-span-3 font-[family-name:var(--font-pixel)] text-[6vw] leading-none max-md:col-span-12 max-md:text-[16vw]">{n}</span>
            <h3 className="col-span-5 font-[family-name:var(--font-display)] text-[3.4vw] leading-[0.95] font-extrabold tracking-[-0.03em] text-white uppercase max-md:col-span-12 max-md:text-[9vw]">{title}</h3>
            <p className="col-span-4 font-[family-name:var(--font-dm-mono)] text-[13px] leading-[1.5] text-white/75 max-md:col-span-12">{body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
