"use client";

import { GAP_TABLE_SOURCE, gapTable } from "@levra/shared/gaps";
import { useEffect, useRef, useState } from "react";
import { webglAvailable } from "./deviceScene";
import { JourneyScene } from "./journeyScene";

const PIXEL = "font-[family-name:var(--font-pixel)]";
/** Hard pixel shadow used by every block, so the level reads as flat 8-bit art. */
const BLOCK = "border-[0.5vh] border-ink shadow-[0.8vh_0.8vh_0_#0a0a0b]";

const worstNvda = `${(gapTable.NVDA.worstDropBps / 100).toFixed(1)}%`.replace("-", "−");

const stages = [
  { title: "Your dollar starts on any chain.", sky: "#d4ee8c" },
  { title: "It lands in your own Morpho position.", sky: "#a8b8ff" },
  { title: "Borrow against it to go long or short.", sky: "#f3d98b" },
  { title: "Before the weekend, your limit drops.", sky: "#f5a985" },
  { title: "Close any time. It can never be paused.", sky: "#c7b6f2" },
] as const;

const LAST = stages.length - 1;

function Pipe({ label, color }: { label: string; color: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className={`h-[5vh] w-[11vh] ${BLOCK}`} style={{ background: color }} />
      <div className={`-mt-[0.5vh] h-[13vh] w-[8vh] ${BLOCK}`} style={{ background: color }} />
      <p className={`mt-[1.4vh] ${PIXEL} text-[1.3vh] text-ink`}>{label}</p>
    </div>
  );
}

function StockCoin({ symbol, lift }: { symbol: string; lift: number }) {
  return (
    <div className={`flex h-[7vh] w-[7vh] items-center justify-center rounded-full bg-lime ${BLOCK} ${PIXEL} text-[1.1vh] text-ink`} style={{ transform: `translateY(${-lift}vh)` }}>
      {symbol}
    </div>
  );
}

/** The five stations, laid out one per screen width along the level. */
function Station({ i }: { i: number }) {
  switch (i) {
    case 0:
      return (
        <div className="flex items-end gap-[4vh]">
          <Pipe label="MONAD" color="#c7b6f2" />
          <Pipe label="BASE" color="#a8b8ff" />
          <Pipe label="X LAYER" color="#f5f5f7" />
        </div>
      );
    case 1:
      return (
        <div className="flex flex-col items-center">
          <div className={`relative flex h-[26vh] w-[24vh] items-center justify-center bg-[#2b2d33] ${BLOCK}`}>
            <div className="h-[12vh] w-[12vh] rounded-full border-[1vh] border-lime" />
            <div className="absolute h-[2vh] w-[2vh] bg-lime" />
            <p className={`absolute top-[1.6vh] ${PIXEL} text-[1.2vh] text-lime`}>MORPHO</p>
            <p className={`absolute bottom-[1.6vh] ${PIXEL} text-[1.2vh] text-white`}>YOURS</p>
          </div>
        </div>
      );
    case 2:
      return (
        <div className="relative flex flex-col items-center">
          <div className="mb-[1vh] flex items-end gap-[1.5vh]">
            <StockCoin symbol="NVDA" lift={4} />
            <StockCoin symbol="TSLA" lift={8} />
            <StockCoin symbol="SPY" lift={12} />
          </div>
          <div className={`h-[2.6vh] w-[40vh] origin-center -rotate-[8deg] bg-butter ${BLOCK}`} />
          <div className="mt-[-0.5vh] h-0 w-0 border-x-[5vh] border-b-[8vh] border-x-transparent border-b-ink" />
        </div>
      );
    case 3:
      return (
        <div className="flex flex-col items-center">
          <div className={`mb-[3vh] bg-ink px-[2vh] py-[1.6vh] ${PIXEL} text-[1.2vh] leading-[1.8] text-lime`}>
            <p>FRI CLOSE → MON OPEN</p>
            <p className="text-white">
              WORST NVDA {GAP_TABLE_SOURCE.from.slice(0, 4)}–{GAP_TABLE_SOURCE.to.slice(0, 4)}: {worstNvda}
            </p>
          </div>
          {/* The bridge narrows before the gap: the limit drops before the close. */}
          <div className="flex items-end gap-[0.6vh]">
            {[1, 1, 0.8, 0.6, 0.4, 0.25].map((h, k) => (
              <div key={k} className={`w-[5vh] bg-[#f5f5f7] ${BLOCK}`} style={{ height: `${h * 5}vh` }} />
            ))}
          </div>
          <p className={`mt-[1.4vh] ${PIXEL} text-[1.2vh] text-ink`}>LIMIT DROPS</p>
        </div>
      );
    default:
      return (
        <div className="flex flex-col items-center">
          <div className={`relative h-[30vh] w-[20vh] bg-ink ${BLOCK}`}>
            <div className="absolute inset-[2vh] bg-lime [clip-path:polygon(0_0,62%_8%,62%_92%,0_100%)]" />
            <p className={`absolute -top-[4vh] left-1/2 -translate-x-1/2 ${PIXEL} text-[1.6vh] text-ink`}>CLOSE</p>
          </div>
          <p className={`mt-[1.4vh] ${PIXEL} text-[1.2vh] text-ink`}>ALWAYS OPEN</p>
        </div>
      );
  }
}

