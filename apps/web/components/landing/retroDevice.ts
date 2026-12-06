import { Geometry, Mesh, Plane, Program, Texture, Transform, type OGLRenderingContext } from "ogl";

/**
 * Classic phones built from simple parts: rounded slabs for the body, keys and bezel, and an LCD whose picture is
 * drawn on a small 2D canvas. No brand's design is copied: these are generic candybar, brick, flip and pager shapes.
 */

/** The flip phone's resting hinge angle: opened a little past straight. */
export const FLIP_OPEN = -0.28;

export type DeviceKind = "candybar" | "brick" | "flip" | "pager";
type RGB = [number, number, number];
export type DeviceSpec = { kind: DeviceKind; body: string; keys: string; lcd: LcdTheme; /** Front shell colour, the body colour when left out. */ face?: string };
export type LcdTheme = { back: string; ink: string };

export const LCD_GREEN: LcdTheme = { back: "#b7cf7a", ink: "#1b2610" };
export const LCD_BLUE: LcdTheme = { back: "#9fc3e6", ink: "#0f1a2b" };
export const LCD_AMBER: LcdTheme = { back: "#f0c46a", ink: "#2a1a05" };

const hex = (c: string): RGB => [parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255];

/**
 * A rounded rectangle pushed out to `depth`, with soft rounded edges (`bevel`) and smooth normals. Centred on the
 * origin, front face at +z.
 */
export function roundedSlab(gl: OGLRenderingContext, w: number, h: number, depth: number, r: number, steps = 10, bevel = -1): Geometry {
  r = Math.min(r, w / 2, h / 2);
  const b = Math.max(0, Math.min(bevel < 0 ? Math.min(depth * 0.35, r * 0.6) : bevel, depth / 2 - 0.001, r - 0.001));
  const centres = [
    [w / 2 - r, h / 2 - r, 0],
    [-w / 2 + r, h / 2 - r, Math.PI / 2],
    [-w / 2 + r, -h / 2 + r, Math.PI],
    [w / 2 - r, -h / 2 + r, (3 * Math.PI) / 2],
  ] as const;
  const dirs: [number, number][] = [];
  const base: [number, number][] = [];
  for (const [cx, cy, a0] of centres)
    for (let i = 0; i <= steps; i++) {
      const a = a0 + (i / steps) * (Math.PI / 2);
      dirs.push([Math.cos(a), Math.sin(a)]);
      base.push([cx, cy]);
    }
  const n = dirs.length;
  // Profile from the back cap round to the front cap: [inset, z, normal xy share, normal z].
  const S = b > 0 ? 4 : 0;
  const rings: [number, number, number, number][] = [];
  for (let k = S; k >= 0; k--) {
    const f = S ? (k / S) * (Math.PI / 2) : 0;
    rings.push([b * (1 - Math.cos(f)), -(depth / 2 - b) - b * Math.sin(f), Math.cos(f), -Math.sin(f)]);
  }
  for (let k = 0; k <= S; k++) {
    const f = S ? (k / S) * (Math.PI / 2) : 0;
    rings.push([b * (1 - Math.cos(f)), depth / 2 - b + b * Math.sin(f), Math.cos(f), Math.sin(f)]);
  }
  const at = (i: number, ring: [number, number, number, number]) => {
    const [dx, dy] = dirs[i % n]!;
    const [cx, cy] = base[i % n]!;
    const rr = r - ring[0];
    return { p: [cx + dx * rr, cy + dy * rr, ring[1]], q: [dx * ring[2], dy * ring[2], ring[3]] };
  };
  const pos: number[] = [];
  const nor: number[] = [];
  const tri = (...v: { p: number[]; q: number[] }[]) => v.forEach((x) => (pos.push(...x.p), nor.push(...x.q)));
  const capZ = [rings[0]!, rings[rings.length - 1]!];
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < rings.length - 1; k++) {
      const a0 = at(i, rings[k]!), a1 = at(i + 1, rings[k]!), b0 = at(i, rings[k + 1]!), b1 = at(i + 1, rings[k + 1]!);
      tri(b0, a0, b1, b1, a0, a1);
    }
    const front = { p: [0, 0, capZ[1]![1]], q: [0, 0, 1] };
    const back = { p: [0, 0, capZ[0]![1]], q: [0, 0, -1] };
    const f0 = at(i, capZ[1]!), f1 = at(i + 1, capZ[1]!), k0 = at(i, capZ[0]!), k1 = at(i + 1, capZ[0]!);
    tri(front, { p: f0.p, q: [0, 0, 1] }, { p: f1.p, q: [0, 0, 1] });
    tri(back, { p: k1.p, q: [0, 0, -1] }, { p: k0.p, q: [0, 0, -1] });
  }
  return new Geometry(gl, { position: { size: 3, data: new Float32Array(pos) }, normal: { size: 3, data: new Float32Array(nor) } });
}

