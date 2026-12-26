// A shared camera for the far stars, near stars and foreground worlds.
// There is no render loop when the camera is still.
type Listener = (x: number, y: number, scroll: number) => void;
const listeners = new Set<Listener>();
let frame = 0;
let x = 0, y = 0, targetX = 0, targetY = 0;
import { motion as reduced } from "./motion";

// Keep the camera still while the warp owns the scene. New worlds use
// their matching baked view until the GPU is clear to start parallax.
let inFlight = false;
const waiting = new Set<() => void>();
export function holdCamera() {
  inFlight = true;
  cancelAnimationFrame(frame);
  frame = 0;
  return () => {
    inFlight = false;
    for (const resume of waiting) resume();
    waiting.clear();
    schedule();
  };
}

export function whenCameraReady(start: () => void) {
  if (inFlight) waiting.add(start);
  else start();
  return () => waiting.delete(start);
}

function update() {
  frame = 0;
  x += (targetX - x) * .15;
  y += (targetY - y) * .15;
  const scroll = reduced.matches ? 0 : Math.tanh(window.scrollY / innerHeight);
  listeners.forEach(draw => draw(x, y, scroll));
  if (Math.abs(targetX - x) + Math.abs(targetY - y) > .003) schedule();
}
function schedule() {
  if (!frame && !inFlight) frame = requestAnimationFrame(update);
}
function move(event: PointerEvent) {
  if (reduced.matches || event.pointerType === "touch") return;
  targetX = 2 * event.clientX / innerWidth - 1;
  targetY = 1 - 2 * event.clientY / innerHeight;
  schedule();
}
function reset() {
  targetX = targetY = 0;
  if (reduced.matches) x = y = 0;
  schedule();
}
function scroll() {
  if (!reduced.matches) schedule();
}

export function observeView(draw: Listener) {
  if (!listeners.size) {
    window.addEventListener("pointermove", move);
    document.documentElement.addEventListener("pointerleave", reset);
    window.addEventListener("blur", reset);
    window.addEventListener("scroll", scroll, { passive: true });
    reduced.addEventListener("change", reset);
  }
  listeners.add(draw);
  schedule();
  return () => {
    listeners.delete(draw);
    if (listeners.size) return;
    window.removeEventListener("pointermove", move);
    document.documentElement.removeEventListener("pointerleave", reset);
    window.removeEventListener("blur", reset);
    window.removeEventListener("scroll", scroll);
    reduced.removeEventListener("change", reset);
    cancelAnimationFrame(frame);
    frame = 0;
  };
}