/**
 * How it works, as an 8-bit side-scroller. The section pins and the reader's scroll walks the camera right; one USDC
 * coin hops from station to station: any chain, your own Morpho position, leverage, the weekend gap, and the exit.
 */
export function LandingSteps() {
  const section = useRef<HTMLElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const far = useRef<HTMLDivElement>(null);
  const mid = useRef<HTMLDivElement>(null);
  const coin = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<JourneyScene | null>(null);
  const [stage, setStage] = useState(0);
  // The 3D level replaces the flat one when WebGL is there; the flat one stays as the fallback.
  const [threeD, setThreeD] = useState(false);

  useEffect(() => {
    const el = canvas.current;
    if (!el || !webglAvailable()) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let s: JourneyScene | null = null;
    let io: IntersectionObserver | null = null;
    let near: IntersectionObserver | null = null;
    let live = true;
    const gapYears = `${GAP_TABLE_SOURCE.from.slice(0, 4)}-${GAP_TABLE_SOURCE.to.slice(0, 4)}`;
    // Built when the section comes near, so the page load stays light. The signs use the pixel font, so wait for it.
    const build = () => {
      if (!live || s) return;
      s = new JourneyScene(el, { gapLine1: "FRI CLOSE > MON OPEN", gapLine2: `WORST NVDA ${gapYears}: ${worstNvda.replace("−", "-")}` }, still);
      scene.current = s;
      setThreeD(true);
      // Hand the current scroll position to the new scene.
      window.dispatchEvent(new Event("scroll"));
      io = new IntersectionObserver(([e]) => (e?.isIntersecting && !still ? s?.play() : s?.pause()));
      if (section.current) io.observe(section.current);
    };
    near = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        near?.disconnect();
        void document.fonts.ready.then(build);
      },
      { rootMargin: "150% 0px" },
    );
    if (section.current) near.observe(section.current);
    const onResize = () => s?.resize();
    window.addEventListener("resize", onResize);
    return () => {
      live = false;
      window.removeEventListener("resize", onResize);
      io?.disconnect();
      near?.disconnect();
      s?.destroy();
      scene.current = null;
    };
  }, []);

  useEffect(() => scene.current?.setSky(stages[stage]!.sky), [stage, threeD]);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const frame = () => {
      raf = 0;
      const r = section.current?.getBoundingClientRect();
      if (!r) return;
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
      const at = p * LAST;
      // The camera keeps the coin in the middle; the far layers move slower for depth.
      const x = at * 100;
      if (world.current) world.current.style.transform = `translate3d(${-x}vw,0,0)`;
      if (mid.current) mid.current.style.transform = `translate3d(${-x * 0.5}vw,0,0)`;
      if (far.current) far.current.style.transform = `translate3d(${-x * 0.2}vw,0,0)`;
      const local = at - Math.floor(at);
      const hop = still ? 0 : Math.sin(local * Math.PI) * 16;
      if (coin.current) coin.current.style.transform = `translate3d(-50%, ${-hop}vh, 0) rotate(${local * 360}deg)`;
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
      scene.current?.setProgress(p);
      setStage(Math.round(at));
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
    <section ref={section} aria-label="How it works" className="relative h-[500svh] bg-ink">
      <div className="sticky top-0 h-svh overflow-hidden transition-colors duration-700" style={{ background: stages[stage]!.sky }}>
        {/* Far layer: a stepped price line across the sky. */}
        <div ref={far} aria-hidden className={`${threeD ? "hidden" : ""} absolute inset-y-0 left-0 w-[200vw] will-change-transform`}>
          <svg viewBox="0 0 200 40" preserveAspectRatio="none" shapeRendering="crispEdges" className="absolute top-[22vh] h-[22vh] w-full opacity-25">
            <path d="M0 30H10V26H18V28H26V20H34V23H42V14H50V18H58V10H66V16H74V8H82V12H90V6H100V14H108V9H116V17H124V11H132V19H140V12H148V22H156V15H164V24H172V18H180V26H190V20H200" fill="none" stroke="#0a0a0b" strokeWidth="1" />
          </svg>
        </div>
        {/* Middle layer: blocky buildings of the market district. */}
        <div ref={mid} aria-hidden className={`${threeD ? "hidden" : ""} absolute bottom-[18vh] left-0 flex w-[300vw] items-end gap-[6vw] pl-[4vw] opacity-30 will-change-transform`}>
          {Array.from({ length: 24 }, (_, k) => (
            <div key={k} className="w-[7vw] bg-ink bg-[repeating-linear-gradient(0deg,transparent_0_2vh,rgba(245,245,247,0.35)_2vh_2.6vh)]" style={{ height: `${10 + ((k * 37) % 22)}vh` }} />
          ))}
        </div>

        {/* The level: ground and stations, one screen apart. */}
        <div ref={world} className={`${threeD ? "hidden" : ""} absolute inset-0 w-[500vw] will-change-transform`}>
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-[18vh] bg-ink">
            <div className="h-[2vh] bg-[repeating-linear-gradient(90deg,#d4ee8c_0_4vh,#a9c95a_4vh_8vh)]" />
          </div>
          {stages.map((s, i) => (
            <div key={s.title} className="absolute bottom-[18vh] flex w-[100vw] flex-col items-center" style={{ left: `${i * 100}vw` }}>
              <div className="absolute bottom-[46vh] w-[80vw] text-center">
                <p className={`${PIXEL} text-[1.2vh] text-ink/60`}>
                  STAGE {i + 1}/{stages.length}
                </p>
                <p key={i === stage ? "on" : "off"} className={`mt-[2vh] font-[family-name:var(--font-display)] text-[4.4vw] leading-[0.95] font-extrabold tracking-[-0.03em] text-ink uppercase transition-opacity duration-300 max-md:text-[8vw] ${i === stage ? "reel-cut opacity-100" : "opacity-20"}`}>
                  {s.title}
                </p>
              </div>
              <div className="origin-bottom translate-x-[18vw] max-md:translate-x-[30vw] max-md:scale-[0.62]">
                <Station i={i} />
              </div>
            </div>
          ))}
        </div>

        {/* The coin stays in the middle of the screen; the world moves under it. */}
        <div ref={coin} aria-hidden className={`${threeD ? "hidden" : ""} absolute bottom-[18vh] left-1/2 will-change-transform max-md:left-[24%]`}>
          <div className={`flex h-[9vh] w-[9vh] items-center justify-center rounded-full bg-butter ${BLOCK} ${PIXEL} text-[3.2vh] text-ink`}>$</div>
        </div>

        <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
        {threeD && (
          <div className="pointer-events-none absolute inset-x-0 top-0 px-[5vw] pt-[160px] pb-[9vh] text-center transition-[background] duration-700" style={{ background: `linear-gradient(180deg, ${stages[stage]!.sky} 62%, ${stages[stage]!.sky}00)` }}>
            <p className={`${PIXEL} text-[1.2vh] text-ink/60`}>
              STAGE {stage + 1}/{stages.length}
            </p>
            <p key={stage} className="reel-cut mx-auto mt-[2vh] max-w-[1100px] font-[family-name:var(--font-display)] text-[3.6vw] leading-[0.95] font-extrabold tracking-[-0.03em] text-ink uppercase max-md:text-[7.4vw]">
              {stages[stage]!.title}
            </p>
          </div>
        )}

        {/* Game HUD. */}
        <div aria-hidden className={`absolute inset-x-[5vw] top-[110px] flex items-center gap-4 ${PIXEL} text-[10px] text-ink`}>
          <span className="rounded-full bg-ink px-3 py-2 text-lime">HOW IT WORKS</span>
          <div className="h-[8px] flex-1 border-2 border-ink">
            <div ref={bar} className="h-full origin-left bg-ink" style={{ transform: "scaleX(0)" }} />
          </div>
          <span className="rounded-full bg-ink px-3 py-2 text-lime">
            {stage + 1}/{stages.length}
          </span>
        </div>
      </div>
    </section>
  );
}