/**
 * The "generating" entrance, shared by every part: above `uLine` (world y) the device is built; in a band below it
 * only thin rainbow scan lines show; further down nothing is drawn yet.
 */
const buildChunk = /* glsl */ `
uniform float uLine;
uniform float uBand;
vec3 scanRainbow(float t) { return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67))); }
float buildMask(vec3 world, out vec3 glow) {
  glow = vec3(0.0);
  if (world.y >= uLine) return 1.0;
  float below = (uLine - world.y) / uBand;
  if (below > 1.0) discard;
  float line = fract(world.y * 90.0);
  if (line > 0.55 - below * 0.4) discard;
  glow = scanRainbow(world.y * 3.0 + world.x * 2.0 + below);
  return 0.0;
}
`;

const solidVertex = /* glsl */ `
attribute vec3 position;
attribute vec3 normal;
uniform mat4 modelMatrix;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 cameraPosition;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vNormal = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - world.xyz);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// Glossy plastic lit from the upper right, with a rainbow sheen the scene can turn on while the device enters.
const solidFragment = /* glsl */ `
precision highp float;
uniform vec3 uColor;
uniform float uGloss;
uniform float uHolo;
uniform float uTime;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vWorld;
${buildChunk}
vec3 rainbow(float t) { return 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67))); }
void main() {
  vec3 n = normalize(vNormal);
  vec3 key = normalize(vec3(0.55, 0.75, 0.9));
  vec3 fill = normalize(vec3(-0.7, -0.2, 0.6));
  float diffuse = max(dot(n, key), 0.0) * 0.85 + max(dot(n, fill), 0.0) * 0.2;
  float spec = pow(max(dot(n, normalize(key + vView)), 0.0), 48.0) * uGloss;
  float fresnel = pow(1.0 - max(dot(n, vView), 0.0), 2.5);
  vec3 col = uColor * (0.32 + diffuse) + spec + fresnel * 0.12;
  col += rainbow(vWorld.y * 1.4 + vWorld.x * 0.7 - uTime * 0.6 + fresnel) * uHolo * (0.3 + fresnel);
  vec3 glow;
  float built = buildMask(vWorld, glow);
  gl_FragColor = vec4(mix(glow * 1.1 + col * 0.25, col, built), 1.0);
}
`;

const lcdVertex = /* glsl */ `
attribute vec3 position;
attribute vec2 uv;
uniform mat4 modelMatrix;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// The canvas picture as LCD pixels: a visible grid between cells, ink cells with a soft shadow, a glass glare.
const lcdFragment = /* glsl */ `
precision highp float;
uniform sampler2D tMap;
uniform vec2 uCells;
uniform vec3 uBack;
uniform vec3 uInk;
uniform float uOn;
uniform float uTime;
varying vec2 vUv;
varying vec3 vWorld;
${buildChunk}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 cell = floor(vUv * uCells);
  vec2 inCell = fract(vUv * uCells);
  float on = step(0.5, texture2D(tMap, (cell + 0.5) / uCells).r);
  float shadow = step(0.5, texture2D(tMap, (cell + vec2(-0.5, 1.5)) / uCells).r) * 0.12;
  float gap = smoothstep(0.0, 0.12, inCell.x) * smoothstep(0.0, 0.12, inCell.y);
  vec3 back = uBack * (0.92 + 0.08 * vUv.y);
  float boot = step(hash(cell + floor(uTime * 20.0)), uOn);
  vec3 col = mix(back, back * (1.0 - shadow), 1.0);
  col = mix(col, uInk, on * gap * boot);
  col *= 0.94 + 0.06 * gap;
  float glare = smoothstep(0.5, 0.0, abs(vUv.x * 0.7 - vUv.y + 0.35)) * 0.12;
  vec3 glow;
  float built = buildMask(vWorld, glow);
  gl_FragColor = vec4(mix(glow, col + glare, built), 1.0);
}
`;

