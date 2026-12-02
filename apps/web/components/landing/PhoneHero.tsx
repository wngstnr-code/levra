"use client";

import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api/client";
import { formatUsdE8 } from "@/lib/format";
import { DeviceScene, webglAvailable } from "./deviceScene";
import { HeroGrid } from "./HeroGrid";
import { onIntroDone } from "./IntroLoader";
import { heroScreen, keyScreen, type HeroQuote } from "./lcdScreens";
import { LCD_GREEN } from "./retroDevice";

/** The stock the hero phone quotes live (X Layer, 196). */
const QUOTE = { chainId: 196, symbol: "NVDA" };

/** Hero backgrounds the middle key cycles through, from the landing palette. `grid` is the cross colour as r, g, b. */
const TONES = [
  { bg: "#d4ee8c", fg: "#0a0a0b", grid: "10, 10, 11", light: true },
  { bg: "#a8b8ff", fg: "#0a0a0b", grid: "10, 10, 11", light: true },
  { bg: "#f5a985", fg: "#0a0a0b", grid: "10, 10, 11", light: true },
  { bg: "#0a0a0b", fg: "#f5f5f7", grid: "245, 245, 247", light: false },
] as const;

/** Candybar points in its own units: half width, half height, the face and the top of the middle key. */
const BODY = { w: 0.33, h: 0.72, face: 0.09 };
const KEY = { x: 0, y: 0.01, z: 0.12 };
const GLITCH_STEPS = 10;
/** The phone presses a random key this often while idle, and waits this long after the reader's last press. */
const IDLE_MS = 2000;
const RESUME_MS = 4000;

/** Horizontal strips covering about `share` of the box, joined along the left edge into one polygon. */
function strips(share: number) {
  const pts: string[] = [];
  let y = 0;
  while (y < 100) {
    const h = 3 + Math.random() * 12;
    if (Math.random() < share) pts.push(`0 ${y}%`, `100% ${y}%`, `100% ${Math.min(100, y + h)}%`, `0 ${Math.min(100, y + h)}%`);
    y += h;
  }
  return pts.length ? `polygon(0 0, ${pts.join(", ")}, 0 100%, 0 0)` : "inset(0 0 100% 0)";
}

/**
 * The hero as big type on lime: a huge title whose last word is written by hand across it, and a classic phone that
 * is generated in the middle, in front of the title.
 */
