import { createGas } from "./accretion";
import { shadowRadius, type Flight } from "./flightPath";

// Give each renderer its own canvas. A transferred canvas cannot be reused
// for main-thread WebGL after a worker failure or a reduced-motion toggle.
export function prepareDisk(host: HTMLElement) {
  let worker: Worker | undefined;
  let gas: ReturnType<typeof createGas>;
  let current: Flight | undefined;
  let stopGas: (() => void) | undefined;
  const events = new AbortController();

  function canvas() {
    const element = document.createElement("canvas");
    element.width = innerWidth < 760 ? 1024 : 1536;
    element.height = element.width / 2;
    host.replaceChildren(element);
    return element;
  }

  function play(flight: Flight) {
    current = flight;
    const { start, duration } = flight;
    const distance = flight.direction * 1.44 * flight.width / shadowRadius(flight);
    if (worker) worker.postMessage({ start: performance.timeOrigin + start, duration, distance });
    else stopGas = gas?.play(start, duration, distance);
    return stop;
  }

  function stop() {
    current = undefined;
    worker?.postMessage("stop");
    stopGas?.();
  }

  function fallback() {
    worker?.terminate();
    worker = undefined;
    delete host.dataset.ready;
    const surface = canvas();
    function restore() {
      gas = createGas(surface);
      if (!gas) return;
      host.dataset.ready = "main";
      if (current) play(current);
    }
    surface.addEventListener("webglcontextlost", event => {
      event.preventDefault();
      delete host.dataset.ready;
      stopGas?.();
      gas = undefined;
    }, { signal: events.signal });
    surface.addEventListener("webglcontextrestored", restore, { signal: events.signal });
    restore();
  }

  if (typeof Worker === "function" && HTMLCanvasElement.prototype.transferControlToOffscreen) {
    try {
      worker = new Worker(new URL("./accretion.worker.ts", import.meta.url), { type: "module" });
      worker.onmessage = ({ data }) => {
        if (data === "ready") host.dataset.ready = "worker";
        else fallback();
      };
      worker.onerror = fallback;
      const surface = canvas().transferControlToOffscreen();
      worker.postMessage({ canvas: surface }, [surface]);
    } catch {
      fallback();
    }
  } else fallback();

  return {
    play,
    dispose() {
      events.abort();
      worker?.terminate();
      gas?.dispose();
      host.replaceChildren();
      delete host.dataset.ready;
    },
  };
}