// Printed marks (key numbers, the logo): a white-on-transparent canvas drawn in one ink colour.
const decalFragment = /* glsl */ `
precision highp float;
uniform sampler2D tMap;
uniform vec3 uColor;
varying vec2 vUv;
varying vec3 vWorld;
${buildChunk}
void main() {
  float a = texture2D(tMap, vUv).a;
  if (a < 0.4) discard;
  vec3 glow;
  float built = buildMask(vWorld, glow);
  gl_FragColor = vec4(mix(glow, uColor, built), 1.0);
}
`;

export type Device = {
  root: Transform;
  /** Every program, so the scene can drive the sheen and the build line. */
  solids: Program[];
  lcd: Program;
  all: Program[];
  /** Top and bottom of the device in its own units, for the build line. */
  extent: [number, number];
  /** Draws a new picture on the screen. */
  setScreen(canvas: HTMLCanvasElement): void;
  /** Size of the LCD canvas in cells. */
  cells: [number, number];
  /** Pressable keys by name ("1" to "#", "dpad", "soft-l", "soft-r"): their group and the top centre in device units. */
  buttons: Record<string, { node: Transform; at: [number, number, number] }>;
  /** The flip phone's hinge (rotation.x opens and closes it); absent on other kinds. */
  hinge?: Transform;
};

/** A shared program plus the uniform values one mesh draws with. */
type Material = { program: Program; set: Record<string, unknown> };

/**
 * Three programs per WebGL context, shared by every part and device. Each mesh sets its own colour or texture just
 * before it draws, so building a device compiles no new shaders.
 */
const programs = new WeakMap<OGLRenderingContext, { solid: Program; lcd: Program; decal: Program }>();
function programsFor(gl: OGLRenderingContext) {
  let p = programs.get(gl);
  if (!p) {
    const build = () => ({ uLine: { value: -100 }, uBand: { value: 0.3 } });
    p = {
      solid: new Program(gl, { vertex: solidVertex, fragment: solidFragment, uniforms: { uColor: { value: [1, 1, 1] }, uGloss: { value: 0.6 }, uHolo: { value: 0 }, uTime: { value: 0 }, ...build() } }),
      lcd: new Program(gl, { vertex: lcdVertex, fragment: lcdFragment, uniforms: { tMap: { value: null }, uCells: { value: [1, 1] }, uBack: { value: [1, 1, 1] }, uInk: { value: [0, 0, 0] }, uOn: { value: 1 }, uTime: { value: 0 }, ...build() } }),
      decal: new Program(gl, { vertex: lcdVertex, fragment: decalFragment, uniforms: { tMap: { value: null }, uColor: { value: [0, 0, 0] }, ...build() } }),
    };
    programs.set(gl, p);
  }
  return p;
}

/** A transparent canvas with `text` in white, for a decal. */
function markCanvas(text: string, width: number, height: number, font: string) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.font = font;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, width / 2, height / 2 + 1);
  return c;
}

