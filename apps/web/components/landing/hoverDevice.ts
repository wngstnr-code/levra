import { Camera, Renderer, Transform } from "ogl";
import type { DeviceShot } from "./deviceRender";
import { buildDevice, FLIP_OPEN, lcdCanvas, type Device } from "./retroDevice";

/**
 * One live WebGL canvas for the device grid. It sits over whichever card is hovered and plays that device's own
 * move: the candybar spins, the flip phone snaps shut and open, the pager buzzes, the brick hops. The rest of the grid
 * stays as still images, so the page only ever draws one device at a time.
 */

const FOV = 30;
const HEIGHT = 1.5;
/** Length of one move, in seconds. It loops while the card stays hovered. */
const MOVE = 1.6;

const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const back = (t: number) => {
  const c = 1.7;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};

export class HoverDevice {
  private renderer: Renderer;
  private camera: Camera;
  private scene = new Transform();
  private devices = new Map<number, Device>();
  private current: { device: Device; shot: DeviceShot } | null = null;
  private start = 0;
  private raf = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    private shots: DeviceShot[],
  ) {
    this.renderer = new Renderer({ canvas, dpr: Math.min(window.devicePixelRatio || 1, 2), alpha: true, premultipliedAlpha: false, antialias: true });
    this.renderer.gl.clearColor(0, 0, 0, 0);
    this.camera = new Camera(this.renderer.gl, { fov: FOV });
  }

  /** Size of the card's picture, in CSS pixels. */
  resize(width: number, height: number) {
    this.renderer.setSize(width, height);
    this.camera.perspective({ aspect: width / height });
  }

  /** Shows card `i` and starts its move from the beginning. */
  show(i: number) {
    const shot = this.shots[i]!;
    let device = this.devices.get(i);
    if (!device) {
      device = buildDevice(this.renderer.gl, shot.spec);
      device.setScreen(lcdCanvas(device.cells, shot.screen));
      this.devices.set(i, device);
    }
    this.current?.device.root.setParent(null);
    device.root.setParent(this.scene);
    this.current = { device, shot };
    const unit = 2 * Math.tan(((FOV / 2) * Math.PI) / 180);
    this.camera.position.set(0, 0, HEIGHT / ((shot.fill ?? 0.86) * unit));
    this.start = performance.now();
    cancelAnimationFrame(this.raf);
    const loop = () => {
      this.frame();
      this.raf = requestAnimationFrame(loop);
    };
    loop();
  }

  hide() {
    cancelAnimationFrame(this.raf);
  }

  private frame() {
    const cur = this.current;
    if (!cur) return;
    const { device, shot } = cur;
    const [px, py, pz] = shot.pose;
    const t = (((performance.now() - this.start) / 1000) % (MOVE + 0.5)) / MOVE;
    const k = Math.min(1, t);
    const root = device.root;
    root.position.set(0, 0, 0);
    root.scale.set(1, 1, 1);
    root.rotation.set(px, py, pz);
    switch (shot.spec.kind) {
      case "candybar":
        // One full turn that overshoots and settles.
        root.rotation.y = py + Math.PI * 2 * back(k);
        root.position.y = Math.sin(k * Math.PI) * 0.08;
        break;
      case "flip": {
        // Snap shut, then flip open with a little bounce.
        const shut = k < 0.4 ? ease(k / 0.4) : 1 - back(Math.min(1, (k - 0.4) / 0.6));
        if (device.hinge) device.hinge.rotation.x = FLIP_OPEN + shut * (Math.PI - 0.12 - FLIP_OPEN);
        root.rotation.y = py + Math.sin(k * Math.PI) * 0.4;
        break;
      }
      case "pager": {
        // Buzz: fast side to side shakes that fade out, like an incoming alert.
        const buzz = Math.sin(k * Math.PI * 22) * (1 - k) * 0.12;
        root.rotation.z = pz + buzz;
        root.position.x = buzz * 0.4;
        root.position.y = Math.abs(buzz) * 0.2;
        break;
      }
      case "brick":
        // A hop with a squash on landing and a turn to face the viewer.
        root.position.y = Math.max(0, Math.sin(Math.min(1, k / 0.7) * Math.PI)) * 0.22;
        root.rotation.y = py * (1 - Math.sin(k * Math.PI));
        root.scale.set(1, k > 0.7 && k < 0.85 ? 0.92 : 1, 1);
        break;
    }
    this.renderer.render({ scene: this.scene, camera: this.camera });
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.renderer.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
