"use client";

import Link from "next/link";
import { appLink } from "./links";
import { useEffect, useRef } from "react";
import { deviceItems, useDeviceImages } from "./useDeviceImages";

const POINTER = "cursor-[url(/cursor/pointer.svg)_28_28,pointer]";

/**
 * What Levra does, as a grid of classic phones on lime. The middle column sits in a tall capsule whose colour and shape
 * follow the scroll, and its foot drips into the closing section.
 */
export function LandingDevices() {
  const section = useRef<HTMLElement>(null);
  const capsule = useRef<HTMLDivElement>(null);
  const images = useDeviceImages();

  useEffect(() => {
    const update = () => {
      const el = section.current;
      const cap = capsule.current;
      if (!el || !cap) return;
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (r.height + window.innerHeight)));
      // Lilac at the top turns periwinkle toward the end; the capsule narrows at its foot into the drip.
      cap.style.background = `linear-gradient(180deg, #c7b6f2 0%, #c7b6f2 ${30 - p * 25}%, #a8b8ff ${80 - p * 30}%, #a8b8ff 100%)`;
      cap.style.borderRadius = `999px 999px ${40 + p * 50}% ${40 + p * 50}% / 999px 999px ${30 + p * 40}% ${30 + p * 40}%`;
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <section ref={section} id="markets" aria-label="What you can do" className="relative scroll-mt-[100px] bg-lime px-[5vw] pt-[6vh] pb-[10vh] text-ink">
      <div ref={capsule} aria-hidden className="absolute top-0 bottom-0 left-1/2 w-[26vw] -translate-x-1/2 max-md:hidden" />
      <div className="relative grid grid-cols-3 gap-x-[3vw] gap-y-[8vh] max-md:grid-cols-1">
        {deviceItems.map((item, i) => (
          <Link key={item.key} href={appLink(item.href)} target="_blank" rel="noopener noreferrer" className={`group flex flex-col items-stretch ${POINTER}`}>
            <span className="relative block aspect-[7/8]">
              {images ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={images.grid[i]}
                  alt=""
                  aria-hidden
                  className="device-float absolute inset-0 h-full w-full object-contain transition-transform duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:-translate-y-3 group-hover:rotate-[-3deg]"
                  style={{ animationDelay: `${i * -0.7}s` }}
                />
              ) : (
                <span className="absolute inset-[18%] rounded-[40px] bg-ink/5" />
              )}
            </span>
            <span className="mt-3 flex items-start gap-3 border-t border-ink/15 pt-3">
              <span className="min-w-0 flex-1">
                <span className="block font-[family-name:var(--font-dm-sans)] text-[15px] font-bold">{item.title}</span>
                <span className="mt-0.5 block font-[family-name:var(--font-dm-mono)] text-[11px] leading-[1.4] text-ink/70">{item.body}</span>
              </span>
              <span aria-hidden className="font-[family-name:var(--font-dm-mono)] text-[13px] transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1">
                ↗
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
