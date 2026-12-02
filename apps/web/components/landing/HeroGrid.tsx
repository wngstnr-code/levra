"use client";

import { useEffect, useRef } from "react";

const GAP = 32;
const ARM = 3;
const RADIUS = 160;

// A field of small crosses behind the hero. Crosses near the pointer grow, turn and darken.
export function HeroGrid({ rgb }: { rgb: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = ref.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let cols = 0;
    let rows = 0;
    let heat = new Float32Array(0);
    let px = -1e4;
    let py = -1e4;
    let raf = 0;

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / GAP) + 1;
      rows = Math.ceil(h / GAP) + 1;
      heat = new Float32Array(cols * rows);
      draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const ox = (w % GAP) / 2;
      const oy = (h % GAP) / 2;
      let busy = false;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const x = ox + i * GAP;
          const y = oy + j * GAP;
          const d = Math.hypot(x - px, y - py);
          const target = still ? 0 : Math.max(0, 1 - d / RADIUS) ** 2;
          const k = j * cols + i;
          const cur = heat[k]! + (target - heat[k]!) * 0.18;
          heat[k] = Math.abs(cur - target) < 0.002 ? target : cur;
          if (heat[k] !== target) busy = true;
          const t = heat[k]!;
          const arm = ARM + t * 5;
          const a = t * Math.PI * 0.25;
          const c = Math.cos(a) * arm;
          const s = Math.sin(a) * arm;
          ctx.strokeStyle = `rgba(${rgb}, ${0.16 + t * 0.6})`;
          ctx.lineWidth = 1 + t;
          ctx.beginPath();
          ctx.moveTo(x - c, y - s);
          ctx.lineTo(x + c, y + s);
          ctx.moveTo(x + s, y - c);
          ctx.lineTo(x - s, y + c);
          ctx.stroke();
        }
      }
      raf = busy ? requestAnimationFrame(draw) : 0;
    };

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      px = e.clientX - r.left;
      py = e.clientY - r.top;
      kick();
    };
    const leave = () => {
      px = py = -1e4;
      kick();
    };

    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    return () => {
      ro.disconnect();
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
    };
  }, [rgb]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}
