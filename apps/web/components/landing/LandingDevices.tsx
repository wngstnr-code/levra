"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { webglAvailable } from "./deviceScene";
import { HoverDevice } from "./hoverDevice";
import { appLink } from "./links";
import { deviceItems, useDeviceImages } from "./useDeviceImages";

const POINTER = "cursor-[url(/cursor/pointer.svg)_28_28,pointer]";

/** A point that follows a target on a spring, for the liquid blob. */
type Drop = { x: number; y: number; vx: number; vy: number; k: number };

/**
 * What you can do, as a menu of classic phones on lime. Cards rest faded; the hovered one lights up, its phone plays
 * its own 3D move, and a lilac liquid flows behind it from the last card it was on. Touch screens show every card at
 * full strength with no hover effects.
 */
export function LandingDevices() {
  const section = useRef<HTMLElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef<HoverDevice | null>(null);
  const blob = useRef<SVGGElement>(null);
  const images = useDeviceImages();
  const [active, setActive] = useState<number | null>(null);
  const lastBlob = useRef({ x: 0, y: 0, r: 0, h: 0 });
  const [box, setBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null);

  // One live device for the whole grid, made on first hover. If the browser drops its WebGL context (too many on
  // the page), the card falls back to its still image and a fresh canvas is made for the next hover.
  const [canvasKey, setCanvasKey] = useState(0);
  useEffect(() => () => live.current?.destroy(), []);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const onLost = (e: Event) => {
      e.preventDefault();
      live.current = null;
      setBox(null);
      setCanvasKey((k) => k + 1);
    };
    el.addEventListener("webglcontextlost", onLost);
    return () => el.removeEventListener("webglcontextlost", onLost);
  }, [canvasKey]);

  // The liquid: five drops stacked into a tall capsule behind the card. Each follows its own point on a spring and
  // wobbles a little, and the goo filter melts them into one body, so moving between cards pours it across.
  useEffect(() => {
    const g = blob.current;
    if (!g) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rows = [-0.32, -0.16, 0, 0.16, 0.32];
    const springs = [0.09, 0.12, 0.15, 0.12, 0.09];
    const drops: Drop[] = rows.map((_, i) => ({ x: 0, y: 0, vx: 0, vy: 0, k: springs[i]! }));
    const circles = [...g.querySelectorAll("circle")];
    let target = { x: 0, y: 0, r: 0, h: 0 };
    let r = 0;
    let raf = 0;
    const onTarget = (e: Event) => (target = (e as CustomEvent<typeof target>).detail);
    const sec = section.current;
    sec?.addEventListener("levra:blob", onTarget);
    const frame = (now: number) => {
      r += (target.r - r) * 0.1;
      const t = now / 1000;
      drops.forEach((d, i) => {
        const wob = still ? 0 : Math.sin(t * 2.1 + i * 1.3) * target.r * 0.08;
        const tx = target.x + wob;
        const ty = target.y + rows[i]! * target.h + (still ? 0 : Math.cos(t * 1.7 + i) * target.r * 0.05);
        d.vx = (d.vx + (tx - d.x) * d.k) * 0.74;
        d.vy = (d.vy + (ty - d.y) * d.k) * 0.74;
        d.x += d.vx;
        d.y += d.vy;
        const c = circles[i]!;
        c.setAttribute("cx", d.x.toFixed(1));
        c.setAttribute("cy", d.y.toFixed(1));
        c.setAttribute("r", (r * (i === 2 ? 1 : 0.86)).toFixed(1));
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      sec?.removeEventListener("levra:blob", onTarget);
    };
  }, []);

  const enter = (i: number, card: HTMLElement) => {
    const sec = section.current;
    if (!sec || !window.matchMedia("(hover: hover)").matches) return;
    const s = sec.getBoundingClientRect();
    const pic = card.querySelector<HTMLElement>("[data-pic]")!.getBoundingClientRect();
    const c = card.getBoundingClientRect();
    lastBlob.current = { x: c.left - s.left + c.width / 2, y: c.top - s.top + c.height / 2, r: c.width * 0.36, h: c.height * 0.95 };
    sec.dispatchEvent(new CustomEvent("levra:blob", { detail: lastBlob.current }));
    setActive(i);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || !canvas.current || !webglAvailable()) return;
    live.current ??= new HoverDevice(canvas.current, deviceItems.map((d) => d.shot));
    setBox({ left: pic.left - s.left, top: pic.top - s.top, width: pic.width, height: pic.height });
    live.current.resize(pic.width, pic.height);
    live.current.show(i);
  };

  // The blob drains where it was instead of flying back to the corner.
  const leave = () => {
    setActive(null);
    setBox(null);
    live.current?.hide();
    section.current?.dispatchEvent(new CustomEvent("levra:blob", { detail: { ...lastBlob.current, r: 0 } }));
  };

  return (
    <section ref={section} id="markets" aria-label="What you can do" className="relative scroll-mt-[100px] overflow-hidden bg-lime px-[5vw] pt-[10vh] pb-[12vh] text-ink">
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full max-md:hidden">
        <defs>
          <filter id="levra-goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="18" result="b" />
            <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -11" />
          </filter>
        </defs>
        <g ref={blob} filter="url(#levra-goo)" fill="#c7b6f2">
          {[0, 1, 2, 3, 4].map((k) => (
            <circle key={k} r="0" />
          ))}
        </g>
      </svg>

      <p className="relative font-[family-name:var(--font-dm-mono)] text-[11px] tracking-[0.08em] uppercase">Pick a move</p>
      <div ref={grid} onPointerLeave={leave} className="relative mt-8 grid grid-cols-3 gap-x-[3vw] gap-y-[6vh] max-md:grid-cols-1">
        {deviceItems.map((item, i) => {
          const on = active === i;
          const dim = active !== null && !on;
          return (
            <Link
              key={item.key}
              href={appLink(item.href)}
              target="_blank"
              rel="noopener noreferrer"
              onPointerEnter={(e) => enter(i, e.currentTarget)}
              onFocus={(e) => enter(i, e.currentTarget)}
              onBlur={leave}
              className={`group flex flex-col items-stretch outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink transition-[opacity,filter] duration-300 [@media(hover:hover)]:opacity-45 [@media(hover:hover)]:saturate-50 ${on ? "[@media(hover:hover)]:opacity-100 [@media(hover:hover)]:saturate-100" : ""} ${dim ? "[@media(hover:hover)]:opacity-30" : ""} ${POINTER}`}
            >
              <span data-pic className="relative block aspect-[7/8]">
                {images ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={images.grid[i]}
                    alt=""
                    aria-hidden
                    className={`device-float absolute inset-0 h-full w-full object-contain transition-opacity duration-150 ${on && box ? "opacity-0" : ""}`}
                    style={{ animationDelay: `${i * -0.7}s` }}
                  />
                ) : (
                  <span className="absolute inset-[18%] rounded-[40px] bg-ink/5" />
                )}
              </span>
              <span className="mt-3 flex items-start gap-3 border-t border-ink/20 pt-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-[family-name:var(--font-dm-sans)] text-[15px] font-bold">{item.title}</span>
                  <span className="mt-0.5 block font-[family-name:var(--font-dm-mono)] text-[11px] leading-[1.4] text-ink/75">{item.body}</span>
                </span>
                <span aria-hidden className="font-[family-name:var(--font-dm-mono)] text-[13px] transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1">
                  ↗
                </span>
              </span>
            </Link>
          );
        })}
      </div>
      <canvas
        key={canvasKey}
        ref={canvas}
        aria-hidden
        className={`pointer-events-none absolute ${box ? "opacity-100" : "opacity-0"}`}
        style={box ? { left: box.left, top: box.top, width: box.width, height: box.height } : undefined}
      />
    </section>
  );
}
