import { Box, Camera, Cylinder, Mesh, Plane, Program, Renderer, Texture, Transform, type Geometry, type OGLRenderingContext } from "ogl";

/**
 * The "How it works" level in 3D. One USDC coin travels a fixed path driven by the scroll, with inertia so it never
 * moves stiffly. Every station reacts only when the coin actually reaches it: the pipe it pops out of, the vault door
 * it enters, the seesaw it lands on (which throws three stock coins), the bridge it rolls over, and the exit door.
 * Reactions run on springs and timers, so they overshoot and settle instead of following the scroll frame by frame.
 * Toon shading with ink outlines and soft blob shadows keeps the 8-bit look while reading as solid objects.
 */

const FOV = 34;
/** Ink outline thickness, in world units. */
const OUTLINE = 0.045;
const R = 0.5;

// ---------------------------------------------------------------------------------------------------------------
// Shaders

const toonVertex = /* glsl */ `
attribute vec3 position;
attribute vec3 normal;
uniform mat4 modelMatrix;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform mat3 normalMatrix;
varying vec3 vNormal;
varying vec3 vWorld;
varying float vDepth;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const toonFragment = /* glsl */ `
precision highp float;
uniform vec3 uColor;
uniform vec3 uSky;
uniform vec2 uFog;
uniform float uStripes;
varying vec3 vNormal;
varying vec3 vWorld;
varying float vDepth;
void main() {
  vec3 n = normalize(vNormal);
  vec3 l = normalize(vec3(0.4, 0.85, 0.5));
  float d = max(dot(n, l), 0.0);
  // Three hard bands, like cel shading.
  float band = d > 0.6 ? 1.0 : d > 0.25 ? 0.82 : 0.66;
  vec3 col = uColor * band;
  // A soft rim on edges turned away from the camera, tinted by the sky.
  float rim = pow(1.0 - max(n.z, 0.0), 3.0);
  col += uSky * rim * 0.18;
  // Ground stripes along the path, every two units.
  if (uStripes > 0.5 && mod(floor(vWorld.x * 0.5), 2.0) < 1.0 && n.y > 0.9) col *= 0.93;
  float fog = smoothstep(uFog.x, uFog.y, vDepth);
  gl_FragColor = vec4(mix(col, uSky, fog), 1.0);
}`;

/**
 * Ink outline by the inverted hull: a copy of the mesh scaled up by a fixed thickness, drawn with its front faces
 * culled. Scaling (not pushing along normals) keeps the hull closed at hard edges, so it hugs the shape with no gap.
 */
const outlineVertex = /* glsl */ `
attribute vec3 position;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const outlineFragment = /* glsl */ `
precision highp float;
void main() { gl_FragColor = vec4(0.04, 0.04, 0.045, 1.0); }`;

