import { Camera, Renderer, Transform, Vec3 } from "ogl";
import { buildDevice, lcdCanvas, type Device, type DeviceSpec } from "./retroDevice";

/**
 * One classic phone in a transparent canvas. It is "generated" from the top down through rainbow scan lines, with a
 * rainbow sheen while its screen boots pixel by pixel,
 * floats while idle, turns to face the pointer and lifts away faster than the page when scrolled.
 */

const FOV = 30;
const ENTER_SECONDS = 2.2;
/** Share of the entrance spent building the device from top to bottom. */
const BUILD_SHARE = 0.7;
/** World height of the devices, used to fit them in view. */
const HEIGHT = 1.5;
const WIDTH = 0.66;
const POSE = { x: 0.12, y: -0.32, z: -0.06 };
/** How far in front of the view plane the phone looks, in world units. Smaller turns it harder. */
const LOOK = 3.2;
const MAX_TURN = 0.35;
const PRESS_MS = 220;
const PRESS_DEPTH = 0.016;

/** Whether this browser can draw WebGL at all. */
export function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/** Offsets are shares of the view: x of its width, y of its height (up is positive). */
export type Placement = { heightShare: number; offsetX: number; offsetY?: number; portraitOffsetY: number };

export class DeviceScene {
  private renderer: Renderer;
  private camera: Camera;
  private scene = new Transform();
  private device: Device;
  private raf = 0;
  private running = false;
  private start = 0;
  private turn = { x: POSE.x, y: POSE.y };
  private aim: { x: number; y: number } | null = null;
  private half = { w: 1, h: 1 };
  private v = new Vec3();
  private presses = new Map<string, number>();
  /** Called after each drawn frame, for overlays that follow the phone. */
  onFrame: (() => void) | null = null;
  private scroll = 0;
  private offset = { x: 0, y: 0 };
  private entered: boolean;

  constructor(
    private canvas: HTMLCanvasElement,
    spec: DeviceSpec,
    private placement: Placement,
    private still: boolean,
  ) {
    this.entered = still;
    this.renderer = new Renderer({ canvas, dpr: Math.min(window.devicePixelRatio || 1, 2), alpha: true, premultipliedAlpha: false, antialias: true });
    this.renderer.gl.clearColor(0, 0, 0, 0);
    this.camera = new Camera(this.renderer.gl, { fov: FOV });
    this.device = buildDevice(this.renderer.gl, spec);
    this.device.root.setParent(this.scene);
    this.resize();
  }

  /** Draws a new picture on the phone's screen. */
  screen(draw: Parameters<typeof lcdCanvas>[1]) {
    this.device.setScreen(lcdCanvas(this.device.cells, draw));
    if (!this.running) this.render(this.entered ? ENTER_SECONDS : 0);
  }

  resize() {
    const box = this.canvas.parentElement ?? this.canvas;
    const w = box.clientWidth || 1;
    const h = box.clientHeight || 1;
    const aspect = w / h;
    this.renderer.setSize(w, h);
    this.camera.perspective({ aspect });
    const unit = 2 * Math.tan(((FOV / 2) * Math.PI) / 180);
    const portrait = aspect < 1;
    const p = this.placement;
    const distance = portrait ? Math.max(HEIGHT / (0.4 * unit), WIDTH / (0.4 * unit * aspect)) : HEIGHT / (p.heightShare * unit);
    this.camera.position.set(0, 0, distance);
    this.half = { h: (distance * unit) / 2, w: (distance * unit * aspect) / 2 };
    this.offset = portrait ? { x: 0, y: distance * unit * p.portraitOffsetY } : { x: distance * unit * aspect * p.offsetX, y: distance * unit * (p.offsetY ?? 0) };
    if (!this.running) this.render(this.entered ? ENTER_SECONDS : 0);
  }

  /** Pointer in canvas units, 0 to 1 with y down, or null when it left. */
  pointer(p: { x: number; y: number } | null) {
    if (!this.still) this.aim = p && { x: (p.x * 2 - 1) * this.half.w, y: (1 - p.y * 2) * this.half.h };
  }

  /** A point on the phone, in the phone's own units, as canvas pixels. */
  project(x: number, y: number, z: number) {
    this.v.set(x, y, z).applyMatrix4(this.device.root.worldMatrix);
    this.camera.project(this.v);
    const c = this.canvas;
    return { x: ((this.v.x + 1) / 2) * c.clientWidth, y: ((1 - this.v.y) / 2) * c.clientHeight };
  }