export function buildDevice(gl: OGLRenderingContext, spec: DeviceSpec): Device {
  const root = new Transform();
  const shared = programsFor(gl);
  const solid = (color: string, gloss = 0.6): Material => ({ program: shared.solid, set: { uColor: hex(color), uGloss: gloss } });
  const body = solid(spec.body, 0.7);
  const plate = solid(spec.face ?? spec.body, 0.8);
  const keys = solid(spec.keys, 0.9);
  const dark = solid("#121316", 0.3);
  const metal = solid("#8d9198", 1.4);
  const led = solid("#7dff6a", 0.2);
  const buttons: Device["buttons"] = {};
  // A key and its label move together, so a press sinks both.
  const button = (parent: Transform, name: string, x: number, y: number, top: number) => {
    const node = new Transform();
    node.position.set(x, y, 0);
    node.setParent(parent);
    buttons[name] = { node, at: [x, y, top] };
    return node;
  };
  const add = (parent: Transform, geo: Geometry, m: Material, x: number, y: number, z: number) => {
    const mesh = new Mesh(gl, { geometry: geo, program: m.program });
    mesh.onBeforeRender(() => {
      for (const k in m.set) m.program.uniforms[k]!.value = m.set[k];
    });
    mesh.position.set(x, y, z);
    mesh.setParent(parent);
    return mesh;
  };
  const decal = (parent: Transform, canvas: HTMLCanvasElement, w: number, h: number, color: string, x: number, y: number, z: number) => {
    const t = new Texture(gl, { image: canvas, generateMipmaps: false });
    add(parent, new Plane(gl, { width: w, height: h }), { program: shared.decal, set: { tMap: t, uColor: hex(color) } }, x, y, z);
  };

  const layout = LAYOUTS[spec.kind];
  const cells = layout.cells;
  const texture = new Texture(gl, { generateMipmaps: false, minFilter: gl.NEAREST, magFilter: gl.NEAREST });
  const lcd: Material = { program: shared.lcd, set: { tMap: texture, uCells: cells, uBack: hex(spec.lcd.back), uInk: hex(spec.lcd.ink) } };
  const keyInk = luminance(spec.keys) > 0.5 ? "#16171b" : "#f2f2ea";
  const plateInk = luminance(spec.face ?? spec.body) > 0.5 ? "#16171b" : spec.keys;

  const face = (parent: Transform, f: Face) => {
    add(parent, roundedSlab(gl, f.w, f.h, f.d, f.r), body, 0, 0, 0);
    let front = f.d / 2;
    if (f.plate) {
      // A separate front shell, a little smaller, with a seam around it.
      add(parent, roundedSlab(gl, f.w - f.plate, f.h - f.plate, 0.03, f.r - f.plate / 2, 10, 0.012), plate, 0, 0, front - 0.004);
      front += 0.011;
    }
    if (f.screen) {
      const s = f.screen;
      add(parent, roundedSlab(gl, s.w + 0.08, s.h + 0.08, 0.016, 0.04, 8, 0.006), dark, 0, s.y, front);
      add(parent, new Plane(gl, { width: s.w, height: s.h }), lcd, 0, s.y, front + 0.0085);
    }
    if (f.slot) add(parent, roundedSlab(gl, f.slot.w, 0.022, 0.01, 0.011), dark, 0, f.slot.y, front);
    if (f.grille) {
      const g = f.grille;
      const hole = roundedSlab(gl, 0.016, 0.016, 0.01, 0.008, 4, 0);
      for (let row = 0; row < g.rows; row++)
        for (let col = 0; col < g.cols; col++) add(parent, hole, dark, (col - (g.cols - 1) / 2) * 0.03 + (row % 2) * 0.015, g.y - row * 0.026, front);
    }
    if (f.led) add(parent, roundedSlab(gl, 0.022, 0.022, 0.014, 0.011, 4, 0.004), led, f.led.x, f.led.y, front + 0.002);
    if (f.screws) for (const [sx, sy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]] as const) {
      add(parent, roundedSlab(gl, 0.03, 0.03, 0.012, 0.015, 6, 0.004), metal, sx * f.screws.x, sy * f.screws.y, front);
      add(parent, roundedSlab(gl, 0.018, 0.004, 0.006, 0.002, 2, 0), dark, sx * f.screws.x, sy * f.screws.y, front + 0.006);
    }
    if (f.label) decal(parent, markCanvas("LEVRA", 256, 48, "800 40px sans-serif"), f.label.w, f.label.w * (48 / 256), plateInk, 0, f.label.y, front + 0.002);
    if (f.nav) add(parent, roundedSlab(gl, f.nav.w, f.nav.h, 0.03, f.nav.h / 2), keys, 0, f.nav.y, front + 0.008);
    if (f.dpad) {
      const d = f.dpad;
      add(parent, roundedSlab(gl, d.size + 0.03, d.size + 0.03, 0.012, (d.size + 0.03) / 2, 16, 0.004), dark, 0, d.y, front);
      const b = button(parent, "dpad", 0, d.y, front + 0.036);
      add(b, roundedSlab(gl, d.size, d.size, 0.034, d.size / 2, 16, 0.012), keys, 0, 0, front + 0.01);
      add(b, roundedSlab(gl, d.size * 0.42, d.size * 0.42, 0.04, d.size * 0.21, 12, 0.01), plate, 0, 0, front + 0.016);
    }
    if (f.soft)
      for (const x of [-1, 1]) {
        const b = button(parent, x < 0 ? "soft-l" : "soft-r", x * f.soft.x, f.soft.y, front + 0.02);
        add(b, roundedSlab(gl, f.soft.w, f.soft.h, 0.026, f.soft.h / 2), keys, 0, 0, front + 0.006);
      }
    if (f.keypad) {
      const k = f.keypad;
      const geo = roundedSlab(gl, k.w, k.h, 0.03, k.h / 2.4);
      if (k.well) {
        const ww = 3 * k.w + 2 * k.gap + 0.05;
        const wh = k.rows * k.h + (k.rows - 1) * k.gap + 0.05;
        add(parent, roundedSlab(gl, ww, wh, 0.012, 0.05, 8, 0.004), dark, 0, k.top + k.h / 2 + 0.025 - wh / 2, front);
      }
      const labels = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
      for (let row = 0; row < k.rows; row++)
        for (let col = 0; col < 3; col++) {
          const x = (col - 1) * (k.w + k.gap);
          const y = k.top - row * (k.h + k.gap);
          const label = labels[row * 3 + col];
          const b = button(parent, label ?? `key-${row}-${col}`, x, y, front + 0.024);
          add(b, geo, keys, 0, 0, front + 0.008);
          if (k.labels && label) decal(b, markCanvas(label, 64, 40, "700 30px sans-serif"), k.h * 0.75 * 1.6, k.h * 0.75, keyInk, 0, 0, front + 0.0245);
        }
    }
    if (f.antenna) add(parent, roundedSlab(gl, f.antenna.w, f.antenna.h, f.antenna.w, f.antenna.w / 2), dark, f.antenna.x, f.h / 2 + f.antenna.h / 2 - 0.04, -0.02);
    if (f.side) {
      // Volume keys on the left edge, power on top, a port and a lanyard loop at the bottom.
      const side = roundedSlab(gl, 0.05, 0.11, 0.07, 0.025, 6, 0.01);
      for (const y of f.side.keys) add(parent, side, dark, -f.w / 2 + 0.012, y, 0);
      add(parent, roundedSlab(gl, 0.12, 0.05, 0.07, 0.025, 6, 0.01), dark, 0.13, f.h / 2 - 0.012, 0);
      add(parent, roundedSlab(gl, 0.13, 0.04, 0.05, 0.015, 4, 0.006), dark, 0, -f.h / 2 + 0.008, 0);
      add(parent, roundedSlab(gl, 0.06, 0.06, 0.045, 0.03, 8, 0.012), metal, f.w / 2 - 0.08, -f.h / 2 + 0.01, -0.02);
    }
  };

  let extent: [number, number] = [layout.faces[0]!.h / 2, -layout.faces[0]!.h / 2];
  let flipHinge: Transform | undefined;
  if (spec.kind === "flip") {
    const lower = new Transform();
    const upper = new Transform();
    const hinge = new Transform();
    lower.setParent(root);
    hinge.setParent(root);
    upper.setParent(hinge);
    const half = layout.faces[0]!.h;
    face(lower, layout.faces[1]!);
    lower.position.y = -half / 2;
    hinge.position.set(0, 0, -layout.faces[0]!.d / 2);
    face(upper, layout.faces[0]!);
    upper.position.set(0, half / 2, layout.faces[0]!.d / 2);
    // Opened a little past straight, like a flip phone resting open.
    hinge.rotation.x = FLIP_OPEN;
    flipHinge = hinge;
    add(root, roundedSlab(gl, 0.14, layout.faces[0]!.d * 1.6, layout.faces[0]!.d * 1.4, 0.05), dark, -0.24, 0, 0);
    add(root, roundedSlab(gl, 0.14, layout.faces[0]!.d * 1.6, layout.faces[0]!.d * 1.4, 0.05), dark, 0.24, 0, 0);
    extent = [half, -half];
  } else {
    face(root, layout.faces[0]!);
    const a = layout.faces[0]!.antenna;
    if (a) extent = [extent[0] + a.h, extent[1]];
  }

  return {
    root,
    solids: [shared.solid],
    lcd: shared.lcd,
    all: [shared.solid, shared.lcd, shared.decal],
    extent,
    cells,
    buttons,
    hinge: flipHinge,
    setScreen(canvas) {
      texture.image = canvas;
      texture.needsUpdate = true;
    },
  };
}

