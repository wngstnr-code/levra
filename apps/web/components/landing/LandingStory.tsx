"use client";

import { useEffect, useRef } from "react";
import { useDeviceImages } from "./useDeviceImages";

const screens = [
  { src: "/landing/screen-markets.jpg", alt: "Levra markets screen" },
  { src: "/landing/screen-trade.jpg", alt: "Levra trade screen" },
  { src: "/landing/screen-detail.jpg", alt: "Levra market detail screen" },
];

/** 0 while `el` is below the view, 1 once its end has reached the top. */
function progress(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
}

/**
 * The work reel and "what is Levra": real app screens tilted in 3D on black, with a red and cyan split that follows the
 * scroll speed; a close-up of the phone; then a lime panel that slides up over it, tilted until it settles.
 */
export function LandingStory() {
  const reel = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const macro = useRef<HTMLDivElement>(null);
  const about = useRef<HTMLElement>(null);
  const images = useDeviceImages();

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last = window.scrollY;
    let split = 0;
    let raf = 0;
    const frame = () => {
      raf = 0;
      const y = window.scrollY;
      split = still ? 0 : Math.min(14, split * 0.8 + Math.abs(y - last) * 0.25);
      last = y;
      const p = reel.current ? progress(reel.current) : 0;
      if (stage.current) {
        stage.current.style.setProperty("--split", `${split.toFixed(2)}px`);
        stage.current.style.transform = `translate3d(0, ${(0.2 - p) * 60}vh, 0) rotateX(32deg) rotateZ(-22deg)`;
      }
      // The close-up rises over the reel in the second half.
      if (macro.current) macro.current.style.clipPath = `inset(${Math.max(0, 100 - Math.max(0, p - 0.45) * 260)}% 0 0 0)`;
      if (about.current) {
        const r = about.current.getBoundingClientRect();
        const enter = Math.min(1, Math.max(0, 1 - r.top / window.innerHeight));
        about.current.style.transform = `rotate(${still ? 0 : (1 - enter) * -4}deg)`;
      }
      if (split > 0.05) raf = requestAnimationFrame(frame);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    frame();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <>
      <section ref={reel} aria-label="The app" className="relative h-[260svh] bg-ink">
        <div className="sticky top-0 h-svh overflow-hidden [perspective:1400px]">
          <div ref={stage} className="absolute top-1/2 left-1/2 flex -translate-x-1/2 gap-[4vw] will-change-transform [transform-style:preserve-3d]" style={{ marginLeft: "-36vw", marginTop: "-30vh" }}>
            {[...screens, ...screens].map((s, i) => (
              <div key={i} className="relative w-[26vw] max-w-[420px] min-w-[200px] shrink-0 overflow-hidden rounded-[28px] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.8)] max-md:w-[60vw]" style={{ transform: `translateY(${i % 2 ? 18 : -6}vh)` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.src} alt={i < screens.length ? s.alt : ""} loading="lazy" className="block w-full" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.src} alt="" aria-hidden loading="lazy" className="absolute inset-0 w-full opacity-70 mix-blend-screen [filter:sepia(1)_saturate(8)_hue-rotate(300deg)]" style={{ transform: "translateX(var(--split))" }} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.src} alt="" aria-hidden loading="lazy" className="absolute inset-0 w-full opacity-70 mix-blend-screen [filter:sepia(1)_saturate(8)_hue-rotate(140deg)]" style={{ transform: "translateX(calc(var(--split) * -1))" }} />
              </div>
            ))}
          </div>
          <div ref={macro} className="absolute inset-0 bg-[#0d0e10]" style={{ clipPath: "inset(100% 0 0 0)" }}>
            {images && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={images.macro} alt="" aria-hidden className="h-full w-full object-cover" />
            )}
          </div>
        </div>
      </section>

      <section ref={about} aria-label="What is Levra" className="relative z-10 -mt-[45svh] origin-top-left bg-lime px-[5vw] pt-[9vh] pb-[16vh] text-ink will-change-transform">
        <p className="font-[family-name:var(--font-dm-mono)] text-[11px] tracking-[0.08em] uppercase">What is Levra</p>
        <p className="mt-6 max-w-[1500px] font-[family-name:var(--font-dm-sans)] text-[4.6vw] leading-[0.98] font-extrabold tracking-[-0.03em] uppercase max-md:text-[8.4vw]">
          <span className="inline-block w-[22vw] max-md:w-[10vw]" />
          One margin account for tokenized stocks. Buy with leverage, profit when prices fall, or lend for interest, with funds from any chain. Your position stays in your own Morpho account.
        </p>
      </section>
    </>
  );
}
