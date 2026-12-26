import { useSyncExternalStore } from "react";

export const modes = { cinematic: "Cinematic", fast: "Fast", reduced: "Reduced motion" };
type Mode = keyof typeof modes;
const system = matchMedia("(prefers-reduced-motion: reduce)");
const key = "portfolio-motion";
let mode: Mode = "cinematic";
try {
  const saved = localStorage.getItem(key);
  if (saved === "fast" || saved === "reduced") mode = saved;
} catch {
  /* Storage is optional. */
}

class Motion extends EventTarget {
  get matches() {
    return mode === "reduced" || system.matches;
  }
  get fast() {
    return mode === "fast";
  }
  update() {
    document.documentElement.dataset.motion = this.matches ? "reduced" : mode;
    this.dispatchEvent(new Event("change"));
  }
  set(value: Mode) {
    if (mode === value) return;
    mode = value;
    try {
      localStorage.setItem(key, mode);
    } catch {
      /* Session only. */
    }
    this.update();
  }
}
export const motion = new Motion();
system.addEventListener("change", () => motion.update());
motion.update();

function subscribe(fn: () => void) {
  motion.addEventListener("change", fn);
  return () => motion.removeEventListener("change", fn);
}
export const useMotion = () => useSyncExternalStore(subscribe, () => (motion.matches ? "reduced" : mode));