const luminance = (c: string) => {
  const [r, g, b] = hex(c);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

type Face = {
  w: number;
  h: number;
  d: number;
  r: number;
  /** How much smaller the front shell is than the body. */
  plate?: number;
  screen?: { w: number; h: number; y: number };
  slot?: { w: number; y: number };
  grille?: { y: number; cols: number; rows: number };
  led?: { x: number; y: number };
  screws?: { x: number; y: number };
  label?: { w: number; y: number };
  nav?: { w: number; h: number; y: number };
  dpad?: { size: number; y: number };
  soft?: { w: number; h: number; x: number; y: number };
  keypad?: { rows: number; top: number; w: number; h: number; gap: number; well?: boolean; labels?: boolean };
  antenna?: { x: number; w: number; h: number };
  side?: { keys: number[] };
};

/** World sizes, about 1.4 units tall. `cells` is the LCD resolution, which also sets the pixel look. */
const LAYOUTS: Record<DeviceKind, { faces: Face[]; cells: [number, number] }> = {
  candybar: {
    cells: [84, 72],
    faces: [
      {
        w: 0.66, h: 1.44, d: 0.18, r: 0.17,
        plate: 0.05,
        grille: { y: 0.63, cols: 6, rows: 2 },
        led: { x: 0.2, y: 0.61 },
        screws: { x: 0.25, y: 0.64 },
        screen: { w: 0.44, h: 0.34, y: 0.36 },
        label: { w: 0.13, y: 0.115 },
        dpad: { size: 0.15, y: 0.01 },
        soft: { w: 0.1, h: 0.055, x: 0.2, y: 0.03 },
        keypad: { rows: 4, top: -0.16, w: 0.13, h: 0.072, gap: 0.03, well: true, labels: true },
        side: { keys: [0.34, 0.2] },
      },
    ],
  },
  brick: {
    cells: [84, 44],
    faces: [
      {
        w: 0.6, h: 1.5, d: 0.24, r: 0.12,
        plate: 0.05,
        grille: { y: 0.66, cols: 5, rows: 2 },
        screen: { w: 0.42, h: 0.22, y: 0.38 },
        soft: { w: 0.12, h: 0.06, x: 0.17, y: 0.17 },
        keypad: { rows: 5, top: 0.03, w: 0.13, h: 0.08, gap: 0.035, labels: true },
        antenna: { x: 0.19, w: 0.075, h: 0.42 },
        side: { keys: [0.3] },
      },
    ],
  },
  flip: {
    cells: [72, 84],
    faces: [
      { w: 0.6, h: 0.74, d: 0.09, r: 0.13, slot: { w: 0.14, y: 0.3 }, screen: { w: 0.44, h: 0.5, y: -0.04 } },
      { w: 0.6, h: 0.74, d: 0.09, r: 0.13, nav: { w: 0.2, h: 0.08, y: 0.22 }, keypad: { rows: 4, top: 0.06, w: 0.13, h: 0.065, gap: 0.028, labels: true } },
    ],
  },
  pager: {
    cells: [120, 36],
    faces: [{ w: 1.0, h: 0.6, d: 0.22, r: 0.16, plate: 0.05, screen: { w: 0.72, h: 0.22, y: 0.09 }, soft: { w: 0.18, h: 0.07, x: 0.22, y: -0.17 }, screws: { x: 0.42, y: 0.22 } }],
  },
};

/** A small canvas in LCD cells for `draw`. Ink is drawn in white on black; the shader turns it into LCD pixels. */
export function lcdCanvas(cells: [number, number], draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = cells[0];
  c.height = cells[1];
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#000";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#fff";
  g.strokeStyle = "#fff";
  g.textBaseline = "top";
  draw(g, c.width, c.height);
  return c;
}
