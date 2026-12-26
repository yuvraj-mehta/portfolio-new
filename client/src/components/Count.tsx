import { useMotion } from "@/scene/motion";
import { useEffect, useRef } from "react";

// Keep the final value available to screen readers throughout the animation.
export default function Count({ value }: { value: number }) {
  const mode = useMotion();
  const visible = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const label = visible.current!;
    if (mode === "reduced") {
      label.textContent = String(value);
      return;
    }
    const start = performance.now();
    let frame: number;
    let previous = value;
    const draw = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / 700));
      const next = Math.round(value * (1 - (1 - progress) ** 3));
      // Only the decorative digits change. Avoid a React render for
      // every counter on every frame of the page transition.
      if (next !== previous) label.textContent = String(next);
      previous = next;
      if (progress < 1) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [value, mode]);
  return <><span className="sr-only">{value}</span><span ref={visible} aria-hidden>{value}</span></>;
}