export function PhoneHero() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLDivElement>(null);
  const scene = useRef<DeviceScene | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const wash = useRef<HTMLDivElement>(null);
  const [tone, setTone] = useState(0);
  const [hover, setHover] = useState(false);
  const busy = useRef(false);
  const quote = useRef<HeroQuote>(null);
  const lastPress = useRef(0);
  const t = TONES[tone]!;

  /** Whether a viewport point is over the phone's face, from its projected corners. */
  const overPhone = (x: number, y: number) => {
    const c = canvas.current?.getBoundingClientRect();
    const sc = scene.current;
    if (!c || !sc) return false;
    const corners = [-1, 1].flatMap((a) => [-1, 1].map((b) => sc.project(a * BODY.w, b * BODY.h, BODY.face)));
    const xs = corners.map((q) => q.x + c.left);
    const ys = corners.map((q) => q.y + c.top);
    return x > Math.min(...xs) && x < Math.max(...xs) && y > Math.min(...ys) && y < Math.max(...ys);
  };

  useEffect(() => {
    const el = canvas.current;
    // Without WebGL the hero keeps its title and buttons; the phone is decoration.
    if (!el || !webglAvailable()) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const s = new DeviceScene(el, { kind: "candybar", body: "#16171b", face: "#2b2d33", keys: "#d4ee8c", lcd: LCD_GREEN }, { heightShare: 0.64, offsetX: 0.02, offsetY: -0.04, portraitOffsetY: -0.06 }, still);
    scene.current = s;
    s.screen(heroScreen(null));
    // The one number on the phone is real: the oracle price from the API, or no number at all.
    const ctrl = new AbortController();
    api("markets", { chainId: QUOTE.chainId, signal: ctrl.signal })
      .then((r) => {
        const m = r.markets.find((x) => x.symbol === QUOTE.symbol && BigInt(x.oraclePriceE8) > 0n);
        if (!m) return;
        quote.current = { symbol: QUOTE.symbol, price: formatUsdE8(BigInt(m.oraclePriceE8)) };
        s.screen(heroScreen(quote.current));
      })
      .catch(() => {});
    const onResize = () => s.resize();
    const io = new IntersectionObserver(([e]) => (e?.isIntersecting && !document.hidden && !still ? s.play() : s.pause()));
    if (section.current) io.observe(section.current);
    const onVisibility = () => (document.hidden || still ? s.pause() : s.play());
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    if (!still) s.play();
    const offIntro = onIntroDone(() => s.restart());
    return () => {
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      offIntro();
      ctrl.abort();
      io.disconnect();
      s.destroy();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const box = section.current?.getBoundingClientRect();
      const c = canvas.current?.getBoundingClientRect();
      const sc = scene.current;
      if (!box || !c || !sc) return;
      if (e.clientY > box.bottom || e.clientY < box.top) {
        sc.pointer(null);
        setHover(false);
        return;
      }
      sc.pointer({ x: (e.clientX - c.left) / c.width, y: (e.clientY - c.top) / c.height });
      setHover(overPhone(e.clientX, e.clientY));
    };
    const onLeave = () => {
      scene.current?.pointer(null);
      setHover(false);
    };
    document.addEventListener("pointerleave", onLeave);
    const onScroll = () => {
      const h = section.current?.offsetHeight || window.innerHeight;
      const p = Math.min(1, window.scrollY / h);
      scene.current?.setScroll(p);
      if (title.current) title.current.style.transform = `translate3d(0, ${-p * h * 0.25}px, 0)`;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // The "press this" card rides on the middle key while the pointer is over the phone.
  useEffect(() => {
    const sc = scene.current;
    if (!sc) return;
    sc.onFrame = hover
      ? () => {
          const k = sc.project(KEY.x, KEY.y, KEY.z);
          if (card.current) card.current.style.transform = `translate3d(${k.x}px, ${k.y}px, 0)`;
        }
      : null;
    return () => {
      sc.onFrame = null;
    };
  }, [hover]);

  useEffect(() => {
    window.dispatchEvent(new Event("levra:tone"));
  }, [tone]);

  // While idle the phone plays with itself: a random key every couple of seconds, its screen shows what it does.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let started = false;
    const off = onIntroDone(() => (started = true));
    const id = window.setInterval(() => {
      const sc = scene.current;
      if (!sc || !started || document.hidden || performance.now() - lastPress.current < RESUME_MS) return;
      const keys = sc.keys.filter((k) => k !== "dpad");
      const k = keys[Math.floor(Math.random() * keys.length)];
      if (!k) return;
      sc.press(k);
      sc.screen(keyScreen(k, quote.current));
    }, IDLE_MS);
    return () => {
      off();
      window.clearInterval(id);
    };
  }, []);

  const press = (e: React.MouseEvent) => {
    const sc = scene.current;
    const c = canvas.current?.getBoundingClientRect();
    if (!sc || !c || !overPhone(e.clientX, e.clientY)) return;
    const k = sc.keyAt(e.clientX - c.left, e.clientY - c.top);
    if (!k) return;
    lastPress.current = e.timeStamp;
    sc.press(k);
    sc.screen(keyScreen(k, quote.current));
    if (k === "dpad") cycleTone();
  };

  const cycleTone = () => {
    if (busy.current) return;
    const next = (tone + 1) % TONES.length;
    const el = wash.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setTone(next);
    busy.current = true;
    // The new colour breaks in as torn scan lines with an RGB split, like the intro, then settles.
    el.style.background = TONES[next]!.bg;
    const tl = gsap.timeline({
      onComplete: () => {
        el.style.clipPath = "inset(0 0 100% 0)";
        el.style.transform = "";
        busy.current = false;
      },
    });
    for (let i = 1; i <= GLITCH_STEPS; i++) {
      tl.call(() => {
        el.style.clipPath = i === GLITCH_STEPS ? "inset(0)" : strips(i / GLITCH_STEPS);
        el.style.transform = i === GLITCH_STEPS ? "" : `translate3d(${(Math.random() - 0.5) * 3}%, 0, 0)`;
        if (i === Math.ceil(GLITCH_STEPS / 2)) setTone(next);
      }, [], i * 0.045);
    }
    tl.to({}, { duration: 0.08 });
  };

  useEffect(() => {
    const el = title.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tl = gsap.timeline({ paused: true });
    tl.fromTo(el.querySelectorAll("[data-reveal]"), { yPercent: 105 }, { yPercent: 0, duration: 0.9, ease: "power3.out" })
      // The pixel word appears one letter at a time, like text typed on an LCD.
      .fromTo(el.querySelectorAll("[data-write]"), { clipPath: "inset(-20% 100% -20% 0)" }, { clipPath: "inset(-20% 0% -20% 0)", duration: 0.9, ease: "steps(6)" }, "-=0.35")
      .fromTo(el.querySelectorAll("[data-fade]"), { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: "power2.out" }, "-=0.7");
    // Hidden until the intro hands over, so the title is not seen before it rises.
    gsap.set(el.querySelectorAll("[data-reveal]"), { yPercent: 105 });
    gsap.set(el.querySelectorAll("[data-write]"), { clipPath: "inset(-20% 100% -20% 0)" });
    gsap.set(el.querySelectorAll("[data-fade]"), { opacity: 0 });
    const off = onIntroDone(() => tl.play());
    return () => {
      off();
      tl.kill();
    };
  }, []);

  return (
    <section
      ref={section}
      data-tone={t.light ? "light" : "dark"}
      onClick={press}
      style={{ background: t.bg, color: t.fg }}
      className={`relative flex h-svh min-h-[560px] items-center justify-center overflow-hidden pt-[100px] pb-[52px] transition-colors duration-200 ${hover ? "cursor-[url(/cursor/pointer.svg)_28_28,pointer]" : ""}`}
      aria-label="Levra"
    >
      <div ref={wash} aria-hidden className="pointer-events-none absolute inset-0 [clip-path:inset(0_0_100%_0)] [filter:drop-shadow(6px_0_0_#ff2a6d)_drop-shadow(-6px_0_0_#2de2e6)]" />
      <HeroGrid rgb={t.grid} />
      {/* One fixed stage (16:9, 9:16 on phones) scaled to fit the screen, so the composition is the same at any ratio. */}
      <div className="relative aspect-[16/9] w-[min(100vw,calc((100svh-152px)*16/9))] [container-type:size] max-md:aspect-[9/16] max-md:w-[min(100vw,calc((100svh-152px)*9/16))]">
        <div ref={title} className="absolute inset-0 z-0 will-change-transform">
          <h1 className="absolute inset-0 uppercase">
            <span className="absolute top-[1cqh] left-[3cqw] block overflow-hidden px-[0.5cqw] pt-[1cqw] pb-[1.5cqw]">
              <span data-reveal className="block font-[family-name:var(--font-display)] text-[22.5cqw] leading-[0.86] font-extrabold tracking-[-0.06em] max-md:text-[27cqw]">
                Trade
              </span>
            </span>
            <span
              data-write
              className="absolute right-[3cqw] bottom-[3cqh] block font-[family-name:var(--font-pixel)] text-[15cqw] leading-[1] font-normal tracking-[-0.04em] max-md:text-[15.5cqw]"
            >
              Stocks
            </span>
          </h1>
          <p data-fade className="absolute top-[calc(1cqh+23cqw)] right-[3.5cqw] max-w-[280px] font-[family-name:var(--font-dm-mono)] text-[10.5px] leading-[1.45] tracking-[0.06em] uppercase max-md:top-[calc(2cqh+27cqw)] max-md:max-w-[220px]">
            With leverage, from one account. Long, short or lend tokenized stocks on Monad, Base and X Layer.
          </p>
        </div>

        <canvas ref={canvas} aria-hidden className="absolute inset-0 z-10 h-full w-full" />
        <div ref={card} aria-hidden className={`pointer-events-none absolute top-0 left-0 z-20 transition-opacity duration-200 ${hover ? "opacity-100" : "opacity-0"}`}>
          <span className="absolute -top-[9px] -left-[9px] block size-[18px] animate-ping rounded-full border-2 border-white" />
          <span className="absolute bottom-[26px] left-0 block -translate-x-1/2 rounded-full bg-ink px-3 py-1.5 font-[family-name:var(--font-pixel)] text-[9px] whitespace-nowrap text-lime uppercase shadow-[0_6px_20px_rgba(0,0,0,0.3)] after:absolute after:top-full after:left-1/2 after:-translate-x-1/2 after:border-x-[6px] after:border-t-[7px] after:border-x-transparent after:border-t-ink after:content-['']">
            Press this
          </span>
        </div>
      </div>
    </section>
  );
}