  /** Sinks a key and lets it spring back. */
  press(name: string) {
    if (this.device.buttons[name]) this.presses.set(name, performance.now());
  }

  /** Names of the phone's keys. */
  get keys() {
    return Object.keys(this.device.buttons);
  }

  /** The key under a canvas point, if any. Keys count as hit within about their own half width. */
  keyAt(x: number, y: number) {
    let best: string | null = null;
    let dist = Infinity;
    for (const [name, b] of Object.entries(this.device.buttons)) {
      const c = this.project(...b.at);
      const edge = this.project(b.at[0] + 0.07, b.at[1], b.at[2]);
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < Math.hypot(edge.x - c.x, edge.y - c.y) && d < dist) {
        best = name;
        dist = d;
      }
    }
    return best;
  }

  /** How far the section has scrolled out of view, 0 to 1. */
  setScroll(value: number) {
    this.scroll = Math.max(0, Math.min(1, value));
    if (!this.running) this.render(this.entered ? ENTER_SECONDS : 0);
  }

  private render(time: number) {
    const enter = this.entered ? 1 : Math.min(1, time / ENTER_SECONDS);
    if (enter >= 1) this.entered = true;
    const rise = easeOutExpo(enter);
    const float = this.still ? 0 : Math.sin(time * 0.9) * 0.02;
    const sway = this.still || this.aim ? 0 : Math.sin(time * 0.5) * 0.05;
    const root = this.device.root;
    const y = this.offset.y - 0.35 * (1 - rise) + float + this.scroll * 1.2;
    // With a pointer the face points straight at it; without one the phone rests at its three-quarter pose.
    const clamp = (a: number) => Math.max(-MAX_TURN, Math.min(MAX_TURN, a));
    const want = this.aim ? { x: clamp(-Math.atan2(this.aim.y - y, LOOK)), y: clamp(Math.atan2(this.aim.x - this.offset.x, LOOK)) } : POSE;
    this.turn.x += (want.x - this.turn.x) * 0.035;
    this.turn.y += (want.y - this.turn.y) * 0.035;
    root.position.set(this.offset.x, y, 0);
    const now = performance.now();
    for (const [name, at] of this.presses) {
      const t = (now - at) / PRESS_MS;
      const node = this.device.buttons[name]!.node;
      node.position.z = t >= 1 ? 0 : -PRESS_DEPTH * Math.sin(Math.PI * Math.min(1, t));
      if (t >= 1) this.presses.delete(name);
    }
    root.rotation.set(this.turn.x + (1 - rise) * 0.25 + this.scroll * 0.4, this.turn.y + sway + (1 - rise) * 0.4, POSE.z);
    const [top, bottom] = this.device.extent;
    const band = 0.32;
    const built = this.entered ? 1 : Math.min(1, enter / BUILD_SHARE);
    const line = built >= 1 ? -100 : y + top + 0.12 - (1 - Math.pow(1 - built, 2)) * (top - bottom + 0.24 + band);
    for (const p of this.device.all) {
      p.uniforms.uLine!.value = line;
      p.uniforms.uBand!.value = band;
    }
    const holo = (1 - easeOutExpo(Math.max(0, (enter - 0.15) / 0.85))) * 0.9;
    for (const p of this.device.solids) {
      p.uniforms.uHolo!.value = holo;
      p.uniforms.uTime!.value = time;
    }
    this.device.lcd.uniforms.uOn!.value = this.still ? 1 : Math.min(1, Math.max(0, (enter - 0.35) / 0.55));
    this.device.lcd.uniforms.uTime!.value = time;
    this.renderer.render({ scene: this.scene, camera: this.camera });
    this.onFrame?.();
  }

  /** Starts the entrance from the beginning, for example when the intro hands over. */
  restart() {
    if (this.still) return;
    this.start = performance.now();
    this.entered = false;
  }

  play() {
    if (this.running) return;
    this.running = true;
    const loop = (now: number) => {
      if (!this.running) return;
      // Until `restart` the phone waits below the view, so it never shows before the intro hands over.
      this.render(this.still ? ENTER_SECONDS : this.start ? (now - this.start) / 1000 : 0);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  pause() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  /** Stops drawing. The context stays alive: React may mount the scene again on the same canvas. */
  destroy() {
    this.pause();
  }
}
