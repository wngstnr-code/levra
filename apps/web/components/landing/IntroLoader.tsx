"use client";

import { Mesh, Program, Renderer, Triangle } from "ogl";
import { useEffect, useRef, useState } from "react";

/** Once per tab: the hero is lime, so the intro fills the screen with lime and steps aside. */
const SEEN = "levra.intro";
const SECONDS = 1.35;

const vertex = /* glsl */ `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

// Halftone dots on a tilted grid grow from the centre, merge into wavy diagonal ribbons, then close over the screen,
// leaving holes that shrink to dots. A thin cyan and magenta fringe runs along every edge. The lime is left
// transparent: the hero under it is lime too, so its title can rise while the dots are still closing.
const fragment = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform float uP;
uniform vec3 uBack;
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
void main() {
  vec2 px = gl_FragCoord.xy - uRes * 0.5;
  float a = -0.72;
  mat2 rot = mat2(cos(a), -sin(a), sin(a), cos(a));
  vec2 q = rot * px;
  float s = min(uRes.x, uRes.y) / 8.0;
  float aniso = 1.0 + (1.0 - uP) * 0.9;
  float field = 1e5;
  vec2 base = floor(q / s);
  for (int i = -1; i <= 1; i++) {
    for (int j = -1; j <= 1; j++) {
      vec2 c = (base + vec2(float(i), float(j)) + 0.5) * s;
      vec2 sc = c / (uRes * vec2(0.55, 0.75));
      float grow = clamp(uP * 2.3 - length(sc) * 1.25 + 0.05, 0.0, 1.0);
      float r = s * 1.2 * grow * grow * (3.0 - 2.0 * grow);
      if (r < s * 0.05) continue;
      vec2 d = q - c;
      d.y *= aniso;
      field = smin(field, length(d) - r, s * 0.45);
    }
  }
  // Holes at the cell corners stay open behind the wave front, then shrink away.
  vec2 corner = (floor(q / s + 0.5)) * s;
  float behind = clamp(uP * 2.3 - length(corner / (uRes * vec2(0.55, 0.75))) * 1.25 - 0.45, 0.0, 1.0);
  float hole = length(q - corner) - s * 0.2 * (1.0 - behind) * step(0.001, behind);
  field = max(field, -hole);
  float w = s * 0.06;
  if (field < 0.0) discard;
  vec3 col = uBack;
  if (field < w) col = vec3(0.35, 0.95, 1.0);
  else if (field < w * 2.0) col = vec3(1.0, 0.3, 0.85);
  gl_FragColor = vec4(col, 1.0);
}
`;

export function IntroLoader() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [show, setShow] = useState(true);
  const [fading, setFading] = useState(false);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN) === "1";
    } catch {
      // Without storage the intro plays on each visit.
    }
    const el = canvas.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let gl: Renderer | null = null;
    try {
      if (el && !seen && !still) gl = new Renderer({ canvas: el, dpr: 1, alpha: true, premultipliedAlpha: false });
    } catch {
      gl = null;
    }
    if (!gl || !el) {
      document.documentElement.dataset.intro = "done";
      setShow(false);
      return;
    }
    gl.gl.clearColor(0, 0, 0, 0);
    const program = new Program(gl.gl, { vertex, fragment, uniforms: { uRes: { value: [1, 1] }, uP: { value: 0 }, uBack: { value: [0.039, 0.039, 0.043] } } });
    const mesh = new Mesh(gl.gl, { geometry: new Triangle(gl.gl), program });
    const size = () => {
      gl!.setSize(window.innerWidth, window.innerHeight);
      program.uniforms.uRes!.value = [window.innerWidth, window.innerHeight];
    };
    size();
    window.addEventListener("resize", size);
    const start = performance.now();
    let raf = 0;
    let done = false;
    let drawnOnce = false;
    const loop = (now: number) => {
      const t = Math.min(1, (now - start) / 1000 / SECONDS);
      program.uniforms.uP!.value = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      gl!.render({ scene: mesh, clear: true });
      if (!drawnOnce) {
        drawnOnce = true;
        setDrawn(true);
      }
      // The hero starts its own entrance a little before the screen is fully lime.
      if (t > 0.62 && !done) {
        done = true;
        document.documentElement.dataset.intro = "done";
        window.dispatchEvent(new Event("levra:intro"));
        // Marked only once it has played, so an interrupted intro plays again.
        try {
          sessionStorage.setItem(SEEN, "1");
        } catch {
          // Without storage the intro plays on each visit.
        }
      }
      if (t < 1) raf = requestAnimationFrame(loop);
      else setFading(true);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
    };
  }, []);

  if (!show) return null;
  return (
    <div
      aria-hidden
      className={`fixed inset-0 z-50 transition-opacity duration-300 ${drawn ? "" : "bg-ink"} ${fading ? "pointer-events-none opacity-0" : "opacity-100"}`}
      onTransitionEnd={() => fading && setShow(false)}
    >
      <canvas ref={canvas} className="h-full w-full" />
    </div>
  );
}

/** Runs `fn` when the intro hands over, or at once when there is no intro. */
export function onIntroDone(fn: () => void): () => void {
  if (document.documentElement.dataset.intro === "done") {
    fn();
    return () => {};
  }
  window.addEventListener("levra:intro", fn, { once: true });
  return () => window.removeEventListener("levra:intro", fn);
}
