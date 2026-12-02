"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const GLYPHS = "#$%&*+<>?@[]{}/=0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const FRAME_MS = 35;

/** A link drawn as a tiny phone LCD. On hover the whole screen glitches to black and its text scrambles, then resolves. */
export function LcdButton({ href, label, newTab = false, className = "" }: { href: string; label: string; newTab?: boolean; className?: string }) {
  const [text, setText] = useState(label.toUpperCase());
  const timer = useRef(0);
  const target = label.toUpperCase();

  useEffect(() => () => window.clearInterval(timer.current), []);

  const boot = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    window.clearInterval(timer.current);
    let frame = 0;
    timer.current = window.setInterval(() => {
      frame++;
      // Each letter settles one after another, left to right.
      const settled = Math.floor(frame / 2);
      setText([...target].map((ch, i) => (ch === " " || i < settled ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]!)).join(""));
      if (settled >= target.length) window.clearInterval(timer.current);
    }, FRAME_MS);
  };

  return (
    <Link
      href={href}
      {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      onPointerEnter={boot}
      onFocus={boot}
      aria-label={label}
      className={`group block rounded-[10px] bg-ink p-[2px] active:translate-y-px cursor-[url(/cursor/pointer.svg)_28_28,pointer] ${className}`}
    >
      <span className="relative flex items-center gap-3 overflow-hidden rounded-[8px] bg-[#b7cf7a] px-4 py-2.5 text-[#1b2610] group-hover:animate-[lcd-glitch_0.32s_steps(1)_forwards] group-hover:bg-ink group-hover:text-white group-focus-visible:bg-ink group-focus-visible:text-white">
        <span aria-hidden className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(0,0,0,0.07)_0_1px,transparent_1px_3px)]" />
        <span aria-hidden className="flex items-end gap-[2px]">
          {[4, 7, 10].map((h) => (
            <span key={h} className="block w-[3px] bg-current" style={{ height: h }} />
          ))}
        </span>
        <span aria-hidden className="relative font-[family-name:var(--font-pixel)] text-[10px] leading-none whitespace-pre">
          {text}
        </span>
        <span aria-hidden className="block h-[11px] w-[7px] animate-[lcd-blink_1s_steps(1)_infinite] bg-current" />
      </span>
    </Link>
  );
}
