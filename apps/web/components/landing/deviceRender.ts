import { Camera, Renderer, Transform } from "ogl";
import { buildDevice, lcdCanvas, type DeviceSpec } from "./retroDevice";

/**
 * Renders classic phones once into transparent images, so a page of devices costs one short WebGL pass instead of a
 * live canvas each.
 */

export type DeviceShot = {
  spec: DeviceSpec;
  screen: Parameters<typeof lcdCanvas>[1];
  /** Rotation in radians. */
  pose: [number, number, number];
  /** Share of the image height the device fills. 1 fills it; above 1 is a close-up. */
  fill?: number;
};

const FOV = 30;
const HEIGHT = 1.5;

/** Waits for an idle moment, so the work never lands on a frame the page is animating. */
const idle = () =>
  new Promise<void>((done) => {
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    if (ric) ric(() => done(), { timeout: 2000 });
    else window.setTimeout(done, 50);
  });

/** One shot per idle moment, encoded off the main thread. Returns object URLs. */
export async function renderDevices(shots: DeviceShot[], width: number, height: number): Promise<string[]> {
  const canvas = document.createElement("canvas");
  const renderer = new Renderer({ canvas, width, height, dpr: 1, alpha: true, premultipliedAlpha: false, antialias: true, preserveDrawingBuffer: true });
  const gl = renderer.gl;
  gl.clearColor(0, 0, 0, 0);
  const camera = new Camera(gl, { fov: FOV, aspect: width / height });
  const unit = 2 * Math.tan(((FOV / 2) * Math.PI) / 180);
  const out: string[] = [];
  try {
    for (const shot of shots) {
      await idle();
      const scene = new Transform();
      const device = buildDevice(gl, shot.spec);
      device.setScreen(lcdCanvas(device.cells, shot.screen));
      device.root.rotation.set(...shot.pose);
      device.root.setParent(scene);
      camera.position.set(0, 0, HEIGHT / ((shot.fill ?? 0.86) * unit));
      renderer.render({ scene, camera });
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
      if (!blob) throw new Error("device image failed");
      out.push(URL.createObjectURL(blob));
    }
  } finally {
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return out;
}