const flatVertex = /* glsl */ `
attribute vec3 position;
attribute vec2 uv;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const labelFragment = /* glsl */ `
precision highp float;
uniform sampler2D tMap;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(tMap, vUv);
  if (c.a < 0.05) discard;
  gl_FragColor = c;
}`;

const shadowFragment = /* glsl */ `
precision highp float;
uniform float uAlpha;
varying vec2 vUv;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  gl_FragColor = vec4(0.04, 0.05, 0.02, (1.0 - smoothstep(0.35, 1.0, d)) * uAlpha);
}`;

// ---------------------------------------------------------------------------------------------------------------
// Helpers

type V3 = [number, number, number];

const hex = (h: string): V3 => {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => t * t * (3 - 2 * t);

/** A damped spring toward a target. Lower damping overshoots more. */
class Spring {
  v = 0;
  constructor(
    public x = 0,
    private k = 140,
    private c = 11,
  ) {}
  step(target: number, dt: number) {
    const a = this.k * (target - this.x) - this.c * this.v;
    this.v += a * dt;
    this.x += this.v * dt;
    return this.x;
  }
}

const INK = "#16171b";
const LIME = "#d4ee8c";
const BUTTER = "#f3d98b";

// Layout along x. The coin's path below is written against these.
const PIPE_X = 0;
const VAULT_X = 10;
const SAW_X = 20.5;
const SAW_HALF = 3.2;
const SAW_Y = 1.25;
const SAW_TILT = 0.3;
const BRIDGE_X = 30;
const DOOR_X = 40;
/** On the seesaw: lands on the left end, waits while the stocks fly, then walks across and steps off the right end. */
const SAW_ON = 1.72;
const SAW_WALK = 1.84;
const SAW_OFF = 2.18;
const SAW_FROM = -SAW_HALF + 0.35;
const SAW_TO = SAW_HALF - 0.3;
/** The exit: the coin stops in front of the door, turns to face it, and rolls in. */
const DOOR_FRONT = 1.4;
const TURN_FROM = 3.5;
const TURN_TO = 3.66;

/** A point on the plank's top at distance `s` from its middle, for a tilt (positive = left end down). */
function plankPoint(s: number, tilt: number): [number, number] {
  const up = 0.14 + R;
  return [SAW_X + s * Math.cos(tilt) - up * Math.sin(tilt), SAW_Y + s * Math.sin(tilt) + up * Math.cos(tilt)];
}

/**
 * The coin's path as keyframes over the stage scale (0 to 4). `hop` lifts the middle of a segment into an arc;
 * `roll` means it travels on the ground and turns like a wheel. The seesaw part is replaced at run time by the
 * plank's real tilt, so the coin always sits on the board.
 */
type Key = { at: number; p: V3; hop?: number; roll?: boolean };
const PATH: Key[] = [
  { at: 0, p: [PIPE_X, 1.0, -0.4] },
  { at: 0.16, p: [PIPE_X, 2.95, -0.4] },
  { at: 0.55, p: [VAULT_X - 1.8, R, 0.3], hop: 1.6 },
  { at: 0.72, p: [VAULT_X, R, 0.3], roll: true },
  { at: 0.95, p: [VAULT_X, 1.45, -2.0] },
  { at: 1.18, p: [VAULT_X + 0.4, R, 0.3] },
  { at: SAW_ON, p: [...plankPoint(SAW_FROM, -SAW_TILT), 0], hop: 1.6 },
  { at: SAW_WALK, p: [...plankPoint(SAW_FROM, SAW_TILT), 0] },
  { at: SAW_OFF, p: [...plankPoint(SAW_TO, -SAW_TILT), 0], roll: true },
  { at: 2.45, p: [BRIDGE_X - 3.6, R, 0], roll: true },
  { at: 3.15, p: [BRIDGE_X + 3.6, R, 0], roll: true },
  { at: TURN_FROM, p: [DOOR_X, R, DOOR_FRONT], roll: true },
  { at: TURN_TO, p: [DOOR_X, R, DOOR_FRONT] },
  { at: 4, p: [DOOR_X, R, -3.2], roll: true },
];
/** Moments the coin lands on something, for the squash and the sparks. */
const LANDINGS = [0.55, SAW_ON];

function pathAt(at: number) {
  let i = 0;
  while (i < PATH.length - 2 && at > PATH[i + 1]!.at) i++;
  const a = PATH[i]!;
  const b = PATH[i + 1]!;
  const t = clamp01((at - a.at) / (b.at - a.at));
  const e = b.hop || b.roll ? t : easeInOut(t);
  const p: V3 = [lerp(a.p[0], b.p[0], e), lerp(a.p[1], b.p[1], e), lerp(a.p[2], b.p[2], e)];
  if (b.hop) p[1] += Math.sin(t * Math.PI) * b.hop;
  return { p, rolling: !!b.roll, airborne: !!b.hop && t > 0 && t < 1 };
}

// ---------------------------------------------------------------------------------------------------------------

export type JourneyLabels = { gapLine1: string; gapLine2: string };

type Spark = { mesh: Mesh; v: V3; life: number };

export class JourneyScene {
  private renderer: Renderer;
  private gl: OGLRenderingContext;
  private camera: Camera;
  private scene = new Transform();
  private boxGeo: Box;
  private planeGeo: Plane;
  private cylGeo = new Map<string, Cylinder>();
  private toon = new Map<string, Program>();
  private outline: Program;
  private sky = hex(LIME);
  private skyTarget = hex(LIME);
  private font: string;

  private target = 0;
  private at = new Spring(0, 60, 14);
  private raf = 0;
  private running = false;
  private last = 0;
  private time = 0;
  private prevAt = 0;

  private coin = new Transform();
  private coinBody = new Transform();
  private coinShadow!: Mesh;
  private roll = 0;
  private lastPos: V3 = [0, 0, 0];
  private prevFrameAt = 0;
  private squash = new Spring(1, 260, 10);
  private shake = 0;

  private pipeLip = new Transform();
  private pipeLipS = new Spring(1, 320, 8);
  private vaultDoor = new Transform();
  private vaultS = new Spring(0, 120, 10);
  private saw = new Transform();
  private sawS = new Spring(-SAW_TILT, 180, 7);
  private stocks: { t: Transform; home: V3; launchAt: number }[] = [];
  private bridge: { mesh: Mesh; s: Spring; delay: number }[] = [];
  private bridgeFrom = -1;
  private exitDoor = new Transform();
  private exitS = new Spring(0, 120, 9);
  private sparks: Spark[] = [];

  constructor(
    private canvas: HTMLCanvasElement,
    labels: JourneyLabels,
    private still: boolean,
  ) {
    this.renderer = new Renderer({ canvas, dpr: Math.min(window.devicePixelRatio || 1, 1.5), alpha: true, antialias: true });
    this.gl = this.renderer.gl;
    this.gl.clearColor(0, 0, 0, 0);
    this.camera = new Camera(this.gl, { fov: FOV, near: 0.1, far: 140 });
    this.boxGeo = new Box(this.gl);
    this.planeGeo = new Plane(this.gl);
    this.outline = new Program(this.gl, { vertex: outlineVertex, fragment: outlineFragment, cullFace: this.gl.FRONT });
    this.font = (getComputedStyle(canvas).getPropertyValue("--font-pixel").split(",")[0] || "monospace").trim();
    this.build(labels);
    this.resize();
  }

  // ------------------------------------------------------------------ building blocks

  private program(color: string, stripes = false) {
    const key = color + (stripes ? "s" : "");
    let p = this.toon.get(key);
    if (!p) {
      p = new Program(this.gl, { vertex: toonVertex, fragment: toonFragment, uniforms: { uColor: { value: hex(color) }, uSky: { value: this.sky }, uFog: { value: [18, 50] }, uStripes: { value: stripes ? 1 : 0 } } });
      this.toon.set(key, p);
    }
    return p;
  }

  private cyl(r: number, h: number, seg = 22) {
    const key = `${r}/${h}/${seg}`;
    let g = this.cylGeo.get(key);
    if (!g) {
      g = new Cylinder(this.gl, { radiusTop: r, radiusBottom: r, height: h, radialSegments: seg });
      this.cylGeo.set(key, g);
    }
    return g;
  }

  /**
   * A toon mesh with an optional ink hull. `size` is the mesh's own extent in world units on each axis, so the hull
   * can grow by the same absolute thickness everywhere.
   */
  private mesh(parent: Transform, geometry: Geometry, color: string, pos: V3, size: V3 | null, stripes = false) {
    const m = new Mesh(this.gl, { geometry, program: this.program(color, stripes) });
    m.position.set(...pos);
    m.setParent(parent);
    if (size) {
      const hull = new Mesh(this.gl, { geometry, program: this.outline });
      hull.scale.set(1 + (2 * OUTLINE) / size[0], 1 + (2 * OUTLINE) / size[1], 1 + (2 * OUTLINE) / size[2]);
      hull.setParent(m);
    }
    return m;
  }

  private block(parent: Transform, color: string, size: V3, pos: V3, outline = true, stripes = false) {
    // The box geometry is one unit; the mesh scale makes it `size`, so the hull's relative growth is per unit size.
    const m = this.mesh(parent, this.boxGeo, color, pos, outline ? size : null, stripes);
    m.scale.set(...size);
    return m;
  }

  private tube(parent: Transform, color: string, r: number, h: number, pos: V3, outline = true) {
    return this.mesh(parent, this.cyl(r, h), color, pos, outline ? [r * 2, h, r * 2] : null);
  }

  private disc(parent: Transform, color: string, r: number, h: number, pos: V3, outline = true) {
    const m = this.mesh(parent, this.cyl(r, h, 28), color, pos, outline ? [r * 2, h, r * 2] : null);
    m.rotation.x = Math.PI / 2;
    return m;
  }

  private blob(parent: Transform, w: number, d: number, pos: V3, alpha = 0.35) {
    const program = new Program(this.gl, { vertex: flatVertex, fragment: shadowFragment, uniforms: { uAlpha: { value: alpha } }, transparent: true, depthWrite: false });
    const m = new Mesh(this.gl, { geometry: this.planeGeo, program });
    m.rotation.x = -Math.PI / 2;
    m.scale.set(w, d, 1);
    m.position.set(...pos);
    m.setParent(parent);
    return m;
  }

  /** A flat sign with pixel text, drawn once into a canvas texture. Height in world units. */
  private label(parent: Transform, lines: string[], height: number, pos: V3, ink = "#0a0a0b", back = "") {
    const px = 40;
    const pad = back ? 22 : 6;
    const c = document.createElement("canvas");
    const g = c.getContext("2d")!;
    const font = `${px}px ${this.font}, monospace`;
    g.font = font;
    const w = Math.max(...lines.map((l) => g.measureText(l).width)) + pad * 2;
    const h = lines.length * px * 1.5 - px * 0.5 + pad * 2;
    c.width = Math.ceil(w);
    c.height = Math.ceil(h);
    if (back) {
      g.fillStyle = back;
      g.fillRect(0, 0, c.width, c.height);
    }
    g.font = font;
    g.textBaseline = "top";
    lines.forEach((l, i) => {
      g.fillStyle = i > 0 && back ? "#f5f5f7" : ink;
      g.fillText(l, pad, pad + i * px * 1.5);
    });
    const texture = new Texture(this.gl, { image: c, generateMipmaps: false, minFilter: this.gl.LINEAR });
    const program = new Program(this.gl, { vertex: flatVertex, fragment: labelFragment, uniforms: { tMap: { value: texture } }, transparent: true, cullFace: false });
    const m = new Mesh(this.gl, { geometry: this.planeGeo, program });
    m.scale.set((height * c.width) / c.height, height, 1);
    m.position.set(...pos);
    m.setParent(parent);
    return m;
  }

  // ------------------------------------------------------------------ the level

  private build(labels: JourneyLabels) {
    const s = this.scene;

    // Ground, broken by the weekend gap. The gap has dark walls and a floor far below.
    const gapFrom = BRIDGE_X - 3;
    const gapTo = BRIDGE_X + 3;
    for (const [a, b] of [
      [-30, gapFrom],
      [gapTo, DOOR_X + 40],
    ] as const) {
      // The body stops just under the lime top so the two never share a surface.
      this.block(s, "#2b2d33", [b - a, 5, 21.9], [(a + b) / 2, -2.75, 3], false);
      this.block(s, LIME, [b - a, 0.3, 22], [(a + b) / 2, -0.15, 3], false, true);
    }
    this.block(s, "#0a0a0b", [gapTo - gapFrom, 0.3, 22], [BRIDGE_X, -7, 3], false);

    // Far city, clouds and a stepped price line, all fading into the sky.
    for (let i = 0; i < 46; i++) {
      const h = 1.5 + ((i * 37) % 6);
      this.block(s, "#3a3d45", [1.6, h, 1.6], [-20 + i * 2.1, h / 2 - 0.2, -16 - ((i * 13) % 6)], false);
    }
    for (let i = 0; i < 12; i++) {
      const x = -10 + i * 7.3;
      this.block(s, "#f5f5f7", [2.4, 0.6, 1.2], [x, 9 + (i % 3), -20], false);
      this.block(s, "#f5f5f7", [1.4, 0.6, 1.2], [x + 0.5, 9.6 + (i % 3), -20], false);
    }
    let py = 6;
    for (let i = 0; i < 30; i++) {
      py += [0.6, -0.3, 0.8, -0.5, 0.4][i % 5]!;
      this.block(s, "#0a0a0b", [2.2, 0.18, 0.2], [-15 + i * 2.2, py, -26], false);
    }

    // 1. Pipes. The coin pops out of the middle one; its lip springs on the way out.
    (
      [
        ["MONAD", "#c7b6f2", -2.7],
        ["BASE", "#a8b8ff", 0],
        ["X LAYER", "#f5f5f7", 2.7],
      ] as const
    ).forEach(([name, color, dx]) => {
      const x = PIPE_X + dx;
      this.tube(s, color, 0.72, 2.3, [x, 1.15, -0.4]);
      const lip = dx === 0 ? this.pipeLip : new Transform();
      lip.position.set(x, 2.45, -0.4);
      lip.setParent(s);
      this.tube(lip, color, 0.9, 0.5, [0, 0, 0]);
      this.tube(lip, "#0a0a0b", 0.64, 0.52, [0, 0.01, 0], false);
      this.blob(s, 2.2, 1.6, [x, 0.02, -0.4]);
      this.label(s, [name], 0.3, [x, 0.42, 0.42]);
    });

    // 2. The vault, your own Morpho position, with a round door hinged on its left.
    this.block(s, "#2b2d33", [3.4, 3.6, 2.6], [VAULT_X, 1.8, -2.3]);
    this.block(s, "#0a0a0b", [2.3, 2.3, 0.1], [VAULT_X, 1.55, -0.99], false);
    this.label(s, ["MORPHO"], 0.32, [VAULT_X, 3.2, -0.98], LIME);
    this.label(s, ["YOURS"], 0.28, [VAULT_X, 0.24, -0.98], "#f5f5f7");
    this.blob(s, 4.4, 3.4, [VAULT_X, 0.02, -2.2], 0.4);
    this.vaultDoor.position.set(VAULT_X - 1.12, 1.55, -0.92);
    this.vaultDoor.setParent(s);
    this.disc(this.vaultDoor, LIME, 1.08, 0.24, [1.12, 0, 0.05]);
    // A wheel handle with four spokes.
    this.disc(this.vaultDoor, INK, 0.28, 0.3, [1.12, 0, 0.2], false);
    for (let k = 0; k < 4; k++) {
      const spoke = this.block(this.vaultDoor, INK, [1.2, 0.12, 0.12], [1.12, 0, 0.3], false);
      spoke.rotation.z = (k * Math.PI) / 4;
    }

    // 3. The seesaw on a wedge. Three stock coins wait on its right end.
    const wedge = this.block(s, INK, [1.4, 1.4, 1.4], [SAW_X, 0.25, 0]);
    wedge.rotation.z = Math.PI / 4;
    this.blob(s, 7.5, 2.2, [SAW_X, 0.02, 0]);
    this.saw.position.set(SAW_X, SAW_Y, 0);
    this.saw.setParent(s);
    this.block(this.saw, BUTTER, [SAW_HALF * 2, 0.28, 1.3], [0, 0, 0]);
    this.block(this.saw, "#c9a94f", [0.2, 0.3, 1.32], [-SAW_HALF + 0.1, 0.01, 0], false);
    ["NVDA", "TSLA", "SPY"].forEach((sym, k) => {
      const t = new Transform();
      const home: V3 = [SAW_HALF - 0.45 - k * 0.66, 0.5, 0];
      t.position.set(...home);
      t.setParent(this.saw);
      this.disc(t, LIME, 0.32, 0.14, [0, 0, 0]);
      this.label(t, [sym], 0.13, [0, 0, 0.09]);
      this.stocks.push({ t, home, launchAt: 0 });
    });

    // 4. The weekend gap: six bridge blocks that thin out as the coin comes, and the real worst Monday gap.
    for (let k = 0; k < 6; k++) {
      const mesh = this.block(s, "#f5f5f7", [0.96, 0.6, 1.5], [BRIDGE_X - 2.5 + k, -0.3, 0]);
      this.bridge.push({ mesh, s: new Spring(0.6, 160, 9), delay: k * 0.09 });
    }
    for (const x of [gapFrom - 0.2, gapTo + 0.2]) for (const z of [-0.9, 0.9]) this.block(s, INK, [0.18, 1.1, 0.18], [x, 0.55, z]);
    this.label(s, [labels.gapLine1, labels.gapLine2], 0.62, [BRIDGE_X + 1.5, 2.3, -3.4], LIME, "#0a0a0b");
    this.label(s, ["LIMIT DROPS"], 0.26, [BRIDGE_X, -0.95, 0.8]);

    // 5. The exit: a frame and a lime door hinged on its left.
    this.block(s, INK, [0.42, 4.2, 0.7], [DOOR_X - 1.35, 2.1, -0.6]);
    this.block(s, INK, [0.42, 4.2, 0.7], [DOOR_X + 1.35, 2.1, -0.6]);
    this.block(s, INK, [3.12, 0.42, 0.7], [DOOR_X, 4.2, -0.6]);
    this.block(s, "#2b2d33", [3.9, 4.6, 3.4], [DOOR_X, 2.3, -2.6]);
    this.block(s, "#0a0a0b", [2.3, 3.95, 0.1], [DOOR_X, 1.98, -0.92], false);
    this.blob(s, 5, 4, [DOOR_X, 0.02, -1.6]);
    this.exitDoor.position.set(DOOR_X - 1.12, 2, -0.6);
    this.exitDoor.setParent(s);
    this.block(this.exitDoor, LIME, [2.24, 4, 0.22], [1.12, 0, 0]);
    this.disc(this.exitDoor, INK, 0.12, 0.2, [1.9, 0, 0.16], false);
    this.label(s, ["CLOSE"], 0.42, [DOOR_X, 4.95, -0.6]);
    this.label(s, ["ALWAYS OPEN"], 0.24, [DOOR_X, -0.95, 0.8]);

    // The coin: a thick gold disc with a darker face, and a soft shadow.
    this.coin.setParent(s);
    this.coinBody.setParent(this.coin);
    this.disc(this.coinBody, BUTTER, R, 0.22, [0, 0, 0]);
    this.disc(this.coinBody, "#e0b94f", 0.36, 0.24, [0, 0, 0], false);
    this.label(this.coinBody, ["$"], 0.36, [0.03, 0, 0.13]);
    this.label(this.coinBody, ["$"], 0.36, [-0.03, 0, -0.13]).rotation.y = Math.PI;
    this.coinShadow = this.blob(s, 1.2, 0.7, [0, 0.03, 0], 0.45);

    // Sparks: a small pool of pixel cubes reused for every landing.
    for (let k = 0; k < 14; k++) {
      const mesh = this.block(s, k % 2 ? "#f5f5f7" : BUTTER, [0.16, 0.16, 0.16], [0, -50, 0], false);
      this.sparks.push({ mesh, v: [0, 0, 0], life: 0 });
    }
  }

  // ------------------------------------------------------------------ events

  private burst(p: V3) {
    if (this.still) return;
    this.sparks.forEach((sp, k) => {
      const a = (k / this.sparks.length) * Math.PI * 2;
      sp.mesh.position.set(p[0], p[1] - R + 0.1, p[2]);
      sp.v = [Math.cos(a) * (2 + (k % 3)), 3 + (k % 4), Math.sin(a) * 1.5];
      sp.life = 0.7;
    });
    this.squash.x = 0.62;
    this.shake = 0.18;
  }

  // ------------------------------------------------------------------ public

  setProgress(p: number) {
    this.target = clamp01(p) * 4;
    if (!this.running) this.render(1 / 60);
  }

  setSky(color: string) {
    this.skyTarget = hex(color);
  }

  resize() {
    const box = this.canvas.parentElement ?? this.canvas;
    this.renderer.setSize(box.clientWidth || 1, box.clientHeight || 1);
    this.camera.perspective({ aspect: (box.clientWidth || 1) / (box.clientHeight || 1) });
    if (!this.running) this.render(1 / 60);
  }

  // ------------------------------------------------------------------ frame

  private render(dt: number) {
    this.time += dt;
    const at = this.still ? this.target : this.at.step(this.target, dt);
    const box = this.canvas.parentElement ?? this.canvas;
    const portrait = box.clientWidth < box.clientHeight;

    for (let k = 0; k < 3; k++) this.sky[k]! += (this.skyTarget[k]! - this.sky[k]!) * Math.min(1, dt * 4);

    // Landings only fire going forward, so scrolling back does not throw sparks.
    for (const l of LANDINGS) if (this.prevAt < l && at >= l) this.burst(pathAt(l).p);
    this.prevAt = at;

    // ---- coin on its path
    const c = pathAt(at);
    const p = c.p;

    // ---- seesaw follows the weight on it: the stocks before the coin lands, then the coin's side of the middle.
    const onBoard = at >= SAW_ON && at <= SAW_OFF;
    const walk = clamp01((at - SAW_WALK) / (SAW_OFF - SAW_WALK));
    const coinS = at < SAW_WALK ? SAW_FROM : lerp(SAW_FROM, SAW_TO, walk);
    const want = at < SAW_ON ? -SAW_TILT : at > SAW_OFF ? -SAW_TILT : coinS < 0 ? SAW_TILT : -SAW_TILT;
    const tilt = this.sawS.step(want, dt);
    this.saw.rotation.z = tilt;
    if (onBoard) {
      const [x, y] = plankPoint(coinS, tilt);
      p[0] = x;
      p[1] = y;
    }
    const onStocks = at >= SAW_ON;

    // Rolling turns the coin like a wheel by the distance it actually travelled.
    const moved = Math.hypot(p[0] - this.lastPos[0], p[1] - this.lastPos[1], p[2] - this.lastPos[2]);
    const rollingNow = c.rolling || (onBoard && at >= SAW_WALK);
    if (rollingNow && moved < 2) this.roll -= (Math.sign(at - this.prevFrameAt) || 1) * (moved / R);
    this.lastPos = [p[0], p[1], p[2]];
    this.prevFrameAt = at;

    // Heading: along the path, then a quarter turn to face the exit door.
    const heading = (Math.PI / 2) * easeInOut(clamp01((at - TURN_FROM) / (TURN_TO - TURN_FROM)));
    this.coin.position.set(p[0], p[1], p[2]);
    this.coin.rotation.set(0, heading, 0);
    const sq = this.squash.step(1, dt);
    this.coin.scale.set(2 - sq, sq, 1);
    this.coinBody.rotation.set(0, c.airborne ? this.time * 2.4 + at * 9 : 0, this.roll);

    const overGap = p[0] > BRIDGE_X - 3 && p[0] < BRIDGE_X + 3 && p[1] > R + 0.05;
    const floor = onBoard ? p[1] - R : 0;
    const lift = Math.max(0, p[1] - R - floor);
    this.coinShadow.position.set(p[0], floor + 0.04, p[2]);
    const sh = 1 / (1 + lift * 0.35);
    this.coinShadow.scale.set(1.2 * sh, 0.7 * sh, 1);
    this.coinShadow.program.uniforms.uAlpha!.value = overGap || p[2] < -0.9 ? 0 : 0.45 * sh;

    // ---- pipe lip springs as the coin squeezes out of it
    const lip = this.pipeLipS.step(at > 0.04 && at < 0.17 ? 1.25 : 1, dt);
    this.pipeLip.scale.set(lip, 2 - lip, lip);

    // ---- vault door: opens only while the coin is close to it
    const toDoor = Math.hypot(p[0] - VAULT_X, p[2] + 0.92);
    this.vaultDoor.rotation.y = -1.9 * this.vaultS.step(toDoor < 2.3 ? 1 : 0, dt);

    // ---- stock coins: thrown up and right when the coin lands, then fall, bounce and rest
    this.stocks.forEach((st, k) => {
      if (!onStocks) {
        st.launchAt = 0;
        if (st.t.parent !== this.saw) st.t.setParent(this.saw);
        st.t.position.set(...st.home);
        st.t.rotation.set(0, 0, 0);
        return;
      }
      if (!st.launchAt) {
        st.launchAt = this.time + k * 0.05;
        st.t.setParent(this.scene);
      }
      const t = Math.max(0, this.time - st.launchAt);
      const x0 = SAW_X + st.home[0];
      const y0 = SAW_Y + 1.1;
      const vx = 2 + k * 0.7;
      const vy = 7.5 + k * 0.8;
      const g = 18;
      const tLand = (vy + Math.sqrt(vy * vy + 2 * g * (y0 - 0.16))) / g;
      let x: number;
      let y: number;
      if (t <= tLand) {
        x = x0 + vx * t;
        y = y0 + vy * t - 0.5 * g * t * t;
      } else {
        const tb = t - tLand;
        x = x0 + vx * tLand + Math.min(tb, 0.5) * 1.2;
        y = 0.16 + Math.abs(Math.sin(tb * 8)) * 0.9 * Math.exp(-tb * 5);
      }
      st.t.position.set(x, y, 1.3 + k * 0.6);
      st.t.rotation.set(t > tLand ? -Math.PI / 2 : t * 9, t * 6, 0);
    });

    // ---- bridge: thins block by block once the coin heads for the gap
    if (at >= 2.15 && this.bridgeFrom < 0) this.bridgeFrom = this.time;
    if (at < 2.15) this.bridgeFrom = -1;
    this.bridge.forEach((b, k) => {
      const go = this.bridgeFrom >= 0 && this.time - this.bridgeFrom > b.delay;
      const h = b.s.step(go ? 0.6 - 0.42 * (k / 5) : 0.6, dt);
      b.mesh.scale.y = Math.max(0.05, h);
      b.mesh.position.y = -h / 2;
    });

    // ---- exit door: opens as the coin arrives, swinging back behind the frame
    const atDoor = at >= TURN_FROM - 0.12 && p[2] > -1.6;
    this.exitDoor.rotation.y = 1.75 * this.exitS.step(atDoor ? 1 : 0, dt);

    // ---- sparks
    for (const sp of this.sparks) {
      if (sp.life <= 0) continue;
      sp.life -= dt;
      sp.v[1] -= 14 * dt;
      sp.mesh.position.x += sp.v[0] * dt;
      sp.mesh.position.y += sp.v[1] * dt;
      sp.mesh.position.z += sp.v[2] * dt;
      sp.mesh.rotation.x += dt * 8;
      const sc = Math.max(0, sp.life / 0.7) * 0.16;
      sp.mesh.scale.set(sc, sc, sc);
      if (sp.life <= 0) sp.mesh.position.y = -50;
    }

    // ---- camera: follows the coin with a gentle swing, a small push in at each station, and a little shake
    this.shake *= Math.exp(-dt * 9);
    const near = Math.cos(at * Math.PI * 2) * 0.5 + 0.5;
    const dist = (portrait ? 27 : 14.5) - near * 1.6;
    const swing = Math.sin(at * Math.PI) * 1.4;
    const j = this.shake * Math.sin(this.time * 70);
    this.camera.position.set(p[0] - 2.6 + swing + j, (portrait ? 8.6 : 6.4) + j * 0.5, dist);
    this.camera.lookAt([p[0] + (portrait ? 0.3 : 1.4), portrait ? 2.2 : 1.8, -1]);

    for (const prog of this.toon.values()) prog.uniforms.uSky!.value = this.sky;
    this.renderer.render({ scene: this.scene, camera: this.camera });
  }

  play() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      this.render(Math.min(0.05, (now - this.last) / 1000));
      this.last = now;
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  pause() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  destroy() {
    this.pause();
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
