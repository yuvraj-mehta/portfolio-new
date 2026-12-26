import { createGas } from "./accretion";

type Message = { canvas: OffscreenCanvas } | { start: number; duration: number; distance: number } | "stop";
let gas: ReturnType<typeof createGas>;
let stop: (() => void) | undefined;

self.onmessage = ({ data }: MessageEvent<Message>) => {
  if (data === "stop") {
    stop?.();
  } else if ("canvas" in data) {
    const { canvas } = data;
    canvas.addEventListener("webglcontextlost", () => postMessage("fallback"));
    if (typeof requestAnimationFrame === "function") gas = createGas(canvas);
    postMessage(gas ? "ready" : "fallback");
  } else {
    // Worker and document timelines have different origins. The absolute
    // start keeps orbital phase independent of message delivery latency.
    stop = gas?.play(data.start - performance.timeOrigin, data.duration, data.distance);
  }
};
