import { observeView } from "./view";
import fragment from "./planet.frag?raw";
import { fullscreen } from "./fullscreen";

const scenes = { planet: 0, lunar: 1, eclipse: 2, horizon: 3, rings: 4 };
export type Scene = keyof typeof scenes;

// Only one world is interactive at a time. Keep the compiled program and
// move its canvas on landing instead of initializing WebGL on every route.
const canvas = document.createElement("canvas");
function createRenderer() {
  const result = fullscreen(canvas, fragment);
  if (result) return { ...result, view: result.gl.getUniformLocation(result.program, "view") };
}
let renderer: ReturnType<typeof createRenderer>;
let detach: (() => void) | undefined;

export function renderPlanet(host: HTMLElement, scene: Scene) {
  detach?.();
  let visible = true;
  let sized = false;
  let px = 0, py = 0;
  function draw() {
    if (!visible || !sized || !renderer) return;
    const { gl, view } = renderer;
    gl.uniform2f(view, px, py);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function resize([entry]: ResizeObserverEntry[]) {
    if (!renderer) return;
    const scale = Math.min(Math.max(1.5, devicePixelRatio), 2);
    const width = Math.min(scene === "planet" ? 1800 : 1200, Math.round(entry.contentRect.width * scale));
    const height = Math.round(width / (scene === "planet" ? 1.5 : 3));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      renderer.gl.viewport(0, 0, width, height);
    }
    sized = true;
    canvas.hidden = false;
    draw();
  }
  function restore() {
    renderer ??= createRenderer();
    if (!renderer) return;
    const { gl, program } = renderer;
    gl.uniform1i(gl.getUniformLocation(program, "scene"), scenes[scene]);
    canvas.hidden = !sized;
    host.append(canvas);
    draw();
  }
  function lost(event: Event) {
    event.preventDefault();
    canvas.hidden = true;
    renderer = undefined;
  }
  restore();
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restore);
  const unsubscribe = observeView((x, y, scroll) => {
    if (px === x && py === y - scroll * .8) return;
    px = x;
    py = y - scroll * .8;
    draw();
  });
  const visibility = new IntersectionObserver(([entry]) => {
    const entering = !visible && entry.isIntersecting;
    visible = entry.isIntersecting;
    if (entering) draw();
  });
  visibility.observe(host);
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  detach = function release() {
    // React may clean up the previous route after the canvas has moved.
    if (detach !== release) return;
    detach = undefined;
    unsubscribe();
    visibility.disconnect();
    observer.disconnect();
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", restore);
    canvas.remove();
  };
  return detach;
}
