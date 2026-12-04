"use client";

import { useEffect, useRef, useState } from "react";
import { useDeviceImages } from "./useDeviceImages";

const S = {
  markets: "/landing/screen-markets.jpg",
  trade: "/landing/screen-trade.jpg",
  earn: "/landing/screen-earn.jpg",
  stats: "/landing/screen-stats.jpg",
  tradeBase: "/landing/screen-trade-base.jpg",
  xlayer: "/landing/screen-markets-xlayer.jpg",
};

const SCENE_MS = 2600;
const PIXEL = "font-[family-name:var(--font-pixel)]";

/** A phone screen card. The red and cyan copies tear apart on every cut. */
function Screen({ src, className = "", style }: { src: string; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`${className.includes("absolute") ? "" : "relative "}shrink-0 overflow-hidden rounded-[6%/3%] bg-[#16171b] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.7)] ${className}`} style={style}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="block w-full" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" aria-hidden className="reel-red absolute inset-0 w-full opacity-0 mix-blend-screen [filter:sepia(1)_saturate(8)_hue-rotate(300deg)]" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" aria-hidden className="reel-cyan absolute inset-0 w-full opacity-0 mix-blend-screen [filter:sepia(1)_saturate(8)_hue-rotate(140deg)]" />
    </div>
  );
}

type Scene = { name: string; cam: string; bg: string; render: (devices: string[] | null, macro: string | null) => React.ReactNode };

/** Each scene has its own set, colour and camera move, like shots cut together in an edit. */
const scenes: Scene[] = [
  {
    name: "WIDE",
    cam: "cam-drift",
    bg: "bg-ink",
    render: () => (
      <div className="absolute top-1/2 left-1/2 flex gap-[6vw] [transform:translate(-50%,-50%)_rotateX(32deg)_rotateZ(-22deg)]">
        {[S.markets, S.trade, S.stats, S.earn, S.xlayer].map((src, i) => (
          <Screen key={src} src={src} className="w-[17vw] min-w-[150px]" style={{ transform: `translateY(${i % 2 ? 14 : -4}vh)` }} />
        ))}
      </div>
    ),
  },
  {
    name: "PUSH IN",
    cam: "cam-push",
    bg: "bg-lime",
    render: () => (
      <>
        <p aria-hidden className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center font-[family-name:var(--font-display)] text-[17vw] leading-none font-extrabold tracking-[-0.05em] text-ink uppercase">
          Long
        </p>
        <div className="absolute inset-0 z-10 [perspective:1200px]">
          <Screen src={S.tradeBase} className="absolute top-1/2 left-1/2 w-[22vw] min-w-[190px] [transform:translate(-50%,-46%)_rotateY(-14deg)_rotateX(6deg)]" />
        </div>
      </>
    ),
  },
  {
    name: "DOLLY",
    cam: "cam-pan",
    bg: "bg-peri",
    render: () => (
      <div className="absolute top-1/2 left-0 flex -translate-y-1/2 gap-[2.4vw] pl-[6vw]">
        {[S.xlayer, S.earn, S.trade, S.markets, S.stats, S.tradeBase].map((src) => (
          <Screen key={src} src={src} className="w-[19vw] min-w-[150px]" />
        ))}
      </div>
    ),
  },
  {
    name: "HANDSETS",
    cam: "cam-orbit",
    bg: "bg-peach",
    render: (devices) => (
      <>
        <p aria-hidden className={`absolute inset-x-0 top-[24%] text-center ${PIXEL} text-[6vw] leading-[1.2] text-ink`}>
          LONG SHORT LEND
        </p>
        <div className="absolute inset-x-0 bottom-[4%] flex h-[56%] items-end justify-center gap-[2vw]">
          {devices?.slice(0, 3).map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt="" className="device-float h-full w-auto object-contain" style={{ animationDelay: `${i * -0.6}s` }} />
          ))}
        </div>
      </>
    ),
  },
  {
    name: "MACRO",
    cam: "cam-macro",
    bg: "bg-[#0d0e10]",
    render: (_, macro) =>
      macro ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={macro} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <Screen src={S.trade} className="absolute top-1/2 left-1/2 w-[60vw] -translate-x-1/2 -translate-y-[30%]" />
      ),
  },
  {
    name: "TOP DOWN",
    cam: "cam-spin",
    bg: "bg-lilac",
    render: () => (
      <div className="absolute top-[82%] left-1/2 h-0 w-0">
        {[S.earn, S.markets, S.trade, S.stats, S.xlayer].map((src, i) => (
          <Screen key={src} src={src} className="fan-card absolute bottom-0 left-0 w-[16vw] min-w-[130px] origin-bottom" style={{ "--fan": `${(i - 2) * 16}deg` } as React.CSSProperties} />
        ))}
      </div>
    ),
  },
];

/** Plays the scenes in a loop while the reel is on screen; reduced motion keeps the first scene still. */
function useScene(reel: React.RefObject<HTMLElement | null>) {
  const [scene, setScene] = useState(0);
  useEffect(() => {
    const el = reel.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const io = new IntersectionObserver(([e]) => {
      window.clearInterval(timer);
      if (e?.isIntersecting) timer = window.setInterval(() => setScene((s) => (s + 1) % scenes.length), SCENE_MS);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearInterval(timer);
    };
  }, [reel]);
  return scene;
}

/**
 * The reel and "what is Levra": short shots of the real app, each with its own set and camera, cut with an RGB tear
 * like an edit; then a lime panel slides up over it, tilted until it settles.
 */
export function LandingStory() {
  const reel = useRef<HTMLElement>(null);
  const about = useRef<HTMLElement>(null);
  const images = useDeviceImages();
  const scene = useScene(reel);
  const shot = scenes[scene]!;

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const onScroll = () => {
      if (!about.current) return;
      const r = about.current.getBoundingClientRect();
      const enter = Math.min(1, Math.max(0, 1 - r.top / window.innerHeight));
      about.current.style.transform = `rotate(${still ? 0 : (1 - enter) * -4}deg)`;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <>
      <section ref={reel} aria-label="The app" className="relative h-[200svh] bg-ink">
        <div className="sticky top-0 h-svh overflow-hidden">
          <div key={scene} className={`reel-cut absolute inset-0 overflow-hidden ${shot.bg}`} style={{ animationDuration: "0.42s" }}>
            <div className={`absolute inset-0 [perspective:1400px] ${shot.cam}`} style={{ animationDuration: `${SCENE_MS}ms` }}>
              {shot.render(images?.grid ?? null, images?.macro ?? null)}
            </div>
          </div>
          <div aria-hidden className={`pointer-events-none absolute inset-x-[5vw] top-[110px] z-20 flex justify-between ${PIXEL} text-[10px] text-lime`}>
            <span className="rounded-full bg-ink/85 px-3 py-2">
              <span className="animate-[lcd-blink_1s_steps(1)_infinite] text-[#ff3b30]">●</span> REC · CAM {String.fromCharCode(65 + scene)}
            </span>
            <span className="rounded-full bg-ink/85 px-3 py-2">
              {String(scene + 1).padStart(2, "0")}/{String(scenes.length).padStart(2, "0")} {shot.name}
            </span>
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
